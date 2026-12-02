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

export const INITIAL_EMPLOYEES: EmployeeProfile[] = [
  // Shop Workers
  {
    id: 'emp-shop-1',
    name: 'Deepak Sharma',
    category: 'Shop Worker',
    roleTitle: 'Store Cashier & Customer Plant Sales',
    defaultRate: 600,
    defaultProject: 'Retail Plant Shop - MG Road',
    phone: '+91 98450 11223',
    status: 'Active',
  },
  {
    id: 'emp-shop-2',
    name: 'Anitha M.',
    category: 'Shop Worker',
    roleTitle: 'Retail Display, Plant Packing & Billing',
    defaultRate: 500,
    defaultProject: 'Retail Plant Shop - MG Road',
    phone: '+91 98450 44556',
    status: 'Active',
  },
  // Warehouse Workers
  {
    id: 'emp-wh-1',
    name: 'Rajesh Kumar',
    category: 'Warehouse Worker',
    roleTitle: 'Depot Loader & Heavy Dispatch Handler',
    defaultRate: 550,
    defaultProject: 'Central Warehouse & Dispatch Depot',
    phone: '+91 97410 77889',
    status: 'Active',
  },
  {
    id: 'emp-wh-2',
    name: 'Ganesh B.',
    category: 'Warehouse Worker',
    roleTitle: 'Soil, Cocopeat & Fertilizer Bagging Tech',
    defaultRate: 500,
    defaultProject: 'Central Warehouse & Dispatch Depot',
    phone: '+91 97410 99001',
    status: 'Active',
  },
  // Field & Landscape Labour
  {
    id: 'emp-fld-1',
    name: 'Ramesh Kumar',
    category: 'Supervisor / Staff',
    roleTitle: 'Landscape Site Supervisor & Civil Coordinator',
    defaultRate: 700,
    defaultProject: 'Green Valley Villa Landscaping',
    phone: '+91 98401 22334',
    status: 'Active',
  },
  {
    id: 'emp-fld-2',
    name: 'Murugan P.',
    category: 'Field & Landscape',
    roleTitle: 'Turf Installation & Irrigation Specialist',
    defaultRate: 550,
    defaultProject: 'Palm Grove Farmhouse Turf & Irrigation',
    phone: '+91 98402 33445',
    status: 'Active',
  },
  {
    id: 'emp-fld-3',
    name: 'Karthik S.',
    category: 'Field & Landscape',
    roleTitle: 'Watering Technician & Bamboo Trellis Worker',
    defaultRate: 480,
    defaultProject: 'Urban Terrace Zen Garden - Hiranandani',
    phone: '+91 98403 44556',
    status: 'Active',
  },
  {
    id: 'emp-fld-4',
    name: 'Anand V.',
    category: 'Field & Landscape',
    roleTitle: 'Heavy Machinery & Tree Pit Excavator',
    defaultRate: 550,
    defaultProject: 'Highway Bypass Tree Afforestation',
    phone: '+91 98404 55667',
    status: 'Active',
  },
  {
    id: 'emp-fld-5',
    name: 'Praveen K.',
    category: 'Field & Landscape',
    roleTitle: 'Hardscape & Outdoor Paver Layer',
    defaultRate: 500,
    defaultProject: 'Royal Orchid Residency Landscape',
    phone: '+91 98405 66778',
    status: 'Active',
  },
  // Polyhouse & Nursery
  {
    id: 'emp-nur-1',
    name: 'Selvi Devi',
    category: 'Polyhouse & Nursery',
    roleTitle: 'Grafting, Pot Filling & Seedling Care',
    defaultRate: 450,
    defaultProject: 'Nursery Mother Bed & Polyhouse Care',
    phone: '+91 98406 77889',
    status: 'Active',
  },
  {
    id: 'emp-nur-2',
    name: 'Meena R.',
    category: 'Polyhouse & Nursery',
    roleTitle: 'Vermicompost Mixing & Sapling Bagging',
    defaultRate: 450,
    defaultProject: 'Nursery Mother Bed & Polyhouse Care',
    phone: '+91 98407 88990',
    status: 'Active',
  },
];

export const INITIAL_PROJECTS: WorkLocationProject[] = [
  {
    id: 'proj-1',
    name: 'Retail Plant Shop - MG Road',
    type: 'Retail Shop',
    location: 'Shop #14, Nursery Arcade, MG Road',
    supervisor: 'Deepak Sharma',
    active: true,
  },
  {
    id: 'proj-2',
    name: 'Central Warehouse & Dispatch Depot',
    type: 'Warehouse',
    location: 'Depot Shed 4, Ring Road Bypass',
    supervisor: 'Rajesh Kumar',
    active: true,
  },
  {
    id: 'proj-3',
    name: 'Green Valley Villa Landscaping',
    type: 'Landscaping Site',
    location: 'Sector 8B, Green Valley Villas',
    supervisor: 'Ramesh Kumar',
    active: true,
  },
  {
    id: 'proj-4',
    name: 'Palm Grove Farmhouse Turf & Irrigation',
    type: 'Landscaping Site',
    location: 'Plot 22, Palm Grove Enclave',
    supervisor: 'Murugan P.',
    active: true,
  },
  {
    id: 'proj-5',
    name: 'Urban Terrace Zen Garden - Hiranandani',
    type: 'Landscaping Site',
    location: 'Penthouse 1802, Hiranandani Towers',
    supervisor: 'Karthik S.',
    active: true,
  },
  {
    id: 'proj-6',
    name: 'Highway Bypass Tree Afforestation',
    type: 'Landscaping Site',
    location: 'Km 42-48, NH-44 Green Belt Corridor',
    supervisor: 'Anand V.',
    active: true,
  },
  {
    id: 'proj-7',
    name: 'Royal Orchid Residency Landscape',
    type: 'Landscaping Site',
    location: 'Royal Orchid Township Phase 2',
    supervisor: 'Praveen K.',
    active: true,
  },
  {
    id: 'proj-8',
    name: 'Nursery Mother Bed & Polyhouse Care',
    type: 'Nursery Mother Bed',
    location: 'Polyhouse Block A & B, Nursery Campus',
    supervisor: 'Selvi Devi',
    active: true,
  },
];

export const getTodayDateStr = () => new Date().toISOString().split('T')[0];

export const getPastDateStr = (daysAgo: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

export const INITIAL_LABOUR_RECORDS: LabourAttendanceRecord[] = [
  // Shop workers
  {
    id: 'lab-shop-1',
    employeeName: 'Deepak Sharma',
    workerCategory: 'Shop Worker',
    projectName: 'Retail Plant Shop - MG Road',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Full Day Shift',
    paymentType: 'Full Day Salary',
    salaryAmount: 600,
    advanceAmount: 100,
    paidAmount: 500,
    balanceSalary: 0,
    paymentStatus: 'Paid',
    paymentMethod: 'GPay',
    paymentHistory: [
      {
        id: 'pay-sh-1',
        date: getTodayDateStr(),
        amount: 600,
        paymentMethod: 'GPay',
        paymentType: 'Salary Settlement',
        notes: 'Daily counter wage settlement',
        recordedAt: '08:00 PM',
      },
    ],
    notes: 'Handled weekend plant customer rush & billing',
  },
  {
    id: 'lab-shop-2',
    employeeName: 'Anitha M.',
    workerCategory: 'Shop Worker',
    projectName: 'Retail Plant Shop - MG Road',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Full Day Shift',
    paymentType: 'Daily Wages',
    salaryAmount: 500,
    advanceAmount: 150,
    paidAmount: 0,
    balanceSalary: 350,
    paymentStatus: 'Partial',
    paymentMethod: 'Cash',
    paymentHistory: [
      {
        id: 'pay-sh-2',
        date: getTodayDateStr(),
        amount: 150,
        paymentMethod: 'Cash',
        paymentType: 'Advance',
        notes: 'Morning tea & transport advance',
        recordedAt: '10:00 AM',
      },
    ],
    notes: 'Succulent display arranging & gift potting',
  },
  // Warehouse workers
  {
    id: 'lab-wh-1',
    employeeName: 'Rajesh Kumar',
    workerCategory: 'Warehouse Worker',
    projectName: 'Central Warehouse & Dispatch Depot',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Full Day Shift',
    paymentType: 'Full Day Salary',
    salaryAmount: 550,
    advanceAmount: 0,
    paidAmount: 550,
    balanceSalary: 0,
    paymentStatus: 'Paid',
    paymentMethod: 'Bank Transfer',
    paymentHistory: [
      {
        id: 'pay-wh-1',
        date: getTodayDateStr(),
        amount: 550,
        paymentMethod: 'Bank Transfer',
        paymentType: 'Salary Settlement',
        notes: 'IMPS salary settlement',
        recordedAt: '06:30 PM',
      },
    ],
    notes: 'Unloaded 12-ton shipment of coco peat & red soil',
  },
  {
    id: 'lab-wh-2',
    employeeName: 'Ganesh B.',
    workerCategory: 'Warehouse Worker',
    projectName: 'Central Warehouse & Dispatch Depot',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Morning Shift',
    paymentType: 'Daily Wages',
    salaryAmount: 500,
    advanceAmount: 0,
    paidAmount: 0,
    balanceSalary: 500,
    paymentStatus: 'Pending',
    paymentMethod: 'Cash',
    paymentHistory: [],
    notes: 'Bagged 150 packs of organic vermicompost',
  },
  // Field & Landscape workers
  {
    id: 'lab-fld-1',
    employeeName: 'Ramesh Kumar',
    workerCategory: 'Supervisor / Staff',
    projectName: 'Green Valley Villa Landscaping',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Full Day Shift',
    paymentType: 'Full Day Salary',
    salaryAmount: 700,
    advanceAmount: 200,
    paidAmount: 500,
    balanceSalary: 0,
    paymentStatus: 'Paid',
    paymentMethod: 'GPay',
    paymentHistory: [
      {
        id: 'pay-fld-1',
        date: getTodayDateStr(),
        amount: 200,
        paymentMethod: 'Cash',
        paymentType: 'Advance',
        notes: 'Site expense advance',
        recordedAt: '09:00 AM',
      },
      {
        id: 'pay-fld-2',
        date: getTodayDateStr(),
        amount: 500,
        paymentMethod: 'GPay',
        paymentType: 'Salary Settlement',
        notes: 'UPI balance transfer',
        recordedAt: '06:00 PM',
      },
    ],
    notes: 'Sprinkler pipe pressure test & grading',
  },
  {
    id: 'lab-fld-2',
    employeeName: 'Murugan P.',
    workerCategory: 'Field & Landscape',
    projectName: 'Palm Grove Farmhouse Turf & Irrigation',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Full Day Shift',
    paymentType: 'Daily Wages',
    salaryAmount: 550,
    advanceAmount: 100,
    paidAmount: 0,
    balanceSalary: 450,
    paymentStatus: 'Partial',
    paymentMethod: 'Cash',
    paymentHistory: [
      {
        id: 'pay-fld-3',
        date: getTodayDateStr(),
        amount: 100,
        paymentMethod: 'Cash',
        paymentType: 'Advance',
        recordedAt: '08:30 AM',
      },
    ],
    notes: 'Bermuda grass turf laying',
  },
  {
    id: 'lab-fld-3',
    employeeName: 'Karthik S.',
    workerCategory: 'Field & Landscape',
    projectName: 'Urban Terrace Zen Garden - Hiranandani',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Morning Shift',
    paymentType: 'Daily Wages',
    salaryAmount: 480,
    advanceAmount: 0,
    paidAmount: 0,
    balanceSalary: 480,
    paymentStatus: 'Pending',
    paymentMethod: 'Cash',
    paymentHistory: [],
    notes: 'Pebble washing and drainage mat placing',
  },
  // Nursery workers
  {
    id: 'lab-nur-1',
    employeeName: 'Selvi Devi',
    workerCategory: 'Polyhouse & Nursery',
    projectName: 'Nursery Mother Bed & Polyhouse Care',
    attendanceDate: getTodayDateStr(),
    present: true,
    shiftType: 'Morning Shift',
    paymentType: 'Daily Wages',
    salaryAmount: 450,
    advanceAmount: 0,
    paidAmount: 0,
    balanceSalary: 450,
    paymentStatus: 'Pending',
    paymentMethod: 'Cash',
    paymentHistory: [],
    notes: 'Grafting mango saplings & tray watering',
  },
  {
    id: 'lab-nur-2',
    employeeName: 'Meena R.',
    workerCategory: 'Polyhouse & Nursery',
    projectName: 'Nursery Mother Bed & Polyhouse Care',
    attendanceDate: getTodayDateStr(),
    present: false,
    shiftType: 'Morning Shift',
    paymentType: 'Daily Wages',
    salaryAmount: 0,
    advanceAmount: 0,
    paidAmount: 0,
    balanceSalary: 0,
    paymentStatus: 'Paid',
    paymentHistory: [],
    notes: 'Sick leave',
  },
];
