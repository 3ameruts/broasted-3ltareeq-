import { useEffect, useState } from 'react';
import { db } from './data';

// The customer account is the phone number. After the WhatsApp code the device keeps a login token (no password);
// the database reads the points, rewards and history from it.
export type Account = { session: string; phone: string; name: string | null };
export type Reward = { id: number; item_id: string; title: string; points: number };
export type LedgerKind = 'earn' | 'redeem' | 'refund' | 'reverse' | 'adjust' | 'expire' | 'welcome';
export type LedgerRow = { kind: LedgerKind; points: number; note: string | null; number: number | null; at: string };
export type Me = {
  ok: true; phone: string; name: string | null; since: string; enabled: boolean; rate: number; expiry_days: number;
  points: number; pending: number; expires_at: string | null; orders: number; earned: number; devices: number;
  rewards: Reward[]; history: LedgerRow[];
};

// «حسابي» opens from the header, the menu card, checkout and the tracking page
export const OPEN_ACCOUNT = 'broasted-open-account';
export const openAccount = () => window.dispatchEvent(new Event(OPEN_ACCOUNT));

const KEY = 'broasted-account-v1';
const EVENT = 'broasted-account';
export const readAccount = (): Account | null => {
  try { const a = JSON.parse(localStorage.getItem(KEY) || 'null'); return a?.session && a?.phone ? a : null; } catch { return null; }
};
const announce = () => window.dispatchEvent(new Event(EVENT));
export const saveAccount = (a: Account) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* storage is optional */ } me = null; announce(); };
export const clearAccount = () => { try { localStorage.removeItem(KEY); } catch { /* storage is optional */ } me = null; announce(); };

// one shared copy of «حسابي» for the header, the menu card, checkout and the account sheet
let me: Me | null = null;
let loading: Promise<Me | null> | null = null;
export async function refreshMe(): Promise<Me | null> {
  const a = readAccount();
  if (!a) { me = null; announce(); return null; }
  if (loading) return loading;
  loading = (async () => {
    try {
      const { data, error } = await db.rpc('account_me', { p_session: a.session });
      if (error) return me;
      const r = data as Me | { ok: false; error: string };
      if (!r.ok) { if (r.error === 'signed_out') clearAccount(); return null; }
      me = { ...r, rate: Number(r.rate) };
      if (r.name !== a.name) try { localStorage.setItem(KEY, JSON.stringify({ ...a, name: r.name })); } catch { /* optional */ }
      return me;
    } catch { return me; }   // offline: keep what we had
    finally { loading = null; announce(); }
  })();
  return loading;
}

// the signed-in account and its points; refreshes when the page comes back to the front
export function useAccount() {
  const [, tick] = useState(0);
  useEffect(() => {
    const on = () => tick(n => n + 1);
    const back = () => { if (document.visibilityState === 'visible' && readAccount()) refreshMe(); };
    addEventListener(EVENT, on); addEventListener('storage', on); document.addEventListener('visibilitychange', back);
    if (readAccount() && !me && !loading) refreshMe();
    return () => { removeEventListener(EVENT, on); removeEventListener('storage', on); document.removeEventListener('visibilitychange', back); };
  }, []);
  return { account: readAccount(), me };
}

export async function updateName(name: string) {
  const a = readAccount(); if (!a) return false;
  const { data, error } = await db.rpc('account_update', { p_session: a.session, p_name: name });
  if (error || !(data as { ok: boolean }).ok) return false;
  await refreshMe();
  return true;
}
export async function logout(everywhere = false) {
  const a = readAccount();
  clearAccount();
  if (a) await db.rpc('account_logout', { p_session: a.session, p_everywhere: everywhere }).then(() => {}, () => {});
}
// a login the device doesn't keep (an order placed with someone else's number)
export const dropSession = (session: string) => { db.rpc('account_logout', { p_session: session, p_everywhere: false }).then(() => {}, () => {}); };
export async function deleteAccount() {
  const a = readAccount(); if (!a) return false;
  const { data, error } = await db.rpc('account_delete', { p_session: a.session });
  if (error || !(data as { ok: boolean }).ok) return false;
  clearAccount();
  return true;
}

export type OrderPoints = { enabled: boolean; points: number; state: 'pending' | 'added' | 'none'; reward: string | null; refunded: boolean };
export async function orderPoints(token: string): Promise<OrderPoints | null> {
  const { data, error } = await db.rpc('order_points', { p_token: token });
  return error ? null : (data as OrderPoints | null);
}

// the reward the customer picked in «حسابي», used at checkout
const PICK = 'broasted-reward-pick-v1';
export const pickedReward = (): number | null => { try { return Number(localStorage.getItem(PICK)) || null; } catch { return null; } };
export const pickReward = (id: number | null) => {
  try { if (id) localStorage.setItem(PICK, String(id)); else localStorage.removeItem(PICK); } catch { /* optional */ }
  announce();
};

// the next reward the points are heading to (or null when every reward is already in reach)
export function nextReward(m: Pick<Me, 'points' | 'rewards'>) {
  return [...m.rewards].sort((a, b) => a.points - b.points).find(r => r.points > m.points) ?? null;
}
// the progress bar fills from the last reward in reach to the next one
export function progress(m: Pick<Me, 'points' | 'rewards'>) {
  const next = nextReward(m);
  if (!next) return 1;
  const prev = Math.max(0, ...m.rewards.filter(r => r.points <= m.points).map(r => r.points));
  return Math.min(1, Math.max(0.04, (m.points - prev) / (next.points - prev || 1)));
}

export const KIND: Record<LedgerKind, string> = {
  earn: 'نقاط طلب', redeem: 'مكافأة', refund: 'رجعت نقاط المكافأة', reverse: 'تعديل طلب',
  adjust: 'من الإدارة', expire: 'انتهت الصلاحية', welcome: 'هدية ترحيب',
};
// 1600 → «1,600»
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export const pts = (n: number) => (Math.abs(n) === 1 ? 'نقطة' : Math.abs(n) === 2 ? 'نقطتين' : Math.abs(n) <= 10 ? 'نقاط' : 'نقطة');
export const dateAr = (iso: string, withTime = false) =>
  new Intl.DateTimeFormat('ar-JO-u-nu-latn', { timeZone: 'Asia/Amman', day: 'numeric', month: 'long', ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}) }).format(new Date(iso));

// the free reward line on an order (the database names it «مكافأة نقاط: …», price 0)
export const isRewardLine = (name: string) => name.startsWith('مكافأة نقاط');
