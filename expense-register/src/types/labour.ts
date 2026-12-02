export type WorkerCategory =
  | 'Shop Worker'
  | 'Warehouse Worker'
  | 'Field & Landscape'
  | 'Polyhouse & Nursery'
  | 'Supervisor / Staff';

export type ProjectType =
  | 'Retail Shop'
  | 'Warehouse'
  | 'Landscaping Site'
  | 'Nursery Mother Bed';

export type ShiftType = 'Morning Shift' | 'Full Day Shift' | 'Half Day' | 'Hourly';
export type PaymentType = 'Daily Wages' | 'Full Day Salary';
export type PaymentStatus = 'Paid' | 'Partial' | 'Pending';
export type PaymentMethod = 'Cash' | 'GPay' | 'Bank Transfer' | 'Cheque';

export interface EmployeeProfile {
  id: string;
  name: string;
  category: WorkerCategory;
  roleTitle: string;
  defaultRate: number; // Base daily pay (can be 0 for workers with no base pay)
  overtimeRate?: number; // Hourly overtime pay rate (INR/hr)
  defaultProject: string;
  phone?: string;
  status: 'Active' | 'Inactive';
}

export interface WorkLocationProject {
  id: string;
  name: string;
  type: ProjectType;
  location: string;
  supervisor?: string;
  active: boolean;
}

export interface PaymentLog {
  id: string;
  date: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentType: 'Advance' | 'Salary Settlement';
  notes?: string;
  recordedAt: string;
}

export interface LabourAttendanceRecord {
  id: string;
  employeeName: string;
  workerCategory: WorkerCategory;
  projectName: string;
  attendanceDate: string; // YYYY-MM-DD
  present: boolean;
  shiftType: ShiftType;
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  workedHours?: number;
  paymentType: PaymentType;
  basePay?: number; // Base daily/shift pay (0 if worker has no base pay)
  overtimeHours?: number; // Overtime hours worked
  overtimeRate?: number; // Hourly overtime rate (INR/hr)
  overtimePay?: number; // Calculated overtimeHours * overtimeRate
  salaryAmount: number; // Total wage = basePay + overtimePay
  advanceAmount: number;
  paidAmount: number;
  balanceSalary: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentHistory: PaymentLog[];
  notes?: string;
}

export const STORAGE_DYNAMIC_EMPLOYEES_KEY = 'grow_naturals_dynamic_employees_v1';
export const STORAGE_DYNAMIC_PROJECTS_KEY = 'grow_naturals_dynamic_projects_v1';
export const STORAGE_LABOUR_KEY = 'grow_naturals_labour_attendance_v3';

export const INITIAL_EMPLOYEES: EmployeeProfile[] = [];

export const INITIAL_PROJECTS: WorkLocationProject[] = [];

export const getTodayDateStr = () => new Date().toISOString().split('T')[0];

export const getPastDateStr = (daysAgo: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

export const INITIAL_LABOUR_RECORDS: LabourAttendanceRecord[] = [];
