import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type { DeliveryZone } from "../types/database";

export const zonesService = {
  async listActiveZones(): Promise<DeliveryZone[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("delivery_zones")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw toFriendlyError(error);
      return (data || []) as DeliveryZone[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      return getDemoDb()
        .delivery_zones.filter((z) => z.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminListZones(): Promise<DeliveryZone[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("delivery_zones")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw toFriendlyError(error);
      return (data || []) as DeliveryZone[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      return [...getDemoDb().delivery_zones].sort(
        (a, b) => a.sort_order - b.sort_order
      );
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async addZone(name: string): Promise<DeliveryZone> {
    if (supabase) {
      const { data, error } = await supabase
        .from("delivery_zones")
        .insert({ name: name.trim(), is_active: true } as never)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as DeliveryZone;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const zone: DeliveryZone = {
        id: `zone-${Date.now()}`,
        name: name.trim(),
        is_active: true,
        sort_order: db.delivery_zones.length + 1,
        created_at: new Date().toISOString(),
      };
      db.delivery_zones.push(zone);
      saveDemoDb(db);
      return zone;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async deleteZone(id: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("delivery_zones")
        .delete()
        .eq("id", id);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      db.delivery_zones = db.delivery_zones.filter((z) => z.id !== id);
      saveDemoDb(db);
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
