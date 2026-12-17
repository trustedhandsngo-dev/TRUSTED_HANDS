/**
 * Turns the contact phone number saved in the admin panel into the digits WhatsApp links need
 * (country code first, no plus sign or spaces). A 10-digit Indian number gets 91 added.
 * Returns an empty string when the number cannot be used.
 */
export function whatsappNumber(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : '';
}

export const whatsappLink = (phone, text = 'Hi') => {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : '';
};
