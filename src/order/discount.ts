import { createContext, useContext } from 'react';

// Online discount: a percentage off the food (never the delivery fee), between two working days.
// The database applies it when the order is saved (37-discount.sql); this only shows the same numbers.
export type DiscountRules = { discount_enabled?: boolean; discount_pct?: number; discount_from?: string | null; discount_to?: string | null };

// the working day in Amman: until 6 in the morning it is still yesterday
export const businessDate = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now.getTime() - 6 * 3600 * 1000));

export function discountPct(s: DiscountRules, now = new Date()) {
  if (!s.discount_enabled || !s.discount_from || !s.discount_to) return 0;
  const d = businessDate(now);
  return d >= s.discount_from && d <= s.discount_to ? Number(s.discount_pct ?? 0) : 0;
}
// to the fils (3 digits), like the database: 2.75 less 10% is exactly 2.475
const fils = (n: number) => Math.round(Number((n * 1000).toFixed(4))) / 1000;
export const discountOf = (total: number, pct: number) => fils(Number(total) * pct / 100);
export const afterDiscount = (total: number, pct: number) => fils(Number(total) - discountOf(total, pct));
// «2.75», and «2.475» only when there are fils
export const money = (n: number) => { const t = fils(Number(n)).toFixed(3); return t.endsWith('0') ? t.slice(0, -1) : t; };
// today's percentage for the customer screens (0 = no offer); set once by the page shell
export const DiscountContext = createContext(0);
export const useDiscount = () => useContext(DiscountContext);
export const pctText = (pct: number) => `${Number(pct)}%`;
export const lastDay = (s: DiscountRules) =>
  s.discount_to ? new Intl.DateTimeFormat('ar', { weekday: 'long', timeZone: 'UTC' }).format(new Date(s.discount_to + 'T12:00:00Z')) : '';
