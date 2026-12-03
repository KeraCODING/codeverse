// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! WSL detection: list distributions, then probe each for known CLI tools.
use super::known::all_binaries;
#[cfg(windows)]
use super::model::DetectorOutput;

/// `wsl.exe -l -q` prints UTF-16LE on most Windows builds, UTF-8 on newer ones.
pub fn parse_distro_list(bytes: &[u8]) -> Vec<String> {
    let text = if bytes.len() >= 2 && bytes.iter().skip(1).step_by(2).take(8).all(|b| *b == 0) {
        let units: Vec<u16> = bytes
            .chunks_exact(2)
            .map(|c| u16::from_le_bytes([c[0], c[1]]))
            .collect();
        String::from_utf16_lossy(&units)
    } else {
        String::from_utf8_lossy(bytes).into_owned()
    };
    text.lines()
        .map(|l| {
            l.trim_matches(|c: char| c.is_whitespace() || c == '\u{feff}' || c == '\0')
                .to_string()
        })
        .filter(|l| !l.is_empty() && !l.starts_with("docker-desktop"))
        .collect()
}

/// Shell snippet run inside a distro: prints `bin<TAB>path<TAB>version` per tool found.
pub fn probe_script() -> String {
    let bins: Vec<&str> = all_binaries().map(|(b, _)| b).collect();
    format!(
        "for b in {}; do p=$(command -v \"$b\" 2>/dev/null) || continue; v=$(timeout 8 \"$p\" --version 2>&1 | head -n 3 | tr '\\n' ' '); printf '%s\\t%s\\t%s\\n' \"$b\" \"$p\" \"$v\"; done",
        bins.join(" ")
    )
}

pub fn parse_probe_output(out: &str) -> Vec<(String, String, String)> {
    out.lines()
        .filter_map(|l| {
            let mut it = l.splitn(3, '\t');
            let (b, p) = (it.next()?.trim(), it.next()?.trim());
            (!b.is_empty() && p.starts_with('/')).then(|| {
                (
                    b.to_string(),
                    p.to_string(),
                    it.next().unwrap_or("").trim().to_string(),
                )
            })
        })
        .collect()
}

#[cfg(windows)]
pub async fn detect() -> DetectorOutput {
    use super::exec::{parse_version, run_capture};
    use super::model::Candidate;
    use std::time::Duration;

    let mut out = DetectorOutput::default();
    let wsl = std::env::var_os("SystemRoot")
        .map(|r| std::path::PathBuf::from(r).join("System32").join("wsl.exe"))
        .filter(|p| p.is_file());
    let Some(wsl) = wsl else {
        out.log.push("wsl: not installed".into());
        return out;
    };
    let list = match run_capture(&wsl, &["-l", "-q"], Duration::from_secs(20)).await {
        Ok(c) if c.success => parse_distro_list(&c.stdout),
        Ok(_) => {
            out.log.push("wsl: no distributions".into());
            return out;
        }
        Err(e) => {
            out.errors.push(format!("wsl: {e}"));
            return out;
        }
    };
    out.log.push(format!("wsl: distributions {:?}", list));
    let script = probe_script();
    for distro in list.into_iter().take(8) {
        match run_capture(
            &wsl,
            &["-d", &distro, "--exec", "bash", "-lic", &script],
            Duration::from_secs(90),
        )
        .await
        {
            Ok(c) => {
                for (bin, path, ver) in parse_probe_output(&String::from_utf8_lossy(&c.stdout)) {
                    if let Some((_, app)) = all_binaries().find(|(b, _)| *b == bin) {
                        let mut cand = Candidate::new(app, "wsl", path, "wsl", false);
                        cand.wsl_distro = Some(distro.clone());
                        cand.version = parse_version(&ver);
                        out.candidates.push(cand);
                    }
                }
                out.scopes.add("wsl", Some(&distro));
            }
            Err(e) => out.errors.push(format!("wsl {distro}: {e}")),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn utf16_and_utf8_lists() {
        let utf16: Vec<u8> = "Ubuntu\r\nkali-linux\r\ndocker-desktop\r\n"
            .encode_utf16()
            .flat_map(|u| u.to_le_bytes())
            .collect();
        assert_eq!(parse_distro_list(&utf16), vec!["Ubuntu", "kali-linux"]);
        assert_eq!(parse_distro_list(b"Debian\n\n"), vec!["Debian"]);
    }

    #[test]
    fn probe_output() {
        let o = "claude\t/home/u/.local/bin/claude\t2.0.1 (Claude Code)\nbogus line\ncodex\trelative\t\n";
        let v = parse_probe_output(o);
        assert_eq!(
            v,
            vec![(
                "claude".into(),
                "/home/u/.local/bin/claude".into(),
                "2.0.1 (Claude Code)".into()
            )]
        );
        assert!(probe_script().contains(" claude "));
    }
}
