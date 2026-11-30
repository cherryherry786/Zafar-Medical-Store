import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { HERO_IMAGE_URL } from "../../config/constants";
import { useSettings } from "../../contexts/SettingsContext";

export default function AboutUsPage() {
  const { settings } = useSettings();

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-10">
      {/* Intro */}
      <section className="bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)] grid grid-cols-1 md:grid-cols-2">
        <div className="p-6 md:p-10 flex flex-col justify-center gap-4">
          <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
            About Zafar Medical Store
          </h1>
          <p className="text-sm md:text-base text-[#5E7068] leading-relaxed">
            Zafar Medical Store serves households with genuine medicines, baby
            care essentials, vitamins, and home health devices. Whether you order
            online or on WhatsApp, our team prepares each order carefully from
            our store shelves.
          </p>
          <p className="text-sm md:text-base text-[#5E7068] leading-relaxed">
            Every prescription order is reviewed by our pharmacist before
            dispatch so you receive the right pack size, clear billing, and
            dependable local delivery.
          </p>
          <p className="text-xs font-medium text-[#0B5D43] bg-[#E6F4EE] rounded-[8px] px-3 py-2 w-fit">
            {settings.license_note ||
              "Licensed pharmacy (licence number to be added)"}
          </p>
        </div>

        <div className="min-h-[240px] bg-[#E6F4EE]">
          <img
            src={HERO_IMAGE_URL}
            alt="Zafar Medical Store pharmacy counter"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Values */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xl md:text-2xl font-semibold text-[#14261F]">
          Our values
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: "verified",
              title: "Genuine medicines only",
              desc: "Sourced directly from authorized distributors with clear batch numbers and expiry dates.",
            },
            {
              icon: "payments",
              title: "Honest prices",
              desc: "Clear Rs pricing on every item with transparent delivery fees shown before checkout.",
            },
            {
              icon: "local_shipping",
              title: "Quick delivery",
              desc: `Delivered straight to your doorstep (${settings.delivery_estimate}).`,
            },
          ].map((val) => (
            <div
              key={val.title}
              className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
            >
              <span className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-[22px]">
                  {val.icon}
                </span>
              </span>
              <h3 className="text-base font-semibold text-[#14261F]">
                {val.title}
              </h3>
              <p className="text-sm text-[#5E7068] mt-1 leading-relaxed">
                {val.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Our Pharmacists (neutral cards, no invented personal names) */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xl md:text-2xl font-semibold text-[#14261F]">
          Our pharmacists
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              title: "Pharmacist",
              role: "Prescription verification & medicine guidance",
            },
            {
              title: "Pharmacist",
              role: "Inventory quality & order dispatch check",
            },
          ].map((card, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 flex items-center gap-4 shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
            >
              <div className="h-14 w-14 rounded-full bg-[#E6F4EE] text-[#12805C] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">
                  medical_services
                </span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#14261F]">
                  {card.title}
                </h3>
                <p className="text-sm text-[#5E7068] mt-0.5">{card.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Store Timings & CTA */}
      <section className="bg-[#E6F4EE] border border-[#D8E5DE] rounded-[12px] p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#14261F]">
            Store timings &amp; location
          </h2>
          <p className="text-sm text-[#5E7068] mt-1">
            {settings.opening_hours} · {settings.address}
          </p>
        </div>
        <Link to="/contact">
          <Button variant="primary" size="lg">
            Contact us
          </Button>
        </Link>
      </section>
    </div>
  );
}
