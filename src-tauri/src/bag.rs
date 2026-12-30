use crate::models::{BagItem, BagResponse, CheckoutResponse};

const MAX_ITEM_QUANTITY: u32 = 99;

/// 内存购物袋状态管理（带数量上限与饱和运算防护）
#[derive(Debug, Default)]
pub struct BagStore {
    next_id: u64,
    order_seq: u64,
    items: Vec<BagItem>,
}

impl BagStore {
    pub fn snapshot(&self) -> BagResponse {
        let total_quantity = self
            .items
            .iter()
            .fold(0u32, |acc, item| acc.saturating_add(item.quantity));
        let subtotal = self.items.iter().fold(0u32, |acc, item| {
            acc.saturating_add(item.unit_price.saturating_mul(item.quantity))
        });

        BagResponse {
            items: self.items.clone(),
            total_quantity,
            subtotal,
        }
    }

    pub fn add_or_increment(
        &mut self,
        sku: String,
        name: String,
        subtitle: String,
        unit_price: u32,
        image: String,
    ) -> Result<BagResponse, String> {
        if let Some(existing) = self.items.iter_mut().find(|item| item.sku == sku) {
            if existing.quantity >= MAX_ITEM_QUANTITY {
                return Err(format!("单件商品数量上限为 {MAX_ITEM_QUANTITY}"));
            }
            existing.quantity += 1;
        } else {
            self.next_id += 1;
            self.items.push(BagItem {
                id: self.next_id,
                sku,
                name,
                subtitle,
                unit_price,
                quantity: 1,
                image,
            });
        }
        Ok(self.snapshot())
    }

    pub fn update_quantity(&mut self, id: u64, quantity: u32) -> Result<BagResponse, String> {
        if quantity > MAX_ITEM_QUANTITY {
            return Err(format!("单件商品数量上限为 {MAX_ITEM_QUANTITY}"));
        }

        let pos = self
            .items
            .iter()
            .position(|item| item.id == id)
            .ok_or_else(|| format!("购物袋中未找到条目 #{id}"))?;

        if quantity == 0 {
            self.items.remove(pos);
        } else {
            self.items[pos].quantity = quantity;
        }

        Ok(self.snapshot())
    }

    pub fn remove(&mut self, id: u64) -> Result<BagResponse, String> {
        let before = self.items.len();
        self.items.retain(|item| item.id != id);
        if self.items.len() == before {
            return Err(format!("购物袋中未找到条目 #{id}"));
        }
        Ok(self.snapshot())
    }

    pub fn checkout(&mut self) -> Result<CheckoutResponse, String> {
        if self.items.is_empty() {
            return Err("购物袋为空，无法提交订单".to_string());
        }

        let summary = self.snapshot();
        self.order_seq += 1;
        self.items.clear();

        Ok(CheckoutResponse {
            order_id: format!("AURA-2026-{:04}", self.order_seq),
            items_count: summary.total_quantity,
            total_paid: summary.subtotal,
            message: "订单已确认（本地模拟结算），感谢选购 Aura Studio。".to_string(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bag_lifecycle_and_limits_work() {
        let mut store = BagStore::default();
        let bag = store
            .add_or_increment(
                "acc-dock".into(),
                "Thunderbolt 5 Studio Dock".into(),
                "Connectivity".into(),
                1899,
                "/images/acc-dock.svg".into(),
            )
            .expect("first add should succeed");
        assert_eq!(bag.total_quantity, 1);
        assert_eq!(bag.subtotal, 1899);

        let id = bag.items[0].id;
        let updated = store
            .update_quantity(id, 3)
            .expect("update to 3 should succeed");
        assert_eq!(updated.total_quantity, 3);
        assert_eq!(updated.subtotal, 1899 * 3);

        assert!(store.update_quantity(id, 100).is_err());

        let receipt = store.checkout().expect("checkout should succeed");
        assert_eq!(receipt.order_id, "AURA-2026-0001");
        assert_eq!(receipt.items_count, 3);
        assert_eq!(store.snapshot().total_quantity, 0);
        assert!(store.checkout().is_err());
    }
}
