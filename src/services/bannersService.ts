import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type { Banner } from "../types/database";

export const bannersService = {
  async listActiveBanners(): Promise<Banner[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("banners")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (error) throw toFriendlyError(error);
      return (data || []) as Banner[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      return getDemoDb()
        .banners.filter((b) => b.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminListBanners(): Promise<Banner[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("banners")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw toFriendlyError(error);
      return (data || []) as Banner[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      return [...getDemoDb().banners].sort((a, b) => a.sort_order - b.sort_order);
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async saveBanner(input: Omit<Banner, "id" | "created_at">): Promise<Banner> {
    if (supabase) {
      const { data, error } = await supabase
        .from("banners")
        .insert(input as never)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as Banner;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const banner: Banner = {
        ...input,
        id: `banner-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      db.banners.push(banner);
      saveDemoDb(db);
      return banner;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async toggleBanner(id: string, isActive: boolean): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("banners")
        .update({ is_active: isActive } as never)
        .eq("id", id);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const b = db.banners.find((item) => item.id === id);
      if (b) {
        b.is_active = isActive;
        saveDemoDb(db);
      }
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async deleteBanner(id: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from("banners").delete().eq("id", id);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      db.banners = db.banners.filter((b) => b.id !== id);
      saveDemoDb(db);
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
