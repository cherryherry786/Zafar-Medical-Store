import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type { Category, CategoryCount } from "../types/database";

export const categoriesService = {
  async listCategories(): Promise<CategoryCount[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("v_category_counts")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw toFriendlyError(error);
      return (data || []) as CategoryCount[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return db.categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((c) => ({
          ...c,
          product_count: db.products.filter(
            (p) => p.category_id === c.id && p.is_active
          ).length,
        }));
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminListCategories(): Promise<CategoryCount[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("categories")
        .select("*, products(id)")
        .order("sort_order", { ascending: true });
      if (error) throw toFriendlyError(error);
      return (data || []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Category),
        product_count: Array.isArray(row.products) ? row.products.length : 0,
      }));
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return [...db.categories]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((c) => ({
          ...c,
          product_count: db.products.filter((p) => p.category_id === c.id).length,
        }));
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async createCategory(input: {
    name_en: string;
    name_ur: string | null;
    icon: string;
    is_active?: boolean;
  }): Promise<Category> {
    const slug = input.name_en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (supabase) {
      const { data, error } = await supabase
        .from("categories")
        .insert({
          name_en: input.name_en,
          name_ur: input.name_ur,
          slug,
          icon: input.icon || "medication",
          is_active: input.is_active ?? true,
        } as never)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as Category;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const created: Category = {
        id: `cat-${Date.now()}`,
        name_en: input.name_en,
        name_ur: input.name_ur,
        slug,
        icon: input.icon || "medication",
        sort_order: db.categories.length + 1,
        is_active: input.is_active ?? true,
        created_at: new Date().toISOString(),
      };
      db.categories.push(created);
      saveDemoDb(db);
      return created;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async updateCategory(
    id: string,
    input: Partial<
      Pick<Category, "name_en" | "name_ur" | "icon" | "is_active" | "sort_order">
    >
  ): Promise<Category> {
    if (supabase) {
      const { data, error } = await supabase
        .from("categories")
        .update(input as never)
        .eq("id", id)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      return data as Category;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const idx = db.categories.findIndex((c) => c.id === id);
      if (idx === -1) throw new AppError("Category not found.", "NOT_FOUND");
      db.categories[idx] = { ...db.categories[idx], ...input };
      saveDemoDb(db);
      return db.categories[idx];
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async reorderCategories(orderedIds: string[]): Promise<void> {
    if (supabase) {
      const sb = supabase;
      await Promise.all(
        orderedIds.map((id, idx) =>
          sb
            .from("categories")
            .update({ sort_order: idx + 1 } as never)
            .eq("id", id)
        )
      );
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      orderedIds.forEach((id, idx) => {
        const cat = db.categories.find((c) => c.id === id);
        if (cat) cat.sort_order = idx + 1;
      });
      saveDemoDb(db);
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async deleteCategory(id: string): Promise<void> {
    if (supabase) {
      const { count } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("category_id", id);
      if ((count || 0) > 0) {
        throw new AppError(
          "Cannot delete a category that still contains products.",
          "CATEGORY_IN_USE"
        );
      }
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const hasProducts = db.products.some((p) => p.category_id === id);
      if (hasProducts) {
        throw new AppError(
          "Cannot delete a category that still contains products.",
          "CATEGORY_IN_USE"
        );
      }
      db.categories = db.categories.filter((c) => c.id !== id);
      saveDemoDb(db);
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
