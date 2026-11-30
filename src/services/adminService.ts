import { AppError, toFriendlyError } from "../lib/errors";
import { supabase } from "../lib/supabase";
import type {
  AdminDashboardStats,
  AdminProduct,
  Order,
  Product,
} from "../types/database";

export const adminService = {
  async getDashboardStats(): Promise<{
    stats: AdminDashboardStats;
    recentOrders: Order[];
    lowStockOrExpiry: Product[];
  }> {
    if (supabase) {
      const [statsRes, ordersRes, productsRes] = await Promise.all([
        supabase.rpc("admin_dashboard_stats"),
        supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("v_admin_products")
          .select("*")
          .or("is_low_stock.eq.true,is_near_expiry.eq.true")
          .order("stock_qty", { ascending: true })
          .limit(6),
      ]);
      if (statsRes.error) throw toFriendlyError(statsRes.error);
      if (ordersRes.error) throw toFriendlyError(ordersRes.error);
      if (productsRes.error) throw toFriendlyError(productsRes.error);
      return {
        stats: statsRes.data as AdminDashboardStats,
        recentOrders: (ordersRes.data || []) as Order[],
        lowStockOrExpiry: (productsRes.data || []) as AdminProduct[],
      };
    }

    if (import.meta.env.DEV) {
      const { getDemoDb } = await import("../dev/sampleData");
      const db = getDemoDb();
      const todayPrefix = new Date().toISOString().slice(0, 10);
      const nonCancelled = db.orders.filter((o) => o.status !== "cancelled");
      const ordersToday = db.orders.filter((o) =>
        o.created_at.startsWith(todayPrefix)
      );
      const pendingOrders = db.orders.filter(
        (o) => o.status === "pending"
      ).length;
      const salesToday = ordersToday
        .filter((o) => o.status !== "cancelled")
        .reduce((s, o) => s + o.total, 0);

      const now = Date.now();
      const ninetyDays = 90 * 24 * 60 * 60 * 1000;
      const lowStock = db.products.filter(
        (p) => p.is_active && p.stock_qty <= p.low_stock_threshold
      );
      const nearExpiry = db.products.filter(
        (p) =>
          p.is_active &&
          p.expiry_date &&
          new Date(p.expiry_date).getTime() - now <= ninetyDays
      );

      const salesLast7Days: { date: string; total: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const iso = d.toISOString().slice(0, 10);
        const dayTotal = nonCancelled
          .filter((o) => o.created_at.startsWith(iso))
          .reduce((s, o) => s + o.total, 0);
        salesLast7Days.push({
          date: d.toLocaleDateString("en-PK", { weekday: "short" }),
          total: dayTotal,
        });
      }

      const lowStockOrExpiry = db.products
        .filter(
          (p) =>
            p.is_active &&
            (p.stock_qty <= p.low_stock_threshold ||
              (p.expiry_date &&
                new Date(p.expiry_date).getTime() - now <= ninetyDays))
        )
        .sort((a, b) => a.stock_qty - b.stock_qty)
        .slice(0, 6);

      return {
        stats: {
          orders_today: ordersToday.length,
          pending_orders: pendingOrders,
          sales_today: salesToday,
          low_stock_count: lowStock.length,
          pending_prescriptions: db.prescriptions.filter(
            (p) => p.status === "new"
          ).length,
          near_expiry_count: nearExpiry.length,
          sales_last_7_days: salesLast7Days,
        },
        recentOrders: [...db.orders]
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 5),
        lowStockOrExpiry,
      };
    }

    throw new AppError(
      "This store is not configured yet.",
      "STORE_NOT_CONFIGURED"
    );
  },
};
