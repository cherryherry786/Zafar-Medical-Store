import { z } from "zod";
import {
  ALLOWED_PRESCRIPTION_MIME_TYPES,
  ALLOWED_PRODUCT_IMAGE_MIME_TYPES,
  MAX_PRESCRIPTION_FILE_BYTES,
  MAX_PRESCRIPTION_FILES,
  MAX_PRODUCT_IMAGE_BYTES,
} from "../config/constants";

export function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[,()%*\\]/g, "").trim();
}

export function generateProductSlug(
  name: string,
  randomSuffixFn?: () => string
): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (base) return base;
  const suffix = randomSuffixFn
    ? randomSuffixFn()
    : Math.random().toString(36).slice(2, 8).padEnd(6, "0").slice(0, 6);
  return `product-${suffix}`;
}

export function validateProductImageFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (
    !ALLOWED_PRODUCT_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_PRODUCT_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return `"${file.name}" must be a JPEG, PNG, or WebP image.`;
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 5 MB size limit.`;
  }
  return null;
}

export function normalizePakistaniPhone(raw: string): string {
  const cleaned = raw.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+92")) {
    return "0" + cleaned.slice(3);
  }
  if (cleaned.startsWith("92") && cleaned.length === 12) {
    return "0" + cleaned.slice(2);
  }
  return cleaned;
}

export const phoneSchema = z
  .string()
  .transform((val) => normalizePakistaniPhone(val))
  .refine((val) => /^03\d{9}$/.test(val), {
    message: "Enter a valid Pakistani mobile number (03XXXXXXXXX).",
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  remember: z.boolean().optional(),
});

export const signUpSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must be 2 to 80 characters.")
      .max(80, "Full name must be 2 to 80 characters."),
    phone: phoneSchema,
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(6, "Confirm your password."),
    agreeTerms: z.literal(true, {
      error: "Please accept the Terms and Privacy Policy.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const checkoutSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(2, "Full name must be 2 to 80 characters.")
    .max(80, "Full name must be 2 to 80 characters."),
  phone: phoneSchema,
  address_line: z
    .string()
    .trim()
    .min(8, "Address must be 8 to 250 characters.")
    .max(250, "Address must be 8 to 250 characters."),
  area: z.string().trim().min(1, "Please select a delivery zone."),
  city: z.string().trim().min(2, "Please enter your city."),
  delivery_notes: z.string().trim().max(250, "Max 250 characters.").optional(),
  payment_method: z.enum(["cod", "jazzcash", "easypaisa", "bank_transfer"]),
});

export const addressSchema = z.object({
  label: z.string().trim().min(2, "Label is required.").max(40),
  full_name: z.string().trim().min(2, "Name is required.").max(80),
  phone: phoneSchema,
  address_line: z
    .string()
    .trim()
    .min(8, "Address must be 8 to 250 characters.")
    .max(250),
  city: z.string().trim().min(2, "City is required.").max(80),
  area: z.string().trim().min(1, "Select a delivery zone."),
  notes: z.string().trim().max(250).optional(),
  is_default: z.boolean().optional(),
});

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be 2 to 80 characters.")
    .max(80, "Name must be 2 to 80 characters."),
  phone: phoneSchema.optional().or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(5, "Message must be 5 to 1000 characters.")
    .max(1000, "Message must be 5 to 1000 characters."),
  website: z.string().optional(), // honeypot
});

export const prescriptionUploadSchema = z.object({
  customer_name: z.string().trim().min(2, "Full name is required.").max(80),
  phone: phoneSchema,
  address_line: z
    .string()
    .trim()
    .min(8, "Delivery address must be 8 to 250 characters.")
    .max(250),
  notes: z.string().trim().max(250).optional(),
});

export function validatePrescriptionFiles(files: File[]): string | null {
  if (files.length === 0) {
    return "Please attach at least one prescription file.";
  }
  if (files.length > MAX_PRESCRIPTION_FILES) {
    return `You can upload up to ${MAX_PRESCRIPTION_FILES} files.`;
  }
  for (const file of files) {
    if (
      !ALLOWED_PRESCRIPTION_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_PRESCRIPTION_MIME_TYPES)[number]
      )
    ) {
      return `"${file.name}" must be a JPEG, PNG, or PDF file.`;
    }
    if (file.size > MAX_PRESCRIPTION_FILE_BYTES) {
      return `"${file.name}" exceeds the 10 MB size limit.`;
    }
  }
  return null;
}
