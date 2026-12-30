pub mod bag;
pub mod catalog;
pub mod commands;
pub mod models;

use commands::{
    AppState, add_configured_to_bag, add_item_to_bag, checkout_bag, get_accessories, get_bag,
    get_catalog, post_quote, remove_bag_item, update_bag_item,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            get_catalog,
            post_quote,
            get_accessories,
            get_bag,
            add_configured_to_bag,
            add_item_to_bag,
            update_bag_item,
            remove_bag_item,
            checkout_bag,
        ]);

    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    builder
        .run(tauri::generate_context!())
        .expect("error while running Aura Studio Store");
}
