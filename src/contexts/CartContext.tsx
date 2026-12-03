import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { STORAGE_KEYS } from "../config/constants";
import {
  clampQuantity,
  computeCartTotals,
  type CartEntry,
  type CartTotals,
  type HydratedCartItem,
} from "../lib/cartMath";
import { productsService } from "../services/productsService";
import type { ShopProduct } from "../types/database";
import { useSettings } from "./SettingsContext";
import { useToast } from "./ToastContext";

interface CartContextValue {
  entries: CartEntry[];
  items: HydratedCartItem[];
  totals: CartTotals;
  loading: boolean;
  addItem: (product: ShopProduct, quantity?: number) => boolean;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  reorderItems: (items: { productId: string | null; name: string; quantity: number }[]) => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadStoredCart(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.CART);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is CartEntry =>
        x &&
        typeof x.productId === "string" &&
        typeof x.quantity === "number" &&
        x.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<CartEntry[]>(loadStoredCart);
  const [productsMap, setProductsMap] = useState<Record<string, ShopProduct>>({});
  const [loading, setLoading] = useState(false);
  const { settings } = useSettings();
  const { showToast } = useToast();

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(entries));
    }
  }, [entries]);

  useEffect(() => {
    const ids = entries.map((e) => e.productId);
    if (ids.length === 0) {
      setProductsMap({});
      return;
    }
    let active = true;
    setLoading(true);
    productsService
      .getProductsByIds(ids)
      .then((prods) => {
        if (!active) return;
        const map: Record<string, ShopProduct> = {};
        for (const p of prods) map[p.id] = p;
        setProductsMap(map);

        // Flag and remove out-of-stock or discontinued items cleanly
        const removedNames: string[] = [];
        setEntries((prev) => {
          const next: CartEntry[] = [];
          for (const entry of prev) {
            const p = map[entry.productId];
            if (!p || p.stock_qty <= 0) {
              if (p) removedNames.push(p.name);
              continue;
            }
            next.push({
              productId: entry.productId,
              quantity: clampQuantity(entry.quantity, p.stock_qty, p.max_qty_per_order),
            });
          }
          if (removedNames.length > 0) {
            showToast(
              `Removed unavailable item(s): ${removedNames.join(", ")}`,
              "info"
            );
          }
          return next.length === prev.length &&
            next.every((n, i) => n.quantity === prev[i].quantity)
            ? prev
            : next;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entries.map((e) => e.productId).join(","), showToast]);

  const items: HydratedCartItem[] = useMemo(() => {
    const result: HydratedCartItem[] = [];
    for (const entry of entries) {
      const p = productsMap[entry.productId];
      if (!p) continue;
      result.push({
        product: p,
        quantity: entry.quantity,
        lineTotal: p.effective_price * entry.quantity,
      });
    }
    return result;
  }, [entries, productsMap]);

  const totals = useMemo(
    () =>
      computeCartTotals(
        items,
        settings.delivery_fee,
        settings.free_delivery_threshold
      ),
    [items, settings.delivery_fee, settings.free_delivery_threshold]
  );

  const addItem = useCallback(
    (product: ShopProduct, quantity = 1): boolean => {
      if (product.stock_qty <= 0) {
        showToast(`${product.name} is currently out of stock.`, "error");
        return false;
      }

      const requestedQuantity = Math.max(1, Math.floor(quantity));
      const existing = entries.find((entry) => entry.productId === product.id);
      const currentQty = existing?.quantity ?? 0;
      const cap = Math.min(product.stock_qty, product.max_qty_per_order);

      if (currentQty >= cap) {
        showToast(`Maximum quantity (${cap}) reached for ${product.name}.`, "info");
        return false;
      }

      const nextQty = clampQuantity(
        currentQty + requestedQuantity,
        product.stock_qty,
        product.max_qty_per_order
      );
      if (nextQty <= currentQty) {
        showToast(`Maximum quantity (${cap}) reached for ${product.name}.`, "info");
        return false;
      }

      // Hydrate immediately so the cart displays the item without waiting for a fetch.
      setProductsMap((prev) => ({ ...prev, [product.id]: product }));
      setEntries(
        existing
          ? entries.map((entry) =>
              entry.productId === product.id
                ? { ...entry, quantity: nextQty }
                : entry
            )
          : [...entries, { productId: product.id, quantity: nextQty }]
      );
      showToast(`Added ${product.name} to cart.`, "success");
      return true;
    },
    [entries, showToast]
  );
  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      const p = productsMap[productId];
      if (quantity <= 0) {
        setEntries((prev) => prev.filter((e) => e.productId !== productId));
        return;
      }
      setEntries((prev) =>
        prev.map((e) => {
          if (e.productId !== productId) return e;
          const clamped = p
            ? clampQuantity(quantity, p.stock_qty, p.max_qty_per_order)
            : quantity;
          return { ...e, quantity: clamped };
        })
      );
    },
    [productsMap]
  );

  const removeItem = useCallback((productId: string) => {
    setEntries((prev) => prev.filter((e) => e.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setEntries([]);
  }, []);

  const reorderItems = useCallback(
    async (
      orderItems: { productId: string | null; name: string; quantity: number }[]
    ) => {
      const validIds = orderItems
        .map((i) => i.productId)
        .filter((id): id is string => Boolean(id));
      const prods = await productsService.getProductsByIds(validIds);
      const map = new Map(prods.map((p) => [p.id, p]));
      const unavailable: string[] = [];
      let addedCount = 0;

      const toAdd: { prod: ShopProduct; qty: number }[] = [];
      for (const item of orderItems) {
        const prod = item.productId ? map.get(item.productId) : undefined;
        if (!prod || prod.stock_qty <= 0) {
          unavailable.push(item.name);
          continue;
        }
        toAdd.push({
          prod,
          qty: clampQuantity(item.quantity, prod.stock_qty, prod.max_qty_per_order),
        });
        addedCount++;
      }

      if (toAdd.length > 0) {
        setProductsMap((prev) => {
          const copy = { ...prev };
          for (const { prod } of toAdd) copy[prod.id] = prod;
          return copy;
        });
        setEntries((prev) => {
          const next = [...prev];
          for (const { prod, qty } of toAdd) {
            const existing = next.find((e) => e.productId === prod.id);
            if (existing) {
              existing.quantity = clampQuantity(
                existing.quantity + qty,
                prod.stock_qty,
                prod.max_qty_per_order
              );
            } else {
              next.push({ productId: prod.id, quantity: qty });
            }
          }
          return next;
        });
      }

      if (unavailable.length > 0) {
        showToast(
          `Unavailable item(s) skipped: ${unavailable.join(", ")}`,
          "info"
        );
      } else if (addedCount > 0) {
        showToast("Items added to your cart.", "success");
      }
    },
    [showToast]
  );

  return (
    <CartContext.Provider
      value={{
        entries,
        items,
        totals,
        loading,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        reorderItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
