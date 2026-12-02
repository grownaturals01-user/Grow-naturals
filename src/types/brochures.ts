export type BrochureCategory = string;

export type BrochureStatus = 'Active' | 'Archived' | 'Draft';

export type BrochurePurchaseStatus = 'Requested' | 'Ordered' | 'Received' | 'Delivered';

export type BrochureAssignmentType = 'enquiry' | 'project' | 'walk_in';

export interface SelectionBoxRect {
  /** Normalized 0..100 coordinates on page */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BrochureHotspot {
  id: string;
  productName: string;
  sku: string;
  size: string;
  colorVariety: string;
  expectedPrice: number;
  budget: number;
  notes?: string;
  /** Normalized 0..100 box on the catalogue page */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BrochurePage {
  pageNumber: number;
  title: string;
  subtitle?: string;
  /** Base64 DataURL or Vite-bundled image asset URL */
  imageUrl?: string;
  layoutType: 'catalog-sheet' | 'uploaded-image' | 'pdf-rendered';
  hotspots: BrochureHotspot[];
  searchKeywords: string[];
}

export interface Brochure {
  id: string;
  title: string;
  supplierName: string;
  category: BrochureCategory;
  description: string;
  status: BrochureStatus;
  pageCount: number;
  totalCatalogueItems: number;
  coverImage?: string;
  uploadedAt: string;
  fileType: 'pdf' | 'images' | 'catalog';
  fileName?: string;
  /** Stored only for user-uploaded PDFs small enough for localStorage or runtime viewing */
  pdfDataUrl?: string;
  pages: BrochurePage[];
}

export interface BrochureSelection {
  id: string;
  brochureId: string;
  brochureTitle: string;
  supplierName: string;
  category: BrochureCategory;
  pageNumber: number;
  selectionBox: SelectionBoxRect;
  croppedImageDataUrl: string;
  productName: string;
  size: string;
  colorVariety: string;
  quantity: number;
  expectedPrice: number;
  budget: number;
  additionalRequirements: string;
  assignmentType: BrochureAssignmentType;
  linkedRequirementId?: string;
  linkedRequirementItemId?: string;
  linkedProjectId?: string;
  linkedProjectName?: string;
  customerName: string;
  customerMobile: string;
  purchaseStatus: BrochurePurchaseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LandscapingProject {
  id: string;
  projectName: string;
  clientName: string;
  clientMobile: string;
  siteLocation: string;
  status: 'Enquiry' | 'Confirmed Project' | 'In Progress' | 'Completed';
  sourceRequirementId?: string;
  convertedFromEnquiryAt?: string;
  budgetEstimate: number;
  createdAt: string;
  notes?: string;
}

export interface BrochureSelectionHistoryEntry {
  id: string;
  selectionId: string;
  brochureId: string;
  brochureTitle: string;
  pageNumber: number;
  productName: string;
  customerName: string;
  targetLabel: string;
  action: 'Created' | 'Updated' | 'Status Changed' | 'Converted to Project' | 'Copied' | 'Removed';
  previousValue?: string;
  newValue?: string;
  timestamp: string;
  note?: string;
}
