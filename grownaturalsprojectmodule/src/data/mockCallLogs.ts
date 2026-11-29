import { CallLogRecord } from '../types/landscaping';

const today = new Date();
const fmt = (offsetDays: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

export const INITIAL_CALL_LOGS: CallLogRecord[] = [];
