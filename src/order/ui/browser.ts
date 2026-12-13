// In-app browsers (Messenger, Facebook, Instagram, TikTok…) are WebViews with their own quirks: gesture drawers that
// lock the page, permission prompts that never show, storage that may be missing. The order page takes a plain path there.
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
export const inAppBrowser =
  /FBAN|FBAV|FB_IAB|FBIOS|FBSS|Messenger|Orca-Android|Instagram|Line\/|MicroMessenger|Snapchat|musical_ly|BytedanceWebview|TikTok/i.test(ua)
  || /; wv\)/.test(ua)                                   // any Android WebView
  || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));  // iOS WebView (Safari and iOS Chrome/Firefox say Safari/)

// a random id that works without crypto.randomUUID (old WebViews)
export const uid = (): string => {
  try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch { /* fall through */ }
  const b = new Uint8Array(16);
  try { crypto.getRandomValues(b); } catch { for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

// session storage that never throws (missing or blocked in some WebViews): falls back to memory
const mem = new Map<string, string>();
export const session = {
  get: (k: string) => { try { return sessionStorage.getItem(k) ?? mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } },
  set: (k: string, v: string) => { mem.set(k, v); try { sessionStorage.setItem(k, v); } catch { /* memory only */ } },
  remove: (k: string) => { mem.delete(k); try { sessionStorage.removeItem(k); } catch { /* memory only */ } },
};
