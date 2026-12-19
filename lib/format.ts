export function cnicDigits(cnic: string) {
  return cnic.replace(/\D/g, "");
}

export function formatCnic(cnic: string) {
  const digits = cnicDigits(cnic);
  if (digits.length !== 13) return cnic.trim();
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function maskCnic(cnic: string) {
  const digits = cnicDigits(cnic);
  if (digits.length !== 13) return "Not available";
  return `${digits.slice(0, 2)}***-*******-${digits.slice(-1)}`;
}

export function normalizeKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  }).format(new Date(value));
}
