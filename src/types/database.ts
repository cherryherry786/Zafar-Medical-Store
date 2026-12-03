export type UserRole = "customer" | "admin";
export type PreferredLanguage = "en" | "ur";
export type PaymentMethod = "cod" | "jazzcash" | "easypaisa" | "bank_transfer";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";
export type OrderPrescriptionStatus =
  | "not_required"
  | "under_review"
  | "approved"
  | "rejected"
  | "needs_clarification";
export type PrescriptionStatus =
  | "new"
  | "approved"
  | "rejected"
  | "needs_clarification";

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  email: string;
  role: UserRole;
  is_blocked: boolean;
  preferred_language: PreferredLanguage;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line: string;
  city: string;
  area: string;
  notes: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name_en: string;
  name_ur: string | null;
  slug: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface CategoryCount extends Category {
  product_count: number;
}

export interface Product {
  id: string;
  category_id: string;
  sku: string | null;
  name: string;
  slug: string;
  brand: string | null;
  generic_name: string | null;
  description: string | null;
  usage_dosage: string | null;
  warnings: string | null;
  ingredients: string | null;
  pack_size: string | null;
  price: number;
  discount_price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  batch_number: string | null;
  expiry_date: string | null;
  requires_prescription: boolean;
  max_qty_per_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

export interface ShopProduct {
  id: string;
  category_id: string;
  category_name_en: string;
  category_name_ur: string | null;
  category_slug: string;
  sku: string | null;
  name: string;
  slug: string;
  brand: string | null;
  generic_name: string | null;
  description: string | null;
  usage_dosage: string | null;
  warnings: string | null;
  ingredients: string | null;
  pack_size: string | null;
  price: number;
  discount_price: number | null;
  effective_price: number;
  stock_qty: number;
  low_stock_threshold: number;
  batch_number?: string | null;
  expiry_date?: string | null;
  requires_prescription: boolean;
  max_qty_per_order: number;
  primary_image_url: string | null;
  units_30d: number;
  created_at: string;
}

export interface AdminProduct extends Product {
  category_name_en: string;
  primary_image_url: string | null;
  is_low_stock: boolean;
  is_near_expiry: boolean;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  phone: string;
  address_line: string;
  city: string | null;
  area: string | null;
  delivery_notes: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  total: number;
  requires_prescription: boolean;
  prescription_status: OrderPrescriptionStatus;
  internal_notes: string | null;
  cancelled_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  requires_prescription: boolean;
}

export interface OrderStatusHistory {
  id: number;
  order_id: string;
  status: string;
  note: string | null;
  changed_by: string | null;
  created_at: string;
}

export interface Prescription {
  id: string;
  user_id: string;
  order_id: string | null;
  order_number?: string | null;
  customer_name: string;
  phone: string;
  address_line: string | null;
  notes: string | null;
  status: PrescriptionStatus;
  pharmacist_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface PrescriptionFile {
  id: string;
  prescription_id: string;
  file_path: string;
  file_name: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  signed_url?: string;
}

export interface PublicStoreSettings {
  store_name: string;
  tagline: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  opening_hours: string;
  delivery_estimate: string;
  delivery_fee: number;
  free_delivery_threshold: number;
  cod_enabled: boolean;
  jazzcash_enabled: boolean;
  easypaisa_enabled: boolean;
  bank_transfer_enabled: boolean;
  license_note: string | null;
}

export interface StoreSettingKV {\n  key: string;\n  value: string;\n  updated_at: string;\n}\n\nexport interface StoreSettingKV {\n  key: string;\n  value: string;\n  updated_at: string;\n}\n\nexport interface StoreSettings extends PublicStoreSettings {
  id: number;
  jazzcash_number: string | null;
  easypaisa_number: string | null;
  bank_name: string | null;
  bank_account_title: string | null;
  bank_iban: string | null;
  updated_at: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Banner {
  id: string;
  title: string;
  image_url: string | null;
  link_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string | null;
  message: string;
  status: "new" | "read";
  created_at: string;
}

export interface AdminCustomerRow {
  id: string;
  full_name: string;
  phone: string | null;
  email: string;
  is_blocked: boolean;
  created_at: string;
  orders_count: number;
  total_spent: number;
}

export interface AdminDashboardStats {
  orders_today: number;
  pending_orders: number;
  sales_today: number;
  low_stock_count: number;
  pending_prescriptions: number;
  near_expiry_count: number;
  sales_last_7_days: { date: string; total: number }[];
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile };
      addresses: { Row: Address };
      categories: { Row: Category };
      products: { Row: Product };
      product_images: { Row: ProductImage };
      orders: { Row: Order };
      order_items: { Row: OrderItem };
      order_status_history: { Row: OrderStatusHistory };
      prescriptions: { Row: Prescription };
      prescription_files: { Row: PrescriptionFile };
      store_settings: { Row: StoreSettingKV };
      delivery_zones: { Row: DeliveryZone };
      banners: { Row: Banner };
      contact_messages: { Row: ContactMessage };
    };
    Views: {
      v_public_store_settings: { Row: PublicStoreSettings };
      v_shop_products: { Row: ShopProduct };
      v_admin_products: { Row: AdminProduct };
      v_category_counts: { Row: CategoryCount };
      v_admin_customers: { Row: AdminCustomerRow };
    };
  };
}
