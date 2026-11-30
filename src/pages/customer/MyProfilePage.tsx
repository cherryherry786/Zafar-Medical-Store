import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { StatusPill } from "../../components/ui/StatusPill";
import { STORAGE_KEYS } from "../../config/constants";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { applyDocumentLanguage } from "../../i18n";
import { toFriendlyError } from "../../lib/errors";
import { formatDatePK } from "../../lib/format";
import { addressSchema, phoneSchema } from "../../lib/validators";
import { addressesService } from "../../services/addressesService";
import {
  prescriptionsService,
  type PrescriptionBundle,
} from "../../services/prescriptionsService";
import { profilesService } from "../../services/profilesService";
import { zonesService } from "../../services/zonesService";
import type { Address, DeliveryZone } from "../../types/database";

type TabId = "profile" | "addresses" | "prescriptions" | "security";

export default function MyProfilePage() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile, refreshProfile, signOut, updatePassword } = useAuth();
  const { showToast } = useToast();

  const rawTab = (searchParams.get("tab") || "profile") as TabId;
  const activeTab: TabId = ["profile", "addresses", "prescriptions", "security"].includes(
    rawTab
  )
    ? rawTab
    : "profile";

  const setTab = (tab: TabId) => setSearchParams({ tab });

  // Profile tab
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Addresses tab
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState<Address | null>(null);
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    full_name: "",
    phone: "",
    address_line: "",
    city: "Your city",
    area: "",
    notes: "",
    is_default: false,
  });
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});
  const [savingAddr, setSavingAddr] = useState(false);
  const [deleteAddrId, setDeleteAddrId] = useState<string | null>(null);

  // Prescriptions tab
  const [prescriptions, setPrescriptions] = useState<PrescriptionBundle[]>([]);
  const [loadingRx, setLoadingRx] = useState(false);

  // Security tab
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone || "");
    }
  }, [profile]);

  const loadAddresses = async () => {
    if (!user) return;
    const [list, zn] = await Promise.all([
      addressesService.listAddresses(user.id),
      zonesService.listActiveZones(),
    ]);
    setAddresses(list);
    setZones(zn);
  };

  useEffect(() => {
    if (!user) return;
    loadAddresses().catch(() => {});
    setLoadingRx(true);
    prescriptionsService
      .listMyPrescriptions(user.id)
      .then(setPrescriptions)
      .catch(() => {})
      .finally(() => setLoadingRx(false));
  }, [user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (fullName.trim().length < 2) {
      showToast("Full name must be at least 2 characters.", "error");
      return;
    }
    const phoneCheck = phoneSchema.safeParse(phone);
    if (!phoneCheck.success) {
      showToast(phoneCheck.error.issues[0].message, "error");
      return;
    }
    setSavingProfile(true);
    try {
      await profilesService.updateProfile(user.id, {
        full_name: fullName.trim(),
        phone: phoneCheck.data,
      });
      await refreshProfile();
      showToast("Profile updated.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddr(null);
    setAddrErrors({});
    setAddrForm({
      label: "Home",
      full_name: profile?.full_name || "",
      phone: profile?.phone || "",
      address_line: "",
      city: "Your city",
      area: zones[0]?.name || "",
      notes: "",
      is_default: addresses.length === 0,
    });
    setAddrModalOpen(true);
  };

  const openEditAddress = (addr: Address) => {
    setEditingAddr(addr);
    setAddrErrors({});
    setAddrForm({
      label: addr.label,
      full_name: addr.full_name,
      phone: addr.phone,
      address_line: addr.address_line,
      city: addr.city,
      area: addr.area,
      notes: addr.notes || "",
      is_default: addr.is_default,
    });
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const parsed = addressSchema.safeParse(addrForm);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setAddrErrors(errs);
      return;
    }
    setAddrErrors({});
    setSavingAddr(true);
    try {
      await addressesService.saveAddress(
        user.id,
        {
          label: parsed.data.label,
          full_name: parsed.data.full_name,
          phone: parsed.data.phone,
          address_line: parsed.data.address_line,
          city: parsed.data.city,
          area: parsed.data.area,
          notes: parsed.data.notes || null,
          is_default: Boolean(parsed.data.is_default),
        },
        editingAddr?.id
      );
      await loadAddresses();
      setAddrModalOpen(false);
      showToast("Address saved.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async () => {
    if (!user || !deleteAddrId) return;
    try {
      await addressesService.deleteAddress(user.id, deleteAddrId);
      setDeleteAddrId(null);
      await loadAddresses();
      showToast("Address removed.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("Password must be at least 6 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password updated.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLanguageChange = async (lang: "en" | "ur") => {
    await i18n.changeLanguage(lang);
    applyDocumentLanguage(lang, false);
    window.localStorage.setItem(STORAGE_KEYS.LANG, lang);
    if (user) {
      await profilesService.setPreferredLanguage(user.id, lang).catch(() => {});
    }
    showToast(
      lang === "ur" ? "Language switched to Urdu." : "Language switched to English.",
      "success"
    );
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: "profile", label: "Personal info", icon: "person" },
    { id: "addresses", label: "Saved addresses", icon: "location_on" },
    { id: "prescriptions", label: "My prescriptions", icon: "clinical_notes" },
    { id: "security", label: "Security & language", icon: "lock" },
  ];

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-6 md:py-10">
      <h1 className="text-2xl md:text-3xl font-bold text-[#14261F] mb-6">
        My account
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Sidebar / Mobile Menu */}
        <aside className="bg-white border border-[#D8E5DE] rounded-[12px] p-2 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTab(tab.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] text-sm font-medium text-start transition-colors ${
                activeTab === tab.id
                  ? "bg-[#E6F4EE] text-[#12805C] font-semibold"
                  : "text-[#14261F] hover:bg-[#F6F9F7]"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] text-sm font-medium text-[#D64545] hover:bg-[#FDECEC] text-start mt-1 border-t border-[#D8E5DE]"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>Log out</span>
          </button>
        </aside>

        {/* Tab Content */}
        <div className="md:col-span-3 bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4 max-w-lg">
              <h2 className="text-lg font-semibold text-[#14261F]">
                Personal information
              </h2>
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                required
              />
              <Input
                label="Email"
                value={profile?.email || user?.email || ""}
                disabled
              />
              <div>
                <Button type="submit" variant="primary" loading={savingProfile}>
                  Save changes
                </Button>
              </div>
            </form>
          )}

          {activeTab === "addresses" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#14261F]">
                  Saved addresses
                </h2>
                <Button variant="primary" size="sm" onClick={openAddAddress}>
                  <span className="material-symbols-outlined text-[18px]">
                    add
                  </span>
                  Add address
                </Button>
              </div>

              {addresses.length === 0 ? (
                <EmptyState
                  icon="location_on"
                  title="No saved addresses"
                  description="Add a delivery address to speed up checkout."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-[10px] border border-[#D8E5DE] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-sm font-bold text-[#14261F]">
                            {addr.label}
                          </span>
                          {addr.is_default && <StatusPill status="active" />}
                        </div>
                        <p className="text-sm font-medium text-[#14261F]">
                          {addr.full_name}
                        </p>
                        <p className="text-xs text-[#5E7068]">{addr.phone}</p>
                        <p className="text-xs text-[#5E7068] mt-1">
                          {addr.address_line}, {addr.area}, {addr.city}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-[#D8E5DE]">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditAddress(addr)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteAddrId(addr.id)}
                          className="text-[#D64545]"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "prescriptions" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#14261F]">
                  My prescriptions
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/upload-prescription")}
                >
                  Upload new
                </Button>
              </div>

              {loadingRx ? (
                <p className="text-sm text-[#5E7068]">Loading prescriptions...</p>
              ) : prescriptions.length === 0 ? (
                <EmptyState
                  icon="clinical_notes"
                  title="No prescriptions uploaded"
                  description="Prescriptions you upload during checkout or directly will appear here."
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="rounded-[10px] border border-[#D8E5DE] p-4 flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#14261F]">
                            {rx.order_number
                              ? `Order ${rx.order_number}`
                              : "Direct prescription upload"}
                          </p>
                          <p className="text-xs text-[#5E7068]">
                            {formatDatePK(rx.created_at)} · {rx.files.length}{" "}
                            file(s)
                          </p>
                        </div>
                        <StatusPill status={rx.status} />
                      </div>
                      {rx.pharmacist_note && (
                        <p className="text-xs text-[#0B5D43] bg-[#E6F4EE] rounded-[8px] px-3 py-2">
                          Pharmacist note: {rx.pharmacist_note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "security" && (
            <div className="flex flex-col gap-8 max-w-lg">
              <div>
                <h2 className="text-lg font-semibold text-[#14261F] mb-3">
                  Language preference
                </h2>
                <div className="inline-flex items-center rounded-[10px] border border-[#D8E5DE] bg-[#F6F9F7] p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange("en")}
                    className={`px-4 py-2 rounded-[8px] text-sm font-semibold ${
                      i18n.language !== "ur"
                        ? "bg-[#12805C] text-white"
                        : "text-[#5E7068]"
                    }`}
                  >
                    English (LTR)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange("ur")}
                    className={`px-4 py-2 rounded-[8px] text-sm font-semibold ${
                      i18n.language === "ur"
                        ? "bg-[#12805C] text-white"
                        : "text-[#5E7068]"
                    }`}
                  >
                    اردو (RTL)
                  </button>
                </div>
              </div>

              <form
                onSubmit={handlePasswordChange}
                className="flex flex-col gap-4 border-t border-[#D8E5DE] pt-6"
              >
                <h2 className="text-lg font-semibold text-[#14261F]">
                  Change password
                </h2>
                <Input
                  label="New password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <div>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={savingPassword}
                  >
                    Update password
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Address Modal */}
      <Modal
        open={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title={editingAddr ? "Edit address" : "Add address"}
      >
        <form onSubmit={handleSaveAddress} noValidate className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Label"
              placeholder="Home / Office"
              value={addrForm.label}
              onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              error={addrErrors.label}
            />
            <Input
              label="City"
              value={addrForm.city}
              onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
              error={addrErrors.city}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full name"
              value={addrForm.full_name}
              onChange={(e) =>
                setAddrForm({ ...addrForm, full_name: e.target.value })
              }
              error={addrErrors.full_name}
            />
            <Input
              label="Phone"
              value={addrForm.phone}
              onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              error={addrErrors.phone}
            />
          </div>
          <Select
            label="Delivery zone"
            value={addrForm.area}
            onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
            error={addrErrors.area}
          >
            <option value="">Select zone</option>
            {zones.map((z) => (
              <option key={z.id} value={z.name}>
                {z.name}
              </option>
            ))}
          </Select>
          <Input
            label="Street address"
            value={addrForm.address_line}
            onChange={(e) =>
              setAddrForm({ ...addrForm, address_line: e.target.value })
            }
            error={addrErrors.address_line}
          />
          <Textarea
            label="Notes (optional)"
            rows={2}
            value={addrForm.notes}
            onChange={(e) => setAddrForm({ ...addrForm, notes: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm text-[#14261F]">
            <input
              type="checkbox"
              checked={addrForm.is_default}
              onChange={(e) =>
                setAddrForm({ ...addrForm, is_default: e.target.checked })
              }
              className="accent-[#12805C] h-4 w-4"
            />
            <span>Set as default address</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setAddrModalOpen(false)}
              disabled={savingAddr}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingAddr}>
              Save address
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteAddrId)}
        onClose={() => setDeleteAddrId(null)}
        onConfirm={handleDeleteAddress}
        title="Delete address"
        message="Remove this saved address from your account?"
        confirmLabel="Delete"
      />
    </div>
  );
}
