export function maskCnic(cnic: string) {
  const digits = cnic.replace(/\D/g, "");
  if (digits.length !== 13) return "Not available";
  return `${digits.slice(0, 2)}***-*******-${digits.slice(-1)}`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  }).format(new Date(value));
}
