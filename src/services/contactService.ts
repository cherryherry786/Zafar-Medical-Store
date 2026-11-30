import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";

export const contactService = {
  async sendContactMessage(input: {
    name: string;
    phone?: string;
    message: string;
    website?: string;
  }): Promise<void> {
    // Honeypot trap: silently accept bot submissions without writing
    if (input.website && input.website.trim().length > 0) {
      return;
    }

    if (supabase) {
      const { error } = await supabase.from("contact_messages").insert({
        name: input.name.trim(),
        phone: input.phone?.trim() || null,
        message: input.message.trim(),
      } as never);
      if (error) throw toFriendlyError(error);
      return;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      db.contact_messages.unshift({
        id: `msg-${Date.now()}`,
        name: input.name.trim(),
        phone: input.phone?.trim() || null,
        message: input.message.trim(),
        status: "new",
        created_at: new Date().toISOString(),
      });
      saveDemoDb(db);
      return;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
