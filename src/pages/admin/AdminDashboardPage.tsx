import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";

type Counts = {
  products: number | null;
  categories: number | null;
  customers: number | null;
  banners: number | null;
};

const MANAGEMENT = [
  { title: "Products & inventory", description: "Add medicines, update prices, stock, expiry dates and product images.", to: "/admin/products", icon: "medication" },
  { title: "Categories", description: "Organise shop categories and control their visibility.", to: "/admin/categories", icon: "category" },
  { title: "Orders", description: "Review customer orders and update order progress when order storage is installed.", to: "/admin/orders", icon: "receipt_long" },
  { title: "Prescriptions", description: "Review uploaded prescriptions once prescription storage is installed.", to: "/admin/prescriptions", icon: "clinical_notes" },
  { title: "Customers", description: "View customer accounts and manage account access.", to: "/admin/customers", icon: "group" },
  { title: "Store settings", description: "Edit store details, payment options, delivery settings and homepage banners.", to: "/admin/settings", icon: "settings" },
];

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState<Counts>({ products: null, categories: null, customers: null, banners: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadCounts() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const [products, categories, customers, banners] = await Promise.all([
        supabase.from("products").select("*", { count: "exact", head: true }),
        supabase.from("categories").select("*", { count: "exact", head: true }),
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "customer"),
        supabase.from("banners").select("*", { count: "exact", head: true }),
      ]);
      if (active) {
        setCounts({
          products: products.error ? null : products.count ?? 0,
          categories: categories.error ? null : categories.count ?? 0,
          customers: customers.error ? null : customers.count ?? 0,
          banners: banners.error ? null : banners.count ?? 0,
        });
        setLoading(false);
      }
    }
    loadCounts();
    return () => { active = false; };
  }, []);

  const stats = [
    { label: "Products", value: counts.products, icon: "medication", to: "/admin/products" },
    { label: "Categories", value: counts.categories, icon: "category", to: "/admin/categories" },
    { label: "Customers", value: counts.customers, icon: "group", to: "/admin/customers" },
    { label: "Homepage banners", value: counts.banners, icon: "view_carousel", to: "/admin/settings" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#12805C]">Zafar Medical Store</p>
          <h1 className="text-2xl md:text-3xl font-bold text-[#14261F] mt-1">Admin dashboard</h1>
          <p className="text-sm text-[#5E7068] mt-2">Manage your store from one place. Choose a section below to make changes.</p>
        </div>
        <Link to="/" className="inline-flex items-center gap-2 rounded-[10px] border border-[#D8E5DE] bg-white px-4 py-2.5 text-sm font-semibold text-[#14261F] hover:bg-[#E6F4EE]">
          <span className="material-symbols-outlined text-[18px]">storefront</span> View website
        </Link>
      </div>

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map((item) => (
          <Link key={item.label} to={item.to} className="bg-white border border-[#D8E5DE] rounded-[12px] p-4 hover:border-[#12805C] transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5E7068]">{item.label}</span>
              <span className="material-symbols-outlined text-[20px] text-[#12805C]">{item.icon}</span>
            </div>
            <p className="text-2xl font-bold text-[#14261F] mt-2 tabular-nums">{loading ? "…" : item.value === null ? "—" : item.value}</p>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="text-lg font-bold text-[#14261F]">Website management</h2>
        <p className="text-xs text-[#5E7068] mt-1 mb-3">Open a section to manage that part of your store.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {MANAGEMENT.map((item) => (
            <Link key={item.to} to={item.to} className="group bg-white border border-[#D8E5DE] rounded-[12px] p-4 hover:border-[#12805C] hover:shadow-[0_4px_16px_rgba(20,38,31,0.07)] transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                </div>
                <span className="material-symbols-outlined text-[18px] text-[#8A9A92] group-hover:text-[#12805C]">arrow_forward</span>
              </div>
              <h3 className="font-bold text-[#14261F] mt-3">{item.title}</h3>
              <p className="text-xs leading-relaxed text-[#5E7068] mt-1">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[12px] border border-[#E7D6A8] bg-[#FFF9E9] p-4 md:p-5">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-[#9A6B00] text-[22px]">info</span>
          <div>
            <h2 className="font-bold text-[#5B4300]">Some management features need backend setup</h2>
            <p className="text-sm leading-relaxed text-[#6B5725] mt-1">
              Product, category, customer profile, banner and store-settings tables are present. The live database
              does not yet contain order, order-item, prescription, delivery-zone or contact-message tables.
              Those workflows must be installed and secured before the admin panel can safely manage live orders,
              prescriptions, delivery areas and customer messages.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
