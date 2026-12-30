use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConfigOption {
    pub id: String,
    pub label: String,
    pub detail: String,
    pub price_delta: u32,
    pub swatch: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FlagshipProduct {
    pub id: String,
    pub name: String,
    pub tagline: String,
    pub base_price: u32,
    pub image: String,
    pub finishes: Vec<ConfigOption>,
    pub chips: Vec<ConfigOption>,
    pub storages: Vec<ConfigOption>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeaturedProduct {
    pub id: String,
    pub name: String,
    pub tagline: String,
    pub price: u32,
    pub image: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Accessory {
    pub id: String,
    pub name: String,
    pub category: String,
    pub tagline: String,
    pub price: u32,
    pub image: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogResponse {
    pub flagship: FlagshipProduct,
    pub featured_dark: FeaturedProduct,
    pub accessories: Vec<Accessory>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConfigSelection {
    pub finish_id: String,
    pub chip_id: String,
    pub storage_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct QuoteResponse {
    pub sku: String,
    pub title: String,
    pub summary: String,
    pub base_price: u32,
    pub options_delta: u32,
    pub total_price: u32,
    pub monthly_estimate: u32,
    pub image: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BagItem {
    pub id: u64,
    pub sku: String,
    pub name: String,
    pub subtitle: String,
    pub unit_price: u32,
    pub quantity: u32,
    pub image: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BagResponse {
    pub items: Vec<BagItem>,
    pub total_quantity: u32,
    pub subtotal: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CheckoutResponse {
    pub order_id: String,
    pub items_count: u32,
    pub total_paid: u32,
    pub message: String,
}
