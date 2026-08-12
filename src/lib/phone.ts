export function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  throw new Error("INVALID_PHONE");
}

export function formatPhoneForAdmin(phone: string) {
  if (/^\+7\d{10}$/.test(phone)) {
    return phone.replace(/\+7(\d{3})(\d{3})(\d{2})(\d{2})/, "+7 ($1) $2-$3-$4");
  }
  return phone;
}
