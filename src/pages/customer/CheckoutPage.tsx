import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { FileDropzone } from "../../components/ui/FileDropzone";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { DEFAULT_STORE_SETTINGS } from "../../config/defaults";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { formatRs } from "../../lib/format";
import {
  checkoutSchema,
  validatePrescriptionFiles,
} from "../../lib/validators";
import { buildWhatsappCartUrl } from "../../lib/whatsapp";
import { addressesService } from "../../services/addressesService";
import { ordersService } from "../../services/ordersService";
import { settingsService } from "../../services/settingsService";
import { storageService } from "../../services/storageService";
import { zonesService } from "../../services/zonesService";
import type {
  Address,
  DeliveryZone,
  PaymentMethod,
  StoreSettings,
} from "../../types/database";

export default function CheckoutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { items, totals, clearCart } = useCart();
  const { showToast } = useToast();

  const [paymentSettings, setPaymentSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [customerName, setCustomerName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [addressLine, setAddressLine] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [rxFiles, setRxFiles] = useState<File[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [rxError, setRxError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      settingsService.getPaymentSettings(),
      zonesService.listActiveZones(),
      user ? addressesService.listAddresses(user.id) : Promise.resolve([]),
    ])
      .then(([st, zn, addrs]) => {
        setPaymentSettings(st);
        setZones(zn);
        setSavedAddresses(addrs);
        if (zn.length > 0 && !area) setArea(zn[0].name);
        const def = addrs.find((a) => a.is_default) || addrs[0];
        if (def) {
          setCustomerName(def.full_name);
          setPhone(def.phone);
          setAddressLine(def.address_line);
          setCity(def.city || "");
          if (def.area) setArea(def.area);
        } else if (profile) {
          setCustomerName(profile.full_name);
          if (profile.phone) setPhone(profile.phone);
        }
      })
      .catch(() => {});
  }, [user, profile]);

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <EmptyState
          icon="shopping_cart"
          title={t("cart.emptyTitle")}
          description={t("cart.emptyDesc")}
          action={
            <Link to="/shop">
              <Button variant="primary">{t("cart.startShopping")}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const allPaymentOptions: {
    id: PaymentMethod;
    label: string;
    enabled: boolean;
    details?: string;
  }[] = [
    { id: "cod", label: t("checkout.cod"), enabled: paymentSettings.cod_enabled },
    {
      id: "jazzcash",
      label: t("checkout.jazzcash"),
      enabled: paymentSettings.jazzcash_enabled,
      details: paymentSettings.jazzcash_number
        ? `JazzCash Account: ${paymentSettings.jazzcash_number}`
        : "Transfer to store JazzCash number and share screenshot on WhatsApp.",
    },
    {
      id: "easypaisa",
      label: t("checkout.easypaisa"),
      enabled: paymentSettings.easypaisa_enabled,
      details: paymentSettings.easypaisa_number
        ? `Easypaisa Account: ${paymentSettings.easypaisa_number}`
        : "Transfer to store Easypaisa number and share screenshot on WhatsApp.",
    },
    {
      id: "bank_transfer",
      label: t("checkout.bankTransfer"),
      enabled: paymentSettings.bank_transfer_enabled,
      details: [
        paymentSettings.bank_name && `Bank: ${paymentSettings.bank_name}`,
        paymentSettings.bank_account_title &&
          `Title: ${paymentSettings.bank_account_title}`,
        paymentSettings.bank_iban && `IBAN: ${paymentSettings.bank_iban}`,
      ]
        .filter(Boolean)
        .join(" · "),
    },
  ];
  const paymentOptions = allPaymentOptions.filter((o) => o.enabled);

  const selectedPaymentObj = paymentOptions.find((o) => o.id === paymentMethod);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsed = checkoutSchema.safeParse({
      customer_name: customerName,
      phone,
      address_line: addressLine,
      area,
      city,
      delivery_notes: deliveryNotes,
      payment_method: paymentMethod,
    });

    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    let rxFileValidation: string | null = null;
    if (totals.hasPrescriptionItem) {
      rxFileValidation = validatePrescriptionFiles(rxFiles);
    }

    setErrors(nextErrors);
    setRxError(rxFileValidation || undefined);
    if (!parsed.success || rxFileValidation) return;

    setSubmitting(true);
    try {
      const uploadedFiles = [];
      if (totals.hasPrescriptionItem) {
        for (const file of rxFiles) {
          const uploaded = await storageService.uploadPrescriptionFile(
            user.id,
            file
          );
          uploadedFiles.push(uploaded);
        }
      }

      const result = await ordersService.createOrder({
        userId: user.id,
        items: items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
        customer_name: parsed.data.customer_name,
        phone: parsed.data.phone,
        address_line: parsed.data.address_line,
        city: parsed.data.city,
        area: parsed.data.area,
        delivery_notes: parsed.data.delivery_notes,
        payment_method: parsed.data.payment_method,
        prescription_files: uploadedFiles,
      });

      clearCart();
      showToast(`Order ${result.order_number} placed!`, "success");
      navigate(`/order-confirmation/${result.order_number}`);
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = buildWhatsappCartUrl(
    paymentSettings.whatsapp_number,
    items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      unitPrice: i.product.effective_price,
    })),
    totals.subtotal,
    totals.deliveryFee,
    totals.total,
    {
      name: customerName,
      phone,
      address: addressLine,
      paymentMethod: selectedPaymentObj?.label,
    }
  );

  const summaryBlock = (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-[#D8E5DE]">
        {items.map(({ product, quantity, lineTotal }) => (
          <li
            key={product.id}
            className="py-2.5 flex items-center justify-between gap-2 text-sm"
          >
            <div className="min-w-0">
              <p className="font-medium text-[#14261F] truncate">
                {product.name}
              </p>
              <p className="text-xs text-[#5E7068] tabular-nums">
                {formatRs(product.effective_price)} × {quantity}
              </p>
            </div>
            <span className="font-semibold text-[#14261F] tabular-nums shrink-0">
              {formatRs(lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <div className="border-t border-[#D8E5DE] pt-3 flex flex-col gap-2 text-sm">
        <div className="flex justify-between">
          <span className="text-[#5E7068]">{t("cart.subtotal")}</span>
          <span className="font-semibold tabular-nums">
            {formatRs(totals.subtotal)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5E7068]">{t("cart.delivery")}</span>
          <span className="font-semibold tabular-nums">
            {totals.deliveryFee === 0
              ? t("cart.free")
              : formatRs(totals.deliveryFee)}
          </span>
        </div>
        <div className="flex justify-between text-base font-bold text-[#14261F] pt-1 border-t border-[#D8E5DE]">
          <span>{t("cart.total")}</span>
          <span className="tabular-nums">{formatRs(totals.total)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
          {t("checkout.title")}
        </h1>

        {/* Progress Stepper: 1 Delivery (current), 2 Payment, 3 Review */}
        <ol className="flex items-center gap-3 text-xs sm:text-sm font-medium">
          <li className="flex items-center gap-1.5 text-[#12805C] font-semibold">
            <span className="h-6 w-6 rounded-full bg-[#12805C] text-white flex items-center justify-center text-xs">
              1
            </span>
            <span>{t("checkout.step1")}</span>
          </li>
          <span className="text-[#D8E5DE]">—</span>
          <li className="flex items-center gap-1.5 text-[#5E7068]">
            <span className="h-6 w-6 rounded-full border border-[#D8E5DE] bg-white flex items-center justify-center text-xs">
              2
            </span>
            <span>{t("checkout.step2")}</span>
          </li>
          <span className="text-[#D8E5DE]">—</span>
          <li className="flex items-center gap-1.5 text-[#5E7068]">
            <span className="h-6 w-6 rounded-full border border-[#D8E5DE] bg-white flex items-center justify-center text-xs">
              3
            </span>
            <span>{t("checkout.step3")}</span>
          </li>
        </ol>
      </div>

      {/* Mobile Collapsible Summary */}
      <div className="lg:hidden mb-5 bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-sm font-semibold text-[#14261F]"
        >
          <span>
            {t("checkout.orderSummary")} ({items.length})
          </span>
          <span className="flex items-center gap-2 tabular-nums">
            {formatRs(totals.total)}
            <span className="material-symbols-outlined text-[20px]">
              {mobileSummaryOpen ? "expand_less" : "expand_more"}
            </span>
          </span>
        </button>
        {mobileSummaryOpen && (
          <div className="px-4 pb-4 border-t border-[#D8E5DE]">{summaryBlock}</div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
      >
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Delivery Form */}
          <section className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-[#14261F]">
              Delivery details
            </h2>

            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.full_name);
                      setPhone(addr.phone);
                      setAddressLine(addr.address_line);
                      setCity(addr.city || "");
                      if (addr.area) setArea(addr.area);
                    }}
                    className="rounded-full border border-[#D8E5DE] bg-[#F6F9F7] px-3 py-1.5 text-xs font-medium text-[#14261F] hover:border-[#12805C] hover:bg-[#E6F4EE]"
                  >
                    Use {addr.label} ({addr.area || addr.city})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t("checkout.fullName")}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                error={errors.customer_name}
                required
              />
              <Input
                label={t("checkout.phone")}
                placeholder="03001234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={errors.phone}
                required
              />
            </div>

            <Input
              label={t("checkout.address")}
              placeholder="House / Street / Landmark"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              error={errors.address_line}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {zones.length > 0 ? (
                <Select
                  label={t("checkout.zone")}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  error={errors.area}
                >
                  <option value="">Select delivery zone</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.name}>
                      {z.name}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  label={t("checkout.zone")}
                  placeholder="Enter your area / neighbourhood"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  error={errors.area}
                  required
                />
              )}
              <Input
                label={t("checkout.city")}
                placeholder="Enter your city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={errors.city}
                required
              />
            </div>

            <Textarea
              label={t("checkout.notes")}
              rows={2}
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              error={errors.delivery_notes}
            />
          </section>

          {/* Payment Options */}
          <section className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-[#14261F]">
              {t("checkout.paymentTitle")}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentOptions.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-3 rounded-[10px] border p-4 cursor-pointer transition-colors ${
                    paymentMethod === opt.id
                      ? "border-[#12805C] bg-[#E6F4EE]/60"
                      : "border-[#D8E5DE] bg-white hover:bg-[#F6F9F7]"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="accent-[#12805C]"
                  />
                  <span className="text-sm font-semibold text-[#14261F]">
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>

            {selectedPaymentObj?.details && (
              <div className="rounded-[10px] bg-[#E6F4EE] border border-[#BCE2D2] p-3.5 text-sm text-[#0B5D43]">
                {selectedPaymentObj.details}
              </div>
            )}
          </section>

          {/* Prescription Upload (only when cart has prescription items) */}
          {totals.hasPrescriptionItem && (
            <section className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#D64545] text-[22px]">
                  clinical_notes
                </span>
                <h2 className="text-lg font-semibold text-[#14261F]">
                  {t("checkout.rxUploadTitle")}
                </h2>
              </div>
              <p className="text-sm text-[#5E7068]">
                {t("checkout.rxUploadDesc")}
              </p>
              <FileDropzone
                files={rxFiles}
                onChange={(f) => {
                  setRxFiles(f);
                  setRxError(undefined);
                }}
                error={rxError}
              />
            </section>
          )}
        </div>

        {/* Sticky Desktop Order Summary */}
        <aside className="hidden lg:flex flex-col gap-4 bg-white border border-[#D8E5DE] rounded-[12px] p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] sticky top-28">
          <h2 className="text-lg font-semibold text-[#14261F]">
            {t("checkout.orderSummary")}
          </h2>
          {summaryBlock}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full mt-2"
          >
            {t("checkout.placeOrder")}
          </Button>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="whatsapp" size="lg" className="w-full">
              <span className="material-symbols-outlined text-[20px]">chat</span>
              {t("checkout.completeWhatsapp")}
            </Button>
          </a>
        </aside>

        {/* Mobile Submit Buttons */}
        <div className="lg:hidden flex flex-col gap-2.5">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="w-full"
          >
            {t("checkout.placeOrder")}
          </Button>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="whatsapp" size="lg" className="w-full">
              <span className="material-symbols-outlined text-[20px]">chat</span>
              {t("checkout.completeWhatsapp")}
            </Button>
          </a>
        </div>
      </form>
    </div>
  );
}
