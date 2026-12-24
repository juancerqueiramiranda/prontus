use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

/// Abre o Prontus em cima de qualquer programa, já no chamado novo.
const ATALHO: &str = "CmdOrCtrl+Alt+P";

fn mostrar(app: &AppHandle) {
    if let Some(janela) = app.get_webview_window("principal") {
        let _ = janela.show();
        let _ = janela.unminimize();
        let _ = janela.set_focus();
    }
}

/// As telas escutam este aviso (web/src/App.tsx). Antes do login ninguém escuta, então só a janela aparece.
fn chamado_novo(app: &AppHandle) {
    mostrar(app);
    if let Some(janela) = app.get_webview_window("principal") {
        let _ = janela.eval("dispatchEvent(new Event('prontus:novo'))");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Abrir de novo traz a janela que já existe, em vez de criar outra.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| mostrar(app)))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _, evento| {
                    if evento.state() == ShortcutState::Pressed {
                        chamado_novo(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            // Se outro programa já usa o atalho, o Prontus abre normalmente sem ele.
            if let Err(erro) = app.global_shortcut().register(ATALHO) {
                eprintln!("Atalho {ATALHO} indisponível: {erro}");
            }

            let abrir = MenuItem::with_id(app, "abrir", "Abrir o Prontus", true, None::<&str>)?;
            let novo = MenuItem::with_id(app, "novo", "Novo chamado", true, Some(ATALHO))?;
            let sair = MenuItem::with_id(app, "sair", "Sair", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&abrir, &novo, &PredefinedMenuItem::separator(app)?, &sair])?;

            let mut bandeja = TrayIconBuilder::with_id("prontus")
                .tooltip("Prontus")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, item| match item.id().as_ref() {
                    "abrir" => mostrar(app),
                    "novo" => chamado_novo(app),
                    "sair" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|bandeja, evento| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = evento {
                        mostrar(bandeja.app_handle());
                    }
                });
            if let Some(icone) = app.default_window_icon() {
                bandeja = bandeja.icon(icone.clone());
            }
            bandeja.build(app)?;
            Ok(())
        })
        // Fechar no X guarda o programa perto do relógio. Para encerrar de vez, use Sair no menu de lá.
        .on_window_event(|janela, evento| {
            if let WindowEvent::CloseRequested { api, .. } = evento {
                api.prevent_close();
                let _ = janela.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("não foi possível abrir o Prontus");
}
