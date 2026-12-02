export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  city: string;
  specializations: string[];
  notes?: string;
  lastOrderDate?: string;
}
