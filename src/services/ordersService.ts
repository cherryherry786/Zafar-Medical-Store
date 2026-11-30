import { ADMIN_PAGE_SIZE } from "../config/constants";
import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import { sanitizePostgrestSearch } from "../lib/validators";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistory,
  PaymentMethod,
  PaymentStatus,
  Prescription,
  PrescriptionFile,
} from "../types/database";

export interface CreateOrderInput {
  userId: string;
  items: { product_id: string; quantity: number }[];
  customer_name: string;
  phone: string;
  address_line: string;
  city: string;
  area: string;
  delivery_notes?: string;
  payment_method: PaymentMethod;
  prescription_files?: {
    file_path: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    preview_url?: string;
  }[];
}

export interface OrderDetailBundle {
  order: Order;
  items: OrderItem[];
  history: OrderStatusHistory[];
  prescription: Prescription | null;
  prescriptionFiles: PrescriptionFile[];
}

export const ordersService = {
  async createOrder(
    input: CreateOrderInput
  ): Promise<{ order_id: string; order_number: string; total: number }> {
    if (supabase) {
      const { data, error } = await supabase.rpc("create_order", {
        p_items: input.items,
        p_customer_name: input.customer_name,
        p_phone: input.phone,
        p_address_line: input.address_line,
        p_city: input.city,
        p_area: input.area,
        p_delivery_notes: input.delivery_notes || null,
        p_payment_method: input.payment_method,
        p_prescription_files: input.prescription_files || [],
      } as never);
      if (error) throw toFriendlyError(error);
      return data as { order_id: string; order_number: string; total: number };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const user = db.profiles.find((p) => p.id === input.userId);
      if (!user)
        throw new AppError("Please log in to place an order.", "UNAUTHENTICATED");
      if (user.is_blocked) {
        throw new AppError(
          "This account is blocked. Call the store for help.",
          "BLOCKED"
        );
      }
      if (!input.items.length) {
        throw new AppError("Your cart is empty.", "EMPTY_CART");
      }

      const settings = db.store_settings;
      let subtotal = 0;
      let requiresRx = false;
      const newItems: OrderItem[] = [];

      for (const reqItem of input.items) {
        const prod = db.products.find(
          (p) => p.id === reqItem.product_id && p.is_active
        );
        if (!prod)
          throw new AppError(
            "One of the items is no longer available.",
            "NOT_FOUND"
          );
        if (reqItem.quantity < 1 || reqItem.quantity > prod.max_qty_per_order) {
          throw new AppError(
            `Quantity for ${prod.name} must be between 1 and ${prod.max_qty_per_order}.`,
            "INVALID_QTY"
          );
        }
        if (prod.stock_qty < reqItem.quantity) {
          throw new AppError(
            `Insufficient stock for ${prod.name} (only ${prod.stock_qty} available).`,
            "OUT_OF_STOCK"
          );
        }
        const unitPrice = prod.discount_price ?? prod.price;
        const lineTotal = unitPrice * reqItem.quantity;
        subtotal += lineTotal;
        if (prod.requires_prescription) requiresRx = true;
        newItems.push({
          id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          order_id: "",
          product_id: prod.id,
          product_name: prod.name,
          unit_price: unitPrice,
          quantity: reqItem.quantity,
          line_total: lineTotal,
          requires_prescription: prod.requires_prescription,
        });
      }

      const rxFiles = input.prescription_files || [];
      if (requiresRx && (rxFiles.length < 1 || rxFiles.length > 5)) {
        throw new AppError(
          "Please upload 1 to 5 prescription files for prescription items.",
          "RX_REQUIRED"
        );
      }

      for (const reqItem of input.items) {
        const prod = db.products.find((p) => p.id === reqItem.product_id)!;
        prod.stock_qty -= reqItem.quantity;
      }

      const deliveryFee =
        subtotal >= settings.free_delivery_threshold ? 0 : settings.delivery_fee;
      const total = subtotal + deliveryFee;
      const orderId = `ord-${Date.now()}`;
      const orderNumber = `ZMS-${db.nextOrderSeq++}`;
      const now = new Date().toISOString();

      const order: Order = {
        id: orderId,
        order_number: orderNumber,
        user_id: input.userId,
        customer_name: input.customer_name,
        phone: input.phone,
        address_line: input.address_line,
        city: input.city,
        area: input.area,
        delivery_notes: input.delivery_notes || null,
        payment_method: input.payment_method,
        payment_status: "pending",
        status: "pending",
        subtotal,
        delivery_fee: deliveryFee,
        total,
        requires_prescription: requiresRx,
        prescription_status: requiresRx ? "under_review" : "not_required",
        internal_notes: null,
        cancelled_reason: null,
        created_at: now,
        updated_at: now,
      };

      newItems.forEach((ni) => {
        ni.order_id = orderId;
      });

      db.orders.unshift(order);
      db.order_items.push(...newItems);
      db.order_status_history.push({
        id: db.order_status_history.length + 1,
        order_id: orderId,
        status: "pending",
        note: "Order placed",
        changed_by: null,
        created_at: now,
      });

      if (rxFiles.length > 0) {
        const rxId = `rx-${Date.now()}`;
        db.prescriptions.unshift({
          id: rxId,
          user_id: input.userId,
          order_id: orderId,
          order_number: orderNumber,
          customer_name: input.customer_name,
          phone: input.phone,
          address_line: input.address_line,
          notes: input.delivery_notes || null,
          status: "new",
          pharmacist_note: null,
          reviewed_by: null,
          reviewed_at: null,
          created_at: now,
        });
        rxFiles.forEach((f, idx) => {
          db.prescription_files.push({
            id: `rxf-${Date.now()}-${idx}`,
            prescription_id: rxId,
            file_path: f.file_path,
            file_name: f.file_name,
            mime_type: f.mime_type,
            size_bytes: f.size_bytes,
            created_at: now,
            signed_url: f.preview_url,
          });
        });
        db.order_status_history.push({
          id: db.order_status_history.length + 1,
          order_id: orderId,
          status: "prescription_uploaded",
          note: "Prescription uploaded",
          changed_by: input.userId,
          created_at: now,
        });
      }

      saveDemoDb(db);
      return { order_id: orderId, order_number: orderNumber, total };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async listMyOrders(
    userId: string,
    filter: "all" | "active" | "delivered" | "cancelled" = "all"
  ): Promise<(Order & { items_count: number })[]> {
    if (supabase) {
      let query = supabase
        .from("orders")
        .select("*, order_items(quantity)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (filter === "active") {
        query = query.in("status", ["pending", "confirmed", "out_for_delivery"]);
      } else if (filter === "delivered") {
        query = query.eq("status", "delivered");
      } else if (filter === "cancelled") {
        query = query.eq("status", "cancelled");
      }
      const { data, error } = await query;
      if (error) throw toFriendlyError(error);
      return (data || []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Order),
        items_count: Array.isArray(row.order_items)
          ? (row.order_items as { quantity: number }[]).reduce(
              (s, i) => s + i.quantity,
              0
            )
          : 0,
      }));
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      let list = db.orders.filter((o) => o.user_id === userId);
      if (filter === "active") {
        list = list.filter((o) =>
          ["pending", "confirmed", "out_for_delivery"].includes(o.status)
        );
      } else if (filter === "delivered") {
        list = list.filter((o) => o.status === "delivered");
      } else if (filter === "cancelled") {
        list = list.filter((o) => o.status === "cancelled");
      }
      return list
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((o) => ({
          ...o,
          items_count: db.order_items
            .filter((oi) => oi.order_id === o.id)
            .reduce((s, i) => s + i.quantity, 0),
        }));
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async getMyOrder(
    orderNumber: string,
    userId: string
  ): Promise<OrderDetailBundle | null> {
    if (supabase) {
      const { data: order, error } = await supabase
        .from("orders")
        .select("*")
        .eq("order_number", orderNumber)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      if (!order) return null;
      const ord = order as Order;
      const [itemsRes, histRes, rxRes] = await Promise.all([
        supabase.from("order_items").select("*").eq("order_id", ord.id),
        supabase
          .from("order_status_history")
          .select("*")
          .eq("order_id", ord.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("prescriptions")
          .select("*, prescription_files(*)")
          .eq("order_id", ord.id)
          .maybeSingle(),
      ]);
      const rxData = rxRes.data as
        | (Prescription & { prescription_files?: PrescriptionFile[] })
        | null;
      return {
        order: ord,
        items: (itemsRes.data || []) as OrderItem[],
        history: (histRes.data || []) as OrderStatusHistory[],
        prescription: rxData || null,
        prescriptionFiles: rxData?.prescription_files || [],
      };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const order = db.orders.find(
        (o) => o.order_number === orderNumber && o.user_id === userId
      );
      if (!order) return null;
      const items = db.order_items.filter((oi) => oi.order_id === order.id);
      const history = db.order_status_history
        .filter((h) => h.order_id === order.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      const rx = db.prescriptions.find((p) => p.order_id === order.id) || null;
      const files = rx
        ? db.prescription_files.filter((f) => f.prescription_id === rx.id)
        : [];
      return { order, items, history, prescription: rx, prescriptionFiles: files };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async cancelMyOrder(orderNumber: string, userId: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.rpc("cancel_my_order", {
        p_order_number: orderNumber,
      } as never);
      if (error) throw toFriendlyError(error);
      return;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const order = db.orders.find(
        (o) => o.order_number === orderNumber && o.user_id === userId
      );
      if (!order) throw new AppError("Order not found.", "NOT_FOUND");
      if (order.status !== "pending") {
        throw new AppError(
          "Only pending orders can be cancelled.",
          "INVALID_STATE"
        );
      }
      order.status = "cancelled";
      order.updated_at = new Date().toISOString();
      const items = db.order_items.filter((oi) => oi.order_id === order.id);
      for (const item of items) {
        if (item.product_id) {
          const prod = db.products.find((p) => p.id === item.product_id);
          if (prod) prod.stock_qty += item.quantity;
        }
      }
      db.order_status_history.push({
        id: db.order_status_history.length + 1,
        order_id: order.id,
        status: "cancelled",
        note: "Cancelled by customer",
        changed_by: userId,
        created_at: order.updated_at,
      });
      saveDemoDb(db);
      return;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminListOrders(
    filters: {
      status?: OrderStatus | "all";
      q?: string;
      date?: string;
    } = {},
    page = 1
  ): Promise<{
    items: (Order & { items_count: number })[];
    total: number;
    counts: Record<string, number>;
  }> {
    if (supabase) {
      let query = supabase
        .from("orders")
        .select("*, order_items(quantity)", { count: "exact" })
        .order("created_at", { ascending: false });
      if (filters.status && filters.status !== "all") {
        query = query.eq("status", filters.status);
      }
      if (filters.q) {
        const q = sanitizePostgrestSearch(filters.q);
        if (q) {
          query = query.or(`order_number.ilike.%${q}%,phone.ilike.%${q}%`);
        }
      }
      if (filters.date) {
        query = query
          .gte("created_at", `${filters.date}T00:00:00`)
          .lte("created_at", `${filters.date}T23:59:59`);
      }
      const from = (page - 1) * ADMIN_PAGE_SIZE;
      const { data, count, error } = await query.range(
        from,
        from + ADMIN_PAGE_SIZE - 1
      );
      if (error) throw toFriendlyError(error);
      const { data: allStatuses } = await supabase.from("orders").select("status");
      const counts: Record<string, number> = {
        all: allStatuses?.length || 0,
        pending: 0,
        confirmed: 0,
        out_for_delivery: 0,
        delivered: 0,
        cancelled: 0,
      };
      for (const s of (allStatuses || []) as { status: string }[]) {
        counts[s.status] = (counts[s.status] || 0) + 1;
      }
      return {
        items: (data || []).map((row: Record<string, unknown>) => ({
          ...(row as unknown as Order),
          items_count: Array.isArray(row.order_items)
            ? (row.order_items as { quantity: number }[]).reduce(
                (s, i) => s + i.quantity,
                0
              )
            : 0,
        })),
        total: count || 0,
        counts,
      };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const counts: Record<string, number> = {
        all: db.orders.length,
        pending: 0,
        confirmed: 0,
        out_for_delivery: 0,
        delivered: 0,
        cancelled: 0,
      };
      for (const o of db.orders) {
        counts[o.status] = (counts[o.status] || 0) + 1;
      }

      let list = [...db.orders];
      if (filters.status && filters.status !== "all") {
        list = list.filter((o) => o.status === filters.status);
      }
      if (filters.q) {
        const q = filters.q.trim().toLowerCase();
        list = list.filter(
          (o) =>
            o.order_number.toLowerCase().includes(q) ||
            o.phone.toLowerCase().includes(q) ||
            o.customer_name.toLowerCase().includes(q)
        );
      }
      if (filters.date) {
        list = list.filter((o) => o.created_at.startsWith(filters.date!));
      }
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
      const from = (page - 1) * ADMIN_PAGE_SIZE;
      return {
        items: list.slice(from, from + ADMIN_PAGE_SIZE).map((o) => ({
          ...o,
          items_count: db.order_items
            .filter((oi) => oi.order_id === o.id)
            .reduce((s, i) => s + i.quantity, 0),
        })),
        total: list.length,
        counts,
      };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminGetOrder(orderNumber: string): Promise<OrderDetailBundle | null> {
    if (supabase) {
      const { data: order, error } = await supabase
        .from("orders")
        .select("*")
        .eq("order_number", orderNumber)
        .maybeSingle();
      if (error) throw toFriendlyError(error);
      if (!order) return null;
      const ord = order as Order;
      const [itemsRes, histRes, rxRes] = await Promise.all([
        supabase.from("order_items").select("*").eq("order_id", ord.id),
        supabase
          .from("order_status_history")
          .select("*")
          .eq("order_id", ord.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("prescriptions")
          .select("*, prescription_files(*)")
          .eq("order_id", ord.id)
          .maybeSingle(),
      ]);
      const rxData = rxRes.data as
        | (Prescription & { prescription_files?: PrescriptionFile[] })
        | null;
      return {
        order: ord,
        items: (itemsRes.data || []) as OrderItem[],
        history: (histRes.data || []) as OrderStatusHistory[],
        prescription: rxData || null,
        prescriptionFiles: rxData?.prescription_files || [],
      };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const order = db.orders.find((o) => o.order_number === orderNumber);
      if (!order) return null;
      const items = db.order_items.filter((oi) => oi.order_id === order.id);
      const history = db.order_status_history
        .filter((h) => h.order_id === order.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      const rx = db.prescriptions.find((p) => p.order_id === order.id) || null;
      const files = rx
        ? db.prescription_files.filter((f) => f.prescription_id === rx.id)
        : [];
      return { order, items, history, prescription: rx, prescriptionFiles: files };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminUpdateOrderStatus(
    orderId: string,
    status: OrderStatus,
    note?: string
  ): Promise<void> {
    if (supabase) {
      const { error } = await supabase.rpc("admin_update_order_status", {
        p_order_id: orderId,
        p_status: status,
        p_note: note || null,
      } as never);
      if (error) throw toFriendlyError(error);
      return;
    }

    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) throw new AppError("Order not found.", "NOT_FOUND");
      if (order.status === "cancelled") {
        throw new AppError(
          "Cancelled orders cannot be reopened.",
          "INVALID_TRANSITION"
        );
      }
      if (
        status === "confirmed" &&
        order.requires_prescription &&
        order.prescription_status !== "approved"
      ) {
        throw new AppError(
          "Approve the prescription before confirming this order.",
          "RX_NOT_APPROVED"
        );
      }

      const allowed: Record<OrderStatus, OrderStatus[]> = {
        pending: ["confirmed", "cancelled"],
        confirmed: ["out_for_delivery", "cancelled"],
        out_for_delivery: ["delivered", "cancelled"],
        delivered: [],
        cancelled: [],
      };
      if (order.status !== status && !allowed[order.status].includes(status)) {
        throw new AppError(
          `Cannot move order from ${order.status} to ${status}.`,
          "INVALID_TRANSITION"
        );
      }

      if (order.status !== status && status === "cancelled") {
        const items = db.order_items.filter((oi) => oi.order_id === order.id);
        for (const item of items) {
          if (item.product_id) {
            const prod = db.products.find((p) => p.id === item.product_id);
            if (prod) prod.stock_qty += item.quantity;
          }
        }
      }

      order.status = status;
      order.updated_at = new Date().toISOString();
      db.order_status_history.push({
        id: db.order_status_history.length + 1,
        order_id: order.id,
        status,
        note: note || `Status updated to ${status.replace(/_/g, " ")}`,
        changed_by: "user-admin",
        created_at: order.updated_at,
      });
      saveDemoDb(db);
      return;
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminSetPaymentStatus(
    orderId: string,
    paymentStatus: PaymentStatus
  ): Promise<void> {
    if (supabase) {
      const { error } = await supabase.rpc("admin_set_payment_status", {
        p_order_id: orderId,
        p_status: paymentStatus,
      } as never);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) throw new AppError("Order not found.", "NOT_FOUND");
      order.payment_status = paymentStatus;
      order.updated_at = new Date().toISOString();
      db.order_status_history.push({
        id: db.order_status_history.length + 1,
        order_id: order.id,
        status: `payment_${paymentStatus}`,
        note: `Payment marked ${paymentStatus}`,
        changed_by: "user-admin",
        created_at: order.updated_at,
      });
      saveDemoDb(db);
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },

  async adminSaveInternalNote(orderId: string, note: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("orders")
        .update({ internal_notes: note } as never)
        .eq("id", orderId);
      if (error) throw toFriendlyError(error);
      return;
    }
    if (import.meta.env.DEV) {
      const { getDemoDb, saveDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (order) {
        order.internal_notes = note;
        order.updated_at = new Date().toISOString();
        saveDemoDb(db);
      }
      return;
    }
    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
