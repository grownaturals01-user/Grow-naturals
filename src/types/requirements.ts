export type RequirementStatus =
  | 'Pending'
  | 'Sourcing'
  | 'Arrived'
  | 'Notified'
  | 'Completed'
  | 'Cancelled';

export type RequirementPriority = 'Normal' | 'High' | 'Urgent';

export type PaymentType = 'Unpaid' | 'Advance' | 'Full';
export type PaymentMode = 'GPay' | 'Cash' | 'NEFT';

export interface RequirementActivityEntry {
  status: RequirementStatus;
  timestamp: string;
}

export interface RequirementBrochureSource {
  brochureId: string;
  brochureTitle: string;
  supplierName: string;
  pageNumber: number;
  selectionId: string;
  croppedImage?: string;
  purchaseStatus?: 'Requested' | 'Ordered' | 'Received' | 'Delivered';
}

export interface RequirementProductItem {
  id: string;
  productName: string;
  size: string;
  color: string;
  variety: string;
  quantity: number;
  minBudget: number;
  maxBudget: number;
  referencePhotos: string[];
  status: RequirementStatus;
  activityLog?: RequirementActivityEntry[];
  stockAvailableQty?: number;
  supplierName?: string;
  quotedPrice?: number;
  expectedArrivalDate?: string;
  notificationDate?: string;
  customerResponse?: string;
  cancellationReason?: string;
  notes?: string;
  brochureSource?: RequirementBrochureSource;
}

export interface CustomerRequirement {
  id: string;
  customerName: string;
  mobileNumber: string;
  requiredBy: string;
  priority: RequirementPriority;
  followUpReminderDate?: string;
  notes?: string;
  isRecurring?: boolean;
  recurringInterval?: 'Daily' | 'Weekly' | 'Monthly';
  paymentType?: PaymentType;
  paymentMode?: PaymentMode;
  paidAmount?: number;
  paymentDate?: string;
  tags?: string[];
  materialEstimate?: number;
  laborEstimate?: number;
  estimatedProjectCost?: number;
  linkedProjectId?: string;
  linkedProjectName?: string;
  createdAt: string;
  items: RequirementProductItem[];
}
