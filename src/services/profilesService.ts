import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import { sanitizePostgrestSearch } from "../lib/validators";
import type {
  AdminCustomerRow,
  Order,
  PreferredLanguage,
  Profile,
} from "../types/database";

export const profilesService = {
  async getProfile(userId: string): Promise<Profile | null> {
    if (supabase) {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      return (data as unknown as Profile | null) || null;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return db.profiles.find((p) => p.id === userId) || null;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async updateProfile(
    userId: string,
    updates: Partial<Pick<Profile, "full_name" | "phone" | "preferred_language">>
  ): Promise<Profile> {
    if (supabase) {
      const { data, error } = await supabase
        .from("profiles")
        .update(updates as never)
        .eq("id", userId)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as Profile;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const profile = db.profiles.find((p) => p.id === userId);
      if (!profile) throw new Error("Profile not found");
      Object.assign(profile, updates, { updated_at: new Date().toISOString() });
      saveDemoDb(db);
      return profile;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async setPreferredLanguage(
    userId: string,
    lang: PreferredLanguage
  ): Promise<void> {
    await this.updateProfile(userId, { preferred_language: lang });
  },

  async adminListCustomers(q = ""): Promise<AdminCustomerRow[]> {
    if (supabase) {
      let query = supabase
        .from("v_admin_customers")
        .select("*")
        .order("created_at", { ascending: false });
      const cleanQ = sanitizePostgrestSearch(q);
      if (cleanQ) {
        query = query.or(
          `full_name.ilike.%${cleanQ}%,phone.ilike.%${cleanQ}%,email.ilike.%${cleanQ}%`
        );
      }
      const { data, error } = await query;
      if (error) throw toFriendlyError(error);
      return (data || []) as AdminCustomerRow[];
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      let list = db.profiles
        .filter((p) => p.role === "customer")
        .map((p) => {
          const custOrders = db.orders.filter(
            (o) => o.user_id === p.id && o.status !== "cancelled"
          );
          return {
            id: p.id,
            full_name: p.full_name,
            phone: p.phone,
            email: p.email,
            is_blocked: p.is_blocked,
            created_at: p.created_at,
            orders_count: custOrders.length,
            total_spent: custOrders.reduce((s, o) => s + o.total, 0),
          };
        });

      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        list = list.filter(
          (c) =>
            c.full_name.toLowerCase().includes(needle) ||
            (c.phone || "").includes(needle) ||
            c.email.toLowerCase().includes(needle)
        );
      }
      return list;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminGetCustomerOrders(customerId: string): Promise<Order[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", customerId)
        .order("created_at", { ascending: false });
      if (error) throw toFriendlyError(error);
      return (data || []) as Order[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return db.orders
        .filter((o) => o.user_id === customerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminSetBlocked(customerId: string, blocked: boolean): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("profiles")
        .update({ is_blocked: blocked } as never)
        .eq("id", customerId);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const profile = db.profiles.find((p) => p.id === customerId);
      if (profile) {
        profile.is_blocked = blocked;
        profile.updated_at = new Date().toISOString();
        saveDemoDb(db);
      }
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
