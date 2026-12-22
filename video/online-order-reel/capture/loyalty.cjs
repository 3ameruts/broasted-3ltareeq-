// Screenshots of «حسابي» and the points for the loyalty reel, on a local build (npx vite preview --port 4173).
// Sign-in, the account and the order are answered locally with a demo customer («أحمد»); the menu is read from the live site.
// Nothing is sent to the real database. Output: ../public/ui/L*.png and ../public/ui/loyalty-taps.json
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.join(__dirname, '../public/ui'); fs.mkdirSync(OUT, { recursive: true });
const SETTINGS = JSON.parse(fs.readFileSync(path.join(__dirname, 'settings.json'), 'utf8'));
const W = 390, H = 844, URL = 'http://localhost:4173/order/';
const R = (id, item_id, title, points) => ({ id, item_id, title, points });
const REWARDS = [R(1, 'sides-8', 'مشروب غازي لتر ببلاش', 1500), R(18, 'sides-3', 'كول سلو كبير ببلاش', 1750), R(3, 'sides-1792930065812', 'ريزو ببلاش', 2500),
  R(2, 'sides-1', 'علبة بطاطا ببلاش', 3000), R(9, 'sandwiches-2', 'ساندويش مايتي زنجر ببلاش', 4500), R(7, 'combo-2', 'كومبو بروستد ببلاش', 5500),
  R(5, 'tender-2', 'وجبة 8 قطع تندر ببلاش', 8500), R(4, 'broasted-2', 'وجبة 12 قطعة بروستد ببلاش', 15000)];
const day = d => new Date(Date.now() - d * 86400000).toISOString();
const ME = { ok: true, phone: '0791234567', name: 'أحمد', since: day(40), enabled: true, rate: 100, expiry_days: 365,
  points: 4850, pending: 1200, expires_at: new Date(Date.now() + 300 * 86400000).toISOString(), orders: 6, earned: 4850, devices: 1, rewards: REWARDS,
  history: [{ kind: 'earn', points: 1250, note: null, number: 71, at: day(3) }, { kind: 'earn', points: 900, note: null, number: 64, at: day(9) },
    { kind: 'earn', points: 1700, note: null, number: 52, at: day(17) }, { kind: 'earn', points: 1000, note: null, number: 40, at: day(26) }] };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true, locale: 'ar' });
  let signedIn = false;
  await ctx.route(/qzglmmkrnasgocuvtkut\.supabase\.co/, async route => {
    const u = route.request().url(); const j = d => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (u.includes('order_settings')) { const v = { ...SETTINGS, enabled: true, require_otp: true, zones_enabled: true, open_time: '00:00:00', last_order_time: '23:59:59', loyalty_enabled: true, loyalty_rate: 100 }; return j(route.request().headers()['accept']?.includes('object') ? v : [v]); }
    if (u.includes('/rpc/otp_send')) return j({ ok: true });
    if (u.includes('/rpc/otp_verify')) { await new Promise(r => setTimeout(r, 1500)); signedIn = true; return j({ ok: true, device: 'demo-pass', session: 'demo-session', phone: '0791234567', name: 'أحمد' }); }
    if (u.includes('/rpc/account_me')) return j(signedIn ? ME : { ok: false, error: 'signed_out' });
    if (u.includes('/rpc/order_points')) return j({ enabled: true, points: 1200, state: 'pending', reward: null, refunded: false });
    if (u.includes('/rpc/push_subscribe')) return j({ ok: true });
    return route.continue();
  });
  const p = await ctx.newPage(); const taps = {};
  const box = async (name, loc) => { const r = await loc.boundingBox(); taps[name] = r && { x: +((r.x + r.width / 2) / W).toFixed(4), y: +((r.y + r.height / 2) / H).toFixed(4) }; };
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const dlg = p.locator('[role=dialog]');

  await p.goto(URL); await p.waitForTimeout(2500);
  await p.getByText('توصيل', { exact: true }).first().click(); await p.waitForTimeout(300);
  await p.getByText('فرع دوار العيادات').click(); await p.waitForTimeout(300);
  await p.getByText('يلا نشوف المنيو').click(); await p.waitForTimeout(2200);
  await shot('L01-menu'); await box('login', p.getByLabel('تسجيل الدخول').first());
  await p.getByLabel('تسجيل الدخول').first().click(); await p.waitForTimeout(900);
  await shot('L02-login'); await box('phone', p.locator('#acc-phone'));
  await p.fill('#acc-phone', '0791234567'); await p.waitForTimeout(300);
  await shot('L03-phone'); await box('send', dlg.getByRole('button', { name: 'ابعتلي كود الدخول' }));
  await dlg.getByRole('button', { name: 'ابعتلي كود الدخول' }).click(); await p.waitForTimeout(1200);
  await shot('L04-code'); const code = p.getByLabel('كود التأكيد'); await box('code', code);
  await code.fill('482'); await p.waitForTimeout(200); await shot('L05-code-typing');
  await code.fill('482913'); await p.waitForTimeout(300); await shot('L06-code-done');
  await p.waitForTimeout(1800); await shot('L07-welcome');
  await p.waitForTimeout(4500); await shot('L08-account');
  const sw = dlg.getByText('ساندويش مايتي زنجر ببلاش');
  await sw.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
  await shot('L09-rewards');
  const use = dlg.getByRole('button', { name: 'استعملها' }).nth(4); await box('use', use);
  await use.click(); await p.waitForTimeout(1200);
  await shot('L10-picked');
  fs.writeFileSync(path.join(OUT, 'loyalty-taps.json'), JSON.stringify(taps, null, 1));
  console.log(JSON.stringify(taps)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
