import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingsContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { bannersService } from "../../services/bannersService";
import { settingsService } from "../../services/settingsService";
import { storageService } from "../../services/storageService";
import { zonesService } from "../../services/zonesService";
import type { Banner, DeliveryZone, StoreSettings } from "../../types/database";

type SettingsTab = "store" | "delivery" | "payments" | "banners" | "account";

export default function AdminSettingsPage() {
  const { updatePassword } = useAuth();
  const { refreshSettings } = useSettings();
  const { showToast } = useToast();

  const [tab, setTab] = useState<SettingsTab>("store");
  const [form, setForm] = useState<StoreSettings | null>(null);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [newZoneName, setNewZoneName] = useState("");
  const [newBannerTitle, setNewBannerTitle] = useState("");
  const [newBannerLink, setNewBannerLink] = useState("/shop");
  const [newBannerFile, setNewBannerFile] = useState<File | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      settingsService.getPaymentSettings(),
      zonesService.adminListZones(),
      bannersService.adminListBanners(),
    ]).then(([settingsResult, zonesResult, bannersResult]) => {
      if (settingsResult.status === "fulfilled") {
        setForm(settingsResult.value);
      } else {
        showToast(toFriendlyError(settingsResult.reason).message, "error");
      }
      if (zonesResult.status === "fulfilled") setZones(zonesResult.value);
      if (bannersResult.status === "fulfilled") setBanners(bannersResult.value);
    });
  }, []);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      await settingsService.adminUpdateSettings(form);
      await refreshSettings();
      showToast("Settings saved", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddZone = async () => {
    if (!newZoneName.trim()) return;
    try {
      const created = await zonesService.addZone(newZoneName);
      setZones((prev) => [...prev, created]);
      setNewZoneName("");
      showToast("Delivery zone added.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleDeleteZone = async (id: string) => {
    try {
      await zonesService.deleteZone(id);
      setZones((prev) => prev.filter((z) => z.id !== id));
      showToast("Delivery zone removed.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleAddBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBannerTitle.trim()) return;
    setSaving(true);
    try {
      const imageUrl = newBannerFile
        ? await storageService.uploadBanner(newBannerFile)
        : null;
      const created = await bannersService.saveBanner({
        title: newBannerTitle.trim(),
        image_url: imageUrl,
        link_url: newBannerLink.trim() || "/shop",
        is_active: true,
        sort_order: banners.length + 1,
      });
      setBanners((prev) => [...prev, created]);
      setNewBannerTitle("");
      setNewBannerFile(null);
      showToast("Banner added.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBanner = async (b: Banner) => {
    await bannersService.toggleBanner(b.id, !b.is_active);
    setBanners((prev) =>
      prev.map((item) =>
        item.id === b.id ? { ...item, is_active: !b.is_active } : item
      )
    );
  };

  const handleDeleteBanner = async (id: string) => {
    await bannersService.deleteBanner(id);
    setBanners((prev) => prev.filter((b) => b.id !== id));
    showToast("Banner deleted.", "success");
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6 || newPassword !== confirmPassword) {
      showToast("Passwords must match and be at least 6 characters.", "error");
      return;
    }
    setSaving(true);
    try {
      await updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      showToast("Admin password updated.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <p className="text-sm text-[#5E7068]">Loading settings...</p>;
  }

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: "store", label: "Store info" },
    { id: "delivery", label: "Delivery" },
    { id: "payments", label: "Payments" },
    { id: "banners", label: "Homepage banners" },
    { id: "account", label: "Account" },
  ];

  return (
    <div className="max-w-4xl flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14261F]">Settings</h1>
        <p className="text-sm text-[#5E7068]">
          Configure store details, delivery zones, payment options, and banners.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              tab === t.id
                ? "bg-[#12805C] text-white border-[#12805C]"
                : "bg-white text-[#14261F] border-[#D8E5DE] hover:border-[#12805C]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
        {tab === "store" && (
          <form onSubmit={handleSaveSettings} className="flex flex-col gap-4 max-w-xl">
            <Input
              label="Store name"
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
            />
            <Input
              label="Tagline"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <Input
                label="WhatsApp number (digits, e.g. 923000000000)"
                value={form.whatsapp_number}
                onChange={(e) =>
                  setForm({ ...form, whatsapp_number: e.target.value })
                }
              />
            </div>
            <Input
              label="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <Input
              label="Opening hours"
              value={form.opening_hours}
              onChange={(e) =>
                setForm({ ...form, opening_hours: e.target.value })
              }
            />
            <Input
              label="License note"
              value={form.license_note || ""}
              onChange={(e) => setForm({ ...form, license_note: e.target.value })}
            />
            <div>
              <Button type="submit" variant="primary" loading={saving}>
                Save changes
              </Button>
            </div>
          </form>
        )}

        {tab === "delivery" && (
          <div className="flex flex-col gap-6 max-w-xl">
            <form onSubmit={handleSaveSettings} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Delivery fee (Rs)"
                  type="number"
                  value={String(form.delivery_fee)}
                  onChange={(e) =>
                    setForm({ ...form, delivery_fee: Number(e.target.value) || 0 })
                  }
                />
                <Input
                  label="Free delivery threshold (Rs)"
                  type="number"
                  value={String(form.free_delivery_threshold)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      free_delivery_threshold: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <Input
                label="Estimated delivery text"
                value={form.delivery_estimate}
                onChange={(e) =>
                  setForm({ ...form, delivery_estimate: e.target.value })
                }
              />
              <div>
                <Button type="submit" variant="primary" loading={saving}>
                  Save changes
                </Button>
              </div>
            </form>

            <div className="border-t border-[#D8E5DE] pt-5 flex flex-col gap-3">
              <h2 className="text-base font-semibold text-[#14261F]">
                Delivery zones
              </h2>
              <div className="flex gap-2">
                <Input
                  placeholder="Zone name"
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                />
                <Button variant="outline" onClick={handleAddZone}>
                  Add zone
                </Button>
              </div>
              <ul className="divide-y divide-[#D8E5DE]">
                {zones.map((z) => (
                  <li
                    key={z.id}
                    className="py-2 flex items-center justify-between text-sm"
                  >
                    <span>{z.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteZone(z.id)}
                      className="text-xs font-semibold text-[#D64545] hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "payments" && (
          <form onSubmit={handleSaveSettings} className="flex flex-col gap-4 max-w-xl">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.cod_enabled}
                onChange={(e) =>
                  setForm({ ...form, cod_enabled: e.target.checked })
                }
                className="accent-[#12805C] h-4 w-4"
              />
              Cash on delivery enabled
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.jazzcash_enabled}
                onChange={(e) =>
                  setForm({ ...form, jazzcash_enabled: e.target.checked })
                }
                className="accent-[#12805C] h-4 w-4"
              />
              JazzCash enabled
            </label>
            <Input
              label="JazzCash account number"
              value={form.jazzcash_number || ""}
              onChange={(e) =>
                setForm({ ...form, jazzcash_number: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.easypaisa_enabled}
                onChange={(e) =>
                  setForm({ ...form, easypaisa_enabled: e.target.checked })
                }
                className="accent-[#12805C] h-4 w-4"
              />
              Easypaisa enabled
            </label>
            <Input
              label="Easypaisa account number"
              value={form.easypaisa_number || ""}
              onChange={(e) =>
                setForm({ ...form, easypaisa_number: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.bank_transfer_enabled}
                onChange={(e) =>
                  setForm({ ...form, bank_transfer_enabled: e.target.checked })
                }
                className="accent-[#12805C] h-4 w-4"
              />
              Bank transfer enabled
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Bank name"
                value={form.bank_name || ""}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
              />
              <Input
                label="Account title"
                value={form.bank_account_title || ""}
                onChange={(e) =>
                  setForm({ ...form, bank_account_title: e.target.value })
                }
              />
            </div>
            <Input
              label="IBAN"
              value={form.bank_iban || ""}
              onChange={(e) => setForm({ ...form, bank_iban: e.target.value })}
            />
            <div>
              <Button type="submit" variant="primary" loading={saving}>
                Save changes
              </Button>
            </div>
          </form>
        )}

        {tab === "banners" && (
          <div className="flex flex-col gap-6 max-w-xl">
            <form onSubmit={handleAddBanner} className="flex flex-col gap-3">
              <h2 className="text-base font-semibold text-[#14261F]">
                Add homepage banner
              </h2>
              <Input
                label="Banner title"
                value={newBannerTitle}
                onChange={(e) => setNewBannerTitle(e.target.value)}
                placeholder="Free delivery above Rs 2,000"
                required
              />
              <Input
                label="Link path"
                value={newBannerLink}
                onChange={(e) => setNewBannerLink(e.target.value)}
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  setNewBannerFile(e.target.files?.[0] || null)
                }
                className="text-xs text-[#5E7068]"
              />
              <div>
                <Button type="submit" variant="primary" loading={saving}>
                  Add banner
                </Button>
              </div>
            </form>

            <ul className="divide-y divide-[#D8E5DE] border-t border-[#D8E5DE] pt-3">
              {banners.map((b) => (
                <li
                  key={b.id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#14261F]">{b.title}</p>
                    <p className="text-xs text-[#5E7068]">
                      Link: {b.link_url || "/shop"} ·{" "}
                      {b.is_active ? "Active" : "Hidden"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleBanner(b)}
                    >
                      {b.is_active ? "Hide" : "Show"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteBanner(b.id)}
                      className="text-[#D64545]"
                    >
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "account" && (
          <form
            onSubmit={handlePasswordChange}
            className="flex flex-col gap-4 max-w-md"
          >
            <h2 className="text-base font-semibold text-[#14261F]">
              Update admin password
            </h2>
            <Input
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <div>
              <Button type="submit" variant="primary" loading={saving}>
                Update password
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
