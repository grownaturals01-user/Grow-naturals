import { CallLogRecord } from '../types/landscaping';

const today = new Date();
const fmt = (offsetDays: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

export const INITIAL_CALL_LOGS: CallLogRecord[] = [
  {
    id: 'call-1001',
    callDate: fmt(0),
    callTime: '10:15',
    direction: 'Outgoing',
    contactType: 'Enquiry Lead',
    contactName: 'R. Karthikeyan',
    phone: '+91 98421 44120',
    durationMinutes: 8,
    outcome: 'Quotation Discussed',
    summary:
      'Reviewed revised Korean grass sod area (1,850 sq.ft) and drip line layout. Client requested soil prep breakdown before final sign-off.',
    linkedRecordId: 'enq-001',
    linkedRecordCode: 'ENQ-001',
    linkedRecordTitle: 'KK Nagar Courtyard & Lawn',
    staffMember: 'S. Vignesh',
    nextFollowUpDate: fmt(2),
    followUpCompleted: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'call-1002',
    callDate: fmt(0),
    callTime: '11:40',
    direction: 'Incoming',
    contactType: 'Vendor / Nursery',
    contactName: 'Sri Murugan Wholesale Nursery',
    phone: '+91 94430 88219',
    durationMinutes: 6,
    outcome: 'Order Confirmed',
    summary:
      'Confirmed dispatch of 180 Foxtail Palms & Golden Duranta trays for tomorrow morning 7:30 AM flatbed arrival.',
    linkedRecordId: 'proj-villa-landscaping-0024',
    linkedRecordCode: 'PRJ-0024',
    linkedRecordTitle: 'Madurai Villa Tropical Garden',
    staffMember: 'M. Kumaravel',
    followUpCompleted: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'call-1003',
    callDate: fmt(-1),
    callTime: '16:20',
    direction: 'Missed',
    contactType: 'Client',
    contactName: 'G. Murugan',
    phone: '+91 98940 71502',
    durationMinutes: 0,
    outcome: 'Callback Requested',
    summary:
      'Missed call while on site inspection at Dindigul highway orchard. Needs status update on stone stepper alignment.',
    staffMember: 'S. Vignesh',
    nextFollowUpDate: fmt(0),
    followUpCompleted: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'call-1004',
    callDate: fmt(-2),
    callTime: '14:05',
    direction: 'Outgoing',
    contactType: 'Site Crew',
    contactName: 'P. Selvam (Lead Mason)',
    phone: '+91 97872 60914',
    durationMinutes: 4,
    outcome: 'Connected',
    summary:
      'Coordinated extra 2 helpers for trench digging and red loam leveling along the north boundary wall.',
    staffMember: 'M. Kumaravel',
    followUpCompleted: true,
    createdAt: new Date().toISOString(),
  },
];
