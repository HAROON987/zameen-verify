export type ApplicationPurpose = "sale" | "loan" | "personal";

export type ApplicationStatus = "pending" | "approved" | "objection";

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
  verifiedBy?: string | null;
};

export type FardSlipData = {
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
  verifiedBy: string;
};

export type TrackedApplication = {
  trackingId: string;
  status: ApplicationStatus;
  remarks: string | null;
  submittedAt: string;
  updatedAt: string;
  applicantName: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewatNo: string;
  khasraNo: string;
  areaKanal: number;
  areaMarla: number;
  purpose: ApplicationPurpose;
  fardId: string | null;
  fard: FardSlipData | null;
};

export type LandParcel = {
  id: string;
  owner_name: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewat_no: string;
  khasra_no: string;
  area_kanal: number;
  area_marla: number;
  created_at?: string;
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
  purpose: ApplicationPurpose;
  status: ApplicationStatus;
  objection_remarks: string | null;
  created_at: string;
  updated_at?: string;
  fard_id?: string | null;
  fard_issue_date?: string | null;
  verified_by?: string | null;
  matched_parcel?: LandParcel | null;
};

export type OfficerProfile = {
  officerId: string;
  name: string;
  tehsilAssigned: string;
  phone: string;
};

export type CitizenProfile = {
  id: string;
  fullName: string;
  cnic: string;
  phone: string;
  tehsil: string;
};

export type CitizenLandParcel = {
  id: string;
  owner_name: string;
  cnic: string;
  tehsil: string;
  mouza: string;
  khewat_no: string;
  khasra_no: string;
  area_kanal: number;
  area_marla: number;
};

export type CitizenOfficer = {
  officerId: string;
  name: string;
  tehsilAssigned: string;
  phone: string;
};

export type CitizenDashboardData = {
  citizen: CitizenProfile;
  lands: CitizenLandParcel[];
  applications: TrackedApplication[];
  officer: CitizenOfficer | null;
};
