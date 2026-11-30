import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select } from "../../components/ui/Input";
import { Pagination } from "../../components/ui/Pagination";
import { Skeleton } from "../../components/ui/Skeleton";
import { StatusPill } from "../../components/ui/StatusPill";
import { ADMIN_PAGE_SIZE } from "../../config/constants";
import { useToast } from "../../contexts/ToastContext";
import { useDebounce } from "../../hooks/useDebounce";
import { toFriendlyError } from "../../lib/errors";
import { formatRs, formatShortExpiry } from "../../lib/format";
import { categoriesService } from "../../services/categoriesService";
import { productsService } from "../../services/productsService";
import type { CategoryCount, Product } from "../../types/database";

type AdminProductRow = Product & {
  category_name?: string;
  primary_image_url?: string | null;
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [categoryId, setCategoryId] = useState("");
  const [stockStatus, setStockStatus] = useState<"all" | "low" | "out">("all");
  const [rx, setRx] = useState<"all" | "yes" | "no">("all");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [items, setItems] = useState<AdminProductRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<AdminProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    categoriesService.adminListCategories().then(setCategories).catch(() => {});
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await productsService.adminListProducts(
        { q: debouncedSearch, categoryId: categoryId || undefined, stockStatus, rx },
        page
      );
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [debouncedSearch, categoryId, stockStatus, rx, page]);

  const handleToggleActive = async (prod: AdminProductRow) => {
    try {
      await productsService.toggleProductActive(prod.id, !prod.is_active);
      setItems((prev) =>
        prev.map((p) =>
          p.id === prod.id ? { ...p, is_active: !p.is_active } : p
        )
      );
      showToast(
        `${prod.name} marked ${!prod.is_active ? "active" : "hidden"}.`,
        "success"
      );
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await productsService.deleteProduct(deleteTarget.id);
      showToast(
        res.deactivated
          ? "Product has existing orders, so it was deactivated."
          : "Product deleted.",
        "success"
      );
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14261F]">Products</h1>
          <p className="text-sm text-[#5E7068]">
            Manage medicines, stock levels, pricing, and prescription flags.
          </p>
        </div>
        <Link to="/admin/products/new">
          <Button variant="primary">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add product
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Input
          placeholder="Search name or SKU..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_en}
            </option>
          ))}
        </Select>
        <Select
          value={stockStatus}
          onChange={(e) => {
            setStockStatus(e.target.value as "all" | "low" | "out");
            setPage(1);
          }}
        >
          <option value="all">All stock levels</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </Select>
        <Select
          value={rx}
          onChange={(e) => {
            setRx(e.target.value as "all" | "yes" | "no");
            setPage(1);
          }}
        >
          <option value="all">All (Rx &amp; OTC)</option>
          <option value="yes">Prescription required</option>
          <option value="no">No prescription needed</option>
        </Select>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon="medication"
          title="No products match your filters"
          description="Try clearing the search or adding a new product."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#F6F9F7] border-b border-[#D8E5DE] text-xs text-[#5E7068]">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">Product</th>
                  <th className="px-4 py-3 text-start font-semibold">Category</th>
                  <th className="px-4 py-3 text-start font-semibold">Price</th>
                  <th className="px-4 py-3 text-start font-semibold">Stock</th>
                  <th className="px-4 py-3 text-start font-semibold">Expiry</th>
                  <th className="px-4 py-3 text-start font-semibold">Status</th>
                  <th className="px-4 py-3 text-end font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E5DE]">
                {items.map((prod) => (
                  <tr key={prod.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-[8px] bg-[#F6F9F7] border border-[#D8E5DE] overflow-hidden shrink-0">
                          {prod.primary_image_url && (
                            <img
                              src={prod.primary_image_url}
                              alt={prod.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#14261F] truncate">
                            {prod.name}
                          </p>
                          <p className="text-xs text-[#5E7068]">
                            {prod.pack_size || prod.sku || "—"}
                            {prod.requires_prescription ? " · Rx" : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#5E7068]">
                      {prod.category_name || "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#14261F] tabular-nums">
                      {formatRs(prod.discount_price ?? prod.price)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span
                        className={`font-semibold ${
                          prod.stock_qty === 0
                            ? "text-[#D64545]"
                            : prod.stock_qty <= prod.low_stock_threshold
                            ? "text-[#E0A100]"
                            : "text-[#14261F]"
                        }`}
                      >
                        {prod.stock_qty}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5E7068]">
                      {formatShortExpiry(prod.expiry_date)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(prod)}
                        aria-label={`Toggle active status for ${prod.name}`}
                      >
                        <StatusPill status={prod.is_active ? "active" : "blocked"} />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-2">
                        <Link to={`/admin/products/${prod.id}/edit`}>
                          <Button variant="outline" size="sm">
                            Edit
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(prod)}
                          className="text-[#D64545]"
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden flex flex-col gap-3">
            {items.map((prod) => (
              <div
                key={prod.id}
                className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#14261F]">{prod.name}</p>
                    <p className="text-xs text-[#5E7068]">
                      {prod.category_name} · {formatRs(prod.discount_price ?? prod.price)}
                    </p>
                  </div>
                  <StatusPill status={prod.is_active ? "active" : "blocked"} />
                </div>
                <div className="flex items-center justify-between text-xs text-[#5E7068]">
                  <span className="tabular-nums">Stock: {prod.stock_qty}</span>
                  <span>Expiry: {formatShortExpiry(prod.expiry_date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/admin/products/${prod.id}/edit`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(prod)}
                    className="text-[#D64545]"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            pageSize={ADMIN_PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete product"
        message="Delete this product? This cannot be undone."
        confirmLabel="Delete"
      />
    </div>
  );
}
