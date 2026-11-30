import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input, Select, Textarea } from "../../components/ui/Input";
import {
  DEFAULT_MAX_QTY_PER_ORDER,
  MAX_QTY_PER_ORDER_LIMIT,
} from "../../config/constants";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import {
  generateProductSlug,
  validateProductImageFile,
} from "../../lib/validators";
import { categoriesService } from "../../services/categoriesService";
import { productsService } from "../../services/productsService";
import { storageService } from "../../services/storageService";
import type { CategoryCount } from "../../types/database";

export default function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [productId] = useState(() => id ?? crypto.randomUUID());
  const [existingSlug, setExistingSlug] = useState("");
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sku, setSku] = useState("");
  const [brand, setBrand] = useState("");
  const [genericName, setGenericName] = useState("");
  const [packSize, setPackSize] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [stockQty, setStockQty] = useState("20");
  const [lowStockThreshold, setLowStockThreshold] = useState("10");
  const [maxQtyPerOrder, setMaxQtyPerOrder] = useState(
    String(DEFAULT_MAX_QTY_PER_ORDER)
  );
  const [batchNumber, setBatchNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [requiresPrescription, setRequiresPrescription] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [description, setDescription] = useState("");
  const [usageDosage, setUsageDosage] = useState("");
  const [warnings, setWarnings] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    categoriesService
      .adminListCategories()
      .then((cats) => {
        setCategories(cats);
        if (!isEdit && cats.length > 0) setCategoryId(cats[0].id);
      })
      .catch(() => {});

    if (isEdit && id) {
      productsService
        .adminGetProduct(id)
        .then((res) => {
          if (!res) {
            showToast("Product not found.", "error");
            navigate("/admin/products");
            return;
          }
          const p = res.product;
          setName(p.name);
          setExistingSlug(p.slug);
          setCategoryId(p.category_id);
          setSku(p.sku || "");
          setBrand(p.brand || "");
          setGenericName(p.generic_name || "");
          setPackSize(p.pack_size || "");
          setPrice(String(p.price));
          setDiscountPrice(p.discount_price !== null ? String(p.discount_price) : "");
          setStockQty(String(p.stock_qty));
          setLowStockThreshold(String(p.low_stock_threshold));
          setMaxQtyPerOrder(String(p.max_qty_per_order));
          setBatchNumber(p.batch_number || "");
          setExpiryDate(p.expiry_date ? p.expiry_date.slice(0, 10) : "");
          setRequiresPrescription(p.requires_prescription);
          setIsActive(p.is_active);
          setDescription(p.description || "");
          setUsageDosage(p.usage_dosage || "");
          setWarnings(p.warnings || "");
          setIngredients(p.ingredients || "");
          setImageUrls(res.images.map((i) => i.image_url));
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate, showToast]);

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    const validationErr = validateProductImageFile(file);
    if (validationErr) {
      setErrors((prev) => ({ ...prev, images: validationErr }));
      showToast(validationErr, "error");
      return;
    }
    setErrors((prev) => {
      if (!prev.images) return prev;
      const next = { ...prev };
      delete next.images;
      return next;
    });
    try {
      const url = await storageService.uploadProductImage(productId, file);
      setImageUrls((prev) => [url, ...prev]);
      showToast("Image added.", "success");
    } catch (err) {
      const msg = toFriendlyError(err).message;
      setErrors((prev) => ({ ...prev, images: msg }));
      showToast(msg, "error");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Product name is required.";
    if (!categoryId) errs.category_id = "Select a category.";
    const pNum = Number(price);
    if (!Number.isFinite(pNum) || pNum <= 0) errs.price = "Enter a valid price.";
    const dNum = discountPrice.trim() ? Number(discountPrice) : null;
    if (dNum !== null && (!Number.isFinite(dNum) || dNum <= 0 || dNum >= pNum)) {
      errs.discount_price = "Discount price must be lower than regular price.";
    }
    const sNum = Number(stockQty);
    if (!Number.isInteger(sNum) || sNum < 0) {
      errs.stock_qty = "Stock must be 0 or greater.";
    }
    const maxQtyNum = Number(maxQtyPerOrder);
    if (
      !Number.isInteger(maxQtyNum) ||
      maxQtyNum < 1 ||
      maxQtyNum > MAX_QTY_PER_ORDER_LIMIT
    ) {
      errs.max_qty_per_order = `Max qty per order must be between 1 and ${MAX_QTY_PER_ORDER_LIMIT}.`;
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const slug = isEdit ? existingSlug : generateProductSlug(name);

    const payload = {
      category_id: categoryId,
      sku: sku.trim() || null,
      name: name.trim(),
      slug,
      brand: brand.trim() || null,
      generic_name: genericName.trim() || null,
      description: description.trim() || null,
      usage_dosage: usageDosage.trim() || null,
      warnings: warnings.trim() || null,
      ingredients: ingredients.trim() || null,
      pack_size: packSize.trim() || null,
      price: pNum,
      discount_price: dNum,
      stock_qty: sNum,
      low_stock_threshold: Math.max(0, Number(lowStockThreshold) || 10),
      batch_number: batchNumber.trim() || null,
      expiry_date: expiryDate || null,
      requires_prescription: requiresPrescription,
      max_qty_per_order: maxQtyNum,
      is_active: isActive,
    };

    setSaving(true);
    try {
      if (isEdit && id) {
        await productsService.updateProduct(id, payload, imageUrls);
        showToast("Product updated.", "success");
      } else {
        await productsService.createProduct(
          { ...payload, id: productId },
          imageUrls
        );
        showToast("Product created.", "success");
      }
      navigate("/admin/products");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-[#5E7068]">Loading product...</p>;
  }

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <Link
          to="/admin/products"
          className="text-xs font-semibold text-[#12805C] hover:underline"
        >
          ← Back to Products
        </Link>
        <h1 className="text-2xl font-bold text-[#14261F] mt-1">
          {isEdit ? "Edit product" : "Add product"}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-6"
      >
        {/* Basic Info */}
        <section className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-[#14261F]">
            Basic information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Product name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              placeholder="Panadol 500mg"
              required
            />
            <Select
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              error={errors.category_id}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_en}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
            <Input
              label="Generic name"
              value={genericName}
              onChange={(e) => setGenericName(e.target.value)}
            />
            <Input
              label="Pack size"
              value={packSize}
              onChange={(e) => setPackSize(e.target.value)}
              placeholder="Strip of 10"
            />
          </div>
          <Textarea
            label="Description (plain text)"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </section>

        {/* Pricing & Stock */}
        <section className="flex flex-col gap-4 border-t border-[#D8E5DE] pt-5">
          <h2 className="text-base font-semibold text-[#14261F]">
            Pricing &amp; stock
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input
              label="Price (Rs)"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              error={errors.price}
              required
            />
            <Input
              label="Discount price (Rs)"
              type="number"
              value={discountPrice}
              onChange={(e) => setDiscountPrice(e.target.value)}
              error={errors.discount_price}
            />
            <Input
              label="Stock qty"
              type="number"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              error={errors.stock_qty}
              required
            />
            <Input
              label="Low stock alert"
              type="number"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Input
              label="Max qty / order"
              type="number"
              min={1}
              max={MAX_QTY_PER_ORDER_LIMIT}
              value={maxQtyPerOrder}
              onChange={(e) => setMaxQtyPerOrder(e.target.value)}
              error={errors.max_qty_per_order}
            />
            <Input
              label="SKU"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
            />
            <Input
              label="Batch number"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
            />
            <Input
              label="Expiry date"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
        </section>

        {/* Flags & Images */}
        <section className="flex flex-col gap-4 border-t border-[#D8E5DE] pt-5">
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm font-medium text-[#14261F] cursor-pointer">
              <input
                type="checkbox"
                checked={requiresPrescription}
                onChange={(e) => setRequiresPrescription(e.target.checked)}
                className="accent-[#12805C] h-4 w-4"
              />
              <span>Prescription required</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-[#14261F] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#12805C] h-4 w-4"
              />
              <span>Active (visible in shop)</span>
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#14261F]">
              Product image
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {imageUrls.length === 0 ? (
                <div
                  aria-label="No product image"
                  data-testid="empty-image-placeholder"
                  className="h-16 w-16 rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] flex items-center justify-center text-[#5E7068]"
                >
                  <span className="material-symbols-outlined text-[24px]">
                    image
                  </span>
                </div>
              ) : (
                imageUrls.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative h-16 w-16 rounded-[10px] border border-[#D8E5DE] overflow-hidden bg-[#F6F9F7]"
                  >
                    <img
                      src={url}
                      alt="Preview"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setImageUrls((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove image"
                      className="absolute top-0.5 end-0.5 h-5 w-5 rounded-full bg-black/60 text-white text-[10px] flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] text-xs font-semibold text-[#14261F] hover:border-[#12805C]">
                <span className="material-symbols-outlined text-[18px]">
                  upload
                </span>
                Upload image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    void handleImageUpload(file);
                  }}
                />
              </label>
            </div>
            {errors.images && (
              <span className="text-xs text-[#D64545]" role="alert">
                {errors.images}
              </span>
            )}
          </div>
        </section>

        {/* Medical Info */}
        <section className="flex flex-col gap-4 border-t border-[#D8E5DE] pt-5">
          <h2 className="text-base font-semibold text-[#14261F]">
            Usage &amp; warnings
          </h2>
          <Textarea
            label="Usage & dosage"
            rows={2}
            value={usageDosage}
            onChange={(e) => setUsageDosage(e.target.value)}
          />
          <Textarea
            label="Warnings"
            rows={2}
            value={warnings}
            onChange={(e) => setWarnings(e.target.value)}
          />
          <Input
            label="Ingredients"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
          />
        </section>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8E5DE]">
          <Link to="/admin/products">
            <Button variant="outline" disabled={saving}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" variant="primary" loading={saving}>
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </div>
      </form>
    </div>
  );
}
