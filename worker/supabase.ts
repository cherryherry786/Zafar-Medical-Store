const TOOL_TIMEOUT_MS = 4000;
const WHATSAPP_CACHE_MS = 5 * 60 * 1000;

let cachedWhatsapp: { value: string | null; expiresAt: number } | null = null;

export interface SupabaseWorkerConfig {
  url: string;
  anonKey: string;
}

export function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

async function fetchView<T>(
  cfg: SupabaseWorkerConfig,
  path: string
): Promise<T[]> {
  if (!cfg.url || !cfg.anonKey) {
    return [];
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TOOL_TIMEOUT_MS);
  try {
    const res = await fetch(`${cfg.url.replace(/\/+$/, "")}/rest/v1/${path}`, {
      headers: {
        apikey: cfg.anonKey,
        // Legacy anon JWTs can be used as the PostgREST bearer token.
        // Modern sb_publishable_* keys are API keys, not JWTs; sending one as
        // Authorization: Bearer causes PostgREST JWT validation to fail.
        ...(cfg.anonKey.startsWith("eyJ")
          ? { Authorization: `Bearer ${cfg.anonKey}` }
          : {}),
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Supabase REST error: ${res.status}`);
    }
    return (await res.json()) as T[];
  } finally {
    clearTimeout(timer);
  }
}

export async function searchProducts(
  cfg: SupabaseWorkerConfig,
  args: {
    query: string;
    category_slug?: string;
    in_stock_only?: boolean;
    limit?: number;
  }
) {
  const q = sanitizeSearchTerm(String(args.query || ""));
  if (!q) return [];
  const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 8);
  const params = new URLSearchParams();
  params.set(
    "select",
    "name,slug,brand,category,pack_size,price,discount_price,effective_price,in_stock,low_stock,prescription_required"
  );
  params.set("or", `(name.ilike.*${q}*,generic_name.ilike.*${q}*,brand.ilike.*${q}*)`);
  if (args.category_slug) {
    params.set("category_slug", `eq.${sanitizeSearchTerm(args.category_slug)}`);
  }
  if (args.in_stock_only) {
    params.set("in_stock", "eq.true");
  }
  params.set("order", "in_stock.desc,name.asc");
  params.set("limit", String(limit));

  return fetchView(cfg, `v_chat_products?${params.toString()}`);
}

export async function getProductDetails(
  cfg: SupabaseWorkerConfig,
  args: { slug: string }
) {
  const slug = sanitizeSearchTerm(String(args.slug || ""));
  if (!slug) return null;
  const params = new URLSearchParams();
  params.set(
    "select",
    "name,slug,brand,generic_name,category,pack_size,price,discount_price,effective_price,in_stock,low_stock,prescription_required,description"
  );
  params.set("slug", `eq.${slug}`);
  params.set("limit", "1");

  const rows = await fetchView<Record<string, unknown>>(
    cfg,
    `v_chat_products?${params.toString()}`
  );
  if (!rows.length) return null;
  const row = rows[0];
  if (typeof row.description === "string" && row.description.length > 300) {
    row.description = row.description.slice(0, 300);
  }
  return row;
}

export async function listCategories(cfg: SupabaseWorkerConfig) {
  return fetchView(
    cfg,
    "v_chat_categories?select=slug,name_en,name_ur,product_count&order=name_en.asc"
  );
}

const ALLOWED_STORE_KEYS = new Set([
  "store_name",
  "opening_hours",
  "address",
  "phone",
  "email",
  "delivery_time",
  "delivery_fee",
  "free_delivery_threshold",
  "payment_methods",
  "how_to_order",
  "prescription_upload",
]);

export async function getStoreInfo(
  cfg: SupabaseWorkerConfig,
  args: { keys?: string[] }
) {
  const rows = await fetchView<{ key: string; value: string }>(
    cfg,
    "v_chat_store_info?select=key,value"
  );
  const requested = Array.isArray(args.keys)
    ? args.keys.filter((k) => ALLOWED_STORE_KEYS.has(k))
    : [];
  const result: Record<string, string> = {};
  for (const row of rows) {
    if (
      ALLOWED_STORE_KEYS.has(row.key) &&
      (requested.length === 0 || requested.includes(row.key))
    ) {
      result[row.key] = row.value;
    }
  }
  return result;
}

export async function getCachedWhatsappNumber(
  cfg: SupabaseWorkerConfig,
  fallback?: string
): Promise<string | null> {
  if (cachedWhatsapp && Date.now() < cachedWhatsapp.expiresAt) {
    return cachedWhatsapp.value ?? (fallback || null);
  }
  try {
    const rows = await fetchView<{ key: string; value: string }>(
      cfg,
      "v_chat_store_info?select=key,value&key=eq.whatsapp_number&limit=1"
    );
    const digits = rows[0]?.value?.replace(/\D/g, "") || null;
    cachedWhatsapp = {
      value: digits,
      expiresAt: Date.now() + WHATSAPP_CACHE_MS,
    };
    return digits || (fallback ? fallback.replace(/\D/g, "") : null);
  } catch {
    return fallback ? fallback.replace(/\D/g, "") : null;
  }
}
