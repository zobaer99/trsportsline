/** A wa.me link for the number set in the admin, or null when none has been set yet. */
export function whatsappLink(value: unknown, message?: string) {
  const number = String(value || "").replace(/\D/g, "");
  if (!number || number === "8801700000000") return null; // the old placeholder number
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
