// Local test of the ordering database (34 checks) on an in-memory Postgres (PGlite), with Supabase roles stubbed.
// Usage: npm i --no-save @electric-sql/pglite && node supabase/orders/test.mjs supabase/orders
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const dir = process.argv[2];
const db = new PGlite();
const r = [];
const ok = (name, cond, detail = '') => { r.push(cond); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
// Supabase stand-ins: roles, auth schema, auth.uid()/jwt() read from settings
await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('email', current_setting('test.email', true)) $$;
grant execute on function auth.uid(), auth.jwt() to anon, authenticated;
`);
const base = readFileSync(dir + '/01-base.sql', 'utf8').split('-- 3. الصور')[0];
await db.exec(base);
await db.exec(readFileSync(dir + '/02-orders.sql', 'utf8'));
await db.exec(readFileSync(dir + '/03-test-seed.sql', 'utf8'));
// ordering window that always includes "now" for the tests
await db.exec(`update public.order_settings set open_time = '00:00', last_order_time = '23:59:59' where id = 1;
insert into public.admins values ('boss@x.jo');
insert into auth.users values ('11111111-1111-1111-1111-111111111111','b1@x.jo'),('22222222-2222-2222-2222-222222222222','b2@x.jo'),('33333333-3333-3333-3333-333333333333','boss@x.jo');
insert into public.branch_staff values ('11111111-1111-1111-1111-111111111111','b1'),('22222222-2222-2222-2222-222222222222','b2');`);

const as = async (role, uid, email, sql, params = []) => {
  await db.exec(`reset role; select set_config('test.uid', '${uid ?? ''}', false), set_config('test.email', '${email ?? ''}', false); set role ${role};`);
  try { return { rows: (await db.query(sql, params)).rows }; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); }
};
const anon = (sql, p) => as('anon', null, null, sql, p);
const B1 = (sql, p) => as('authenticated', '11111111-1111-1111-1111-111111111111', 'b1@x.jo', sql, p);
const B2 = (sql, p) => as('authenticated', '22222222-2222-2222-2222-222222222222', 'b2@x.jo', sql, p);
const BOSS = (sql, p) => as('authenticated', '33333333-3333-3333-3333-333333333333', 'boss@x.jo', sql, p);
const order = async (o) => (await anon('select public.create_order($1::jsonb) as r', [JSON.stringify(o)])).rows?.[0]?.r;
const key = () => crypto.randomUUID();
const base0 = { branch_id: 'b1', type: 'pickup', name: 'أحمد', phone: '+962 79 123 4567', pay_method: 'cash' };

let res = await order({ ...base0, idempotency_key: key(), items: [{ item_id: 'sandwiches-1', qty: 2, price: 0.01, options: [{ id: 'sauces-1', qty: 1 }, { id: 'sides-13' }] }] });
ok('create order (pickup) works', res?.ok && res.number === 1, JSON.stringify(res));
ok('price from server, not browser (2×(2.75+0.25+0.25)=6.50)', Number(res?.subtotal) === 6.5, `subtotal ${res?.subtotal}`);
const k = key();
const a1 = await order({ ...base0, phone: '0781111111', idempotency_key: k, items: [{ item_id: 'broasted-1', qty: 1 }] });
const a2 = await order({ ...base0, phone: '0781111111', idempotency_key: k, items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('same request twice = one order', a1.ok && a2.ok && a1.token === a2.token && a2.repeat === true);
ok('tracking token is 32 random hex chars', /^[0-9a-f]{32}$/.test(a1.token));
ok('cheese not allowed on broasted meal', (await order({ ...base0, idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1, options: [{ id: 'sides-13' }] }] })).error === 'bad_options');
ok('sauce allowed on broasted meal', (await order({ ...base0, phone: '0782222222', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1, options: [{ id: 'sauces-2' }] }] })).ok);
ok('unknown item rejected', (await order({ ...base0, idempotency_key: key(), items: [{ item_id: 'fake', qty: 1 }] })).error === 'bad_item');
ok('qty limits enforced', (await order({ ...base0, idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 99 }] })).error === 'bad_qty');
ok('bad phone rejected', (await order({ ...base0, phone: '12345', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'bad_phone');
ok('delivery needs a written address', (await order({ ...base0, type: 'delivery', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'bad_address');
const del = await order({ ...base0, phone: '0773333333', type: 'delivery', pay_method: 'cliq', idempotency_key: key(), address: { area: 'الحي الشرقي', street: 'شارع 1', building: '5' }, items: [{ item_id: 'tender-1', qty: 1 }] });
ok('delivery with manual address, no location', del.ok, JSON.stringify(del));

// rate limit: 4th order from the same phone in 10 minutes
for (let i = 0; i < 2; i++) await order({ ...base0, idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('rate limit (3 per 10 min per phone)', (await order({ ...base0, idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'too_many');

// direct table access is closed
ok('anon cannot read orders', !!(await anon('select * from public.orders')).error);
ok('anon cannot insert orders directly', !!(await anon(`insert into public.orders (branch_id,business_date,number,tracking_token,idempotency_key,type,customer_name,customer_phone,pay_method,subtotal) values ('b1',current_date,99,'x',gen_random_uuid(),'pickup','x','0790000000','cash',0)`)).error);
ok('anon cannot mark paid', !!(await anon(`select public.mark_paid((select id from public.orders limit 1),'cash')`)).error);

// branch separation
const b1rows = (await B1('select id, branch_id from public.orders')).rows;
const b2rows = (await B2('select id, branch_id from public.orders')).rows;
ok('branch 1 sees only its orders', b1rows.length > 0 && b1rows.every(x => x.branch_id === 'b1'), `${b1rows.length} rows`);
ok('branch 2 sees none of branch 1', b2rows.length === 0);
const anyB1 = b1rows[0].id;
ok('branch 2 cannot accept branch 1 order', !!(await B2('select public.accept_order($1)', [anyB1])).error);
ok('branch 2 cannot read branch 1 items', (await B2('select * from public.order_items')).rows.length === 0);
ok('admin sees all', (await BOSS('select count(*)::int n from public.orders')).rows[0].n === b1rows.length);

// accept prints once
const acc1 = (await B1('select public.accept_order($1) r', [anyB1])).rows[0].r;
const acc2 = (await B1('select public.accept_order($1) r', [anyB1])).rows[0].r;
ok('first accept prints, second does not', acc1.print === true && acc2.print === false, JSON.stringify([acc1, acc2]));
const rp = (await B1('select public.reprint_order($1) r', [anyB1])).rows[0].r;
ok('reprint is marked as a copy', rp.print === true && rp.copy >= 1);
ok('paid only after staff marks it', (await B1(`select public.mark_paid($1,'cliq','محمد') r`, [anyB1])).rows[0].r.ok);

// tracking page
const t = (await anon('select public.get_order($1) r', [a1.token])).rows[0].r;
ok('tracking shows masked phone', t.phone === '078****111', t.phone);
ok('wrong token shows nothing', (await anon('select public.get_order($1) r', ['0'.repeat(32)])).rows[0].r === null);

// availability + block
await B1(`select public.set_item_availability('sandwiches-6','manual')`);
const un = await order({ ...base0, phone: '0794444444', idempotency_key: key(), items: [{ item_id: 'sandwiches-6', qty: 1 }] });
ok('unavailable item at branch 1 rejected', un.error === 'unavailable', JSON.stringify(un));
ok('same item fine at branch 2', (await order({ ...base0, branch_id: 'b2', phone: '0794444444', idempotency_key: key(), items: [{ item_id: 'sandwiches-6', qty: 1 }] })).ok);
ok('branch 2 cannot change branch 1 availability', !!(await B2(`select public.set_item_availability('sandwiches-6','on','b1')`)).error);
const victim = (await B1(`select id from public.orders where customer_phone='0773333333'`)).rows[0].id;
await B1(`select public.reject_order($1,'طلب وهمي',true)`, [victim]);
ok('blocked phone cannot order', (await order({ ...base0, phone: '0773333333', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'blocked');
await BOSS(`select public.set_phone_blocked('0773333333', false)`);
ok('admin can unblock', (await order({ ...base0, phone: '0773333333', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).ok);

// closed hours and pause
await db.exec(`update public.order_settings set open_time = (now() at time zone 'Asia/Amman')::time + interval '1 hour', last_order_time = (now() at time zone 'Asia/Amman')::time + interval '2 hours'`);
ok('outside ordering hours rejected', (await order({ ...base0, phone: '0795555555', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'closed');
await db.exec(`update public.order_settings set open_time = '00:00', last_order_time = '23:59:59'`);
await B1('select public.pause_branch(30)');
ok('paused branch rejects orders', (await order({ ...base0, phone: '0795555555', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'branch_paused');
await db.exec('select public.cleanup_orders()');
ok('cleanup runs', true);
const nums = (await BOSS(`select number from public.orders where branch_id='b1' order by number`)).rows.map(x => x.number);
ok('daily numbers are sequential without gaps', nums.every((n, i) => n === i + 1), nums.join(','));

// ── printing through the cashier PC (05-printer.sql) ──
await db.exec(readFileSync(dir + '/05-printer.sql', 'utf8'));
const tok = Object.fromEntries((await db.query(`select branch_id, token from public.printer_tokens`)).rows.map(x => [x.branch_id, x.token]));
ok('a printer token per branch', Object.keys(tok).length === 3 && Object.values(tok).every(t => t.length === 40));
const pn = async (t) => (await anon('select public.printer_next($1) r', [t])).rows[0].r;
const pd = async (t, id) => (await anon('select public.printer_done($1, $2) r', [t, id])).rows[0].r;
ok('bad token gets nothing', (await pn('x'.repeat(40))).error === 'bad_token');
await db.exec(`update public.orders set printed_at = null, print_claimed_at = null, status = 'new' where branch_id = 'b2'`);
const j1 = await pn(tok.b2);
ok('branch 2 printer gets a branch 2 order', j1.ok && j1.order && (await db.query('select branch_id from public.orders where id=$1', [j1.order.id])).rows[0].branch_id === 'b2');
ok('order arrives with items, prices and warning count', Array.isArray(j1.order.items) && j1.order.items.length > 0 && typeof j1.order.warn === 'number');
const j2 = await pn(tok.b2);
ok('a claimed order is not handed out twice', !j2.order || j2.order.id !== j1.order.id);
ok('print confirmed', (await pd(tok.b2, j1.order.id)).ok);
await pd(tok.b2, j1.order.id);
ok('confirming twice counts once', (await db.query('select print_count from public.orders where id=$1', [j1.order.id])).rows[0].print_count === 1);
ok('branch 1 printer cannot confirm branch 2 order', (await pd(tok.b1, j1.order.id)).ok === false);
await db.exec(`update public.orders set print_claimed_at = now() - interval '2 minutes' where id = '${j2.order?.id ?? j1.order.id}'`);
const j3 = await pn(tok.b2);
ok('unconfirmed claim is handed out again after a minute', !j2.order || (j3.order && j3.order.id === j2.order.id));
ok('anon cannot read printer tokens', !!(await anon('select * from public.printer_tokens')).error);
ok('branch staff cannot make tokens', !!(await B1(`select public.new_printer_token('b1')`)).error);
ok('tracking shows printed time', 'printed_at' in (await anon('select public.get_order($1) r', [a1.token])).rows[0].r);

// ── call center (09-call-center.sql) ──
await db.exec(readFileSync(dir + '/09-call-center.sql', 'utf8'));
await db.exec(`insert into auth.users values ('44444444-4444-4444-4444-444444444444','a1@x.jo'),('55555555-5555-5555-5555-555555555555','a2@x.jo');
insert into public.call_center_agents (user_id, name) values ('44444444-4444-4444-4444-444444444444','أحمد'),('55555555-5555-5555-5555-555555555555','سارة');`);
const A1 = (sql, p) => as('authenticated', '44444444-4444-4444-4444-444444444444', 'a1@x.jo', sql, p);
const A2 = (sql, p) => as('authenticated', '55555555-5555-5555-5555-555555555555', 'a2@x.jo', sql, p);
const cc = await order({ ...base0, branch_id: 'b3', phone: '0796666666', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('order for call center created', cc.ok, JSON.stringify(cc));
const ccId = (await BOSS(`select id from public.orders where customer_phone='0796666666'`)).rows[0].id;
ok('agent sees orders of every branch', new Set((await A1(`select branch_id from public.orders`)).rows.map(x => x.branch_id)).size === 3);
ok('agent sees order items', (await A1(`select count(*)::int n from public.order_items where order_id=$1`, [ccId])).rows[0].n === 1);
ok('branch staff still see only their branch', (await B1(`select count(*)::int n from public.orders where branch_id <> 'b1'`)).rows[0].n === 0);
ok('anon sees no orders', ((await anon(`select * from public.orders`)).rows ?? []).length === 0);
ok('agent claims an order', (await A1(`select public.cc_claim($1) r`, [ccId])).rows[0].r.ok);
const taken = (await A2(`select public.cc_claim($1) r`, [ccId])).rows[0].r;
ok('second agent sees who has it', taken.ok === false && taken.error === 'taken' && taken.name === 'أحمد', JSON.stringify(taken));
ok('second agent cannot confirm it', (await A2(`select public.cc_confirm($1,'99') r`, [ccId])).rows[0].r.error === 'taken');
ok('agents cannot release, not even the holder', (await A1(`select public.cc_release($1) r`, [ccId])).rows[0].r.error === 'not_allowed');
ok('second agent cannot cancel it', (await A2(`select public.cc_cancel($1,'x',false) r`, [ccId])).rows[0].r.error === 'taken');
ok('branch staff cannot use call center actions', !!(await B1(`select public.cc_claim($1)`, [ccId])).error);
await BOSS(`select public.cc_release($1)`, [ccId]);
ok('after the admin releases it, another agent can take it', (await A2(`select public.cc_claim($1) r`, [ccId])).rows[0].r.ok);
ok('agent confirms with POS number', (await A2(`select public.cc_confirm($1,' 12345 ') r`, [ccId])).rows[0].r.ok);
const conf = (await BOSS(`select status, pos_ref, confirmed_name, claimed_name from public.orders where id=$1`, [ccId])).rows[0];
ok('confirmed order is accepted with POS number and agent name', conf.status === 'accepted' && conf.pos_ref === '12345' && conf.confirmed_name === 'سارة', JSON.stringify(conf));
ok('confirming twice is harmless', (await A2(`select public.cc_confirm($1,'x') r`, [ccId])).rows[0].r.repeat === true);
ok('customer tracking shows it accepted', (await anon('select public.get_order($1) r', [cc.token])).rows[0].r.status === 'accepted');
await db.exec(`update public.orders set claimed_at = now() - interval '3 hours', claimed_by = '44444444-4444-4444-4444-444444444444', claimed_name = 'أحمد', status = 'new' where id = '${ccId}'`);
ok('an old claim still cannot be taken over', (await A2(`select public.cc_claim($1) r`, [ccId])).rows[0].r.error === 'taken');
ok('the holder cancels (customer changed mind)', (await A1(`select public.cc_cancel($1,'الزبون لغى الطلب',false) r`, [ccId])).rows[0].r.ok);
const cx = (await BOSS(`select status, reject_reason, confirmed_name from public.orders where id=$1`, [ccId])).rows[0];
ok('cancelled order leaves the queue with reason and agent', cx.status === 'rejected' && cx.reject_reason === 'الزبون لغى الطلب' && cx.confirmed_name === 'أحمد', JSON.stringify(cx));
await db.exec(`update public.call_center_agents set active = false where name = 'أحمد'`);
ok('inactive agent sees nothing', (await A1(`select count(*)::int n from public.orders`)).rows[0].n === 0);
await db.exec(`update public.order_settings set keep_days = 7; update public.orders set created_at = now() - interval '8 days' where id = '${ccId}'`);
await db.exec('select public.cleanup_orders()');
ok('cleanup follows keep_days', (await db.query(`select count(*)::int n from public.orders where id = $1`, [ccId])).rows[0].n === 0);

// ── one open order per phone (10-one-open-order.sql) ──
await db.exec(readFileSync(dir + '/10-one-open-order.sql', 'utf8'));
await db.exec(readFileSync(dir + '/10-one-open-order.sql', 'utf8')); // running it twice is safe
const ko = key();
const op1 = await order({ ...base0, branch_id: 'b2', phone: '0797777777', idempotency_key: ko, items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('first order from a phone goes through', op1.ok, JSON.stringify(op1));
ok('second order while the first is unconfirmed is stopped', (await order({ ...base0, branch_id: 'b2', phone: '0797777777', idempotency_key: key(), items: [{ item_id: 'tender-1', qty: 1 }] })).error === 'open_order');
ok('same phone written differently is still caught', (await order({ ...base0, branch_id: 'b1', phone: '+962 79 777 7777', idempotency_key: key(), items: [{ item_id: 'tender-1', qty: 1 }] })).error === 'open_order');
ok('resending the same order still returns it', (await order({ ...base0, branch_id: 'b2', phone: '0797777777', idempotency_key: ko, items: [{ item_id: 'broasted-1', qty: 1 }] })).repeat === true);
const opId = (await BOSS(`select id from public.orders where customer_phone='0797777777'`)).rows[0].id;
await A2(`select public.cc_claim($1)`, [opId]); await A2(`select public.cc_confirm($1, null)`, [opId]);
ok('after it is confirmed the customer can order again', (await order({ ...base0, branch_id: 'b2', phone: '0797777777', idempotency_key: key(), items: [{ item_id: 'tender-1', qty: 1 }] })).ok);
ok('anon cannot call the inner function directly', !!(await anon(`select public.create_order_core('{}'::jsonb)`)).error);

// ── WhatsApp code (11-whatsapp-otp.sql): pg_net, vault and cron stubbed; the stub keeps what would be sent ──
await db.exec(`create schema if not exists net; create table net.sent (body jsonb, url text);
create function net.http_post(url text, headers jsonb, body jsonb) returns bigint language sql as $$ insert into net.sent values (body, url); select 1::bigint $$;
create schema if not exists vault; create table vault.secrets (name text, secret text);
create view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets;`);
await db.exec(readFileSync(dir + '/11-whatsapp-otp.sql', 'utf8'));
await db.exec(readFileSync(dir + '/11-whatsapp-otp.sql', 'utf8'));
const send = async ph => (await anon('select public.otp_send($1) r', [ph])).rows[0].r;
const verify = async (ph, c) => (await anon('select public.otp_verify($1,$2) r', [ph, c])).rows[0].r;
const lastCode = async () => (await db.query(`select body->'template'->'components'->0->'parameters'->0->>'text' c, body->>'to' t from net.sent order by ctid desc limit 1`)).rows[0];
ok('not configured yet = clear error', (await send('0791010101')).error === 'not_configured');
await db.exec(`update public.whatsapp_config set phone_number_id = '123456789'; insert into vault.secrets values ('whatsapp_token', 'secret-token');
update public.order_settings set require_otp = true`);
const pV = { ...base0, branch_id: 'b2', phone: '0791010101', items: [{ item_id: 'broasted-1', qty: 1 }] };
ok('with verification on, an order without a verified device is stopped', (await order({ ...pV, idempotency_key: key() })).error === 'verify_phone');
ok('code is sent', (await send('0791010101')).ok);
const sent1 = await lastCode();
ok('sent to the international number with a 6-digit code', sent1.t === '962791010101' && /^[0-9]{6}$/.test(sent1.c), JSON.stringify(sent1));
ok('the code is not stored in plain text', !(await db.query(`select 1 from public.otp_requests where code_hash = $1`, [sent1.c])).rows.length);
ok('anon cannot read codes or devices', !!(await anon('select * from public.otp_requests')).error && !!(await anon('select * from public.phone_devices')).error);
ok('resend within a minute waits', (await send('0791010101')).error === 'wait');
const wrong = await verify('0791010101', sent1.c === '000000' ? '111111' : '000000');
ok('wrong code says how many tries are left', wrong.error === 'wrong_code' && wrong.left === 4, JSON.stringify(wrong));
const good = await verify('0791010101', sent1.c);
ok('right code gives a device token', good.ok && /^[0-9a-f]{32}$/.test(good.device));
ok('the same code cannot be used twice', (await verify('0791010101', sent1.c)).ok === false);
ok('device check works', (await anon('select public.otp_device_ok($1,$2) r', ['+962791010101', good.device])).rows[0].r === true);
ok('verified device can order', (await order({ ...pV, idempotency_key: key(), device: good.device })).ok);
await db.exec(`update public.orders set status = 'accepted' where customer_phone = '0791010101'`);
ok('a device token for one phone does not work for another', (await order({ ...pV, phone: '0792020202', idempotency_key: key(), device: good.device })).error === 'verify_phone');
await db.exec(`update public.otp_requests set sent_at = now() - interval '2 minutes'`);
for (let i = 0; i < 5; i++) { await db.exec(`update public.otp_requests set sent_at = now() - interval '2 minutes'`); await send('0793030303'); }
await db.exec(`update public.otp_requests set sent_at = now() - interval '2 minutes'`);
ok('5 codes per hour per phone', (await send('0793030303')).error === 'too_many');
await send('0794040404'); const c4 = (await lastCode()).c;
for (let i = 0; i < 5; i++) await verify('0794040404', c4 === '000000' ? '111111' : '000000');
ok('5 wrong tries lock the code', (await verify('0794040404', c4)).error === 'too_many');
await db.exec(`update public.whatsapp_config set hourly_cap = 10; insert into public.otp_log select now() from generate_series(1, 10)`);
ok('hourly cap protects the bill', (await send('0795050505')).error === 'busy');
await db.exec('select public.cleanup_otp()');
ok('otp cleanup runs', true);
await db.exec(`update public.order_settings set require_otp = false; update public.whatsapp_config set test_phones = '{0797070707}'`);
ok('verification off: a test phone still needs a code', (await order({ ...pV, phone: '0797070707', idempotency_key: key() })).error === 'verify_phone');
ok('verification off, ordering works as before', (await order({ ...pV, phone: '0796060606', idempotency_key: key() })).ok);

// ── admin tools (12-admin-tools.sql) ──
await db.exec(readFileSync(dir + '/12-admin-tools.sql', 'utf8'));
await db.exec(readFileSync(dir + '/12-admin-tools.sql', 'utf8'));
const hist = async () => (await db.query('select count(*)::int n from public.site_content_history')).rows[0].n;
const h0 = await hist();
ok('current content saved as the first version', h0 === 1, String(h0));
await BOSS(`update public.site_content set content = jsonb_set(content, '{brand,slogan}', '"تجربة"') where id = 1`);
ok('each save keeps a version with who saved it', (await hist()) === 2 && (await db.query('select saved_by from public.site_content_history order by id desc limit 1')).rows[0].saved_by === 'boss@x.jo');
await BOSS(`update public.site_content set updated_at = now() where id = 1`);
ok('saving without changes adds no version', (await hist()) === 2);
ok('admin sees versions', (await BOSS('select count(*)::int n from public.site_content_history')).rows[0].n === 2);
ok('others cannot see versions', (await A2('select count(*)::int n from public.site_content_history')).rows[0].n === 0 && !!(await anon('select * from public.site_content_history')).error);
await db.exec(`insert into auth.users values ('66666666-6666-6666-6666-666666666666','new.agent@x.jo')`);
ok('admin adds an agent by email', (await BOSS(`select public.admin_add_agent(' New.Agent@x.jo ', 'رنا') r`)).rows[0].r.ok);
ok('unknown email is reported', (await BOSS(`select public.admin_add_agent('nobody@x.jo', 'س') r`)).rows[0].r.error === 'no_user');
const ag = (await BOSS('select * from public.admin_agents()')).rows;
ok('agents list has emails, names and today counts', ag.some(x => x.email === 'new.agent@x.jo' && x.name === 'رنا' && typeof x.today === 'number'), JSON.stringify(ag[0]));
ok('admin stops an agent', (await BOSS(`select public.admin_update_agent('66666666-6666-6666-6666-666666666666', 'رنا', false) r`)).rows[0].r.ok
  && (await db.query(`select active from public.call_center_agents where user_id = '66666666-6666-6666-6666-666666666666'`)).rows[0].active === false);
ok('agents cannot manage agents', !!(await A2(`select public.admin_add_agent('a2@x.jo','x')`)).error && !!(await A2('select * from public.admin_agents()')).error);
await A2(`select public.cc_cancel(id, 'طلب وهمي', true) from public.orders where status = 'new' limit 1`);
const bl = (await BOSS('select * from public.admin_blocked()')).rows;
ok('blocked list shows who blocked and why', bl.length > 0 && bl.some(x => x.blocked_by === 'سارة'), JSON.stringify(bl.slice(0, 2)));
ok('agents cannot read the blocked list', !!(await A2('select * from public.admin_blocked()')).error);

// ── delivery zones (13-delivery-zones.sql) ──
await db.exec(readFileSync(dir + '/13-delivery-zones.sql', 'utf8'));
await db.exec(readFileSync(dir + '/13-delivery-zones.sql', 'utf8'));
await BOSS(`insert into public.delivery_zones (branch_id, name, aliases, fee) values ('b2', 'الحصن', '{حصن}', 1), ('b2', 'الحي الشرقي', '{}', 0.75), ('b1', 'المخيم', '{}', 0.5)`);
const zoff = await order({ ...base0, branch_id: 'b2', type: 'delivery', phone: '0798080800', idempotency_key: key(), address: { area: 'الحصن', street: 'شارع 1', building: '3' }, items: [{ item_id: 'broasted-1', qty: 1 }],
  zone_id: (await anon(`select id from public.delivery_zones where name = 'الحصن'`)).rows[0].id });
ok('zones switched off: fee by phone like before', zoff.ok && zoff.delivery_fee === undefined);
await db.exec('update public.order_settings set zones_enabled = true');
ok('admin adds zones', (await anon('select count(*)::int n from public.delivery_zones')).rows[0].n === 3);
ok('customers cannot add zones', !!(await anon(`insert into public.delivery_zones (branch_id, name, fee) values ('b1','x',1)`)).error);
const zid = (await anon(`select id from public.delivery_zones where name = 'الحصن'`)).rows[0].id;
const zoneOtherBranch = (await anon(`select id from public.delivery_zones where name = 'المخيم'`)).rows[0].id;
const dz = { ...base0, branch_id: 'b2', type: 'delivery', address: { area: 'الحصن', street: 'شارع 1', building: '3' }, items: [{ item_id: 'broasted-1', qty: 1 }] };
const zr = await order({ ...dz, phone: '0798080801', idempotency_key: key(), zone_id: zid });
ok('delivery order gets the zone fee from the database', zr.ok && Number(zr.delivery_fee) === 1, JSON.stringify(zr));
const zt = (await anon('select public.get_order($1) r', [zr.token])).rows[0].r;
ok('tracking shows the zone and fee', zt.delivery_zone === 'الحصن' && Number(zt.delivery_fee) === 1);
const zr2 = await order({ ...dz, phone: '0798080802', idempotency_key: key(), zone_id: zoneOtherBranch });
ok('a zone of another branch is ignored (fee by phone)', zr2.ok && zr2.delivery_fee === undefined);
const zr3 = await order({ ...dz, phone: '0798080803', idempotency_key: key() });
ok('no zone = fee by phone, order still goes through', zr3.ok && (await anon('select public.get_order($1) r', [zr3.token])).rows[0].r.delivery_fee === null);
const zId3 = (await BOSS(`select id from public.orders where tracking_token = $1`, [zr3.token])).rows[0].id;
ok('call center sets the fee', (await A2(`select public.cc_set_fee($1, 1.25) r`, [zId3])).rows[0].r.ok
  && Number((await anon('select public.get_order($1) r', [zr3.token])).rows[0].r.delivery_fee) === 1.25);
ok('branch staff cannot set the fee', !!(await B2(`select public.cc_set_fee($1, 0)`, [zId3])).error);
await db.exec(`update public.orders set printed_at = null, print_claimed_at = null where tracking_token = '${zr.token}'`);
let pz = null; for (let i = 0; i < 20 && !(pz && pz.number === zr.number); i++) { const x = await pn(tok.b2); if (!x.order) break; pz = x.order; await pd(tok.b2, x.order.id); }
await BOSS(`insert into public.delivery_zones (branch_id, name, fee, fee_max) values ('b2', 'حتينا', 2, 2.5)`);
const rz = (await anon(`select id from public.delivery_zones where name = 'حتينا'`)).rows[0].id;
const zr4 = await order({ ...dz, phone: '0798080804', idempotency_key: key(), zone_id: rz });
const zt4 = (await anon('select public.get_order($1) r', [zr4.token])).rows[0].r;
ok('a «from – to» area keeps the area and range, fee confirmed by phone', zr4.ok && zt4.delivery_fee === null && zt4.delivery_zone === 'حتينا' && zt4.delivery_range === '2.00 – 2.50', JSON.stringify(zt4.delivery_range));
ok('a range must go up', !!(await BOSS(`insert into public.delivery_zones (branch_id, name, fee, fee_max) values ('b2', 'x', 2, 1)`)).error);
ok('printer gets the delivery fee', pz && Number(pz.delivery_fee) === 1 && pz.delivery_zone === 'الحصن', JSON.stringify(pz && { n: pz.number, f: pz.delivery_fee }));

// ── ratings (14-ratings.sql) ──
await db.exec(readFileSync(dir + '/14-ratings.sql', 'utf8'));
await db.exec(readFileSync(dir + '/14-ratings.sql', 'utf8'));
const rate = async (t, st, c) => (await anon('select public.rate_order($1,$2,$3) r', [t, st, c ?? null])).rows[0].r;
const ro = await order({ ...base0, branch_id: 'b3', phone: '0799090901', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('a new (unconfirmed) order cannot be rated yet', (await rate(ro.token, 5)).error === 'not_yet');
await db.exec(`update public.orders set status = 'accepted' where tracking_token = '${ro.token}'`);
ok('a confirmed order can be rated', (await rate(ro.token, 2, ' الأكل وصل بارد ')).ok);
ok('the customer can change the rating', (await rate(ro.token, 4, 'تمام')).ok && (await anon('select public.my_rating($1) r', [ro.token])).rows[0].r.stars === 4);
ok('stars must be 1 to 5', (await rate(ro.token, 9)).error === 'bad_stars');
ok('a wrong link cannot rate', (await rate('f'.repeat(32), 5)).error === 'not_found');
ok('customers cannot read ratings', !!(await anon('select * from public.order_ratings')).error);
ok('agents and admin see ratings', (await A2('select count(*)::int n from public.order_ratings')).rows[0].n === 1);
const rs = (await BOSS('select * from public.admin_rating_summary(30)')).rows.find(x => x.branch_id === 'b3');
ok('admin sees the branch average', rs && rs.ratings === 1 && Number(rs.average) === 4, JSON.stringify(rs));
ok('only admin gets the summary', !!(await A2('select * from public.admin_rating_summary(30)')).error);
await db.exec(`update public.orders set created_at = now() - interval '100 days' where tracking_token = '${ro.token}'`);
await db.exec('select public.cleanup_orders()');
ok('the rating stays after the old order is cleaned up', (await db.query('select count(*)::int n from public.order_ratings')).rows[0].n === 1);

// ── call center availability (15-agent-availability.sql) ──
await db.exec(readFileSync(dir + '/15-agent-availability.sql', 'utf8'));
await db.exec(readFileSync(dir + '/15-agent-availability.sql', 'utf8'));
await db.exec(`update public.call_center_agents set active = true`);
ok('agent switches an item off at any branch', (await A1(`select public.set_item_availability('tender-1', 'hour', 'b3') r`)).rows[0].r.ok);
const av = (await anon(`select * from public.item_availability where branch_id = 'b3' and item_id = 'tender-1'`)).rows[0];
ok('the change records who did it', av && av.updated_by === 'أحمد', JSON.stringify(av));
ok('ordering it is stopped', (await order({ ...base0, branch_id: 'b3', phone: '0799191919', idempotency_key: key(), items: [{ item_id: 'tender-1', qty: 1 }] })).error === 'unavailable');
ok('agent switches it back on', (await A1(`select public.set_item_availability('tender-1', 'on', 'b3') r`)).rows[0].r.ok
  && !(await anon(`select 1 from public.item_availability where branch_id = 'b3' and item_id = 'tender-1'`)).rows.length);
ok('agent pauses a branch', (await A1(`select public.pause_branch(15, 'b1') r`)).rows[0].r.ok);
ok('agent resumes it', (await A1(`select public.pause_branch(null, 'b1') r`)).rows[0].r.ok);
ok('branch staff still only their own branch', !!(await B1(`select public.set_item_availability('tender-1', 'hour', 'b2')`)).error);
await db.exec(`update public.call_center_agents set active = false where name = 'سارة'`);
ok('a stopped agent cannot change availability', !!(await A2(`select public.set_item_availability('tender-1', 'hour', 'b2')`)).error);
// a signed-in account with no role at all (e.g. someone who signed up) gets nothing
const NOBODY = (sql, p) => as('authenticated', '77777777-7777-7777-7777-777777777777', 'nobody@x.jo', sql, p);
const anyOrder = (await BOSS(`select id from public.orders where status in ('new','accepted') limit 1`)).rows[0].id;
ok('an account with no role cannot switch items off', !!(await NOBODY(`select public.set_item_availability('tender-1', 'hour', 'b2')`)).error);
ok('an account with no role cannot pause a branch', !!(await NOBODY(`select public.pause_branch(30, 'b2')`)).error);
ok('an account with no role cannot reject orders', !!(await NOBODY(`select public.reject_order($1, 'x', false)`, [anyOrder])).error);
ok('an account with no role cannot see phone history', !!(await NOBODY(`select public.phone_history($1)`, [anyOrder])).error);
ok('an account with no role cannot mark orders paid or ready', !!(await NOBODY(`select public.set_order_status($1, 'ready')`, [anyOrder])).error);

// ── editing an order (16-edit-order.sql) ──
await db.exec(readFileSync(dir + '/16-edit-order.sql', 'utf8'));
await db.exec(readFileSync(dir + '/16-edit-order.sql', 'utf8'));
await db.exec(`update public.call_center_agents set active = true; delete from public.item_availability`);
const eo = await order({ ...base0, branch_id: 'b2', phone: '0799292929', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }, { item_id: 'sides-1', qty: 1 }] });
const eid = (await BOSS(`select id from public.orders where tracking_token = $1`, [eo.token])).rows[0].id;
const edit = async (who, items) => (await who(`select public.cc_edit_order($1, $2::jsonb) r`, [eid, JSON.stringify(items)])).rows?.[0]?.r;
ok('an agent who has not taken the order cannot edit it', (await edit(A1, [{ item_id: 'broasted-1', qty: 2 }])).error === 'taken');
await A1(`select public.cc_claim($1)`, [eid]);
const e1 = await edit(A1, [{ item_id: 'broasted-1', qty: 2, note: 'حار' }, { item_id: 'sandwiches-1', qty: 1, options: [{ id: 'sauces-1', qty: 1 }, { id: 'sides-13', qty: 1 }] }]);
ok('the agent holding it edits items, quantities and add-ons', e1.ok, JSON.stringify(e1));
const its = (await BOSS(`select item_id, qty, note, line_total from public.order_items where order_id = $1 order by id`, [eid])).rows;
const sub = Number((await BOSS(`select subtotal from public.orders where id = $1`, [eid])).rows[0].subtotal);
ok('prices recalculated from the menu', its.length === 2 && its[0].qty === 2 && its[0].note === 'حار' && Math.abs(sub - its.reduce((a, x) => a + Number(x.line_total), 0)) < 0.001, JSON.stringify({ its, sub }));
ok('edit records who did it', (await BOSS(`select edited_by from public.orders where id = $1`, [eid])).rows[0].edited_by === 'أحمد');
ok('tracking shows the new items', (await anon('select public.get_order($1) r', [eo.token])).rows[0].r.items.length === 2);
ok('cheese not allowed on a meal when editing', (await edit(A1, [{ item_id: 'broasted-1', qty: 1, options: [{ id: 'sides-13' }] }])).error === 'bad_options');
await A1(`select public.set_item_availability('tender-1', 'hour', 'b2')`);
ok('an item that ran out cannot be added', (await edit(A1, [{ item_id: 'tender-1', qty: 1 }])).error === 'unavailable');
ok('an empty order is refused', (await edit(A1, [])).error === 'bad_items');
await A1(`select public.cc_confirm($1, '55')`, [eid]);
ok('a confirmed order can still be edited (customer called back)', (await edit(A1, [{ item_id: 'broasted-1', qty: 1 }])).ok);
ok('customers cannot edit orders', !!(await anon(`select public.cc_edit_order($1, '[]'::jsonb)`, [eid])).error);

// ── one active order per customer, auto-complete (17-active-order.sql) ──
await db.exec(readFileSync(dir + '/17-active-order.sql', 'utf8'));
await db.exec(readFileSync(dir + '/17-active-order.sql', 'utf8'));
await db.exec(`update public.order_settings set require_otp = false; update public.whatsapp_config set test_phones = '{}'; delete from public.item_availability`);
const ac1 = await order({ ...base0, branch_id: 'b1', phone: '0799393939', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('first order goes through', ac1.ok, JSON.stringify(ac1));
const ac2 = await order({ ...base0, branch_id: 'b2', phone: '0799393939', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
ok('a second order from another branch is stopped and names the open one', ac2.error === 'open_order' && ac2.number === ac1.number && ac2.branch === 'فرع دوار العيادات', JSON.stringify(ac2));
const acId = (await BOSS(`select id from public.orders where tracking_token = $1`, [ac1.token])).rows[0].id;
await A1(`select public.cc_claim($1)`, [acId]); await A1(`select public.cc_confirm($1, null)`, [acId]);
ok('still stopped after it is confirmed (not received yet)', (await order({ ...base0, branch_id: 'b2', phone: '0799393939', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).error === 'open_order');
ok('call center marks it received', (await A1(`select public.cc_mark_delivered($1) r`, [acId])).rows[0].r.ok
  && (await BOSS(`select status, delivered_by from public.orders where id = $1`, [acId])).rows[0].delivered_by === 'أحمد');
ok('then the customer can order again', (await order({ ...base0, branch_id: 'b2', phone: '0799393939', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] })).ok);
const ac3 = (await BOSS(`select id from public.orders where customer_phone = '0799393939' and status = 'new'`)).rows[0].id;
await A1(`select public.cc_claim($1)`, [ac3]); await A1(`select public.cc_confirm($1, null)`, [ac3]);
await db.exec(`update public.orders set accepted_at = now() - interval '4 hours' where id = '${ac3}'`);
const n = (await db.query('select public.auto_complete_orders() n')).rows[0].n;
ok('confirmed orders close by themselves after the set hours', n >= 1 && (await BOSS(`select status, delivered_by from public.orders where id = $1`, [ac3])).rows[0].delivered_by === 'تلقائي');
ok('customers cannot mark orders received', !!(await anon(`select public.cc_mark_delivered($1)`, [ac3])).error);
const zAgain = await order({ ...base0, branch_id: 'b2', type: 'delivery', phone: '0799494949', idempotency_key: key(), address: { area: 'الحصن', street: 'ش', building: '1' }, items: [{ item_id: 'broasted-1', qty: 1 }], zone_id: zid });
const bs = (await anon('select * from public.best_sellers(5) b')).rows.map(x => x.b);
ok('best sellers are main items only', bs.length > 0 && bs.every(x => !x.startsWith('sides') && !x.startsWith('sauces')), bs.join(','));
ok('delivery area pricing still works through the new order steps', zAgain.ok && Number(zAgain.delivery_fee) === 1, JSON.stringify(zAgain));

// ── order notifications (18-push.sql); pg_net and vault are the stubs from the WhatsApp tests ──
await db.exec(readFileSync(dir + '/18-push.sql', 'utf8'));
await db.exec(readFileSync(dir + '/18-push.sql', 'utf8'));
const pu = await order({ ...base0, branch_id: 'b3', phone: '0799595959', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
const psub = { endpoint: 'https://push.example.com/abc', keys: { p256dh: 'BKey', auth: 'aKey' } };
ok('customer subscribes with the tracking link', (await anon('select public.push_subscribe($1, $2::jsonb) r', [pu.token, JSON.stringify(psub)])).rows[0].r.ok);
ok('a wrong link cannot subscribe', (await anon('select public.push_subscribe($1, $2::jsonb) r', ['0'.repeat(32), JSON.stringify(psub)])).rows[0].r.error === 'not_found');
ok('a non-https endpoint is refused', (await anon('select public.push_subscribe($1, $2::jsonb) r', [pu.token, JSON.stringify({ ...psub, endpoint: 'http://x' })])).rows[0].r.error === 'bad_subscription');
ok('customers cannot read subscriptions', !!(await anon('select * from public.push_subscriptions')).error);
const puId = (await BOSS(`select id from public.orders where tracking_token = $1`, [pu.token])).rows[0].id;
const sentBefore = (await db.query('select count(*)::int n from net.sent')).rows[0].n;
await A1(`select public.cc_claim($1)`, [puId]); await A1(`select public.cc_confirm($1, null)`, [puId]);
ok('not set up yet: confirming works and sends nothing', (await db.query('select count(*)::int n from net.sent')).rows[0].n === sentBefore);
await db.exec(`update public.push_config set function_url = 'https://abc.supabase.co/functions/v1/order-push'; insert into vault.secrets values ('push_hook_secret', 'hook-secret')`);
await db.exec(`update public.orders set status = 'new' where id = '${puId}'`);
await A1(`select public.cc_confirm($1, null)`, [puId]);
const last = (await db.query(`select body, url from net.sent order by ctid desc limit 1`)).rows[0];
ok('confirming sends the notification to the function', last.url.endsWith('/functions/v1/order-push') && last.body.title.includes('تم تأكيد طلبك') && last.body.subscriptions.length === 1 && last.body.url.includes(pu.token), JSON.stringify(last.body?.title));
ok('admin sees push status, others do not', (await BOSS('select public.push_ready() r')).rows[0].r.hook_secret === true && !!(await A1('select public.push_ready()')).error);

// ── hot or regular (19-spice.sql) ──
await db.exec(readFileSync(dir + '/19-spice.sql', 'utf8'));
await db.exec(readFileSync(dir + '/19-spice.sql', 'utf8'));
const sp = await order({ ...base0, branch_id: 'b1', phone: '0799696969', idempotency_key: key(), items: [
  { item_id: 'broasted-1', qty: 1, spice: 'hot' }, { item_id: 'sandwiches-1', qty: 1 }, { item_id: 'sides-1', qty: 1, spice: 'hot' }, { item_id: 'tender-1', qty: 1, spice: 'nonsense' }] });
ok('order with hot/regular goes through', sp.ok, JSON.stringify(sp));
const spItems = (await anon('select public.get_order($1) r', [sp.token])).rows[0].r.items.map(x => x.spice);
ok('hot kept, missing becomes regular, sides get none, nonsense becomes regular', JSON.stringify(spItems) === JSON.stringify(['hot', 'regular', null, 'regular']), JSON.stringify(spItems));
const spId = (await BOSS(`select id from public.orders where tracking_token = $1`, [sp.token])).rows[0].id;
await A1(`select public.cc_claim($1)`, [spId]);
ok('agent edit keeps the choice', (await A1(`select public.cc_edit_order($1, $2::jsonb) r`, [spId, JSON.stringify([{ item_id: 'sandwiches-1', qty: 2, spice: 'hot' }, { item_id: 'broasted-1', qty: 1, spice: 'regular' }])])).rows[0].r.ok
  && JSON.stringify((await anon('select public.get_order($1) r', [sp.token])).rows[0].r.items.map(x => x.spice)) === '["hot","regular"]');
await db.exec(`update public.orders set printed_at = null, print_claimed_at = null where id = '${spId}'`);
let pzz = null; for (let i = 0; i < 30 && !(pzz && pzz.id === spId); i++) { const x = await pn(tok.b1); if (!x.order) break; pzz = x.order; await pd(tok.b1, x.order.id); }
ok('printer gets hot/regular', pzz && pzz.items[0].spice === 'hot');

// «الزبون استلم» by any agent, on someone else's order, even an old one
const md = await order({ ...base0, branch_id: 'b2', phone: '0799797979', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1, spice: 'hot' }] });
const mdId = (await BOSS(`select id from public.orders where tracking_token = $1`, [md.token])).rows[0].id;
await A1(`select public.cc_claim($1)`, [mdId]); await A1(`select public.cc_confirm($1, null)`, [mdId]);
await db.exec(`update public.orders set created_at = now() - interval '5 days', accepted_at = now() - interval '5 days' + interval '10 minutes', status = 'accepted' where id = '${mdId}'`);
await db.exec(`update public.call_center_agents set active = true`);
ok('another agent marks an old order received', (await A2(`select public.cc_mark_delivered($1) r`, [mdId])).rows[0].r.ok
  && (await BOSS(`select delivered_by from public.orders where id = $1`, [mdId])).rows[0].delivered_by === 'سارة');

// admin name (20-admin-name.sql)
await db.exec(readFileSync(dir + '/20-admin-name.sql', 'utf8'));
const an = await order({ ...base0, branch_id: 'b2', phone: '0799898989', idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1 }] });
const anId = (await BOSS(`select id from public.orders where tracking_token = $1`, [an.token])).rows[0].id;
await BOSS(`select public.cc_confirm($1, null)`, [anId]);
ok('the admin shows as عامر', (await BOSS(`select confirmed_name from public.orders where id = $1`, [anId])).rows[0].confirmed_name === 'عامر');
// WhatsApp check renews (21-otp-refresh.sql)
await db.exec(readFileSync(dir + '/21-otp-refresh.sql', 'utf8'));
await db.exec(readFileSync(dir + '/21-otp-refresh.sql', 'utf8'));
await db.exec(`delete from public.otp_log; delete from public.otp_requests; update public.order_settings set require_otp = false, otp_days = 30; update public.whatsapp_config set test_phones = '{0796161616}'`);
const pR = { ...base0, branch_id: 'b1', phone: '0796161616', items: [{ item_id: 'broasted-1', qty: 1 }] };
await send('0796161616'); const dR = (await verify('0796161616', (await lastCode()).c)).device;
const r1 = await order({ ...pR, idempotency_key: key(), device: dR });
ok('a verified test phone orders', r1.ok, JSON.stringify(r1));
const r1Id = (await BOSS(`select id from public.orders where tracking_token = $1`, [r1.token])).rows[0].id;
await B1(`select public.reject_order($1, 'ما ردّ على الاتصال', false)`, [r1Id]);
ok('«ما ردّ على الاتصال» forgets the phone on every device', !(await db.query(`select 1 from public.phone_devices where phone = '0796161616'`)).rows.length);
ok('so the next order asks for a code again', (await order({ ...pR, idempotency_key: key(), device: dR })).error === 'verify_phone');
await db.exec(`update public.otp_requests set sent_at = now() - interval '2 minutes'`);
await send('0796161616'); const dR2 = (await verify('0796161616', (await lastCode()).c)).device;
const r2 = await order({ ...pR, idempotency_key: key(), device: dR2 });
const r2Id = (await BOSS(`select id from public.orders where tracking_token = $1`, [r2.token])).rows[0].id;
await B1(`select public.reject_order($1, 'صنف خلص', false)`, [r2Id]);
ok('other reasons keep the device', (await order({ ...pR, idempotency_key: key(), device: dR2 })).ok);
await db.exec(`update public.orders set status = 'no_show' where customer_phone = '0796161616' and status = 'new'`);
ok('«لم يتم الاستلام» forgets the phone too', !(await db.query(`select 1 from public.phone_devices where phone = '0796161616'`)).rows.length);
await db.exec(`update public.otp_requests set sent_at = now() - interval '2 minutes'`);
await send('0796161616'); const dR3 = (await verify('0796161616', (await lastCode()).c)).device;
await db.exec(`update public.phone_devices set created_at = now() - interval '31 days' where phone = '0796161616'`);
ok('after 30 days the device must confirm again', (await order({ ...pR, idempotency_key: key(), device: dR3 })).error === 'verify_phone'
  && !(await db.query(`select 1 from public.phone_devices where phone = '0796161616'`)).rows.length);
await db.exec(`update public.order_settings set otp_days = 0; update public.otp_requests set sent_at = now() - interval '2 minutes'; update public.orders set created_at = now() - interval '2 hours' where customer_phone = '0796161616'`); // past the per-phone hourly order limit
await send('0796161616'); const dR4 = (await verify('0796161616', (await lastCode()).c)).device;
await db.exec(`update public.phone_devices set created_at = now() - interval '400 days' where phone = '0796161616'`);
const r4 = await order({ ...pR, idempotency_key: key(), device: dR4 });
ok('0 days = never renews', r4.ok, JSON.stringify(r4) + ' dev=' + dR4);
ok('customers cannot call the guard directly', !!(await anon(`select public.order_guard('{}'::jsonb)`)).error);
await db.exec(`update public.whatsapp_config set test_phones = '{}'; update public.order_settings set otp_days = 30`);
// ── code with every order, one open order until received, hot/regular split (22-otp-every-order-and-spice-split.sql) ──
await db.exec(readFileSync(dir + '/22-otp-every-order-and-spice-split.sql', 'utf8'));
await db.exec(readFileSync(dir + '/22-otp-every-order-and-spice-split.sql', 'utf8'));
await db.exec(`delete from public.otp_log; delete from public.otp_requests; update public.whatsapp_config set hourly_cap = 300, test_phones = '{}'; update public.order_settings set require_otp = true; delete from public.item_availability`);
const ph = '0798181818', pO = { ...base0, branch_id: 'b1', phone: ph, items: [{ item_id: 'broasted-1', qty: 1, spice: 'hot' }] };
const pass = async () => { await db.exec(`update public.otp_requests set sent_at = now() - interval '2 minutes', window_start = now() - interval '2 hours'`); await send(ph); return (await verify(ph, (await lastCode()).c)).device; };
const closeAll = async () => db.exec(`update public.orders set status = 'delivered' where customer_phone = '${ph}'`);
ok('no code, no order', (await order({ ...pO, idempotency_key: key() })).error === 'verify_phone');
const d1 = await pass();
const o1 = await order({ ...pO, idempotency_key: key(), device: d1 });
ok('a fresh code places one order', o1.ok, JSON.stringify(o1));
await closeAll();
ok('the same code cannot place a second order (same phone, same device)', (await order({ ...pO, idempotency_key: key(), device: d1 })).error === 'verify_phone');
const d2 = await pass();
await db.exec(`update public.phone_devices set created_at = now() - interval '16 minutes' where phone = '${ph}'`);
ok('a code is good for 15 minutes', (await order({ ...pO, idempotency_key: key(), device: d2 })).error === 'verify_phone');
const d3 = await pass();
ok('a refused order (bad split) keeps the code', (await order({ ...pO, idempotency_key: key(), device: d3, items: [{ item_id: 'broasted-2', qty: 1, spice: 'mixed', hot: 6 }] })).error === 'bad_spice');
const k3 = key(), o3 = await order({ ...pO, idempotency_key: k3, device: d3 });
ok('…and the customer fixes it and orders with the same code', o3.ok, JSON.stringify(o3));
ok('a retry of the same order (same key) is not asked again', (await order({ ...pO, idempotency_key: k3, device: d3 })).ok);
// one open order until it is received
await db.exec(`update public.order_settings set require_otp = false`);
ok('an open order blocks a new one', (await order({ ...pO, idempotency_key: key() })).error === 'open_order');
await db.exec(`update public.orders set created_at = now() - interval '5 hours' where customer_phone = '${ph}' and status = 'new'`);
ok('still blocked after 5 hours while nobody handled it', (await order({ ...pO, idempotency_key: key() })).error === 'open_order');
ok('…from another branch too', (await order({ ...pO, branch_id: 'b2', idempotency_key: key() })).error === 'open_order');
await db.exec(`update public.orders set status = 'accepted', accepted_at = now() where customer_phone = '${ph}' and status = 'new'`);
ok('a confirmed order blocks until received', (await order({ ...pO, idempotency_key: key() })).error === 'open_order');
await db.exec(`update public.orders set status = 'ready' where customer_phone = '${ph}' and status = 'accepted'`);
ok('a ready order blocks until received', (await order({ ...pO, idempotency_key: key() })).error === 'open_order');
await closeAll();
ok('after «تم الاستلام» the customer can order again', (await order({ ...pO, idempotency_key: key() })).ok);
await db.exec(`update public.orders set status = 'rejected' where customer_phone = '${ph}' and status = 'new'`);
ok('after a cancel the customer can order again', (await order({ ...pO, idempotency_key: key() })).ok);
await db.exec(`update public.orders set created_at = now() - interval '25 hours' where customer_phone = '${ph}' and status = 'new'`);
ok('an order nobody touched for a day stops blocking', (await order({ ...pO, idempotency_key: key() })).ok);
await closeAll();
// hot / regular split
const spl = async (items) => { await closeAll(); await db.exec(`update public.orders set created_at = now() - interval '2 hours' where customer_phone = '${ph}'`); return order({ ...pO, idempotency_key: key(), items }); };
const sOk = await spl([{ item_id: 'broasted-2', qty: 1, spice: 'mixed', hot: 8 }, { item_id: 'tender-3', qty: 2, spice: 'mixed', hot: 15 }, { item_id: 'tender-2', qty: 1, spice: 'mixed', hot: 3 }, { item_id: 'broasted-4', qty: 1, spice: 'hot' }]);
ok('12 broasted: 8 hot + 4 regular; 20 tender: 15 + 5; 8 tender: 3 + 5', sOk.ok, JSON.stringify(sOk));
const rows = (await BOSS(`select i.item_id, i.spice, i.spice_hot, i.spice_regular from public.order_items i join public.orders o on o.id = i.order_id where o.tracking_token = $1 order by i.id`, [sOk.token])).rows;
ok('stored as hot / regular pieces', JSON.stringify(rows.map(x => [x.spice, x.spice_hot, x.spice_regular])) === JSON.stringify([['mixed', 8, 4], ['mixed', 15, 5], ['mixed', 3, 5], ['hot', null, null]]), JSON.stringify(rows));
const go = (await anon('select public.get_order($1) r', [sOk.token])).rows[0].r;
ok('the tracking page gets the split', go.items[0].spice_hot === 8 && go.items[0].spice_regular === 4);
for (const [why, items] of [
  ['broasted not in steps of 4 (10 + 2)', [{ item_id: 'broasted-2', qty: 1, spice: 'mixed', hot: 10 }]],
  ['all pieces as «split»', [{ item_id: 'broasted-2', qty: 1, spice: 'mixed', hot: 12 }]],
  ['zero hot as «split»', [{ item_id: 'tender-3', qty: 1, spice: 'mixed', hot: 0 }]],
  ['a single meal cannot be split', [{ item_id: 'broasted-1', qty: 1, spice: 'mixed', hot: 2 }]],
  ['a sandwich cannot be split', [{ item_id: 'sandwiches-1', qty: 1, spice: 'mixed', hot: 1 }]],
  ['a broken value', [{ item_id: 'tender-3', qty: 1, spice: 'mixed', hot: 'x' }]],
  ['an unknown choice', [{ item_id: 'tender-3', qty: 1, spice: 'spicy' }]],
]) ok(`refused: ${why}`, (await spl(items)).error === 'bad_spice');
ok('the database refuses a split without its numbers', !!(await db.query(`update public.order_items set spice = 'mixed', spice_hot = null where id = (select min(id) from public.order_items)`).catch(e => ({ error: e }))).error);
// call center edit keeps / validates the split
const sEo = await spl([{ item_id: 'tender-3', qty: 1, spice: 'regular' }]);
const sEoId = (await BOSS(`select id from public.orders where tracking_token = $1`, [sEo.token])).rows[0].id;
await A1(`select public.cc_claim($1)`, [sEoId]);
ok('call center sets a split', (await A1(`select public.cc_edit_order($1, $2::jsonb) r`, [sEoId, JSON.stringify([{ item_id: 'tender-3', qty: 1, spice: 'mixed', hot: 12 }])])).rows[0].r.ok
  && (await BOSS(`select spice_hot, spice_regular from public.order_items where order_id = $1`, [sEoId])).rows[0].spice_regular === 8);
ok('call center cannot save a wrong split', (await A1(`select public.cc_edit_order($1, $2::jsonb) r`, [sEoId, JSON.stringify([{ item_id: 'broasted-2', qty: 1, spice: 'mixed', hot: 5 }])])).rows[0].r.error === 'bad_spice');
ok('customers cannot call the split helpers', !!(await anon(`select public.spice_ok('[]'::jsonb)`)).error && !!(await anon(`select public.apply_spice(gen_random_uuid(), '[]'::jsonb)`)).error);
await closeAll();
// ── no code for a phone with an open order (23-otp-checks-open-order.sql) ──
await db.exec(readFileSync(dir + '/23-otp-checks-open-order.sql', 'utf8'));
await db.exec(readFileSync(dir + '/23-otp-checks-open-order.sql', 'utf8'));
await db.exec(`delete from public.otp_log; delete from public.otp_requests; update public.order_settings set require_otp = false`);
const p23 = '0798282828';
const o23 = await order({ ...base0, branch_id: 'b2', phone: p23, idempotency_key: key(), items: [{ item_id: 'broasted-1', qty: 1, spice: 'hot' }] });
const sent23 = (await db.query('select count(*)::int n from net.sent')).rows[0].n;
const s23 = await send(p23);
ok('a phone with an open order gets no code, and hears about its order', s23.error === 'open_order' && s23.number === o23.number && s23.branch === 'فرع دوار الدرة', JSON.stringify(s23));
ok('…and nothing was sent to WhatsApp', (await db.query('select count(*)::int n from net.sent')).rows[0].n === sent23);
await db.exec(`update public.orders set status = 'delivered' where customer_phone = '${p23}'`);
ok('once received, the code goes out', (await send(p23)).ok);
// ── delivery fee by distance (30-distance-fee.sql) ──
await db.exec(`do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$; grant usage on schema public to service_role`);
await db.exec(readFileSync(dir + '/30-distance-fee.sql', 'utf8'));
await db.exec(readFileSync(dir + '/30-distance-fee.sql', 'utf8'));
await db.exec(`update public.order_settings set enabled = true, require_otp = false, zones_enabled = true`);
const svc = async (sql, p) => (await as('service_role', null, null, sql, p));
const start = async (b, lat, lng, who = 'c1', test = false) => (await svc('select public.svc_quote_start($1,$2,$3,$4,$5) r', [b, lat, lng, who, test])).rows?.[0]?.r;
const finish = async (id, m) => (await svc('select public.svc_quote_finish($1,$2) r', [id, m])).rows?.[0]?.r;
ok('distance is off at first', (await start('b1', 32.53, 35.86)).error === 'off');
ok('…but the admin test works', !!(await start('b1', 32.53, 35.86, 'admin', true)).ask);
ok('customers cannot call the service functions or read the places', !!(await anon(`select public.svc_quote_start('b1',32.5,35.8,'x',true)`)).error && !!(await B1(`select public.svc_quote_finish(gen_random_uuid(),1)`)).error && !!(await anon('select * from public.delivery_quotes')).error && !!(await BOSS('select * from public.delivery_quotes')).error);
await db.exec(`update public.order_settings set distance_enabled = true`);
const fees = (await db.query(`select m, public.distance_fee(m) f from unnest(array[0,1249,1250,1749,1750,3039,3040,4470,7329,7330,10179,10180]) m order by m`)).rows.map(x => x.f === null ? null : Number(x.f));
ok('tier edges give the right fee', JSON.stringify(fees) === JSON.stringify([1, 1, 1.25, 1.25, 1.5, 1.5, 1.75, 2.25, 3, 3.25, 4, null]), JSON.stringify(fees));
const q1 = await start('b1', 32.53, 35.86); const f1 = await finish(q1.ask, 2810);
ok('2.81 km costs 1.50', f1.ok && Number(f1.fee) === 1.5 && Number(f1.km) === 2.8, JSON.stringify(f1));
ok('a finished quote cannot be changed', (await finish(f1.id, 10)).error === 'bad_request');
ok('the same place is not asked twice', (await start('b1', 32.53001, 35.86001)).ok && !(await start('b1', 32.53001, 35.86001)).ask);
ok('too far in a straight line: no service call', (await start('b1', 32.9, 35.86)).error === 'too_far');
const qf = await start('b1', 32.58, 35.90); ok('too far by road', (await finish(qf.ask, 12000)).error === 'too_far');
ok('bad branch or place refused', (await start('b9', 32.5, 35.8)).error === 'bad_request' && (await start('b1', 132, 35.8)).error === 'bad_request');
for (let i = 0; i < 30; i++) await start('b1', 32.53, 35.86, 'spam');
ok('one caller is limited', (await start('b1', 32.53, 35.86, 'spam')).error === 'too_many' && (await start('b1', 32.53, 35.86, 'other')).ok);
let n30 = 0;
const o30 = async (x) => { const res = await order({ ...base0, phone: '07955500' + String(10 + n30++), type: 'delivery', idempotency_key: key(), address: { area: 'ايدون', street: 'ش', building: '1' }, location: { lat: 32.53, lng: 35.86 }, items: [{ item_id: 'broasted-1', qty: 1, spice: 'hot' }], ...x }); return { res, row: (await db.query('select delivery_fee, delivery_zone from public.orders where tracking_token = $1', [res?.token ?? ''])).rows[0] }; };
const g1 = await o30({ quote_id: f1.id });
ok('the order takes the quoted fee', g1.res.ok && Number(g1.row.delivery_fee) === 1.5 && g1.row.delivery_zone === '2.8 كم', JSON.stringify(g1));
ok('a quote for another place is ignored', (await o30({ quote_id: f1.id, location: { lat: 32.6, lng: 35.86 } })).row.delivery_fee === null);
ok('a quote for another branch is ignored', (await o30({ quote_id: f1.id, branch_id: 'b2' })).row.delivery_fee === null);
ok('a broken or made-up quote does not stop the order', (await o30({ quote_id: 'x' })).res.ok && (await o30({ quote_id: key() })).row.delivery_fee === null);
await db.exec(`insert into public.delivery_zones (branch_id, name, fee) values ('b1', 'منطقة تجربة 30', 2.5) on conflict do nothing`);
const z30 = (await db.query(`select id from public.delivery_zones where name = 'منطقة تجربة 30'`)).rows[0].id;
ok('without a quote the area price still applies', Number((await o30({ zone_id: z30 })).row.delivery_fee) === 2.5);
await db.exec(`update public.delivery_quotes set created_at = now() - interval '25 hours' where id = '${f1.id}'`);
ok('an old quote is not used', (await o30({ quote_id: f1.id })).row.delivery_fee === null);
await db.exec(`update public.delivery_quotes set created_at = now() - interval '3 days'`); await start('b1', 32.53, 35.86, 'late');
ok('places are deleted after two days', (await db.query('select count(*)::int n from public.delivery_quotes')).rows[0].n === 1);
ok('the admin saves tiers; wrong ones are refused', !(await BOSS(`update public.order_settings set distance_tiers = '[{"km":2,"fee":1},{"km":4,"fee":2}]' where id = 1`)).error && !!(await BOSS(`update public.order_settings set distance_tiers = '[{"km":4,"fee":1},{"km":2,"fee":2}]' where id = 1`)).error && !!(await BOSS(`update public.order_settings set distance_tiers = '[]' where id = 1`)).error);
// ── everything by distance (31-distance-only.sql) ──
await db.exec(`update public.order_settings set distance_tiers = default where id = 1`);
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/31-distance-only.sql', 'utf8'));
const f31 = (await db.query(`select m, public.distance_fee(m) f from unnest(array[1000,1250,3039,10179,10180,21600,21610]) m order by m`)).rows.map(x => x.f === null ? null : Number(x.f));
ok('tiers go on to 8 JD', JSON.stringify(f31) === JSON.stringify([1, 1.25, 1.5, 4, 4.25, 8, null]), JSON.stringify(f31));
ok('the old area price is not used while distance is on', (await o30({ zone_id: z30 })).row.delivery_fee === null);
const q31 = await start('b1', 32.53, 35.86, 'n31'); const f1b = q31.ask ? await finish(q31.ask, 2810) : q31;
ok('…the distance price is', Number((await o30({ quote_id: f1b.id, zone_id: z30 })).row.delivery_fee) === 1.5);
await db.exec(`update public.order_settings set distance_enabled = false`);
ok('switched off: the area price is back', Number((await o30({ zone_id: z30 })).row.delivery_fee) === 2.5);
await db.exec(`update public.order_settings set distance_enabled = true, distance_tiers = '[{"km":2,"fee":1}]'`);
await db.exec(readFileSync(dir + '/31-distance-only.sql', 'utf8'));
ok('tiers changed by the admin are kept', (await db.query('select jsonb_array_length(distance_tiers) n from public.order_settings')).rows[0].n === 1);
await db.exec(`update public.order_settings set distance_tiers = '[{"km":5,"fee":1}]'`);
for (let i = 0; i < 40; i++) await start('b1', 32.53, 35.86, 'shared');
ok('40 customers behind one address still get prices', (await start('b1', 32.53, 35.86, 'shared')).ok);
// ── short address (32-short-address.sql) ──
const a32 = { area: 'ايدون' };
ok('before file 32 the street is needed', (await o30({ address: a32 })).res.error === 'bad_address');
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/32-short-address.sql', 'utf8'));
ok('with a place, the area is enough', (await o30({ address: a32 })).res.ok);
ok('the area is still needed', (await o30({ address: { street: 'ش', building: '1' } })).res.error === 'bad_address');
ok('without a real place, street and building are still needed', (await o30({ address: a32, location: null })).res.error === 'bad_address' && (await o30({ address: a32, location: { lat: 'x' } })).res.error === 'bad_address' && (await o30({ address: a32, location: {} })).res.error === 'bad_address');
// ── courier link (34-courier.sql) ──
await db.exec(`update public.orders set status = 'delivered' where status in ('new', 'accepted', 'ready')`);
const o34 = await o30({ address: { area: 'ايدون', building: '7' } });
o34.row = (await db.query('select * from public.orders where tracking_token = $1', [o34.res.token])).rows[0];
await db.exec(`update public.orders set status = 'accepted', accepted_at = now() where id = '${o34.row.id}'`);
await db.exec(readFileSync(dir + '/26-loyalty.sql', 'utf8')); await db.exec('update public.order_settings set loyalty_enabled = true');
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/34-courier.sql', 'utf8'));
const one = async (sql) => (await db.query(sql)).rows[0]?.r;
const id34 = o34.row.id, ref = key(), ref2 = key(), t0 = Date.now();
const open34 = (c = 'AYDON') => one(`select public.courier_open_orders('${c}') r`);
const sync = (step, s, more = {}) => db.query('select public.courier_sync($1::jsonb) r', [JSON.stringify({ order: ref, online: id34, branch: 'AYDON', step, at: new Date(t0 + s * 1000).toISOString(), ...more })]).then(x => x.rows[0].r);
const row34 = () => one(`select to_jsonb(o) r from public.orders o where id = '${id34}'`);
const seen = async () => (await anon('select public.get_order($1) r', [o34.row.tracking_token])).rows[0].r;
const l34 = await open34();
ok('the open order shows in its branch with the address and the place', l34.length === 1 && l34[0].address === 'ايدون، بناية 7' && l34[0].lat != null, JSON.stringify(l34[0]));
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/35-courier-phone.sql', 'utf8'));
const p35 = (await open34())[0].note; await db.query(`update public.orders set note = 'بدون بندورة' where id = '${id34}'`);
ok('the courier gets the phone, and the note after it', /^هاتف 07\d{8}$/.test(p35) && /^هاتف 07\d{8} · بدون بندورة$/.test((await open34())[0].note), p35);
ok('…still closed to visitors', !!(await anon(`select public.courier_open_orders('AYDON')`)).error);
ok('…and not in another branch', (await open34('DURRA1')).length === 0 && (await open34('X')).length === 0);
ok('visitors and staff cannot call the link functions', !!(await anon(`select public.courier_open_orders('AYDON')`)).error && !!(await BOSS(`select public.courier_sync('{}')`)).error && !!(await anon(`select public.get_order_base('x')`)).error);
ok('before the link the tracking page is as it was', (await seen()).courier_step === null && (await seen()).items.length > 0);
ok('another branch cannot take the order', (await sync('waiting', 1, { branch: 'DURRA1' })).error === 'no_order');
await sync('waiting', 1);
ok('sent: it leaves the list, the customer sees no change', (await open34()).length === 0 && (await row34()).status === 'accepted');
await sync('assigned', 2);
ok('the courier took it', (await seen()).courier_step === 'assigned' && (await seen()).courier_ref === null);
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/36-courier-push.sql', 'utf8'));
await db.exec(`insert into public.push_subscriptions (order_id, endpoint, p256dh, auth) values ('${id34}', 'https://push.test/36', 'k', 'a')`);
await sync('on_the_way', 5);
const m36 = await one(`select jsonb_agg(body) r from net.sent where body::text like '%push.test/36%'`);
ok('the customer is told the courier took it, once', m36?.length === 1 && m36[0].title.startsWith('الكابتن استلم طلبك #') && m36[0].body.startsWith('رح يطلع قريب'), JSON.stringify(m36?.map(x => [x.title, x.body])));
ok('on the way: the order is ready and the page can ask for the minutes', (await seen()).status === 'ready' && (await seen()).courier_ref === ref);
await sync('assigned', 3);
ok('a late message changes nothing', (await row34()).courier_step === 'on_the_way');
await sync('assigned', 9, { order: ref2 });
ok('another delivery cannot take over', (await row34()).courier_ref === ref);
await db.exec(`update public.orders set accepted_at = now() - interval '100 minutes' where id = '${id34}'`); await db.query('select public.auto_complete_orders()');
ok('it is not closed by itself while the courier is out', (await row34()).status === 'ready');
await sync('cancelled', 10);
ok('a cancelled delivery: back on the list', (await open34()).length === 1 && (await seen()).courier_step === null);
await sync('on_the_way', 12, { order: ref2 }); await sync('delivered', 15, { order: ref2 });
const d34 = await row34();
ok('delivered by the courier', d34.status === 'delivered' && d34.delivered_by === 'الكابتن' && !!d34.delivered_at);
ok('…and the points are added once', (await sync('delivered', 16, { order: ref2 })).ok && await one(`select count(*)::int r from public.loyalty_ledger where order_id = '${id34}' and kind = 'earn'`) === 1);
await sync('cancelled', 20, { order: ref2 });
ok('a delivered order stays delivered', (await row34()).status === 'delivered');
// ── online discount (37-discount.sql) ──
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/37-discount.sql', 'utf8'));
ok('older orders keep their price', Number((await row34()).discount) === 0 && Number((await row34()).subtotal) === Number(d34.subtotal));
const days37 = (from, to, on = true, pct = 10) => db.exec(`update public.order_settings set discount_enabled = ${on}, discount_pct = ${pct}, discount_from = public.business_date() + ${from}, discount_to = public.business_date() + ${to} where id = 1; update public.orders set status = 'delivered' where status in ('new', 'accepted', 'ready')`);
const get37 = async (t) => (await db.query('select * from public.orders where tracking_token = $1', [t])).rows[0];
const items37 = async (id) => Number(await one(`select sum(line_total) r from public.order_items where order_id = '${id}'`));
const place37 = async () => { const x = await o30({ address: { area: 'ايدون', building: '7' } }); return x.res.ok ? get37(x.res.token) : (console.log(x.res), {}); };
await days37(0, 2);
const o37 = await place37(), g37 = await items37(o37.id);
const cut = (g) => Math.round(g * 100) / 1000;
ok('first day: 10% off the food', Number(o37.discount) === cut(g37) && cut(g37) > 0 && Number(o37.subtotal).toFixed(2) === (g37 - cut(g37)).toFixed(2) && Math.abs(Number(o37.subtotal) - g37 * 0.9) < 1e-9, `${g37} - ${o37.discount} = ${o37.subtotal}`);
const s37 = (await anon('select public.get_order($1) r', [o37.tracking_token])).rows[0].r;
ok('the tracking page gets the discount', Number(s37.discount) === cut(g37) && Number(s37.discount_pct) === 10 && 'courier_step' in s37);
await db.exec(`update public.orders set delivery_fee = 1.5, status = 'accepted', accepted_at = now() where id = '${o37.id}'`);
ok('the delivery fee is not discounted and other updates change nothing', Number((await get37(o37.tracking_token)).subtotal) === Number(o37.subtotal));
ok('the courier collects the discounted food plus the full fee', Number((await open34()).find(x => x.id === o37.id)?.total).toFixed(2) === (Number(o37.subtotal) + 1.5).toFixed(2));
await days37(-5, -1);
await db.exec(`update public.orders set subtotal = 20 where id = '${o37.id}'`);
const e37 = await get37(o37.tracking_token);
ok('an edited order keeps its 10% after the offer ends', Number(e37.subtotal) === 18 && Number(e37.discount) === 2);
const past37 = await place37();
ok('the day after: full price', Number(past37.discount) === 0 && Number(past37.subtotal) === await items37(past37.id));
await days37(1, 2);
ok('before the first day: full price', Number((await place37()).discount) === 0);
await days37(0, 0, false);
ok('switched off: full price', Number((await place37()).discount) === 0);
await days37(0, 0);
const sand = await place37(); await db.exec(`update public.orders set subtotal = 2.75 where id = '${sand.id}'`);
ok('a 2.75 sandwich is exactly 2.475', String((await get37(sand.tracking_token)).subtotal) === '2.475');
ok('a visitor cannot change the discount', !!(await anon(`update public.order_settings set discount_pct = 50`)).error);
// ── cancel after it is confirmed on the POS, by any agent (38-cancel-confirmed.sql) ──
for (let i = 0; i < 2; i++) await db.exec(readFileSync(dir + '/38-cancel-confirmed.sql', 'utf8'));
const cancel38 = async (who, id, reason = 'الزبون لغى الطلب', block = false) => { const x = await who(`select public.cc_cancel($1, $2, $3) r`, [id, reason, block]); return x.error ? { error: x.error } : x.rows[0].r; };
const row38 = async (id) => (await db.query('select * from public.orders where id = $1', [id])).rows[0];
const c38 = await place37();
await A1('select public.cc_claim($1)', [c38.id]);
ok('a new order still belongs to the agent holding it', (await cancel38(A2, c38.id)).error === 'taken');
await A1(`select public.cc_confirm($1, '55')`, [c38.id]);
const by38 = (await row38(c38.id)).confirmed_name;
ok('branch staff and visitors cannot cancel from the call center', !!(await cancel38(B1, c38.id)).error && !!(await cancel38(anon, c38.id)).error && (await row38(c38.id)).status === 'accepted');
ok('another agent cancels a confirmed order', (await cancel38(A2, c38.id)).ok === true);
const x38 = await row38(c38.id);
ok('who confirmed and who cancelled are both kept', x38.status === 'rejected' && x38.confirmed_name === by38 && !!x38.cancelled_by && x38.cancelled_by !== by38 && !!x38.cancelled_at && x38.pos_ref === '55', `${by38} / ${x38.cancelled_by}`);
ok('cancelling twice is refused', (await cancel38(A1, c38.id)).error === 'bad_status');
const y38 = await place37();
ok('the customer can order again after the cancel', !!y38.id);
await db.exec(`update public.orders set status = 'ready' where id = '${y38.id}'`);
ok('a ready order can be cancelled', (await cancel38(A2, y38.id)).ok === true);
const z38 = await place37();
await db.exec(`update public.orders set status = 'delivered' where id = '${z38.id}'`);
ok('a delivered order cannot be cancelled', (await cancel38(BOSS, z38.id)).error === 'bad_status' && (await row38(z38.id)).status === 'delivered');
console.log(`\n${r.filter(Boolean).length}/${r.length} passed`);
