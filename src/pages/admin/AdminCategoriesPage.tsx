import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Input, Select } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { categoriesService } from "../../services/categoriesService";
import type { CategoryCount } from "../../types/database";

const CATEGORY_ICONS = [
  { value: "medication", label: "Medicines (Pill)" },
  { value: "healing", label: "First Aid / Pain" },
  { value: "child_care", label: "Baby Care" },
  { value: "monitor_heart", label: "Health Devices" },
  { value: "vital_signs", label: "Vitamins & Nutrition" },
  { value: "sanitizer", label: "Personal Hygiene" },
  { value: "local_hospital", label: "General Care" },
  { value: "bloodtype", label: "Diabetes & Care" },
];

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryCount | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameUr, setNameUr] = useState("");
  const [icon, setIcon] = useState("medication");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CategoryCount | null>(null);

  const loadCategories = async () => {
    setLoading(true);
    try {
      setCategories(await categoriesService.adminListCategories());
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setNameEn("");
    setNameUr("");
    setIcon("medication");
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryCount) => {
    setEditing(cat);
    setNameEn(cat.name_en);
    setNameUr(cat.name_ur || "");
    setIcon(cat.icon);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (nameEn.trim().length < 2) {
      showToast("English category name is required.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await categoriesService.updateCategory(editing.id, {
          name_en: nameEn.trim(),
          name_ur: nameUr.trim() || null,
          icon,
        });
        showToast("Category updated.", "success");
      } else {
        await categoriesService.createCategory({
          name_en: nameEn.trim(),
          name_ur: nameUr.trim() || null,
          icon,
        });
        showToast("Category added.", "success");
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const moveCategory = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setCategories(next);
    try {
      await categoriesService.reorderCategories(next.map((c) => c.id));
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await categoriesService.deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
      showToast("Category deleted.", "success");
      await loadCategories();
    } catch (err) {
      setDeleteTarget(null);
      showToast(toFriendlyError(err).message, "error");
    }
  };

  return (
    <div className="max-w-4xl flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14261F]">Categories</h1>
          <p className="text-sm text-[#5E7068]">
            Manage store categories in English and Urdu.
          </p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add category
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-[#5E7068]">Loading categories...</p>
      ) : (
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] divide-y divide-[#D8E5DE] shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              className="p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    {cat.icon}
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14261F]">
                    {cat.name_en}
                    {cat.name_ur && (
                      <span className="ms-2 font-urdu text-xs text-[#5E7068]">
                        ({cat.name_ur})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#5E7068] tabular-nums">
                    {cat.product_count} product(s)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCategory(idx, -1)}
                  aria-label={`Move ${cat.name_en} up`}
                  className="h-8 w-8 rounded-[8px] border border-[#D8E5DE] flex items-center justify-center text-[#5E7068] disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    arrow_upward
                  </span>
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1}
                  onClick={() => moveCategory(idx, 1)}
                  aria-label={`Move ${cat.name_en} down`}
                  className="h-8 w-8 rounded-[8px] border border-[#D8E5DE] flex items-center justify-center text-[#5E7068] disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    arrow_downward
                  </span>
                </button>
                <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(cat)}
                  className="text-[#D64545]"
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit category" : "Add category"}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <Input
            label="English name"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            required
          />
          <Input
            label="Urdu name (optional)"
            value={nameUr}
            onChange={(e) => setNameUr(e.target.value)}
            dir="rtl"
          />
          <Select
            label="Icon"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
          >
            {CATEGORY_ICONS.map((ic) => (
              <option key={ic.value} value={ic.value}>
                {ic.label}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save category
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete category"
        message={
          deleteTarget && deleteTarget.product_count > 0
            ? `"${deleteTarget.name_en}" still contains ${deleteTarget.product_count} product(s). Move or delete those products first.`
            : `Delete category "${deleteTarget?.name_en}"?`
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
