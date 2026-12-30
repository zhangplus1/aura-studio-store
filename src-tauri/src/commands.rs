use crate::bag::BagStore;
use crate::catalog::{calculate_quote, default_catalog, find_purchasable_item, search_accessories};
use crate::models::{
    Accessory, BagResponse, CatalogResponse, CheckoutResponse, ConfigSelection, QuoteResponse,
};
use std::sync::{Arc, RwLock};
use tauri::State;

/// Tauri 托管的共享应用状态
pub struct AppState {
    catalog: Arc<CatalogResponse>,
    bag: RwLock<BagStore>,
}

impl Default for AppState {
    fn default() -> Self {
        Self::new()
    }
}

impl AppState {
    pub fn new() -> Self {
        Self {
            catalog: Arc::new(default_catalog()),
            bag: RwLock::new(BagStore::default()),
        }
    }
}

#[tauri::command]
pub fn get_catalog(state: State<'_, AppState>) -> CatalogResponse {
    (*state.catalog).clone()
}

#[tauri::command]
pub fn post_quote(
    state: State<'_, AppState>,
    selection: ConfigSelection,
) -> Result<QuoteResponse, String> {
    calculate_quote(&state.catalog, &selection)
}

#[tauri::command]
pub fn get_accessories(
    state: State<'_, AppState>,
    query: Option<String>,
    category: Option<String>,
) -> Vec<Accessory> {
    search_accessories(&state.catalog, query.as_deref(), category.as_deref())
}

#[tauri::command]
pub fn get_bag(state: State<'_, AppState>) -> Result<BagResponse, String> {
    let guard = state
        .bag
        .read()
        .map_err(|_| "内部状态锁异常，请重试".to_string())?;
    Ok(guard.snapshot())
}

#[tauri::command]
pub fn add_configured_to_bag(
    state: State<'_, AppState>,
    selection: ConfigSelection,
) -> Result<BagResponse, String> {
    let quote = calculate_quote(&state.catalog, &selection)?;
    let mut guard = state
        .bag
        .write()
        .map_err(|_| "内部状态锁异常，请重试".to_string())?;
    guard.add_or_increment(
        quote.sku,
        quote.title,
        quote.summary,
        quote.total_price,
        quote.image,
    )
}

#[tauri::command]
pub fn add_item_to_bag(
    state: State<'_, AppState>,
    product_id: String,
) -> Result<BagResponse, String> {
    let (name, subtitle, price, image) = find_purchasable_item(&state.catalog, &product_id)?;
    let mut guard = state
        .bag
        .write()
        .map_err(|_| "内部状态锁异常，请重试".to_string())?;
    guard.add_or_increment(product_id, name, subtitle, price, image)
}

#[tauri::command]
pub fn update_bag_item(
    state: State<'_, AppState>,
    id: u64,
    quantity: u32,
) -> Result<BagResponse, String> {
    let mut guard = state
        .bag
        .write()
        .map_err(|_| "内部状态锁异常，请重试".to_string())?;
    guard.update_quantity(id, quantity)
}

#[tauri::command]
pub fn remove_bag_item(state: State<'_, AppState>, id: u64) -> Result<BagResponse, String> {
    let mut guard = state
        .bag
        .write()
        .map_err(|_| "内部状态锁异常，请重试".to_string())?;
    guard.remove(id)
}

#[tauri::command]
pub fn checkout_bag(state: State<'_, AppState>) -> Result<CheckoutResponse, String> {
    let mut guard = state
        .bag
        .write()
        .map_err(|_| "内部状态锁异常，请重试".to_string())?;
    guard.checkout()
}
