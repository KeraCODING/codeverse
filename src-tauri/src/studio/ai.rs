//! Ghost Mentor / AI providers.
//!
//! * Local, free, offline: Ollama (or any OpenAI-compatible local server such as llama.cpp's
//!   `llama-server` or LM Studio) — no key.
//! * Personal API keys: OpenAI-compatible, Anthropic, Google Gemini.
//!
//! API keys live only in the operating system's credential store (Windows Credential Manager,
//! macOS Keychain, Linux kernel keyring). They are never sent to the web view, logged or written
//! to disk by GhostCoder. Chat requests are made here, in Rust, and streamed back token by token.
use crate::aicenter::error::{AppError, AppResult};
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

pub const PROVIDERS: &[&str] = &["ollama", "openai", "anthropic", "gemini", "compatible"];
const SERVICE: &str = "GhostCoder AI";

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Message {
    pub role: String, // "system" | "user" | "assistant"
    pub content: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatRequest {
    pub provider: String,
    pub model: String,
    pub base_url: Option<String>,
    pub messages: Vec<Message>,
    pub temperature: Option<f32>,
}

#[derive(Debug, PartialEq)]
pub enum Piece {
    Text(String),
    Done,
    Error(String),
}

fn check_provider(p: &str) -> AppResult<()> {
    if PROVIDERS.contains(&p) {
        Ok(())
    } else {
        Err(AppError::Launch(format!("unknown provider {p}")))
    }
}

// ------------------------------------------------------------------ keys

#[cfg(not(target_os = "android"))]
fn entry(provider: &str) -> AppResult<keyring::Entry> {
    check_provider(provider)?;
    keyring::Entry::new(SERVICE, provider).map_err(|e| AppError::Launch(e.to_string()))
}

fn valid_key(key: &str) -> AppResult<&str> {
    let k = key.trim();
    if k.is_empty() || k.len() > 512 || k.chars().any(char::is_control) {
        return Err(AppError::Launch("invalid key".into()));
    }
    Ok(k)
}

#[cfg(not(target_os = "android"))]
pub fn set_key(provider: &str, key: &str) -> AppResult<()> {
    let k = valid_key(key)?;
    entry(provider)?.set_password(k).map_err(|e| AppError::Launch(e.to_string()))
}

#[cfg(not(target_os = "android"))]
pub fn has_key(provider: &str) -> bool {
    entry(provider).and_then(|e| e.get_password().map_err(|e| AppError::Launch(e.to_string()))).is_ok()
}

#[cfg(not(target_os = "android"))]
pub fn delete_key(provider: &str) -> AppResult<()> {
    match entry(provider)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(AppError::Launch(e.to_string())),
    }
}

#[cfg(not(target_os = "android"))]
fn key(provider: &str) -> Option<String> {
    entry(provider).ok()?.get_password().ok()
}

// Android has no keyring an app can use from Rust: keys live in the app's private data folder,
// which only GhostCoder can read (Android app sandbox) and which is excluded from backups.
#[cfg(target_os = "android")]
static KEY_DIR: std::sync::OnceLock<std::path::PathBuf> = std::sync::OnceLock::new();

#[cfg(target_os = "android")]
pub fn set_key_dir(dir: std::path::PathBuf) {
    let _ = std::fs::create_dir_all(&dir);
    let _ = KEY_DIR.set(dir);
}

#[cfg(target_os = "android")]
fn key_path(provider: &str) -> AppResult<std::path::PathBuf> {
    check_provider(provider)?;
    KEY_DIR.get().map(|d| d.join(format!("{provider}.key"))).ok_or_else(|| AppError::Launch("key store not ready".into()))
}

#[cfg(target_os = "android")]
pub fn set_key(provider: &str, key: &str) -> AppResult<()> {
    let k = valid_key(key)?;
    std::fs::write(key_path(provider)?, k).map_err(|e| AppError::Launch(e.to_string()))
}

#[cfg(target_os = "android")]
pub fn has_key(provider: &str) -> bool {
    key(provider).is_some()
}

#[cfg(target_os = "android")]
pub fn delete_key(provider: &str) -> AppResult<()> {
    match std::fs::remove_file(key_path(provider)?) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(AppError::Launch(e.to_string())),
    }
}

#[cfg(target_os = "android")]
fn key(provider: &str) -> Option<String> {
    std::fs::read_to_string(key_path(provider).ok()?).ok().filter(|k| !k.trim().is_empty())
}

// ------------------------------------------------------------------ request building

pub fn base_url(req: &ChatRequest) -> AppResult<String> {
    let default = match req.provider.as_str() {
        "ollama" => "http://127.0.0.1:11434",
        "openai" => "https://api.openai.com/v1",
        "anthropic" => "https://api.anthropic.com/v1",
        "gemini" => "https://generativelanguage.googleapis.com/v1beta",
        _ => "",
    };
    let url = req.base_url.as_deref().map(str::trim).filter(|s| !s.is_empty()).unwrap_or(default).trim_end_matches('/').to_string();
    if !(url.starts_with("http://") || url.starts_with("https://")) || url.contains(char::is_whitespace) || url.len() > 300 {
        return Err(AppError::Launch("the server address must start with http:// or https://".into()));
    }
    Ok(url)
}

fn valid_model(m: &str) -> bool {
    !m.is_empty() && m.len() <= 128 && m.chars().all(|c| c.is_ascii_alphanumeric() || "-_.:/@".contains(c))
}

/// URL, headers and JSON body for one streaming chat request.
pub type Built = (String, Vec<(String, String)>, Value);

pub fn build(req: &ChatRequest, api_key: Option<&str>) -> AppResult<Built> {
    check_provider(&req.provider)?;
    if !valid_model(&req.model) {
        return Err(AppError::Launch("invalid model name".into()));
    }
    if req.messages.is_empty() || req.messages.len() > 200 {
        return Err(AppError::Launch("no messages".into()));
    }
    let base = base_url(req)?;
    let temp = req.temperature.unwrap_or(0.4).clamp(0.0, 2.0);
    let system: String = req.messages.iter().filter(|m| m.role == "system").map(|m| m.content.as_str()).collect::<Vec<_>>().join("\n\n");
    let turns: Vec<&Message> = req.messages.iter().filter(|m| m.role == "user" || m.role == "assistant").collect();
    let mut headers = vec![("content-type".to_string(), "application/json".to_string())];
    let need = |k: Option<&str>| k.map(str::to_string).ok_or_else(|| AppError::NotFound("no API key saved for this provider".into()));
    Ok(match req.provider.as_str() {
        "ollama" => (
            format!("{base}/api/chat"),
            headers,
            json!({"model": req.model, "stream": true, "messages": req.messages, "options": {"temperature": temp}}),
        ),
        "openai" | "compatible" => {
            if let Some(k) = api_key {
                headers.push(("authorization".into(), format!("Bearer {k}")));
            } else if req.provider == "openai" {
                need(None)?;
            }
            (format!("{base}/chat/completions"), headers, json!({"model": req.model, "stream": true, "temperature": temp, "messages": req.messages}))
        }
        "anthropic" => {
            headers.push(("x-api-key".into(), need(api_key)?));
            headers.push(("anthropic-version".into(), "2023-06-01".into()));
            let msgs: Vec<Value> = turns.iter().map(|m| json!({"role": m.role, "content": m.content})).collect();
            let mut body = json!({"model": req.model, "max_tokens": 4096, "stream": true, "temperature": temp.min(1.0), "messages": msgs});
            if !system.is_empty() {
                body["system"] = json!(system);
            }
            (format!("{base}/messages"), headers, body)
        }
        "gemini" => {
            headers.push(("x-goog-api-key".into(), need(api_key)?));
            let contents: Vec<Value> = turns
                .iter()
                .map(|m| json!({"role": if m.role == "assistant" { "model" } else { "user" }, "parts": [{"text": m.content}]}))
                .collect();
            let mut body = json!({"contents": contents, "generationConfig": {"temperature": temp}});
            if !system.is_empty() {
                body["systemInstruction"] = json!({"parts": [{"text": system}]});
            }
            (format!("{base}/models/{}:streamGenerateContent?alt=sse", req.model), headers, body)
        }
        _ => unreachable!(),
    })
}

/// Parses one line of a provider's stream (NDJSON for Ollama, SSE `data:` lines otherwise).
pub fn parse_line(provider: &str, line: &str) -> Option<Piece> {
    let line = line.trim();
    if line.is_empty() || line.starts_with(':') || line.starts_with("event:") {
        return None;
    }
    let data = if provider == "ollama" { line } else { line.strip_prefix("data:")?.trim() };
    if data == "[DONE]" {
        return Some(Piece::Done);
    }
    let v: Value = serde_json::from_str(data).ok()?;
    if let Some(err) = v.get("error") {
        let msg = err.get("message").and_then(Value::as_str).map(str::to_string).unwrap_or_else(|| err.to_string());
        return Some(Piece::Error(msg));
    }
    let text = match provider {
        "ollama" => {
            if v.get("done").and_then(Value::as_bool) == Some(true) {
                return Some(Piece::Done);
            }
            v.pointer("/message/content").and_then(Value::as_str)
        }
        "anthropic" => match v.get("type").and_then(Value::as_str) {
            Some("message_stop") => return Some(Piece::Done),
            Some("content_block_delta") => v.pointer("/delta/text").and_then(Value::as_str),
            _ => None,
        },
        "gemini" => v.pointer("/candidates/0/content/parts/0/text").and_then(Value::as_str),
        _ => v.pointer("/choices/0/delta/content").and_then(Value::as_str),
    }?;
    (!text.is_empty()).then(|| Piece::Text(text.to_string()))
}

/// Streams a chat answer. `on_text` gets each piece; `cancel` stops it early.
pub async fn chat(req: ChatRequest, cancel: Arc<AtomicBool>, on_text: impl Fn(String)) -> AppResult<()> {
    let api_key = if req.provider == "ollama" { None } else { key(&req.provider) };
    let (url, headers, body) = build(&req, api_key.as_deref())?;
    let client = reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .build()
        .map_err(|e| AppError::Launch(e.to_string()))?;
    let mut rb = client.post(&url).json(&body);
    for (k, v) in &headers {
        rb = rb.header(k, v);
    }
    let resp = rb.send().await.map_err(|e| {
        if e.is_connect() && req.provider == "ollama" {
            AppError::NotFound("Ollama is not running (http://127.0.0.1:11434)".into())
        } else {
            AppError::Launch(format!("could not reach the AI server: {e}"))
        }
    })?;
    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        let msg = serde_json::from_str::<Value>(&text)
            .ok()
            .and_then(|v| v.pointer("/error/message").or_else(|| v.get("error")).map(|m| m.as_str().map(str::to_string).unwrap_or_else(|| m.to_string())))
            .unwrap_or_else(|| text.chars().take(300).collect());
        return Err(AppError::Launch(format!("HTTP {status}: {msg}")));
    }
    let mut stream = resp.bytes_stream();
    let mut buf = String::new();
    while let Some(chunk) = stream.next().await {
        if cancel.load(Ordering::Relaxed) {
            return Ok(());
        }
        let chunk = chunk.map_err(|e| AppError::Launch(e.to_string()))?;
        buf.push_str(&String::from_utf8_lossy(&chunk));
        while let Some(nl) = buf.find('\n') {
            let line: String = buf.drain(..=nl).collect();
            match parse_line(&req.provider, &line) {
                Some(Piece::Text(t)) => on_text(t),
                Some(Piece::Done) => return Ok(()),
                Some(Piece::Error(e)) => return Err(AppError::Launch(e)),
                None => {}
            }
        }
    }
    if let Some(Piece::Text(t)) = parse_line(&req.provider, &buf) {
        on_text(t);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn req(provider: &str) -> ChatRequest {
        ChatRequest {
            provider: provider.into(),
            model: "m-1".into(),
            base_url: None,
            messages: vec![
                Message { role: "system".into(), content: "be brief".into() },
                Message { role: "user".into(), content: "hi".into() },
            ],
            temperature: None,
        }
    }

    #[test]
    fn requests_are_built_per_provider() {
        let (u, _, b) = build(&req("ollama"), None).unwrap();
        assert_eq!(u, "http://127.0.0.1:11434/api/chat");
        assert_eq!(b["stream"], true);
        let (u, h, b) = build(&req("anthropic"), Some("k")).unwrap();
        assert!(u.ends_with("/v1/messages"));
        assert!(h.contains(&("x-api-key".into(), "k".into())));
        assert_eq!(b["system"], "be brief");
        assert_eq!(b["messages"].as_array().unwrap().len(), 1);
        let (u, _, b) = build(&req("gemini"), Some("k")).unwrap();
        assert!(u.contains("models/m-1:streamGenerateContent"));
        assert_eq!(b["systemInstruction"]["parts"][0]["text"], "be brief");
        assert_eq!(build(&req("openai"), None).unwrap_err().code(), "notFound");
        let mut r = req("compatible");
        r.base_url = Some("http://127.0.0.1:8080/v1/".into());
        assert_eq!(build(&r, None).unwrap().0, "http://127.0.0.1:8080/v1/chat/completions");
        r.base_url = Some("file:///etc".into());
        assert!(build(&r, None).is_err());
        let mut r = req("ollama");
        r.model = "bad model;".into();
        assert!(build(&r, None).is_err());
        assert!(build(&req("evil"), None).is_err());
    }

    #[test]
    fn stream_lines_are_parsed() {
        assert_eq!(parse_line("ollama", r#"{"message":{"content":"Hel"},"done":false}"#), Some(Piece::Text("Hel".into())));
        assert_eq!(parse_line("ollama", r#"{"done":true}"#), Some(Piece::Done));
        assert_eq!(parse_line("openai", r#"data: {"choices":[{"delta":{"content":"lo"}}]}"#), Some(Piece::Text("lo".into())));
        assert_eq!(parse_line("openai", "data: [DONE]"), Some(Piece::Done));
        assert_eq!(parse_line("anthropic", r#"data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"x"}}"#), Some(Piece::Text("x".into())));
        assert_eq!(parse_line("anthropic", "event: ping"), None);
        assert_eq!(parse_line("gemini", r#"data: {"candidates":[{"content":{"parts":[{"text":"g"}]}}]}"#), Some(Piece::Text("g".into())));
        assert_eq!(parse_line("openai", r#"data: {"error":{"message":"bad key"}}"#), Some(Piece::Error("bad key".into())));
    }

    #[tokio::test]
    async fn chat_streams_from_a_local_server() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            let (mut s, _) = listener.accept().await.unwrap();
            let mut b = [0u8; 4096];
            let _ = s.read(&mut b).await;
            let body = "{\"message\":{\"content\":\"Sal\"},\"done\":false}\n{\"message\":{\"content\":\"am\"},\"done\":false}\n{\"done\":true}\n";
            let resp = format!("HTTP/1.1 200 OK\r\ncontent-type: application/x-ndjson\r\ncontent-length: {}\r\n\r\n{body}", body.len());
            s.write_all(resp.as_bytes()).await.unwrap();
        });
        let mut r = req("ollama");
        r.base_url = Some(format!("http://127.0.0.1:{port}"));
        let out = std::sync::Mutex::new(String::new());
        chat(r, Arc::new(AtomicBool::new(false)), |t| out.lock().unwrap().push_str(&t)).await.unwrap();
        assert_eq!(out.into_inner().unwrap(), "Salam");
    }
}
