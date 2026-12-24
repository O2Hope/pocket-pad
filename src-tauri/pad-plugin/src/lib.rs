use tauri::{
    plugin::{PluginHandle, TauriPlugin},
    Manager, Runtime,
};
#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_pad);

struct Pad<R: Runtime>(PluginHandle<R>);

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    tauri::plugin::Builder::new("pad")
        .setup(|app, api| {
            #[cfg(target_os = "ios")]
            let handle = api.register_ios_plugin(init_plugin_pad)?;
            #[cfg(target_os = "android")]
            let handle = api.register_android_plugin("app.pocketpad.input", "PadPlugin")?;
            app.manage(Pad(handle));
            Ok(())
        })
        .build()
}
pub async fn dim<R: Runtime>(app: &tauri::AppHandle<R>, enabled: bool) -> Result<(), String> {
    let pad = app.state::<Pad<R>>();
    pad.0
        .run_mobile_plugin_async::<serde_json::Value>("dim", serde_json::json!({"enabled":enabled}))
        .await
        .map(|_| ())
        .map_err(|e| e.to_string())
}
