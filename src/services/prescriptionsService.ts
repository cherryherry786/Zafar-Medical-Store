import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type {
  Prescription,
  PrescriptionFile,
  PrescriptionStatus,
} from "../types/database";

export interface PrescriptionBundle extends Prescription {
  files: PrescriptionFile[];
}

export const prescriptionsService = {
  async uploadPrescription(input: {
    userId: string;
    customer_name: string;
    phone: string;
    address_line: string;
    notes?: string;
    files: {
      file_path: string;
      file_name: string;
      mime_type: string;
      size_bytes: number;
      preview_url?: string;
    }[];
  }): Promise<Prescription> {
    if (supabase) {
      const { data: rx, error } = await supabase
        .from("prescriptions")
        .insert({
          user_id: input.userId,
          customer_name: input.customer_name,
          phone: input.phone,
          address_line: input.address_line,
          notes: input.notes || null,
        } as never)
        .select()
        .single();
      if (error) throw toFriendlyError(error);
      const created = rx as Prescription;
      const { error: fileErr } = await supabase.from("prescription_files").insert(
        input.files.map((f) => ({
          prescription_id: created.id,
          file_path: f.file_path,
          file_name: f.file_name,
          mime_type: f.mime_type,
          size_bytes: f.size_bytes,
        })) as never
      );
      if (fileErr) throw toFriendlyError(fileErr);
      return created;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const now = new Date().toISOString();
      const rx: Prescription = {
        id: `rx-${Date.now()}`,
        user_id: input.userId,
        order_id: null,
        order_number: null,
        customer_name: input.customer_name,
        phone: input.phone,
        address_line: input.address_line,
        notes: input.notes || null,
        status: "new",
        pharmacist_note: null,
        reviewed_by: null,
        reviewed_at: null,
        created_at: now,
      };
      db.prescriptions.unshift(rx);
      input.files.forEach((f, idx) => {
        db.prescription_files.push({
          id: `rxf-${Date.now()}-${idx}`,
          prescription_id: rx.id,
          file_path: f.file_path,
          file_name: f.file_name,
          mime_type: f.mime_type,
          size_bytes: f.size_bytes,
          created_at: now,
          signed_url: f.preview_url,
        });
      });
      saveDemoDb(db);
      return rx;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async listMyPrescriptions(userId: string): Promise<PrescriptionBundle[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("prescriptions")
        .select("*, prescription_files(*), orders(order_number)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw toFriendlyError(error);
      return (data || []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Prescription),
        order_number:
          (row.orders as { order_number?: string } | null)?.order_number ?? null,
        files: (row.prescription_files as PrescriptionFile[]) || [],
      }));
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      return db.prescriptions
        .filter((p) => p.user_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((p) => ({
          ...p,
          files: db.prescription_files.filter((f) => f.prescription_id === p.id),
        }));
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminListPrescriptions(
    statusFilter: PrescriptionStatus | "all" = "all"
  ): Promise<PrescriptionBundle[]> {
    if (supabase) {
      let query = supabase
        .from("prescriptions")
        .select("*, prescription_files(*), orders(order_number)")
        .order("created_at", { ascending: false });
      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }
      const { data, error } = await query;
      if (error) throw toFriendlyError(error);
      return (data || []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Prescription),
        order_number:
          (row.orders as { order_number?: string } | null)?.order_number ?? null,
        files: (row.prescription_files as PrescriptionFile[]) || [],
      }));
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      let list = [...db.prescriptions];
      if (statusFilter !== "all") {
        list = list.filter((p) => p.status === statusFilter);
      }
      return list
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((p) => ({
          ...p,
          files: db.prescription_files.filter((f) => f.prescription_id === p.id),
        }));
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminReviewPrescription(
    prescriptionId: string,
    status: Exclude<PrescriptionStatus, "new">,
    note?: string
  ): Promise<void> {
    if (supabase) {
      const { error } = await supabase.rpc("admin_review_prescription", {
        p_prescription_id: prescriptionId,
        p_status: status,
        p_note: note || null,
      } as never);
      if (error) throw toFriendlyError(error);
      return;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const rx = db.prescriptions.find((p) => p.id === prescriptionId);
      if (!rx) throw new AppError("Prescription not found.", "NOT_FOUND");
      const now = new Date().toISOString();
      rx.status = status;
      rx.pharmacist_note = note || null;
      rx.reviewed_by = "user-admin";
      rx.reviewed_at = now;

      if (rx.order_id) {
        const order = db.orders.find((o) => o.id === rx.order_id);
        if (order) {
          order.prescription_status = status;
          order.updated_at = now;
          db.order_status_history.push({
            id: db.order_status_history.length + 1,
            order_id: order.id,
            status: `prescription_${status}`,
            note: note
              ? `Prescription ${status.replace(/_/g, " ")}: ${note}`
              : `Prescription ${status.replace(/_/g, " ")}`,
            changed_by: "user-admin",
            created_at: now,
          });
        }
      }
      saveDemoDb(db);
      return;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
