import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { FileDropzone } from "../../components/ui/FileDropzone";
import { Input, Textarea } from "../../components/ui/Input";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingsContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import {
  prescriptionUploadSchema,
  validatePrescriptionFiles,
} from "../../lib/validators";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { prescriptionsService } from "../../services/prescriptionsService";
import { storageService } from "../../services/storageService";

export default function UploadPrescriptionPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [files, setFiles] = useState<File[]>([]);
  const [customerName, setCustomerName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [addressLine, setAddressLine] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fileError, setFileError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const whatsappUrl = buildWhatsappGreetingUrl(
    settings.whatsapp_number,
    `Assalam-o-Alaikum Zafar Medical Store, I would like to send my prescription.${
      customerName ? ` Name: ${customerName}` : ""
    }${phone ? `, Phone: ${phone}` : ""}`
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate("/login?next=/upload-prescription");
      return;
    }

    const parsed = prescriptionUploadSchema.safeParse({
      customer_name: customerName,
      phone,
      address_line: addressLine,
      notes,
    });
    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    const fErr = validatePrescriptionFiles(files);
    setErrors(nextErrors);
    setFileError(fErr || undefined);
    if (!parsed.success || fErr) return;

    setSubmitting(true);
    try {
      const uploaded = [];
      for (const file of files) {
        uploaded.push(await storageService.uploadPrescriptionFile(user.id, file));
      }
      await prescriptionsService.uploadPrescription({
        userId: user.id,
        customer_name: parsed.data.customer_name,
        phone: parsed.data.phone,
        address_line: parsed.data.address_line,
        notes: parsed.data.notes,
        files: uploaded,
      });
      setSubmitted(true);
      showToast("Prescription uploaded successfully.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-8 text-center shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <div className="h-14 w-14 rounded-full bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[32px]">
              check_circle
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#14261F] mb-2">
            Prescription received
          </h1>
          <p className="text-sm text-[#5E7068] mb-6">
            Prescription received. We will call you shortly.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/account/profile?tab=prescriptions">
              <Button variant="primary">View my prescriptions</Button>
            </Link>
            <Link to="/shop">
              <Button variant="outline">Back to Shop</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-8 md:py-10">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
          Upload prescription
        </h1>
        <p className="text-sm text-[#5E7068] mt-1">
          Send a clear photo or PDF of your doctor&apos;s prescription and our
          pharmacist will confirm availability and total before delivery.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-2 bg-white border border-[#D8E5DE] rounded-[12px] p-5 md:p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-4"
        >
          <FileDropzone
            files={files}
            onChange={(next) => {
              setFiles(next);
              setFileError(undefined);
            }}
            error={fileError}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <Input
              label="Full name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              error={errors.customer_name}
              placeholder="Ali Khan"
              required
            />
            <Input
              label="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
              placeholder="03001234567"
              required
            />
          </div>

          <Input
            label="Delivery address"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            error={errors.address_line}
            placeholder="House / Street / Landmark"
            required
          />

          <Textarea
            label="Notes for pharmacist (optional)"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Full strip or half course, preferred timing"
          />

          {!user && (
            <div className="rounded-[10px] bg-[#E6F4EE] border border-[#BCE2D2] p-3.5 text-sm text-[#0B5D43]">
              Please{" "}
              <Link
                to="/login?next=/upload-prescription"
                className="font-semibold underline"
              >
                log in
              </Link>{" "}
              to upload directly on the website, or send your prescription on
              WhatsApp below.
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
            >
              Send to pharmacist
            </Button>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="whatsapp" size="lg">
                <span className="material-symbols-outlined text-[20px]">chat</span>
                Send on WhatsApp instead
              </Button>
            </a>
          </div>
        </form>

        <aside className="bg-[#E6F4EE] border border-[#D8E5DE] rounded-[12px] p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[#0B5D43]">
            <span className="material-symbols-outlined text-[22px]">
              tips_and_updates
            </span>
            <h2 className="text-base font-bold">Tips for a clear photo</h2>
          </div>
          <p className="text-sm text-[#14261F] leading-relaxed">
            Use a clear, well-lit photo. Make sure the doctor&apos;s name and
            date are visible.
          </p>
          <ul className="text-xs text-[#5E7068] flex flex-col gap-2 pt-1">
            <li>• Accepted formats: JPEG, PNG, PDF</li>
            <li>• Up to 5 files, max 10 MB per file</li>
            <li>• Our pharmacist reviews prescriptions during store hours</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
