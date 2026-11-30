import type { StoreSettings } from "../types/database";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  store_name: "Zafar Medical Store",
  tagline: "Neighbourhood Pharmacy & Care",
  phone: "0300-0000000",
  whatsapp_number: "923000000000",
  email: "info@zafarmedical.pk",
  address: "Main Market Road, Your city",
  opening_hours:
    "Monday - Saturday: 9:00 AM - 11:00 PM; Sunday: 10:00 AM - 10:00 PM",
  delivery_estimate: "60 to 90 minutes",
  delivery_fee: 100,
  free_delivery_threshold: 2000,
  cod_enabled: true,
  jazzcash_enabled: true,
  easypaisa_enabled: true,
  bank_transfer_enabled: true,
  jazzcash_number: "0300-0000000 (Zafar Medical Store)",
  easypaisa_number: "0300-0000000 (Zafar Medical Store)",
  bank_name: "Meezan Bank",
  bank_account_title: "Zafar Medical Store",
  bank_iban: "PK00MEZN0000000000000000",
  license_note: "Licensed pharmacy (licence number to be added)",
  updated_at: "2026-01-01T00:00:00.000Z",
};
