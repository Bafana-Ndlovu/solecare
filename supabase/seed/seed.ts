/// <reference types="node" />
// Seed script (PRD 8.4, 10.4). Run ONCE on a fresh project:  npm run seed
// Uses the service role key from .env (never commit it, never put it in the app).
//
// Creates: suburbs Glenwood + Berea, placeholder EFT details, 3 customers + 1 Runner,
// Orders #1001–#1003 with Pairs SC-00001–SC-00006, sample Photo records, 1 Open Report and 1 Rating.
// Order #1001's pickup is moved to the next Thursday so it can be picked up in testing;
// #1002 and #1003 keep their October 2026 dates (so #1002 shows as Late).
import 'dotenv/config';

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SEED_PASSWORD;
if (!url || !serviceKey || !password) {
  throw new Error('Set EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SEED_PASSWORD in .env');
}
if (!/^(?=.*\d).{8,}$/.test(password)) throw new Error('SEED_PASSWORD needs 8+ characters including a number');

const db = createClient(url, serviceKey, { auth: { persistSession: false } });

function must<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

function nextThursday(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000); // SAST
  d.setUTCDate(d.getUTCDate() + 2);
  while (d.getUTCDay() !== 4) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function createUser(email: string, meta?: Record<string, unknown>) {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: meta });
  if (error || !data.user) throw new Error(`create ${email}: ${error?.message}`);
  return data.user.id;
}

async function uploadPhotos(orderId: string, pairId: string, withDamage = false) {
  const types = ['top', 'outer_side', 'sole', 'inside', ...(withDamage ? ['damage'] : [])];
  const rows = [];
  for (const t of types) {
    const path = `${orderId}/${pairId}/${t === 'damage' ? 'damage-1' : t}.jpg`;
    const bytes = readFileSync(join(__dirname, 'photos', `${t}.jpg`));
    must(await db.storage.from('pair-photos').upload(path, bytes, { contentType: 'image/jpeg', upsert: true }), `upload ${path}`);
    rows.push({ pair_id: pairId, photo_type: t, storage_path: path, damage_note: t === 'damage' ? 'Scuff mark on toe' : null });
  }
  must(await db.from('pair_photos').insert(rows), 'pair_photos');
}

async function main() {
  const { count } = await db.from('orders').select('id', { count: 'exact', head: true });
  if ((count ?? 0) > 0) throw new Error('Orders already exist. Run the seed only on a fresh project.');

  // Reference data
  const suburbs = must(
    await db.from('suburbs').upsert([{ name: 'Glenwood' }, { name: 'Berea' }], { onConflict: 'name' }).select(),
    'suburbs',
  ) as { id: string; name: string }[];
  const glenwood = suburbs.find((s) => s.name === 'Glenwood')!.id;
  const berea = suburbs.find((s) => s.name === 'Berea')!.id;
  must(
    await db.from('payment_settings').upsert({
      id: 1,
      account_name: 'SoleCare',
      bank_name: '[Bank]',
      account_number: '[0000000000]',
      branch_code: '[000000]',
    }),
    'payment_settings',
  );

  // People
  const lindiwe = await createUser('lindiwe.zulu@example.com', {
    full_name: 'Lindiwe Zulu', phone: '+27825550142', street: '12 Jacaranda Road', suburb_id: glenwood,
    delivery_notes: 'Blue gate, ring twice', is_18_or_older: true,
  });
  const ayanda = await createUser('ayanda.mokoena@example.com', {
    full_name: 'Ayanda Mokoena', phone: '+27835550177', street: '8 Musgrave Road', suburb_id: berea,
    delivery_notes: 'Flat 4B, buzzer by entrance', is_18_or_older: true,
  });
  await createUser('pieter.vanwyk@example.com', {
    full_name: 'Pieter van Wyk', phone: '+27715550123', street: '5 Essenwood Road', suburb_id: berea, is_18_or_older: true,
  });
  const sizwe = await createUser('sizwe.dlamini@example.com'); // Runner: no metadata, profile added below
  must(
    await db.from('profiles').insert({ id: sizwe, full_name: 'Sizwe Dlamini', phone: '+27845550199', role: 'runner', is_18_or_older: true }),
    'runner profile',
  );

  // Order #1001 (Booked)
  const pickup1001 = nextThursday();
  const o1 = must(
    await db.from('orders').insert({
      customer_id: lindiwe, runner_id: sizwe, pickup_date: pickup1001, pickup_slot: '08:00-11:00',
      street: '12 Jacaranda Road', suburb_id: glenwood, delivery_notes: 'Blue gate, ring twice',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    }).select().single(),
    'order 1001',
  ) as { id: string };
  must(await db.from('pairs').insert([
    { order_id: o1.id, position: 1, name: 'White Air Force 1', tier: 'deep' },
    { order_id: o1.id, position: 2, name: 'Grey New Balance 574', tier: 'basic' },
  ]), 'pairs 1001');

  // Order #1002 (Cleaning, collected Mon 26 Oct)
  const o2 = must(
    await db.from('orders').insert({
      customer_id: ayanda, runner_id: sizwe, pickup_date: '2026-10-26', pickup_slot: '08:00-11:00',
      street: '8 Musgrave Road', suburb_id: berea, delivery_notes: 'Flat 4B, buzzer by entrance',
      status: 'cleaning', created_at: '2026-10-24T10:15:00+02:00',
      collected_at: '2026-10-26T09:30:00+02:00', cleaning_at: '2026-10-27T08:00:00+02:00',
    }).select().single(),
    'order 1002',
  ) as { id: string };
  const p2 = must(await db.from('pairs').insert([
    { order_id: o2.id, position: 1, name: 'Puma Suede', tier: 'premium', pair_status: 'photographed' },
    { order_id: o2.id, position: 2, name: 'Adidas Samba', tier: 'deep', pair_status: 'photographed' },
    { order_id: o2.id, position: 3, name: 'Vans Old Skool', tier: 'basic', pair_status: 'photographed' },
  ]).select().order('position'), 'pairs 1002') as { id: string }[];

  // Order #1003 (Delivered Tue 20 Oct, paid by EFT)
  const o3 = must(
    await db.from('orders').insert({
      customer_id: lindiwe, runner_id: sizwe, pickup_date: '2026-10-16', pickup_slot: '08:00-11:00',
      street: '12 Jacaranda Road', suburb_id: glenwood, delivery_notes: 'Blue gate, ring twice',
      status: 'delivered', payment_status: 'paid', payment_method: 'eft',
      created_at: '2026-10-14T18:00:00+02:00', collected_at: '2026-10-16T09:10:00+02:00',
      cleaning_at: '2026-10-17T08:00:00+02:00', ready_at: '2026-10-19T16:00:00+02:00',
      out_for_delivery_at: '2026-10-20T14:30:00+02:00', delivered_at: '2026-10-20T15:10:00+02:00',
    }).select().single(),
    'order 1003',
  ) as { id: string };
  const p3 = must(await db.from('pairs').insert([
    { order_id: o3.id, position: 1, name: 'Jordan 1', tier: 'premium', pair_status: 'photographed' },
  ]).select(), 'pairs 1003') as { id: string }[];

  // Photo records
  for (const [i, pair] of p2.entries()) await uploadPhotos(o2.id, pair.id, i === 0);
  await uploadPhotos(o3.id, p3[0].id);

  // Report (Open) and Rating on #1003
  must(await db.from('reports').insert({
    order_id: o3.id, customer_id: lindiwe, reason: 'damaged', details: "The left shoe's sole is peeling at the toe.",
    created_at: '2026-10-21T09:00:00+02:00',
  }), 'report');
  must(await db.from('ratings').insert({
    order_id: o3.id, customer_id: lindiwe, stars: 4, comment: 'Looked brand new. Quick delivery too.',
    created_at: '2026-10-20T18:00:00+02:00',
  }), 'rating');

  // Old sample orders shouldn't show red dots
  must(await db.from('notifications').update({ is_read: true }).in('order_id', [o2.id, o3.id]), 'notifications');

  // Mark Late orders now instead of waiting for the hourly job
  await db.rpc('mark_late_orders');

  console.log('Seed complete.');
  console.log(`Order #1001 pickup: ${pickup1001}, 08:00–11:00`);
  console.log('Log in as lindiwe.zulu@example.com (customer) or sizwe.dlamini@example.com (runner) with SEED_PASSWORD.');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
