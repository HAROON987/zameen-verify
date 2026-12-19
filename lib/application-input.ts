import { canonicalTehsil } from "@/lib/officers";

const purposes = new Set(["sale", "loan", "personal"]);

export type ApplicationInput = {
  tehsil: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
  purpose: "sale" | "loan" | "personal";
  areaKanal: number;
  areaMarla: number;
};

function text(value: unknown, maximum: number) {
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
}

function amount(value: unknown) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseApplicationInput(
  input: unknown,
): { ok: true; data: ApplicationInput } | { ok: false; error: string } {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Please provide a valid application." };
  }
  const record = input as Record<string, unknown>;

  const tehsilRaw = text(record.tehsil, 80);
  const tehsil = canonicalTehsil(tehsilRaw);
  const mouza = text(record.mouza, 100);
  const khewatNo = text(record.khewatNo, 40);
  const khasraNo = text(record.khasraNo, 40);
  const purpose = text(record.purpose, 20).toLowerCase();
  const areaKanal = amount(record.areaKanal);
  const areaMarla = amount(record.areaMarla);

  if (!tehsil) return { ok: false, error: "Choose a valid Tehsil." };
  if (![mouza, khewatNo, khasraNo].every(Boolean)) {
    return { ok: false, error: "Complete the mouza, khewat, and khasra fields." };
  }
  if (!purposes.has(purpose)) return { ok: false, error: "Choose a valid application purpose." };
  if (areaKanal === null || areaMarla === null || areaMarla >= 20) {
    return { ok: false, error: "Enter a valid area (marla must be less than 20)." };
  }

  return {
    ok: true,
    data: {
      tehsil,
      mouza,
      khewatNo,
      khasraNo,
      purpose: purpose as ApplicationInput["purpose"],
      areaKanal,
      areaMarla,
    },
  };
}
