import { formatRs } from "./format";

export interface WhatsAppCartLine {
  name: string;
  quantity: number;
  unitPrice: number;
}

export function buildWhatsappGreetingUrl(
  whatsappNumber: string,
  customMessage = "Assalam-o-Alaikum, I have a question for Zafar Medical Store."
): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(customMessage)}`;
}

export function buildWhatsappCartUrl(
  whatsappNumber: string,
  items: WhatsAppCartLine[],
  subtotal: number,
  deliveryFee: number,
  total: number,
  customerInfo?: {
    name?: string;
    phone?: string;
    address?: string;
    paymentMethod?: string;
  }
): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} x ${item.quantity} = ${formatRs(
        item.unitPrice * item.quantity
      )}`
  );
  const parts = [
    "Assalam-o-Alaikum Zafar Medical Store, I would like to order:",
    ...lines,
    `Subtotal: ${formatRs(subtotal)}`,
    `Delivery: ${deliveryFee === 0 ? "Free" : formatRs(deliveryFee)}`,
    `Total: ${formatRs(total)}`,
  ];
  if (customerInfo?.name) parts.push(`Name: ${customerInfo.name}`);
  if (customerInfo?.phone) parts.push(`Phone: ${customerInfo.phone}`);
  if (customerInfo?.address) parts.push(`Address: ${customerInfo.address}`);
  if (customerInfo?.paymentMethod)
    parts.push(`Payment: ${customerInfo.paymentMethod}`);

  return `https://wa.me/${digits}?text=${encodeURIComponent(parts.join("\n"))}`;
}

export function buildWhatsappProductUrl(
  whatsappNumber: string,
  productName: string,
  quantity: number,
  unitPrice: number
): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  const text = `Assalam-o-Alaikum Zafar Medical Store, I would like to order:\n- ${productName} x ${quantity} (${formatRs(
    unitPrice * quantity
  )})`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
