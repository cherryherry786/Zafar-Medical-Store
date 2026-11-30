import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { useSettings } from "../../contexts/SettingsContext";
import { formatRs } from "../../lib/format";

export type StaticPageType = "terms" | "privacy" | "delivery" | "returns";

export default function StaticPage({ type }: { type: StaticPageType }) {
  const { settings } = useSettings();

  const content: Record<
    StaticPageType,
    { title: string; updated: string; sections: { heading: string; body: string }[] }
  > = {
    terms: {
      title: "Terms & Conditions",
      updated: "Effective 2026",
      sections: [
        {
          heading: "Orders & Prescription Verification",
          body: "Prescription-only medicines require a valid doctor's prescription uploaded on our website or shared via WhatsApp. Our pharmacist reviews each prescription before confirming dispatch.",
        },
        {
          heading: "Pricing & Availability",
          body: "All prices are shown in Pakistani Rupees (Rs). Stock availability is checked at checkout; if an item becomes unavailable, our team will contact you before dispatch.",
        },
        {
          heading: "Order Cancellations",
          body: "You may cancel a pending order directly from My Orders before it is confirmed by our pharmacy.",
        },
      ],
    },
    privacy: {
      title: "Privacy Policy",
      updated: "Effective 2026",
      sections: [
        {
          heading: "Information We Collect",
          body: "We collect your name, phone number, email address, delivery address, and uploaded prescription files solely to verify and deliver your pharmacy orders.",
        },
        {
          heading: "Prescription Confidentiality",
          body: "Uploaded prescription files are stored securely and viewed only by authorized store pharmacists reviewing your order.",
        },
        {
          heading: "Contact",
          body: `For privacy questions or account updates, contact us at ${settings.email} or ${settings.phone}.`,
        },
      ],
    },
    delivery: {
      title: "Delivery Policy",
      updated: "Effective 2026",
      sections: [
        {
          heading: "Delivery Estimate",
          body: `Orders confirmed during store hours (${settings.opening_hours}) are delivered within ${settings.delivery_estimate}.`,
        },
        {
          heading: "Delivery Charges",
          body: `Standard delivery fee is ${formatRs(
            settings.delivery_fee
          )}. Orders of ${formatRs(
            settings.free_delivery_threshold
          )} or more qualify for free delivery.`,
        },
        {
          heading: "Payment Options",
          body: "We accept Cash on Delivery as well as JazzCash, Easypaisa, and Bank Transfer where enabled in store settings.",
        },
      ],
    },
    returns: {
      title: "Return & Refund Policy",
      updated: "Effective 2026",
      sections: [
        {
          heading: "Eligible Returns",
          body: "Unopened, unused products in original sealed packaging with the purchase invoice may be returned or exchanged within 7 days of delivery.",
        },
        {
          heading: "Non-Returnable Items",
          body: "Opened medicine strips, damaged packaging, or items sensitive to storage conditions cannot be returned unless an incorrect or expired product was delivered.",
        },
        {
          heading: "How to Request a Return",
          body: `Call us at ${settings.phone} or message us on WhatsApp with your order number to arrange a return or replacement.`,
        },
      ],
    },
  };

  const doc = content[type];

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 md:p-10 shadow-[0_2px_8px_rgba(20,38,31,0.06)] flex flex-col gap-6">
        <div>
          <p className="text-xs font-semibold text-[#12805C] uppercase tracking-wide">
            {doc.updated}
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-[#14261F] mt-1">
            {doc.title}
          </h1>
        </div>

        <div className="flex flex-col gap-5">
          {doc.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="text-base font-semibold text-[#14261F] mb-1">
                {sec.heading}
              </h2>
              <p className="text-sm text-[#5E7068] leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        <div className="pt-4 border-t border-[#D8E5DE] flex gap-3">
          <Link to="/shop">
            <Button variant="primary">Browse shop</Button>
          </Link>
          <Link to="/contact">
            <Button variant="outline">Contact us</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
