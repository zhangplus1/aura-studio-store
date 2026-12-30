use crate::models::{
    Accessory, CatalogResponse, ConfigOption, ConfigSelection, FeaturedProduct, FlagshipProduct,
    QuoteResponse,
};

/// 构建默认商品目录（旗舰主机、暗色画廊单品、配件商店）
pub fn default_catalog() -> CatalogResponse {
    CatalogResponse {
        flagship: FlagshipProduct {
            id: "aura-one-pro".to_string(),
            name: "Aura One Pro".to_string(),
            tagline: "Sculpted aluminum. Silent power.".to_string(),
            base_price: 12999,
            image: "/images/aura-one-silver.svg".to_string(),
            finishes: vec![
                ConfigOption {
                    id: "silver".to_string(),
                    label: "Silver Aluminum".to_string(),
                    detail: "Anodized bead-blasted finish".to_string(),
                    price_delta: 0,
                    swatch: Some("#e3e4e6".to_string()),
                },
                ConfigOption {
                    id: "titanium".to_string(),
                    label: "Space Titanium".to_string(),
                    detail: "Micro-brushed PVD coating".to_string(),
                    price_delta: 600,
                    swatch: Some("#7a7b7f".to_string()),
                },
                ConfigOption {
                    id: "obsidian".to_string(),
                    label: "Obsidian Slate".to_string(),
                    detail: "Deep matte anodized alloy".to_string(),
                    price_delta: 600,
                    swatch: Some("#2c2c2e".to_string()),
                },
            ],
            chips: vec![
                ConfigOption {
                    id: "s4-pro".to_string(),
                    label: "S4 Pro · 32GB".to_string(),
                    detail: "12-core CPU · 18-core GPU".to_string(),
                    price_delta: 0,
                    swatch: None,
                },
                ConfigOption {
                    id: "s4-max".to_string(),
                    label: "S4 Max · 64GB".to_string(),
                    detail: "16-core CPU · 32-core GPU".to_string(),
                    price_delta: 3600,
                    swatch: None,
                },
                ConfigOption {
                    id: "s4-ultra".to_string(),
                    label: "S4 Ultra · 128GB".to_string(),
                    detail: "24-core CPU · 60-core GPU".to_string(),
                    price_delta: 8800,
                    swatch: None,
                },
            ],
            storages: vec![
                ConfigOption {
                    id: "512gb".to_string(),
                    label: "512GB SSD".to_string(),
                    detail: "Up to 7.2 GB/s read".to_string(),
                    price_delta: 0,
                    swatch: None,
                },
                ConfigOption {
                    id: "1tb".to_string(),
                    label: "1TB SSD".to_string(),
                    detail: "Up to 7.4 GB/s read".to_string(),
                    price_delta: 1500,
                    swatch: None,
                },
                ConfigOption {
                    id: "2tb".to_string(),
                    label: "2TB SSD".to_string(),
                    detail: "Up to 7.4 GB/s read".to_string(),
                    price_delta: 4500,
                    swatch: None,
                },
            ],
        },
        featured_dark: FeaturedProduct {
            id: "aura-acoustics-s1".to_string(),
            name: "Aura Acoustics S1".to_string(),
            tagline: "Reference studio sound. Nothing in the way.".to_string(),
            price: 3999,
            image: "/images/aura-acoustics-dark.svg".to_string(),
        },
        accessories: vec![
            Accessory {
                id: "acc-keyboard".to_string(),
                name: "Aura Tactile Keyboard".to_string(),
                category: "Input".to_string(),
                tagline: "Machined aluminum frame with low-profile tactile switches.".to_string(),
                price: 1199,
                image: "/images/acc-keyboard.svg".to_string(),
            },
            Accessory {
                id: "acc-dock".to_string(),
                name: "Thunderbolt 5 Studio Dock".to_string(),
                category: "Connectivity".to_string(),
                tagline: "Single-cable 120Gbps bandwidth with 140W host delivery.".to_string(),
                price: 1899,
                image: "/images/acc-dock.svg".to_string(),
            },
            Accessory {
                id: "acc-trackpad".to_string(),
                name: "Aura Glass Trackpad".to_string(),
                category: "Input".to_string(),
                tagline: "Edge-to-edge etched glass surface with silent haptic click.".to_string(),
                price: 899,
                image: "/images/acc-trackpad.svg".to_string(),
            },
            Accessory {
                id: "acc-stand".to_string(),
                name: "Magnetic Aluminum Stand".to_string(),
                category: "Power".to_string(),
                tagline: "Weighted CNC base with precision 25W magnetic alignment.".to_string(),
                price: 699,
                image: "/images/acc-stand.svg".to_string(),
            },
        ],
    }
}

/// 根据选配参数计算实时报价（checked arithmetic 防溢出）
pub fn calculate_quote(
    catalog: &CatalogResponse,
    selection: &ConfigSelection,
) -> Result<QuoteResponse, String> {
    let flagship = &catalog.flagship;

    let finish = flagship
        .finishes
        .iter()
        .find(|opt| opt.id == selection.finish_id)
        .ok_or_else(|| format!("无效的外观选项: {}", selection.finish_id))?;

    let chip = flagship
        .chips
        .iter()
        .find(|opt| opt.id == selection.chip_id)
        .ok_or_else(|| format!("无效的芯片选项: {}", selection.chip_id))?;

    let storage = flagship
        .storages
        .iter()
        .find(|opt| opt.id == selection.storage_id)
        .ok_or_else(|| format!("无效的存储选项: {}", selection.storage_id))?;

    let options_delta = finish
        .price_delta
        .checked_add(chip.price_delta)
        .and_then(|v| v.checked_add(storage.price_delta))
        .ok_or_else(|| "价格计算溢出".to_string())?;

    let total_price = flagship
        .base_price
        .checked_add(options_delta)
        .ok_or_else(|| "总价计算溢出".to_string())?;

    let monthly_estimate = total_price.div_ceil(24);

    Ok(QuoteResponse {
        sku: format!("{}-{}-{}-{}", flagship.id, finish.id, chip.id, storage.id),
        title: flagship.name.clone(),
        summary: format!("{} · {} · {}", finish.label, chip.label, storage.label),
        base_price: flagship.base_price,
        options_delta,
        total_price,
        monthly_estimate,
        image: format!("/images/aura-one-{}.svg", finish.id),
    })
}

/// 按关键词与分类筛选配件
pub fn search_accessories(
    catalog: &CatalogResponse,
    query: Option<&str>,
    category: Option<&str>,
) -> Vec<Accessory> {
    let q = query.unwrap_or("").trim().to_lowercase();
    let cat = category.unwrap_or("").trim().to_lowercase();

    catalog
        .accessories
        .iter()
        .filter(|acc| {
            let matches_cat = cat.is_empty() || cat == "all" || acc.category.to_lowercase() == cat;
            let matches_query = q.is_empty()
                || acc.name.to_lowercase().contains(&q)
                || acc.tagline.to_lowercase().contains(&q)
                || acc.category.to_lowercase().contains(&q);
            matches_cat && matches_query
        })
        .cloned()
        .collect()
}

/// 根据商品 ID 查找非定制单品（暗色主打耳机或配件）
pub fn find_purchasable_item(
    catalog: &CatalogResponse,
    product_id: &str,
) -> Result<(String, String, u32, String), String> {
    if catalog.featured_dark.id == product_id {
        let p = &catalog.featured_dark;
        return Ok((
            p.name.clone(),
            "Over-ear Studio Edition".to_string(),
            p.price,
            p.image.clone(),
        ));
    }

    if let Some(acc) = catalog.accessories.iter().find(|a| a.id == product_id) {
        return Ok((
            acc.name.clone(),
            acc.category.clone(),
            acc.price,
            acc.image.clone(),
        ));
    }

    Err(format!("未找到商品: {product_id}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calculates_base_and_upgraded_quotes() {
        let catalog = default_catalog();
        let base = calculate_quote(
            &catalog,
            &ConfigSelection {
                finish_id: "silver".into(),
                chip_id: "s4-pro".into(),
                storage_id: "512gb".into(),
            },
        )
        .expect("base selection should succeed");
        assert_eq!(base.total_price, 12999);
        assert_eq!(base.options_delta, 0);

        let upgraded = calculate_quote(
            &catalog,
            &ConfigSelection {
                finish_id: "titanium".into(),
                chip_id: "s4-max".into(),
                storage_id: "1tb".into(),
            },
        )
        .expect("upgraded selection should succeed");
        assert_eq!(upgraded.options_delta, 600 + 3600 + 1500);
        assert_eq!(upgraded.total_price, 12999 + 5700);
        assert_eq!(upgraded.image, "/images/aura-one-titanium.svg");
    }

    #[test]
    fn rejects_invalid_config_option() {
        let catalog = default_catalog();
        let err = calculate_quote(
            &catalog,
            &ConfigSelection {
                finish_id: "gold".into(),
                chip_id: "s4-pro".into(),
                storage_id: "512gb".into(),
            },
        )
        .expect_err("unknown finish should fail");
        assert!(err.contains("无效的外观选项"));
    }

    #[test]
    fn searches_accessories_by_keyword_and_category() {
        let catalog = default_catalog();
        let by_keyword = search_accessories(&catalog, Some("thunderbolt"), None);
        assert_eq!(by_keyword.len(), 1);
        assert_eq!(by_keyword[0].id, "acc-dock");

        let by_category = search_accessories(&catalog, None, Some("Input"));
        assert_eq!(by_category.len(), 2);
    }
}
