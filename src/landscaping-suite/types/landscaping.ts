export type ProjectStage = 
  | 'enquiry' 
  | 'site_visit' 
  | 'quotation' 
  | 'advance_planning' 
  | 'daily_operations' 
  | 'calendar'
  | 'resources'
  | 'phase_photos'
  | 'site_notes'
  | 'gantt'
  | 'vendor_quotes'
  | 'docs'
  | 'extra_work' 
  | 'settlement';

export type Currency = '₹' | '$' | '£' | '€' | 'AED';

export type EnquiryStatus =
  | 'New Enquiry'
  | 'Site Visit Scheduled'
  | 'Site Visit Completed'
  | 'Quotation Drafted'
  | 'Materials Revised'
  | 'Quotation Approved'
  | 'Client Confirmed'
  | 'Converted to Project'
  | 'Client Rejected'
  | 'No Response'
  | 'Enquiry Lost';

export interface MaterialChangeRecord {
  id: string;
  date: string;
  changedBy: string;
  description: string;
  previousQuotationTotal: number;
  newQuotationTotal: number;
}

export interface TurfGrassVariety {
  id: string;
  name: string;
  category: 'Natural Sod' | 'Artificial Turf';
  spec: string;
  shortDesc?: string;
  pricePerSqFt: number;
  maintenanceLevel: 'Low' | 'Medium' | 'High';
  sunlightRequirement: 'Full Sun' | 'Partial Shade' | 'Dense Shade' | 'Any';
  waterNeed: 'Low' | 'Medium' | 'High';
  features?: string[];
  isCustom?: boolean;
}

export interface TurfRequirementConfig {
  varietyId: string;
  varietyName: string;
  lawnAreaSqFt: number;
  pricePerSqFt: number;
  includeSoilPrep: boolean;
  soilPrepRatePerSqFt: number;
  includeLayingLabor: boolean;
  layingLaborRatePerSqFt: number;
  notes?: string;
  updatedAt?: string;
}

export interface CustomerEnquiry {
  enquiryId?: string; // e.g. "ENQ-001"
  clientName: string;
  companyName?: string;
  gstin?: string;
  panNumber?: string;
  taxpayerType?: string;
  phone: string;
  email: string;
  clientType: 'Residential Villa' | 'Commercial Plaza' | 'Corporate Campus' | 'Rooftop Terrace' | 'Farmhouse' | 'Resort' | string;
  siteAddress: string;
  city: string;
  locationType?: 'Inside Madurai' | 'Outside Madurai';
  outstationLogisticsCharge?: number;
  enquirySource?: 'Google Search' | 'Instagram' | 'Architect Referral' | 'Word of Mouth / Friend' | 'Walk-in / Nursery Visit' | 'Website Form' | 'Past Client' | 'Other';
  landmark: string;
  pincode: string;
  enquiryDate: string;
  targetStartDate: string;
  expectedCompletion?: string;
  estimatedBudget: number;
  enquiryStatus: EnquiryStatus;
  enquiryStage?: 'New Enquiry' | 'Site Visit' | 'Quotation' | 'Confirmed' | 'Rejected' | 'On Hold';
  revisionCount?: number;
  materialChangeHistory?: MaterialChangeRecord[];
  projectRequirements: string[];
  turfRequirement?: TurfRequirementConfig;
  customTurfVarieties?: TurfGrassVariety[];
  notes: string;
  rejectionReason?: string;
  rejectionDate?: string;
  noResponseDate?: string;
  followUpCount?: number;
  lastFollowUpNote?: string;
}

export interface SiteMeasurement {
  totalPlotAreaSqFt: number;
  lawnAreaSqFt: number;
  hardscapeAreaSqFt: number;
  plantingBedAreaSqFt: number;
  slopeGrading: 'Flat' | 'Gentle Slope' | 'Moderate Slope' | 'Steep Hillside' | 'Multi-tiered Terraces' | string;
  soilType: 'Red Loam Soil' | 'Clayey Loam' | 'Sandy Loam' | 'Rocky / Gravelly' | 'Black Cotton Soil' | string;
  sunlightExposure: 'Full Direct Sun (6+ hrs)' | 'Partial Shade / Dappled' | 'Dense Shade' | 'Morning Sun Only' | string;
  waterSource: 'Deep Borewell' | 'Municipal Supply' | 'Water Tanker' | 'Rainwater Harvesting Pit' | string;
  waterTdsPpm: number;
  siteAccessibility: 'Direct Truck Access' | 'Narrow Alley (< 8ft)' | 'Stairs & Freight Lift' | 'Manual Carry Only';
}

export interface SitePhoto {
  id: string;
  title: string;
  category: 'Site Boundary' | 'Soil Condition' | 'Slope & Topography' | 'Water Connection' | 'Obstacles';
  dateTaken: string;
  caption: string;
  aspectColor: string; // fallback stylized color palette
  dataUrl?: string;
}

export interface SiteVisitRecord {
  id: string;
  visitNumber: number;
  visitDate: string;
  staffMember: string;
  siteLocationType: 'Inside Madurai' | 'Outside Madurai';
  visitChargeType: 'Free / Waived' | 'Chargeable';
  chargeableDistanceKm: number;
  ratePerKm: number;
  otherVisitCharges: number;
  amountCollected: number;
  totalCharge: number;
  balance: number;
  paymentMethod?: 'Cash' | 'UPI / GPay' | 'Bank Transfer' | 'Waived' | 'Pending';
  waiverReason?: string;
  receiptNumber?: string;
  notes?: string;
  findingsSummary?: string;
}

export interface QuotationRevision {
  id: string;
  revisionCode: string; // e.g. 'QT-001 / V1', 'QT-001 / V2', 'QT-001 / V3'
  versionNumber: number;
  createdDate: string;
  status: 'Draft' | 'Sent' | 'In Review' | 'Approved' | 'Superseded' | 'Rejected';
  approvedDate?: string;
  approvedByName?: string;
  approvalReferencePo?: string;
  items: QuotationLineItem[];
  taxPercent: number;
  discountAmount: number;
  plantsAmount: number;
  potsAmount: number;
  soilFertilizersAmount: number;
  labourInstallationAmount: number;
  transportOtherAmount: number;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  isLocked: boolean;
  notes?: string;
  changeDescription?: string;
}

export interface ProductSelectionItem {
  id: string;
  name: string;
  category: 'Plants' | 'Pots & Planters' | 'Lawn & Turf' | 'Soil & Fertilizers' | 'Hardscape Elements' | 'Brochure Items';
  spec?: string;
  quantity: number;
  unit: string;
  estimatedRate: number;
  photoUrl?: string;
  customerPreference: 'Must Have' | 'Preferred' | 'Optional' | 'Alternative';
  notes?: string;
}

export interface FollowUpRecord {
  id: string;
  date: string;
  time?: string;
  type: 'Phone Call' | 'WhatsApp' | 'Site Meeting' | 'Office Visit' | 'Email';
  staffMember: string;
  discussionNotes: string;
  nextActionDate?: string;
  nextActionSummary?: string;
  status: 'Pending' | 'Completed' | 'Followed Up';
}

export interface ActivityHistoryItem {
  id: string;
  timestamp: string;
  type: 'enquiry_created' | 'visit_scheduled' | 'visit_completed' | 'quote_drafted' | 'quote_revised' | 'quote_sent' | 'quote_approved' | 'payment_collected' | 'follow_up' | 'converted_to_project' | 'status_changed';
  title: string;
  description: string;
  performedBy: string;
  amount?: number;
  badgeColor?: string;
}

export interface SiteVisitAssessment {
  visitDate: string;
  assessedBy: string;
  distanceFromHubKm: number;
  ratePerKm: number;
  isFreeVisit: boolean;
  distanceChargeTotal: number;
  measurements: SiteMeasurement;
  photos: SitePhoto[];
  requiredMachinery: {
    name: string;
    estimatedHours: number;
    hourlyRate: number;
  }[];
  initialMaterialNotes?: string;
}

export interface QuotationLineItem {
  id: string;
  category: 'materials' | 'plants' | 'pots' | 'labour' | 'transport';
  name: string;
  spec: string;
  size?: string;
  color?: string;
  variety?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
}

export interface CustomerFieldProductItem {
  id: string;
  sourceQuotationItemId?: string;
  revisionCode?: string;
  category: 'materials' | 'plants' | 'pots' | 'labour' | 'transport';
  name: string;
  spec: string;
  size?: string;
  color?: string;
  variety?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  movedAt: string;
  fieldStatus: 'Allocated' | 'Delivered to Site' | 'Installed';
  notes?: string;
}

export interface ExtraProductBillingItem {
  id: string;
  catalogProductId?: string;
  category: 'materials' | 'plants' | 'pots' | 'labour' | 'transport';
  name: string;
  spec: string;
  size?: string;
  color?: string;
  variety?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  taxPercent: number;
  discountAmount: number;
  lineSubtotal: number;
  taxAmount: number;
  total: number;
  addedDate: string;
  billingStatus: 'Unbilled' | 'Billed Separately' | 'Paid';
  paidAmount?: number;
  notes?: string;
}

export interface QuotationData {
  quotationNumber: string;
  createdDate: string;
  validUntilDate: string;
  items: QuotationLineItem[];
  taxPercent: number;
  discountAmount: number;
  status: 'Draft' | 'Sent' | 'In Review' | 'Approved' | 'Rejected';
  approvedDate?: string;
  approvedByName?: string;
  approvalReferencePo?: string;
  clientNotes: string;
  termsConditions?: string[];
}

export interface MaterialProcurementItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  source: 'Nursery Stock' | 'External Vendor Purchase';
  vendorName?: string;
  estimatedCost: number;
  unitRate?: number;
  spec?: string;
  size?: string;
  color?: string;
  variety?: string;
  sourceQuotationItemId?: string;
  revisionCode?: string;
  status: 'Allocated' | 'Ordered' | 'Delivered' | 'Pending';
  supplierNotes?: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  startDate: string;
  targetEndDate: string; // Primary estimated completion date
  estimatedCompletionDate?: string; // Explicit alias for estimated completion date
  progressPercent: number;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Delayed';
  phase?: string;
  assignee?: string;
  notes?: string;
  isDeadline?: boolean;
  priority?: 'Normal' | 'High' | 'Critical Path';
}

export interface AdvancePlanningData {
  advanceRequiredPercent: number;
  advanceTargetAmount: number;
  advanceReceivedAmount: number;
  advancePaymentDate: string;
  paymentMode: 'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card';
  transactionReference: string;
  advanceReceiptNumber: string;
  isAdvanceReceived: boolean;
  
  supervisorName: string;
  supervisorPhone: string;
  supervisorSalaryDailyRate: number;
  assignedEngineers: string[];
  
  procurementPlan: MaterialProcurementItem[];
  milestones: ProjectMilestone[];
}

export interface DailyWorkerRoleEntry {
  id: string;
  roleName: string;
  count: number;
  dailyRate: number;
  notes?: string;
}

export interface DailyWorkerLog {
  skilledWorkersCount: number;
  skilledDailyWageRate: number;
  unskilledWorkersCount: number;
  unskilledDailyWageRate: number;
  contractLabourTeamName?: string;
  contractLabourAmount: number;
  customRoles?: DailyWorkerRoleEntry[];
}

export interface DailyExpenseItem {
  id: string;
  category: 'Tea & Snacks' | 'Food & Meals' | 'Fuel & Diesel' | 'Local Tempo / Transport' | 'Consumables & Tools' | 'Miscellaneous';
  description: string;
  amount: number;
  receiptPhotoUrl?: string;
}

export interface DailyMaterialUsed {
  id: string;
  materialName: string;
  quantityUsed: number;
  unit: string;
  approxValue: number;
}

export interface DailyOperationLog {
  id: string;
  date: string;
  weather: 'Sunny & Clear' | 'Mild / Overcast' | 'Hot & Dry' | 'Intermittent Rain' | 'Heavy Rain';
  workers: DailyWorkerLog;
  supervisorSalaryAllocation: number;
  expenses: DailyExpenseItem[];
  materialsUsed: DailyMaterialUsed[];
  workSummary: string;
  completedTasks: string[];
  issuesOrDelays?: string;
  photoUrls?: string[];
  milestoneUpdates?: Array<{
    milestoneId: string;
    milestoneTitle: string;
    status: 'Pending' | 'In Progress' | 'Completed';
    progressPercent: number;
    remarksNote?: string;
  }>;
}

export interface ExtraWorkItem {
  id: string;
  title: string;
  category: 'Hardscaping' | 'Planting & Flora' | 'Water Feature' | 'Irrigation Automation' | 'Lighting' | 'Other';
  description: string;
  requestedDate: string;
  quotedToClient: number;
  estimatedInternalCost: number;
  status: 'Requested' | 'Client Approved' | 'In Progress' | 'Completed' | 'Rejected';
  approvedDate?: string;
}

export interface PartPayment {
  id: string;
  milestoneTitle: string;
  date: string;
  amount: number;
  paymentMode: 'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card';
  referenceNo: string;
  receiptNumber: string;
  notes?: string;
  status?: string;
}

export interface CompletionSettlementData {
  isCompleted: boolean;
  projectProgressPercent?: number;
  completionDate?: string;
  handoverSignedBy?: string;
  warrantyPeriodMonths: number;
  warrantyTerms: string;
  finalSettlementPaymentReceived: number;
  settlementPaymentDate?: string;
  settlementPaymentMode?: string;
  settlementRef?: string;
  isFullySettled: boolean;
  workerSettlementCleared: boolean;
  vendorSettlementCleared: boolean;
  completionCertificateNumber: string;
  clientRating?: number;
  clientFeedback?: string;
}

export interface ProjectDocumentVersion {
  id: string;
  versionNumber: number;
  versionLabel: string;
  fileName?: string;
  fileSize?: string;
  mimeType?: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
  changeNotes?: string;
}

export interface ProjectDocument {
  id: string;
  title: string;
  category: 'Site Plan' | 'Contract' | 'Permit' | 'Site Photo' | 'Soil/Water Report' | 'Irrigation Scheme' | 'Invoice / Receipt' | 'Uncategorized' | 'Other';
  type: 'file' | 'link';
  fileName?: string;
  fileSize?: string;
  mimeType?: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
  notes?: string;
  tags?: string[];
  phase?: 'Before' | 'During' | 'After';
  taskPhase?: string;
  photoDate?: string;
  timestamp?: string;
  locationTag?: string;
  versionNumber?: number;
  versionLabel?: string;
  versionHistory?: ProjectDocumentVersion[];
}

export interface VendorQuoteItem {
  id: string;
  vendorName: string;
  contactPerson?: string;
  phone?: string;
  unitPrice: number;
  deliveryFreightCost: number;
  leadTimeDays: number;
  qualityRating: number; // 1 to 5
  minOrderQty?: number;
  notes?: string;
  isAwarded?: boolean;
}

export interface MaterialComparison {
  id: string;
  materialName: string;
  category: 'Plants & Trees' | 'Turf & Grass' | 'Soil & Manure' | 'Hardscape & Stone' | 'Pipes & Irrigation' | 'Pots & Planters' | 'Other';
  requiredQuantity: number;
  unit: string;
  budgetUnitPrice: number;
  quotes: VendorQuoteItem[];
  selectedQuoteId?: string;
  notes?: string;
}

export interface SiteNote {
  id: string;
  timestamp: string;
  authorName: string;
  role: 'Site Supervisor' | 'Landscape Architect' | 'Project Manager' | 'Quality Engineer';
  category: 'Daily Progress' | 'Material Delivery' | 'Labor & Crew' | 'Weather & Delays' | 'Budget & Expense Alert';
  content: string;
  costImpactAmount?: number;
  isBudgetExceededAlert?: boolean;
  alertSeverity?: 'info' | 'warning' | 'critical';
  resolved?: boolean;
  phase?: 'Before' | 'During' | 'After';
}

export type QuickNoteTag =
  | 'Field Observation'
  | 'Client Mention'
  | 'Crew Note'
  | 'Weather / Access'
  | 'Follow-up';

export type QuickNoteColorTone = 'sand' | 'amber' | 'mint' | 'sky' | 'lavender';

export interface QuickNote {
  id: string;
  content: string;
  tag: QuickNoteTag;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
  isPinned?: boolean;
  colorTone?: QuickNoteColorTone;
}

export interface SiteVisitAppointment {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:30 AM"
  type:
    | 'Initial Site Survey'
    | 'Soil & Slope Assessment'
    | 'Client Design Walkthrough'
    | 'Civil / Drainage Inspection'
    | 'Plant Material Inspection'
    | 'Final Handover Assessment';
  assignedTo: string;
  assignedRole: string;
  status: 'Scheduled' | 'Confirmed' | 'Completed' | 'Rescheduled';
  location: string;
  contactPerson: string;
  contactPhone: string;
  notes?: string;
  weatherForecast?: string;
  findingsSummary?: string;
}

export interface AiQuickQuoteInput {
  plotAreaSqFt: number;
  lawnAreaSqFt: number;
  hardscapeAreaSqFt: number;
  plantingBedAreaSqFt: number;
  landscapingStyle: string;
  qualityTier: 'Economy / Standard' | 'Premium Residential' | 'Luxury Architectural';
  includeIrrigation: boolean;
  includeLighting: boolean;
  includeWaterFeature: boolean;
  includePergola: boolean;
  soilCondition?: string;
  cityOrRegion?: string;
}

export interface SuggestedLineItem {
  id: string;
  category: 'materials' | 'plants' | 'pots' | 'labour' | 'transport';
  name: string;
  spec: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  rationale?: string;
}

export interface AiQuickQuoteResult {
  summary: string;
  suggestedItems: SuggestedLineItem[];
  materialCostSubtotal: number;
  laborCostSubtotal: number;
  transportAllowance: number;
  estimatedGrandTotal: number;
  suggestedTimelineDays: number;
  recommendedMarginPercent: number;
  keyDesignTips: string[];
  climateSuitability: string;
}

export type ProjectExecutionStatus =
  | 'Pending'
  | 'Upcoming'
  | 'In Progress'
  | 'On Hold'
  | 'Delayed'
  | 'Completed'
  | 'Handover Pending'
  | 'Closed & Settled'
  | 'Cancelled'
  | 'onprogress'
  | 'hold'
  | 'pending'
  | 'upcoming'
  | 'completed';

export interface SiteLocationShareRecord {
  id: string;
  recipientName: string;
  recipientRole: string;
  recipientType: 'Supervisor' | 'Team Member' | 'Equipment / Driver' | 'Custom Resource';
  phone?: string;
  channel: 'WhatsApp' | 'SMS' | 'Copy Link' | 'Web Share';
  sharedAt: string;
  note?: string;
}

export interface SiteLocationAttachment {
  lat: number;
  lng: number;
  formattedAddress: string;
  placeId?: string;
  placeName?: string;
  mapsUrl: string;
  pinNotes?: string;
  attachedAt: string;
  attachedBy?: string;
  sharedWith?: SiteLocationShareRecord[];
}

export interface LandscapingProject {
  id: string;
  code: string;
  title: string;
  executionStatus?: ProjectExecutionStatus;
  currentStage: ProjectStage;
  completedStages: ProjectStage[];
  isConvertedToProject: boolean;
  convertedDate?: string;
  createdAt: string;
  updatedAt: string;
  currency: Currency;
  
  // Enquiry Management & Project Linkage fields
  recordType?: 'enquiry' | 'project'; // Separates Enquiry registry records from Project execution records
  enquiryId?: string; // e.g. "ENQ-001"
  enquiryStageBadge?: 'Site Visit' | 'Quotation' | 'Confirmed' | 'New Enquiry' | 'On Hold' | 'Rejected' | 'Converted';
  enquirySubtitle?: string; // e.g. "Visit scheduled • Photos pending"
  convertedProjectId?: string; // e.g. "PRJ-001"
  convertedToProjectRecordId?: string; // Internal id of the created project record
  convertedFromEnquiryId?: string; // Links back to original enquiry code
  convertedFromEnquiryRecordId?: string; // Internal id of the source enquiry record
  originalContractValue?: number; // Base contract value locked from approved quotation
  originalApprovedQuotationRevisionId?: string;
  lockedApprovedQuotation?: QuotationRevision;
  approvedExtraConditions?: string[];
  originalEnquirySnapshot?: any;
  siteLocationAttachment?: SiteLocationAttachment;
  siteVisits?: SiteVisitRecord[];
  quotationRevisions?: QuotationRevision[];
  productSelections?: ProductSelectionItem[];
  customerFieldProducts?: CustomerFieldProductItem[];
  extraProductBills?: ExtraProductBillingItem[];
  followUpLogs?: FollowUpRecord[];
  activityLogs?: ActivityHistoryItem[];

  documents?: ProjectDocument[];
  beforeAfterMappings?: Array<{
    id: string;
    label: string;
    beforePhotoId: string;
    afterPhotoId: string;
    createdAt?: string;
  }>;
  selectedBeforePhotoId?: string;
  selectedAfterPhotoId?: string;
  siteNotes?: SiteNote[];
  quickNotes?: QuickNote[];
  vendorComparisons?: MaterialComparison[];
  siteVisitAppointments?: SiteVisitAppointment[];
  completedDetailSteps?: string[];
  stepSavedAt?: Record<string, string>;
  stepCheckNotes?: Record<string, string>;
  linkedCompanyExpenses?: Array<{
    id: string;
    date: string;
    category: string;
    title: string;
    amount: number;
    status: string;
    payeeName?: string;
    paymentMode?: string;
  }>;
  
  step1Enquiry: CustomerEnquiry;
  step2SiteVisit: SiteVisitAssessment;
  step3Quotation: QuotationData;
  step4Planning: AdvancePlanningData;
  step5DailyOperations: DailyOperationLog[];
  step6ExtraWork: {
    extraWorks: ExtraWorkItem[];
    partPayments: PartPayment[];
  };
  step7Settlement: CompletionSettlementData;
  step7Completion?: any;
}

export type ResourceType = 'team_member' | 'heavy_equipment';

export interface CompanyResource {
  id: string;
  type: ResourceType;
  name: string;
  roleOrModel: string;
  category: string;
  phoneOrPlate?: string;
  dailyRate: number;
  status: 'active' | 'maintenance' | 'on_leave';
  avatarOrColor?: string;
  specsOrSkills?: string[];
  operatorRequired?: boolean;
}

export interface ResourceAssignment {
  id: string;
  resourceId: string;
  resourceName: string;
  resourceType: ResourceType;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  clientName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  shift: 'Full Day' | 'Morning (8am - 1pm)' | 'Afternoon (1pm - 6pm)';
  taskRole: string;
  dailyCost: number;
  notes?: string;
  status: 'Confirmed' | 'Tentative' | 'Completed' | 'Conflict_Detected';
  assignedBy?: string;
}

export interface ResourceConflict {
  resourceId: string;
  resourceName: string;
  resourceType: ResourceType;
  conflictingDates: string[];
  assignments: ResourceAssignment[];
  severity: 'warning' | 'critical';
  reason: string;
}

export type ExpenseCategory = 
  | 'Material & Plants'
  | 'Labor & Wages'
  | 'Fuel & Machinery'
  | 'Transportation'
  | 'Subcontractor'
  | 'Tools & Equipment'
  | 'Site Food & Refreshments'
  | 'Office & Overhead';

export type ExpensePaymentMode = 'Cash' | 'UPI / GPay' | 'Bank Transfer' | 'Cheque' | 'Credit Card';
export type ExpenseStatus = 'Paid' | 'Pending Approval' | 'Reimbursed';

export interface ExpenseRecord {
  id: string;
  date: string;
  title: string;
  category: ExpenseCategory;
  projectId?: string;
  projectName?: string;
  amount: number;
  paymentMode: ExpensePaymentMode;
  payeeName: string;
  voucherNo?: string;
  billInvoiceNo?: string;
  status: ExpenseStatus;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export type ExpensesSubView = 
  | 'all'
  | 'site'
  | 'labor'
  | 'machinery'
  | 'materials'
  | 'overhead';

export type DailyActivityCategory =
  | 'site_visit'
  | 'assigned_task'
  | 'labour_attendance'
  | 'material_delivery'
  | 'purchase'
  | 'customer_payment'
  | 'follow_up'
  | 'supervisor_update'
  | 'project_deadline';

export type DailyActivityPriority = 'High' | 'Medium' | 'Low';
export type DailyActivityStatus = 'Pending' | 'In Progress' | 'Completed' | 'Overdue';

export interface DailyActivityItem {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  category: DailyActivityCategory;
  title: string;
  details: string;
  assignedPerson: string;
  scheduledDate: string; // YYYY-MM-DD
  time: string;
  priority: DailyActivityPriority;
  status: DailyActivityStatus;
  carriedForwardFrom?: string;
  isAutoSynced?: boolean;
  sourceType?: 'milestone' | 'appointment' | 'followup' | 'assignment' | 'procurement' | 'expense' | 'payment' | 'site_note' | 'daily_log' | 'manual';
  sourceId?: string;
  sourceStep?: ProjectStage;
}

export type CallDirection = 'Outgoing' | 'Incoming' | 'Missed';

export type CallContactType =
  | 'Client'
  | 'Enquiry Lead'
  | 'Vendor / Nursery'
  | 'Site Crew'
  | 'Architect'
  | 'Other';

export type CallOutcome =
  | 'Connected'
  | 'Follow-up Needed'
  | 'Callback Requested'
  | 'Quotation Discussed'
  | 'Order Confirmed'
  | 'No Answer'
  | 'Voicemail';

export interface CallLogRecord {
  id: string;
  callDate: string; // YYYY-MM-DD
  callTime: string; // HH:mm
  direction: CallDirection;
  contactType: CallContactType;
  contactName: string;
  phone: string;
  durationMinutes: number;
  outcome: CallOutcome;
  summary: string;
  linkedRecordId?: string;
  linkedRecordCode?: string;
  linkedRecordTitle?: string;
  staffMember: string;
  nextFollowUpDate?: string; // YYYY-MM-DD
  followUpCompleted?: boolean;
  createdAt: string;
  updatedAt?: string;
}



