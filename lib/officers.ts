export const TEHSILS = ["Daska", "Sialkot", "Gujrat", "Sambrial", "Pasrur"] as const;

export type Tehsil = (typeof TEHSILS)[number];

export type SeededOfficer = {
  officerId: string;
  name: string;
  tehsilAssigned: Tehsil;
  phone: string;
  password: string;
  active: boolean;
};

/**
 * Seeded Tehsil Revenue Officers (Patwari).
 * These records back the portal when the optional `revenue_officers` table
 * is unavailable, empty, or not yet migrated.
 */
export const SEEDED_OFFICERS: SeededOfficer[] = [
  {
    officerId: "OFF-DASKA-01",
    name: "Muhammad Aslam",
    tehsilAssigned: "Daska",
    phone: "0300-1111111",
    password: "daska123",
    active: true,
  },
  {
    officerId: "OFF-SIALKOT-02",
    name: "Tariq Mehmood",
    tehsilAssigned: "Sialkot",
    phone: "0300-2222222",
    password: "sialkot123",
    active: true,
  },
  {
    officerId: "OFF-GUJRAT-03",
    name: "Imran Abbas",
    tehsilAssigned: "Gujrat",
    phone: "0300-3333333",
    password: "gujrat123",
    active: true,
  },
  {
    officerId: "OFF-SAMBRIAL-04",
    name: "Nadeem Akhtar",
    tehsilAssigned: "Sambrial",
    phone: "0300-4444444",
    password: "sambrial123",
    active: true,
  },
  {
    officerId: "OFF-PASRUR-05",
    name: "Zulfiqar Ali",
    tehsilAssigned: "Pasrur",
    phone: "0300-5555555",
    password: "pasrur123",
    active: true,
  },
];

export function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("92")) {
    digits = `0${digits.slice(2)}`;
  } else if (digits.length === 10 && digits.startsWith("3")) {
    digits = `0${digits}`;
  }
  return digits;
}

export function formatPhone(value: string) {
  const digits = normalizePhone(value);
  if (digits.length === 11) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return value.trim();
}

export function canonicalTehsil(value: string): Tehsil | null {
  const normalized = value.trim().toLowerCase();
  return TEHSILS.find((tehsil) => tehsil.toLowerCase() === normalized) ?? null;
}

export function getSeededOfficerForTehsil(tehsil: string) {
  const normalized = tehsil.trim().toLowerCase();
  return (
    SEEDED_OFFICERS.find(
      (officer) => officer.active && officer.tehsilAssigned.toLowerCase() === normalized,
    ) ?? null
  );
}

export function getSeededOfficerByPhone(phone: string) {
  const digits = normalizePhone(phone);
  if (!digits) return null;
  return (
    SEEDED_OFFICERS.find((officer) => normalizePhone(officer.phone) === digits) ?? null
  );
}

export function defaultVerifierForTehsil(tehsil: string) {
  const officer = getSeededOfficerForTehsil(tehsil);
  if (officer) {
    return `${officer.name} (Patwari, Tehsil ${officer.tehsilAssigned})`;
  }
  return `Patwari, Tehsil ${tehsil}`;
}
