import { DEFAULT_STORE_SETTINGS } from "../config/defaults";
import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type { PublicStoreSettings, StoreSettings } from "../types/database";

export const settingsService = {
  async getPublicSettings(): Promise<PublicStoreSettings> {
    if (supabase) {
      const { data, error } = await supabase
        .from("v_public_store_settings")
        .select("*")
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      return (
        (data as unknown as PublicStoreSettings | null) || DEFAULT_STORE_SETTINGS
      );
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      return getDemoDb().store_settings;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async getPaymentSettings(): Promise<StoreSettings> {
    if (supabase) {
      // Production store_settings is a key/value table; convert it to the
      // settings shape consumed by checkout and admin screens.
      const { data, error } = await supabase
        .from("store_settings")
        .select("key, value");
      if (error) throw toFriendlyError(error);

      const rows = (data || []) as unknown as { key: string; value: string }[];
      const values = Object.fromEntries(
        rows.map((item) => [item.key, item.value])
      ) as Record<string, string>;

      const asNumber = (key: string, fallback: number) =>
        values[key] !== undefined ? Number(values[key]) || 0 : fallback;
      const asBoolean = (key: string, fallback: boolean) =>
        values[key] !== undefined
          ? values[key].toLowerCase() === "true"
          : fallback;

      return {
        ...DEFAULT_STORE_SETTINGS,
        store_name: values.store_name ?? DEFAULT_STORE_SETTINGS.store_name,
        tagline: values.tagline ?? DEFAULT_STORE_SETTINGS.tagline,
        phone: values.phone ?? DEFAULT_STORE_SETTINGS.phone,
        whatsapp_number: values.whatsapp_number ?? DEFAULT_STORE_SETTINGS.whatsapp_number,
        email: values.email ?? DEFAULT_STORE_SETTINGS.email,
        address: values.address ?? DEFAULT_STORE_SETTINGS.address,
        opening_hours: values.opening_hours ?? DEFAULT_STORE_SETTINGS.opening_hours,
        delivery_estimate: values.delivery_time ?? DEFAULT_STORE_SETTINGS.delivery_estimate,
        delivery_fee: asNumber("delivery_fee", DEFAULT_STORE_SETTINGS.delivery_fee),
        free_delivery_threshold: asNumber("free_delivery_threshold", DEFAULT_STORE_SETTINGS.free_delivery_threshold),
        cod_enabled: asBoolean("cod_enabled", DEFAULT_STORE_SETTINGS.cod_enabled),
        jazzcash_enabled: asBoolean("jazzcash_enabled", DEFAULT_STORE_SETTINGS.jazzcash_enabled),
        easypaisa_enabled: asBoolean("easypaisa_enabled", DEFAULT_STORE_SETTINGS.easypaisa_enabled),
        bank_transfer_enabled: asBoolean("bank_transfer_enabled", DEFAULT_STORE_SETTINGS.bank_transfer_enabled),
        jazzcash_number: values.jazzcash_number ?? values.phone ?? DEFAULT_STORE_SETTINGS.jazzcash_number,
        easypaisa_number: values.easypaisa_number ?? DEFAULT_STORE_SETTINGS.easypaisa_number,
        bank_name: values.bank_name ?? DEFAULT_STORE_SETTINGS.bank_name,
        bank_account_title: values.bank_account_title ?? DEFAULT_STORE_SETTINGS.bank_account_title,
        bank_iban: values.bank_iban ?? DEFAULT_STORE_SETTINGS.bank_iban,
        license_note: values.license_note ?? DEFAULT_STORE_SETTINGS.license_note,
        id: 1,
        updated_at: values.updated_at ?? DEFAULT_STORE_SETTINGS.updated_at,
      };
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      return getDemoDb().store_settings;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminUpdateSettings(
    updates: Partial<StoreSettings>
  ): Promise<StoreSettings> {
    if (supabase) {
      // Production store_settings is a key/value table, not a single id=1 row.
      // Store each editable setting under its key so admin changes persist.
      const entries = Object.entries(updates)
        .filter(([key, value]) => key !== "id" && key !== "updated_at" && value !== undefined)
        .map(([key, value]) => ({
          key,
          value: String(value ?? ""),
          updated_at: new Date().toISOString(),
        }));
      if (entries.length === 0) {
        return this.getPaymentSettings();
      }
      const { error } = await supabase
        .from("store_settings")
        .upsert(entries as never, { onConflict: "key" });
      if (error) throw toFriendlyError(error);
      return this.getPaymentSettings();
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      db.store_settings = {
        ...db.store_settings,
        ...updates,
        updated_at: new Date().toISOString(),
      };
      saveDemoDb(db);
      return db.store_settings;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
