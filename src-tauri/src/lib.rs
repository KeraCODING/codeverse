mod ai_commands;
mod aicenter;
mod studio;
mod studio_commands;
mod portable;

use tauri_plugin_sql::{Migration, MigrationKind};

/// Ordered, append-only list of user.db migrations. Never edit a shipped migration;
/// add a new one instead so existing user data is upgraded in place.
fn user_db_migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "init settings and activity",
            sql: include_str!("../migrations/0001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "lesson progress",
            sql: include_str!("../migrations/0002_progress.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "search history and favorites",
            sql: include_str!("../migrations/0003_search.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "personal data collections",
            sql: include_str!("../migrations/0004_items.sql"),
            kind: MigrationKind::Up,
        },
    ]
}

#[cfg(desktop)]
mod desktop {
    //! System tray, global shortcut (Ctrl+Shift+G shows/hides GhostCoder) and the Mini HUD.
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
    use tauri::{App, AppHandle, Manager};
    use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

    pub fn show_main(app: &AppHandle) {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.unminimize();
            let _ = w.show();
            let _ = w.set_focus();
        }
    }

    fn toggle_main(app: &AppHandle) {
        if let Some(w) = app.get_webview_window("main") {
            if w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) {
                let _ = w.minimize();
            } else {
                show_main(app);
            }
        }
    }

    pub fn setup(app: &mut App) -> tauri::Result<()> {
        let show = MenuItem::with_id(app, "show", "GhostCoder", true, None::<&str>)?;
        let hud = MenuItem::with_id(app, "hud", "Mini HUD", true, None::<&str>)?;
        let quit = MenuItem::with_id(app, "quit", "Quit / Çıxış", true, None::<&str>)?;
        let menu = Menu::with_items(app, &[&show, &hud, &quit])?;
        let mut tray = TrayIconBuilder::with_id("ghostcoder").tooltip("GhostCoder").menu(&menu).show_menu_on_left_click(false);
        if let Some(icon) = app.default_window_icon() {
            tray = tray.icon(icon.clone());
        }
        tray.on_menu_event(|app, e| match e.id.as_ref() {
            "show" => show_main(app),
            "hud" => {
                let _ = crate::studio_commands::hud_toggle(app.clone());
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, ev| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                show_main(tray.app_handle());
            }
        })
        .build(app)?;

        app.handle().plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, ev| {
                    if ev.state == ShortcutState::Pressed {
                        toggle_main(app);
                    }
                })
                .build(),
        )?;
        // If another program already owns the shortcut, GhostCoder simply goes without it.
        let _ = app.global_shortcut().register("ctrl+shift+g");
        Ok(())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    portable::prepare();
    let db_url = portable::db_url();
    let mut sql = tauri_plugin_sql::Builder::default().add_migrations("sqlite:user.db", user_db_migrations());
    if db_url != "sqlite:user.db" {
        sql = sql.add_migrations(&db_url, user_db_migrations());
    }
    let builder = tauri::Builder::default();
    // Remembers size and position of the main window and the Mini HUD (desktop only).
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_window_state::Builder::default().build());
    builder
        // API Studio: HTTP and WebSocket requests the learner sends explicitly (see capabilities).
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_websocket::init())
        // Developer Tools: native folder / solution picker (the user chooses; the backend validates).
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(sql.build())
        // AI Control Center: detection of AI tools, launch by scan id, CPU/RAM snapshot.
        .manage(aicenter::AiState::default())
        .manage(studio::StudioState::default())
        .setup(|app| {
            #[cfg(desktop)]
            desktop::setup(app)?;
            #[cfg(target_os = "android")]
            {
                use tauri::Manager;
                if let Ok(d) = app.path().app_data_dir() {
                    studio::ai::set_key_dir(d.join("keys"));
                }
            }
            let _ = app;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ai_commands::ai_scan,
            ai_commands::ai_launch,
            ai_commands::ai_system,
            ai_commands::devtools_detect,
            ai_commands::devtools_launch,
            studio_commands::studio_open,
            studio_commands::studio_close,
            studio_commands::fs_list,
            studio_commands::fs_read,
            studio_commands::fs_write,
            studio_commands::fs_create,
            studio_commands::fs_rename,
            studio_commands::fs_trash,
            studio_commands::fs_search,
            studio_commands::fs_reveal,
            studio_commands::open_link,
            studio_commands::scaffold_create,
            studio_commands::term_shells,
            studio_commands::term_open,
            studio_commands::term_write,
            studio_commands::term_resize,
            studio_commands::term_close,
            studio_commands::build_detect,
            studio_commands::build_toolchain,
            studio_commands::build_run,
            studio_commands::build_cancel,
            studio_commands::git_status,
            studio_commands::git_diff,
            studio_commands::git_stage,
            studio_commands::git_commit,
            studio_commands::git_log,
            studio_commands::git_branches,
            studio_commands::git_checkout,
            studio_commands::git_init,
            studio_commands::git_sync,
            studio_commands::ai_key_set,
            studio_commands::ai_key_has,
            studio_commands::ai_key_delete,
            studio_commands::ai_chat,
            studio_commands::ai_chat_cancel,
            studio_commands::hud_toggle,
            studio_commands::backup_write,
            studio_commands::backup_read,
            studio_commands::backup_auto,
            studio_commands::mobile_projects_dir,
            portable::portable_info
        ])
        .build(tauri::generate_context!())
        .expect("error while building GhostCoder")
        .run(|app, event| {
            // Stop terminals and builds when the app quits, so nothing keeps running.
            if let tauri::RunEvent::Exit = event {
                use tauri::Manager;
                let st = app.state::<studio::StudioState>();
                st.terms.close_all();
                for (_, mut child) in st.builds.lock().unwrap_or_else(|e| e.into_inner()).drain() {
                    studio::build::kill_tree(&mut child);
                }
            }
        });
}
