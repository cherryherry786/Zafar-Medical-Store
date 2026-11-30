import type { ShopProduct } from "../types/database";

export interface CartEntry {
  productId: string;
  quantity: number;
}

export interface HydratedCartItem {
  product: ShopProduct;
  quantity: number;
  lineTotal: number;
}

export interface CartTotals {
  itemsCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  hasPrescriptionItem: boolean;
  amountToFreeDelivery: number;
}

export function computeCartTotals(
  items: HydratedCartItem[],
  deliveryFeeSetting: number,
  freeDeliveryThreshold: number
): CartTotals {
  let itemsCount = 0;
  let subtotal = 0;
  let hasPrescriptionItem = false;

  for (const item of items) {
    itemsCount += item.quantity;
    subtotal += item.product.effective_price * item.quantity;
    if (item.product.requires_prescription) {
      hasPrescriptionItem = true;
    }
  }

  const deliveryFee =
    items.length === 0 || subtotal >= freeDeliveryThreshold
      ? 0
      : deliveryFeeSetting;
  const total = subtotal + deliveryFee;
  const amountToFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);

  return {
    itemsCount,
    subtotal,
    deliveryFee,
    total,
    hasPrescriptionItem,
    amountToFreeDelivery,
  };
}

export function clampQuantity(
  requested: number,
  stockQty: number,
  maxQtyPerOrder: number
): number {
  const cap = Math.min(stockQty, maxQtyPerOrder);
  if (cap <= 0) return 0;
  return Math.max(1, Math.min(Math.floor(requested), cap));
}
