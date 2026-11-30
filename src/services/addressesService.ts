import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type { Address } from "../types/database";

export const addressesService = {
  async listAddresses(userId: string): Promise<Address[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw toFriendlyError(error);
      return (data || []) as Address[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return db.addresses
        .filter((a) => a.user_id === userId)
        .sort((a, b) => Number(b.is_default) - Number(a.is_default));
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async saveAddress(
    userId: string,
    input: Omit<Address, "id" | "user_id" | "created_at" | "updated_at">,
    existingId?: string
  ): Promise<Address> {
    if (supabase) {
      if (input.is_default) {
        await supabase
          .from("addresses")
          .update({ is_default: false } as never)
          .eq("user_id", userId);
      }
      if (existingId) {
        const { data, error } = await supabase
          .from("addresses")
          .update(input as never)
          .eq("id", existingId)
          .eq("user_id", userId)
          .select()
          .single();
        if (error) throw toFriendlyError(error);
        return data as Address;
      }
      const { data, error } = await supabase
        .from("addresses")
        .insert({ ...input, user_id: userId } as never)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as Address;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const now = new Date().toISOString();
      if (input.is_default) {
        db.addresses.forEach((a) => {
          if (a.user_id === userId) a.is_default = false;
        });
      }
      if (existingId) {
        const idx = db.addresses.findIndex(
          (a) => a.id === existingId && a.user_id === userId
        );
        if (idx !== -1) {
          db.addresses[idx] = { ...db.addresses[idx], ...input, updated_at: now };
          saveDemoDb(db);
          return db.addresses[idx];
        }
      }
      const created: Address = {
        ...input,
        id: `addr-${Date.now()}`,
        user_id: userId,
        created_at: now,
        updated_at: now,
      };
      db.addresses.unshift(created);
      saveDemoDb(db);
      return created;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async deleteAddress(userId: string, id: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      db.addresses = db.addresses.filter(
        (a) => !(a.id === id && a.user_id === userId)
      );
      saveDemoDb(db);
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
