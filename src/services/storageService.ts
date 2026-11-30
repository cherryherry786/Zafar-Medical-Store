import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import { validateProductImageFile } from "../lib/validators";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export const storageService = {
  async uploadPrescriptionFile(
    userId: string,
    file: File
  ): Promise<{
    file_path: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    preview_url?: string;
  }> {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());
    const filePath = `${userId}/${uid}-${safeName}`;

    if (supabase) {
      const { error } = await supabase.storage
        .from("prescriptions")
        .upload(filePath, file, { contentType: file.type, upsert: false });
      if (error) throw toFriendlyError(error);
      return {
        file_path: filePath,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      };
    }

    if (import.meta.env.DEV) {
      const previewUrl = await readFileAsDataUrl(file);
      return {
        file_path: filePath,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
        preview_url: previewUrl,
      };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async getSignedPrescriptionUrl(
    filePath: string,
    fallbackUrl?: string
  ): Promise<string> {
    if (supabase) {
      const { data, error } = await supabase.storage
        .from("prescriptions")
        .createSignedUrl(filePath, 60 * 60);
      if (error) throw toFriendlyError(error);
      return data.signedUrl;
    }
    if (import.meta.env.DEV) {
      return fallbackUrl || "";
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async uploadProductImage(productId: string, file: File): Promise<string> {
    const validationErr = validateProductImageFile(file);
    if (validationErr) {
      throw new AppError(validationErr, "INVALID_IMAGE");
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());
    const path = `${productId}/${uid}-${safeName}`;

    if (supabase) {
      const { error } = await supabase.storage
        .from("product-images")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw toFriendlyError(error);
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      return data.publicUrl;
    }

    if (import.meta.env.DEV) {
      return readFileAsDataUrl(file);
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async uploadBanner(file: File): Promise<string> {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());
    const path = `${uid}-${safeName}`;

    if (supabase) {
      const { error } = await supabase.storage
        .from("banner-images")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw toFriendlyError(error);
      const { data } = supabase.storage.from("banner-images").getPublicUrl(path);
      return data.publicUrl;
    }

    if (import.meta.env.DEV) {
      return readFileAsDataUrl(file);
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
