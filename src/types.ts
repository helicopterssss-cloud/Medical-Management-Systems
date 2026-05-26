export type PatientStatus = 'Stable' | 'Critical' | 'Pending';

export interface Patient {
  id: string;
  fullName: string;
  age: number;
  biologicalSex: 'Male' | 'Female' | 'Other';
  hospitalName: string;
  bedNumber: string;
  mrn: string; // Encrypted in storage
  status: PatientStatus;
  currentCondition: string;
  createdAt?: string;
}

export interface LabResult {
  id: string;
  patientId: string;
  testName: string;
  resultValue: string;
  units: string;
  refRange: string;
  status: 'Normal' | 'Abnormal' | 'Pending';
  collectedAt: string;
  category: 'Hematology' | 'Chemistry' | 'Imaging' | 'Other';
  trendPoint?: number; // percentage alignment 0 - 100
  details?: string; // for imaging or impressions
  performedBy?: string; // Added field: lab performer / tech
  comments?: string; // Added field: custom observations or remarks / instructions
}

export interface Medication {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  form: string;
  status: 'Ongoing' | 'Short Term';
  daysLeft?: number;
  frequency: string;
  note: string;
}

export interface Procedure {
  id: string;
  patientId: string;
  date: string;
  title: string;
  details: string;
}

export interface DiagnosisNote {
  id: string;
  patientId: string;
  primaryDiagnosis: {
    code: string;
    title: string;
    status: 'Active' | 'Managed' | 'Resolved';
    diagnosedAt: string;
  };
  secondaryDiagnosis?: {
    code: string;
    title: string;
    status: 'Active' | 'Managed' | 'Resolved';
    diagnosedAt: string;
  };
  chiefComplaints: {
    quote: string;
    items: {
      title: string;
      description: string;
    }[];
  };
  medicalHistory: {
    year: string;
    title: string;
    details: string;
  }[];
  familyHistory: {
    relation: string;
    status: string;
    conditions: string;
  }[];
}

export interface UserSession {
  email: string;
  fullName: string;
  role: string;
  hospital: string;
  token?: string;
}
