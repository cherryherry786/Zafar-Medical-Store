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
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      return (data as unknown as StoreSettings | null) || DEFAULT_STORE_SETTINGS;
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
      const { data, error } = await supabase
        .from("store_settings")
        .update(updates as never)
        .eq("id", 1)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as StoreSettings;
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
