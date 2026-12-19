export const DEMO_CITIZEN_PASSWORD = "demo1234";

export type DemoCitizen = {
  fullName: string;
  cnic: string;
  phone: string;
  tehsil: string;
  password: string;
};

/**
 * Seeded demo citizens that match owners in `land_parcels`.
 * Muhammad Usman is part of the original schema seed. Ali Hassan and the
 * remaining profile fields are added idempotently by the citizen migration.
 */
export const DEMO_CITIZENS: DemoCitizen[] = [
  {
    fullName: "Muhammad Usman",
    cnic: "34101-1234567-1",
    phone: "0300-1234567",
    tehsil: "Daska",
    password: DEMO_CITIZEN_PASSWORD,
  },
  {
    fullName: "Ali Hassan",
    cnic: "34601-8274913-1",
    phone: "0300-8274913",
    tehsil: "Sambrial",
    password: DEMO_CITIZEN_PASSWORD,
  },
  {
    fullName: "Ayesha Iqbal",
    cnic: "34501-7654321-2",
    phone: "0300-7654321",
    tehsil: "Sialkot",
    password: DEMO_CITIZEN_PASSWORD,
  },
  {
    fullName: "Ali Raza",
    cnic: "34201-2345678-3",
    phone: "0300-2345678",
    tehsil: "Gujrat",
    password: DEMO_CITIZEN_PASSWORD,
  },
  {
    fullName: "Bilal Ahmed",
    cnic: "34701-5566778-1",
    phone: "0300-5566778",
    tehsil: "Pasrur",
    password: DEMO_CITIZEN_PASSWORD,
  },
];

export function findDemoCitizenByCnic(cnic: string) {
  const digits = cnic.replace(/\D/g, "");
  if (digits.length !== 13) return null;
  return DEMO_CITIZENS.find((citizen) => citizen.cnic.replace(/\D/g, "") === digits) ?? null;
}
