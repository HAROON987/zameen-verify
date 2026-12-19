import { cnicDigits, formatCnic } from "@/lib/format";

export type ParcelInput = {
  ownerName: string;
  cnic: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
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

export function parseParcelInput(
  input: unknown,
): { ok: true; data: ParcelInput } | { ok: false; error: string } {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Please provide valid land parcel details." };
  }
  const record = input as Record<string, unknown>;

  const ownerName = text(record.ownerName ?? record.owner_name, 100);
  const cnicRaw = text(record.cnic, 30);
  const mouza = text(record.mouza, 100);
  const khewatNo = text(record.khewatNo ?? record.khewat_no, 40);
  const khasraNo = text(record.khasraNo ?? record.khasra_no, 40);
  const areaKanal = amount(record.areaKanal ?? record.area_kanal);
  const areaMarla = amount(record.areaMarla ?? record.area_marla);

  if (ownerName.length < 2) return { ok: false, error: "Enter the owner's full name." };
  const digits = cnicDigits(cnicRaw);
  if (digits.length !== 13) return { ok: false, error: "Enter a valid 13-digit CNIC." };
  if (![mouza, khewatNo, khasraNo].every(Boolean)) {
    return { ok: false, error: "Complete the mouza, khewat, and khasra fields." };
  }
  if (areaKanal === null || areaMarla === null || areaMarla >= 20) {
    return { ok: false, error: "Enter a valid area (marla must be less than 20)." };
  }

  return {
    ok: true,
    data: {
      ownerName,
      cnic: formatCnic(digits),
      mouza,
      khewatNo,
      khasraNo,
      areaKanal,
      areaMarla,
    },
  };
}
