import { DEFAULT_STORE_SETTINGS } from "../config/defaults";
import { STORAGE_KEYS } from "../config/constants";
import type {
  Address,
  Banner,
  Category,
  ContactMessage,
  DeliveryZone,
  Order,
  OrderItem,
  OrderStatusHistory,
  Prescription,
  PrescriptionFile,
  Product,
  ProductImage,
  Profile,
  StoreSettings,
} from "../types/database";
import {
  SEED_ADDRESSES,
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_ORDER_HISTORY,
  SEED_ORDER_ITEMS,
  SEED_ORDERS,
  SEED_PRESCRIPTION_FILES,
  SEED_PRESCRIPTIONS,
  SEED_PRODUCT_IMAGES,
  SEED_PRODUCTS,
  SEED_PROFILES,
  SEED_ZONES,
} from "./catalogSeed";

export interface DemoDatabase {
  profiles: Profile[];
  addresses: Address[];
  categories: Category[];
  products: Product[];
  product_images: ProductImage[];
  orders: Order[];
  order_items: OrderItem[];
  order_status_history: OrderStatusHistory[];
  prescriptions: Prescription[];
  prescription_files: PrescriptionFile[];
  store_settings: StoreSettings;
  delivery_zones: DeliveryZone[];
  banners: Banner[];
  contact_messages: ContactMessage[];
  nextOrderSeq: number;
}

function createInitialDb(): DemoDatabase {
  return {
    profiles: structuredClone(SEED_PROFILES),
    addresses: structuredClone(SEED_ADDRESSES),
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    product_images: structuredClone(SEED_PRODUCT_IMAGES),
    orders: structuredClone(SEED_ORDERS),
    order_items: structuredClone(SEED_ORDER_ITEMS),
    order_status_history: structuredClone(SEED_ORDER_HISTORY),
    prescriptions: structuredClone(SEED_PRESCRIPTIONS),
    prescription_files: structuredClone(SEED_PRESCRIPTION_FILES),
    store_settings: structuredClone(DEFAULT_STORE_SETTINGS),
    delivery_zones: structuredClone(SEED_ZONES),
    banners: structuredClone(SEED_BANNERS),
    contact_messages: [],
    nextOrderSeq: 1002,
  };
}

export function getDemoDb(): DemoDatabase {
  if (typeof window === "undefined") return createInitialDb();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DEMO_DB);
    if (!raw) {
      const init = createInitialDb();
      window.localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    return createInitialDb();
  }
}

export function saveDemoDb(db: DemoDatabase): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(db));
}

export function getDemoSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEYS.DEMO_SESSION);
}

export function setDemoSessionUserId(userId: string | null): void {
  if (typeof window === "undefined") return;
  if (userId) {
    window.localStorage.setItem(STORAGE_KEYS.DEMO_SESSION, userId);
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.DEMO_SESSION);
  }
}
