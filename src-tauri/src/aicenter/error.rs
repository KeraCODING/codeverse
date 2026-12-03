//! Error type for the AI Control Center. Serialized to the frontend as `{ code, message }`
//! so the UI can localize by `code` and still show the technical detail.
use serde::Serialize;

#[derive(Debug)]
pub enum AppError {
    Conflict(String),
    Launch(String),
    NotFound(String),
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AppError::Conflict(m) => write!(f, "conflict: {m}"),
            AppError::Launch(m) => write!(f, "launch failed: {m}"),
            AppError::NotFound(m) => write!(f, "not found: {m}"),
        }
    }
}

impl std::error::Error for AppError {}

impl AppError {
    pub fn code(&self) -> &'static str {
        match self {
            AppError::Conflict(_) => "conflict",
            AppError::Launch(_) => "launch",
            AppError::NotFound(_) => "notFound",
        }
    }
}

impl Serialize for AppError {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeStruct;
        let mut st = s.serialize_struct("AppError", 2)?;
        st.serialize_field("code", self.code())?;
        st.serialize_field("message", &self.to_string())?;
        st.end()
    }
}

pub type AppResult<T> = Result<T, AppError>;
