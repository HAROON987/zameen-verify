export type FardRecord = {
  fardId: string;
  issueDate: string;
  ownerName: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
  areaKanal: number;
  areaMarla: number;
};

export type ApplicationStatus = "pending" | "approved" | "objection";

export type TrackedApplication = {
  trackingId: string;
  status: ApplicationStatus;
  remarks: string | null;
  submittedAt: string;
  updatedAt: string;
  fardId: string | null;
};

export type OfficerApplication = {
  id: string;
  tracking_id: string;
  applicant_name: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewat_no: string;
  khasra_no: string;
  area_kanal: number;
  area_marla: number;
  purpose: "sale" | "loan" | "personal";
  status: ApplicationStatus;
  objection_remarks: string | null;
  created_at: string;
};
