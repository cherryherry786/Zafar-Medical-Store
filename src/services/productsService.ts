import { ADMIN_PAGE_SIZE, SHOP_PAGE_SIZE } from "../config/constants";
import type { DemoDatabase } from "../dev/sampleData";
import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import { sanitizePostgrestSearch } from "../lib/validators";
import type {
  AdminProduct,
  Product,
  ProductImage,
  ShopProduct,
} from "../types/database";

export interface ProductFilters {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  rxOnly?: boolean;
  inStockOnly?: boolean;
  sort?: "popular" | "price_asc" | "price_desc";
}

function hydrateShopProduct(p: Product, db: DemoDatabase): ShopProduct {
  const cat = db.categories.find((c) => c.id === p.category_id);
  const imgs = db.product_images
    .filter((i) => i.product_id === p.id)
    .sort(
      (a, b) =>
        Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
    );

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  let units30d = 0;
  for (const oi of db.order_items) {
    if (oi.product_id !== p.id) continue;
    const ord = db.orders.find((o) => o.id === oi.order_id);
    if (
      ord &&
      ord.status !== "cancelled" &&
      new Date(ord.created_at).getTime() >= thirtyDaysAgo
    ) {
      units30d += oi.quantity;
    }
  }

  return {
    id: p.id,
    category_id: p.category_id,
    category_name_en: cat?.name_en || "General",
    category_name_ur: cat?.name_ur || null,
    category_slug: cat?.slug || "general",
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    generic_name: p.generic_name,
    description: p.description,
    usage_dosage: p.usage_dosage,
    warnings: p.warnings,
    ingredients: p.ingredients,
    pack_size: p.pack_size,
    price: p.price,
    discount_price: p.discount_price,
    effective_price: p.discount_price ?? p.price,
    stock_qty: p.stock_qty,
    low_stock_threshold: p.low_stock_threshold,
    batch_number: p.batch_number,
    expiry_date: p.expiry_date,
    requires_prescription: p.requires_prescription,
    max_qty_per_order: p.max_qty_per_order,
    primary_image_url: imgs[0]?.image_url || null,
    units_30d: units30d,
    created_at: p.created_at,
  };
}

const IMAGE_SAVE_FAILED_MESSAGE =
  "Product saved, but images could not be saved. Please try again.";

export const productsService = {
  async listProducts(
    filters: ProductFilters = {},
    page = 1,
    pageSize = SHOP_PAGE_SIZE
  ): Promise<{ items: ShopProduct[]; total: number }> {
    if (supabase) {
      try {
        let query = supabase
          .from("v_shop_products")
          .select("*", { count: "exact" });

        if (filters.q) {
          const q = sanitizePostgrestSearch(filters.q);
          if (q) {
            query = query.or(
              `name.ilike.%${q}%,generic_name.ilike.%${q}%,brand.ilike.%${q}%`
            );
          }
        }
        if (filters.category) {
          query = query.eq("category_slug", filters.category);
        }
        if (typeof filters.minPrice === "number") {
          query = query.gte("effective_price", filters.minPrice);
        }
        if (typeof filters.maxPrice === "number") {
          query = query.lte("effective_price", filters.maxPrice);
        }
        if (filters.rxOnly) {
          query = query.eq("requires_prescription", true);
        }
        if (filters.inStockOnly) {
          query = query.gt("stock_qty", 0);
        }

        if (filters.sort === "price_asc") {
          query = query.order("effective_price", { ascending: true });
        } else if (filters.sort === "price_desc") {
          query = query.order("effective_price", { ascending: false });
        } else {
          query = query
            .order("units_30d", { ascending: false })
            .order("created_at", { ascending: false });
        }

        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        const { data, count, error } = await query.range(from, to);
        if (error) throw error;
        return {
          items: (data || []) as ShopProduct[],
          total: count || 0,
        };
      } catch (err) {
        throw toFriendlyError(err);
      }
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const activeCatIds = new Set(
        db.categories.filter((c) => c.is_active).map((c) => c.id)
      );
      let list = db.products
        .filter((p) => p.is_active && activeCatIds.has(p.category_id))
        .map((p) => hydrateShopProduct(p, db));

      if (filters.q) {
        const q = sanitizePostgrestSearch(filters.q).toLowerCase();
        if (q) {
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              (p.generic_name || "").toLowerCase().includes(q) ||
              (p.brand || "").toLowerCase().includes(q)
          );
        }
      }
      if (filters.category) {
        list = list.filter((p) => p.category_slug === filters.category);
      }
      if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
        list = list.filter((p) => p.effective_price >= filters.minPrice!);
      }
      if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
        list = list.filter((p) => p.effective_price <= filters.maxPrice!);
      }
      if (filters.rxOnly) {
        list = list.filter((p) => p.requires_prescription);
      }
      if (filters.inStockOnly) {
        list = list.filter((p) => p.stock_qty > 0);
      }

      if (filters.sort === "price_asc") {
        list.sort((a, b) => a.effective_price - b.effective_price);
      } else if (filters.sort === "price_desc") {
        list.sort((a, b) => b.effective_price - a.effective_price);
      } else {
        list.sort(
          (a, b) =>
            b.units_30d - a.units_30d || a.created_at.localeCompare(b.created_at)
        );
      }

      const from = (page - 1) * pageSize;
      return {
        items: list.slice(from, from + pageSize),
        total: list.length,
      };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async getProductsByIds(ids: string[]): Promise<ShopProduct[]> {
    if (ids.length === 0) return [];
    if (supabase) {
      const { data, error } = await supabase
        .from("v_shop_products")
        .select("*")
        .in("id", ids);
      if (error) throw toFriendlyError(error);
      return (data || []) as ShopProduct[];
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const idSet = new Set(ids);
      return db.products
        .filter((p) => p.is_active && idSet.has(p.id))
        .map((p) => hydrateShopProduct(p, db));
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async getProductBySlug(
    slug: string
  ): Promise<{ product: ShopProduct; images: ProductImage[] } | null> {
    if (supabase) {
      const { data, error } = await supabase
        .from("v_shop_products")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      if (!data) return null;
      const prod = data as ShopProduct;
      const { data: imgs } = await supabase
        .from("product_images")
        .select("*")
        .eq("product_id", prod.id)
        .order("sort_order", { ascending: true });
      return { product: prod, images: (imgs || []) as ProductImage[] };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const found = db.products.find((p) => p.slug === slug && p.is_active);
      if (!found) return null;
      const images = db.product_images
        .filter((i) => i.product_id === found.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      return { product: hydrateShopProduct(found, db), images };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async getRelatedProducts(
    categoryId: string,
    excludeProductId: string,
    limit = 4
  ): Promise<ShopProduct[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("v_shop_products")
        .select("*")
        .eq("category_id", categoryId)
        .neq("id", excludeProductId)
        .limit(limit);
      if (error) throw toFriendlyError(error);
      return (data || []) as ShopProduct[];
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return db.products
        .filter(
          (p) =>
            p.is_active &&
            p.category_id === categoryId &&
            p.id !== excludeProductId
        )
        .slice(0, limit)
        .map((p) => hydrateShopProduct(p, db));
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminListProducts(
    filters: {
      q?: string;
      categoryId?: string;
      stockStatus?: "all" | "low" | "out";
      rx?: "all" | "yes" | "no";
    } = {},
    page = 1
  ): Promise<{
    items: (AdminProduct & { category_name?: string })[];
    total: number;
  }> {
    if (supabase) {
      let query = supabase
        .from("v_admin_products")
        .select("*", { count: "exact" });
      if (filters.q) {
        const q = sanitizePostgrestSearch(filters.q);
        if (q) {
          query = query.or(
            `name.ilike.%${q}%,generic_name.ilike.%${q}%,brand.ilike.%${q}%`
          );
        }
      }
      if (filters.categoryId) {
        query = query.eq("category_id", filters.categoryId);
      }
      if (filters.stockStatus === "low") {
        query = query.eq("is_low_stock", true);
      } else if (filters.stockStatus === "out") {
        query = query.eq("stock_qty", 0);
      }
      if (filters.rx === "yes") {
        query = query.eq("requires_prescription", true);
      } else if (filters.rx === "no") {
        query = query.eq("requires_prescription", false);
      }
      const from = (page - 1) * ADMIN_PAGE_SIZE;
      const { data, count, error } = await query
        .order("created_at", { ascending: false })
        .range(from, from + ADMIN_PAGE_SIZE - 1);
      if (error) throw toFriendlyError(error);
      return {
        items: ((data || []) as AdminProduct[]).map((row) => ({
          ...row,
          category_name: row.category_name_en,
        })),
        total: count || 0,
      };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      let list = [...db.products];
      if (filters.q) {
        const q = sanitizePostgrestSearch(filters.q).toLowerCase();
        if (q) {
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              (p.generic_name || "").toLowerCase().includes(q) ||
              (p.brand || "").toLowerCase().includes(q) ||
              (p.sku || "").toLowerCase().includes(q)
          );
        }
      }
      if (filters.categoryId) {
        list = list.filter((p) => p.category_id === filters.categoryId);
      }
      if (filters.stockStatus === "low") {
        list = list.filter(
          (p) => p.stock_qty > 0 && p.stock_qty <= p.low_stock_threshold
        );
      } else if (filters.stockStatus === "out") {
        list = list.filter((p) => p.stock_qty === 0);
      }
      if (filters.rx === "yes") list = list.filter((p) => p.requires_prescription);
      if (filters.rx === "no") list = list.filter((p) => !p.requires_prescription);

      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
      const from = (page - 1) * ADMIN_PAGE_SIZE;
      const now = Date.now();
      const ninetyDays = 90 * 24 * 60 * 60 * 1000;
      return {
        items: list.slice(from, from + ADMIN_PAGE_SIZE).map((p) => {
          const catName =
            db.categories.find((c) => c.id === p.category_id)?.name_en ||
            "General";
          return {
            ...p,
            category_name_en: catName,
            category_name: catName,
            primary_image_url:
              db.product_images.find((i) => i.product_id === p.id)?.image_url ||
              null,
            is_low_stock: p.stock_qty <= p.low_stock_threshold,
            is_near_expiry: Boolean(
              p.expiry_date && new Date(p.expiry_date).getTime() - now <= ninetyDays
            ),
          };
        }),
        total: list.length,
      };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminGetProduct(
    id: string
  ): Promise<{ product: Product; images: ProductImage[] } | null> {
    if (supabase) {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      if (!data) return null;
      const { data: imgs } = await supabase
        .from("product_images")
        .select("*")
        .eq("product_id", id)
        .order("sort_order", { ascending: true });
      return { product: data as Product, images: (imgs || []) as ProductImage[] };
    }
    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const product = db.products.find((p) => p.id === id);
      if (!product) return null;
      const images = db.product_images.filter((i) => i.product_id === id);
      return { product, images };
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async createProduct(
    input: Omit<Product, "id" | "created_at" | "updated_at"> & { id?: string },
    imageUrls: string[]
  ): Promise<Product> {
    const productId = input.id || crypto.randomUUID();

    if (supabase) {
      const baseSlug = input.slug;
      let created: Product | null = null;
      let lastError: unknown = null;

      for (let attempt = 1; attempt <= 5; attempt++) {
        const candidateSlug =
          attempt === 1 ? baseSlug : `${baseSlug}-${attempt}`;
        const { data, error } = await supabase
          .from("products")
          .insert({
            ...input,
            id: productId,
            slug: candidateSlug,
          } as never)
          .select()
          .single();

        if (!error) {
          created = data as Product;
          break;
        }

        lastError = error;
        const code = (error as { code?: string }).code;
        const msg = `${(error as { message?: string }).message || ""} ${
          (error as { details?: string }).details || ""
        }`.toLowerCase();

        // Retry with "-2", "-3", ... only on slug unique collision (not SKU)
        if (code === "23505" && !msg.includes("sku")) {
          continue;
        }
        throw toFriendlyError(error);
      }

      if (!created) {
        throw toFriendlyError(lastError);
      }

      if (imageUrls.length > 0) {
        const { error: imgErr } = await supabase.from("product_images").insert(
          imageUrls.map((url, idx) => ({
            product_id: created.id,
            image_url: url,
            sort_order: idx,
            is_primary: idx === 0,
          })) as never
        );
        if (imgErr) {
          throw new AppError(IMAGE_SAVE_FAILED_MESSAGE, "IMAGE_SAVE_FAILED");
        }
      }
      return created;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      if (
        input.sku &&
        db.products.some(
          (p) => p.sku && p.sku.toLowerCase() === input.sku!.toLowerCase()
        )
      ) {
        throw new AppError(
          "A product with this name or SKU already exists.",
          "23505"
        );
      }
      let finalSlug = input.slug;
      let suffix = 2;
      while (db.products.some((p) => p.slug === finalSlug)) {
        finalSlug = `${input.slug}-${suffix++}`;
      }
      const now = new Date().toISOString();
      const created: Product = {
        ...input,
        id: productId,
        slug: finalSlug,
        created_at: now,
        updated_at: now,
      };
      db.products.unshift(created);
      imageUrls.forEach((url, idx) => {
        db.product_images.push({
          id: `img-${Date.now()}-${idx}`,
          product_id: created.id,
          image_url: url,
          alt_text: created.name,
          sort_order: idx,
          is_primary: idx === 0,
        });
      });
      saveDemoDb(db);
      return created;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async updateProduct(
    id: string,
    input: Partial<Omit<Product, "id" | "created_at" | "updated_at">>,
    imageUrls?: string[]
  ): Promise<Product> {
    if (supabase) {
      const { data, error } = await supabase
        .from("products")
        .update(input as never)
        .eq("id", id)
        .select()
        .single();
      if (error) throw toFriendlyError(error);

      if (imageUrls !== undefined) {
        const { data: existingImgs, error: fetchImgErr } = await supabase
          .from("product_images")
          .select("id")
          .eq("product_id", id);
        if (fetchImgErr) {
          throw new AppError(IMAGE_SAVE_FAILED_MESSAGE, "IMAGE_SAVE_FAILED");
        }
        const existingIds = ((existingImgs || []) as { id: string }[]).map(
          (row) => row.id
        );

        // Insert new rows FIRST so existing images are preserved if insert fails
        if (imageUrls.length > 0) {
          const { error: insertImgErr } = await supabase
            .from("product_images")
            .insert(
              imageUrls.map((url, idx) => ({
                product_id: id,
                image_url: url,
                sort_order: idx,
                is_primary: idx === 0,
              })) as never
            );
          if (insertImgErr) {
            throw new AppError(IMAGE_SAVE_FAILED_MESSAGE, "IMAGE_SAVE_FAILED");
          }
        }

        if (existingIds.length > 0) {
          const { error: delImgErr } = await supabase
            .from("product_images")
            .delete()
            .in("id", existingIds);
          if (delImgErr) {
            throw new AppError(IMAGE_SAVE_FAILED_MESSAGE, "IMAGE_SAVE_FAILED");
          }
        }
      }
      return data as Product;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const idx = db.products.findIndex((p) => p.id === id);
      if (idx === -1) throw new AppError("Product not found.", "NOT_FOUND");
      db.products[idx] = {
        ...db.products[idx],
        ...input,
        updated_at: new Date().toISOString(),
      };
      if (imageUrls !== undefined) {
        db.product_images = db.product_images.filter((i) => i.product_id !== id);
        imageUrls.forEach((url, i) => {
          db.product_images.push({
            id: `img-${Date.now()}-${i}`,
            product_id: id,
            image_url: url,
            alt_text: db.products[idx].name,
            sort_order: i,
            is_primary: i === 0,
          });
        });
      }
      saveDemoDb(db);
      return db.products[idx];
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async toggleProductActive(id: string, isActive: boolean): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("products")
        .update({ is_active: isActive } as never)
        .eq("id", id);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const prod = db.products.find((p) => p.id === id);
      if (prod) {
        prod.is_active = isActive;
        prod.updated_at = new Date().toISOString();
        saveDemoDb(db);
      }
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async deleteProduct(id: string): Promise<{ deactivated: boolean }> {
    if (supabase) {
      const { count } = await supabase
        .from("order_items")
        .select("id", { count: "exact", head: true })
        .eq("product_id", id);
      if ((count || 0) > 0) {
        await supabase
          .from("products")
          .update({ is_active: false } as never)
          .eq("id", id);
        return { deactivated: true };
      }
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw toFriendlyError(error);
      return { deactivated: false };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const usedInOrder = db.order_items.some((oi) => oi.product_id === id);
      if (usedInOrder) {
        const prod = db.products.find((p) => p.id === id);
        if (prod) {
          prod.is_active = false;
          prod.updated_at = new Date().toISOString();
          saveDemoDb(db);
        }
        return { deactivated: true };
      }
      db.products = db.products.filter((p) => p.id !== id);
      db.product_images = db.product_images.filter((i) => i.product_id !== id);
      saveDemoDb(db);
      return { deactivated: false };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
