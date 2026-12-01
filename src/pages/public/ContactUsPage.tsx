import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input, Textarea } from "../../components/ui/Input";
import { useSettings } from "../../contexts/SettingsContext";
import { useToast } from "../../contexts/ToastContext";
import { toFriendlyError } from "../../lib/errors";
import { contactSchema } from "../../lib/validators";
import { buildWhatsappGreetingUrl } from "../../lib/whatsapp";
import { contactService } from "../../services/contactService";

const FAQS = [
  {
    q: "Do you deliver at night?",
    a: "We deliver during our regular opening hours. Orders placed close to closing time are confirmed by phone first or scheduled for the next morning.",
  },
  {
    q: "Can I return a medicine?",
    a: "Unopened items in original packaging with invoice can be returned or exchanged within 7 days. Please check our Return & Refund Policy for details.",
  },
  {
    q: "How do I order with a prescription?",
    a: "Use the Upload Prescription page or attach your prescription photo during checkout. Our pharmacist reviews it before confirming your order.",
  },
];

export default function ContactUsPage() {
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = contactSchema.safeParse({ name, phone, message, website });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await contactService.sendContactMessage({
        name: parsed.data.name,
        phone: parsed.data.phone,
        message: parsed.data.message,
        website: parsed.data.website,
      });
      setSent(true);
      setName("");
      setPhone("");
      setMessage("");
      showToast("Message sent. We will reply shortly.", "success");
    } catch (err) {
      showToast(toFriendlyError(err).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = buildWhatsappGreetingUrl(settings.whatsapp_number);

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-10">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-[#14261F]">
          Contact us
        </h1>
        <p className="text-sm text-[#5E7068] mt-1">
          Reach our pharmacy team by phone, WhatsApp, or the form below.
        </p>
      </div>

      {/* Contact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <a
          href={`tel:${settings.phone}`}
          className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 hover:border-[#12805C] transition-colors shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
        >
          <span className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-[22px]">call</span>
          </span>
          <p className="text-xs font-semibold text-[#5E7068]">Phone</p>
          <p className="text-sm font-bold text-[#14261F] mt-0.5 tabular-nums">
            {settings.phone}
          </p>
        </a>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 hover:border-[#25D366] transition-colors shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
        >
          <span className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-[22px]">chat</span>
          </span>
          <p className="text-xs font-semibold text-[#5E7068]">WhatsApp</p>
          <p className="text-sm font-bold text-[#14261F] mt-0.5 tabular-nums">
            +{settings.whatsapp_number}
          </p>
        </a>

        <a
          href={`mailto:${settings.email}`}
          className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 hover:border-[#12805C] transition-colors shadow-[0_2px_8px_rgba(20,38,31,0.06)]"
        >
          <span className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-[22px]">mail</span>
          </span>
          <p className="text-xs font-semibold text-[#5E7068]">Email</p>
          <p className="text-sm font-bold text-[#14261F] mt-0.5 break-all">
            {settings.email}
          </p>
        </a>

        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-5 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <span className="h-10 w-10 rounded-[10px] bg-[#E6F4EE] text-[#12805C] flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-[22px]">
              location_on
            </span>
          </span>
          <p className="text-xs font-semibold text-[#5E7068]">Store address</p>
          <p className="text-sm font-bold text-[#14261F] mt-0.5">
            {settings.address}
          </p>
        </div>
      </div>

      {/* Form & Location/Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <h2 className="text-lg font-semibold text-[#14261F] mb-4">
            Send us a message
          </h2>

          {sent ? (
            <div className="rounded-[10px] bg-[#E6F4EE] border border-[#BCE2D2] p-5 text-center">
              <p className="text-sm font-semibold text-[#0B5D43]">
                Thank you! Your message has been received.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setSent(false)}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {/* Honeypot field */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              <Input
                label="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                required
              />
              <Input
                label="Phone number (optional)"
                placeholder="03001234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={errors.phone}
              />
              <Textarea
                label="Message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                error={errors.message}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
              >
                Send message
              </Button>
            </form>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="bg-[#E6F4EE] border border-[#D8E5DE] rounded-[12px] p-6 flex flex-col justify-between min-h-[180px]">
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 rounded-[10px] bg-white text-[#12805C] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]">
                  storefront
                </span>
              </span>
              <div>
                <h2 className="text-base font-bold text-[#14261F]">
                  {settings.store_name}
                </h2>
                <p className="text-sm text-[#5E7068]">{settings.address}</p>
              </div>
            </div>
            <p className="text-xs text-[#0B5D43] mt-4">
              Visit our store counter or message us on WhatsApp for quick
              directions.
            </p>
          </div>

          <div className="bg-white border border-[#D8E5DE] rounded-[12px] p-6 shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
            <h2 className="text-base font-semibold text-[#14261F] mb-3">
              Opening hours
            </h2>
            <div className="flex items-center justify-between text-sm py-2 border-b border-[#D8E5DE]">
              <span className="text-[#5E7068]">Monday – Sunday</span>
              <span className="font-semibold text-[#14261F]">
                {settings.opening_hours}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm pt-2">
              <span className="text-[#5E7068]">Delivery timing</span>
              <span className="font-semibold text-[#14261F]">
                {settings.delivery_estimate}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Google Maps Store Location */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#14261F]">
            Find our store
          </h2>
          <p className="text-sm text-[#5E7068] mt-1">
            Visit Zafar Medicos. Use the map below to get directions.
          </p>
        </div>
        <div className="bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <iframe
            title="Zafar Medicos location on Google Maps"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d7025.820279647024!2d70.11990367770996!3d28.301046100000008!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x393741410abc032d%3A0x777d38c4379d2c70!2sZafar%20Medicos!5e0!3m2!1sen!2s!4v1796114902565!5m2!1sen!2s"
            width="100%"
            height="420"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full"
          />
        </div>
        <a
          href="https://www.google.com/maps/search/?api=1&query=Zafar+Medicos"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-[#12805C] hover:underline self-start"
        >
          Get directions on Google Maps
        </a>
      </section>

      {/* FAQ Accordion */}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-[#14261F]">
          Frequently asked questions
        </h2>
        <div className="flex flex-col gap-2">
          {FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={item.q}
                className="bg-white border border-[#D8E5DE] rounded-[12px] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-start font-semibold text-sm text-[#14261F]"
                >
                  <span>{item.q}</span>
                  <span className="material-symbols-outlined text-[20px] text-[#5E7068]">
                    {open ? "expand_less" : "expand_more"}
                  </span>
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-[#5E7068] leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
