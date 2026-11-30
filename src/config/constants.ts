export const STORAGE_KEYS = {
  CART: "zms_cart",
  LANG: "zms_lang",
  CHAT: "zms_chat",
  DEMO_DB: "zms_demo_db_v1",
  DEMO_SESSION: "zms_demo_session_v1",
} as const;

export const SHOP_PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 20;
export const MAX_PRESCRIPTION_FILES = 5;
export const MAX_PRESCRIPTION_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_PRESCRIPTION_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
] as const;

export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PRODUCT_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const DEFAULT_MAX_QTY_PER_ORDER = 20;
export const MAX_QTY_PER_ORDER_LIMIT = 100;

export const CHAT_MAX_MESSAGES = 12;
export const CHAT_MAX_CHARS = 2000;

export const ORDER_STATUS_ORDER = [
  "pending",
  "confirmed",
  "out_for_delivery",
  "delivered",
] as const;

export const HERO_IMAGE_URL = "/src/assets/images/hero_pharmacy_care_1795959580026.jpg";
export const TABLETS_IMAGE_URL = "/src/assets/images/product_tablets_pack_1795959580441.jpg";
export const LIQUID_IMAGE_URL = "/src/assets/images/product_liquid_bottle_1795959580885.jpg";
export const DEVICE_IMAGE_URL = "/src/assets/images/product_health_device_1795959581381.jpg";
export const FIRST_AID_IMAGE_URL = "/src/assets/images/product_first_aid_kit_1795959581642.jpg";
