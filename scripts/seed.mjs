#!/usr/bin/env node
/**
 * Seeds (or resets) the demo neighbourhood on Nørrebro.
 *
 *   npm run seed            (reads .env.seed: SUPABASE_URL + SUPABASE_SECRET_KEY)
 *
 * Creates the demo accounts below (once) and replaces their items and loan
 * requests, so it doubles as "reset the demo". Accounts that are not in this
 * file are never touched.
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error('Missing SUPABASE_URL / SUPABASE_SECRET_KEY. Copy .env.example to .env.seed.');
  process.exit(1);
}

const sb = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

export const DEMO_PASSWORD = 'naboudlaan';

const USERS = [
  { key: 'peter', email: 'peter@example.com', name: 'Peter Holm', street: 'Elmegade', color: '#16A34A' },
  { key: 'mads', email: 'mads@example.com', name: 'Mads Jensen', street: 'Jægersborggade', color: '#0EA5E9' },
  { key: 'sofie', email: 'sofie@example.com', name: 'Sofie Nielsen', street: 'Blågårdsgade', color: '#F97316' },
  { key: 'freja', email: 'freja@example.com', name: 'Freja Hansen', street: 'Ravnsborggade', color: '#A855F7' },
  { key: 'lars', email: 'lars@example.com', name: 'Lars Pedersen', street: 'Guldbergsgade', color: '#EAB308' },
  { key: 'ida', email: 'ida@example.com', name: 'Ida Kristensen', street: 'Fælledvej', color: '#EC4899' },
];

const img = (seed) => `https://picsum.photos/seed/naboudlaan-${seed}/800/600`;

// All within ~1 km of Nørrebro (55.692, 12.553).
const ITEMS = [
  { key: 'boremaskine', owner: 'mads', title: 'Slagboremaskine', category: 'vaerktoej', lat: 55.6952, lon: 12.5489, img: 'drill',
    description: 'Bosch slagboremaskine med to batterier og et sæt bor til beton, træ og metal. Perfekt til at hænge hylder op.' },
  { key: 'stige', owner: 'freja', title: 'Aluminiumsstige 3,5 m', category: 'vaerktoej', lat: 55.6898, lon: 12.5571, img: 'ladder',
    description: 'Let foldestige i aluminium. Kan bruges som trappestige eller lang stige. Passer i en ladcykel.' },
  { key: 'telt', owner: 'peter', title: 'Telt til 4 personer', category: 'friluft', lat: 55.6913, lon: 12.5552, img: 'tent',
    description: 'Robinson-telt med to soverum og forhave. Brugt en håndfuld gange, ingen huller. Pløkker medfølger.' },
  { key: 'hoejtryksrenser', owner: 'mads', title: 'Højtryksrenser', category: 'have', lat: 55.6961, lon: 12.5462, img: 'washer',
    description: 'Kärcher K4 med terrassebørste. God til fliser, havemøbler og cykler. Husk selv at have en haveslange.' },
  { key: 'cykelanhaenger', owner: 'lars', title: 'Cykelanhænger', category: 'transport', lat: 55.6939, lon: 12.5602, img: 'trailer',
    description: 'Ladanhænger til cykel, 60 kg lasteevne. Ideel til flytning af småting eller en tur til genbrugsstationen.' },
  { key: 'symaskine', owner: 'peter', title: 'Symaskine', category: 'hjem', lat: 55.6918, lon: 12.5541, img: 'sewing',
    description: 'Husqvarna symaskine i fin stand. Kan sy lige søm, zigzag og knaphuller. Ekstra spoler medfølger.' },
  { key: 'hoejttaler', owner: 'peter', title: 'Bluetooth-højttaler', category: 'fest', lat: 55.6909, lon: 12.5537, img: 'speaker',
    description: 'Kraftig højttaler med 12 timers batteri. Perfekt til gårdfest eller fødselsdag.' },
  { key: 'plaeneklipper', owner: 'sofie', title: 'Plæneklipper', category: 'have', lat: 55.6871, lon: 12.5524, img: 'mower',
    description: 'Batteridrevet plæneklipper til den lille baghave eller kolonihaven. Opsamler inkluderet.' },
  { key: 'projektor', owner: 'ida', title: 'Projektor + lærred', category: 'fest', lat: 55.6979, lon: 12.5528, img: 'projector',
    description: 'Full HD projektor med 2 m lærred på stativ. Perfekt til filmaften i gården.' },
  { key: 'sovepose', owner: 'sofie', title: 'Sovepose (-5 °C)', category: 'friluft', lat: 55.6884, lon: 12.5497, img: 'sleepingbag',
    description: 'Dunsovepose der holder varmen ned til -5 grader. Vasket efter hver udlån.' },
  { key: 'raclette', owner: 'freja', title: 'Raclettesæt til 8', category: 'fest', lat: 55.6905, lon: 12.5619, img: 'raclette',
    description: 'Raclettegrill med stenplade og 8 små pander. Hyggelig vintermiddag garanteret.' },
  { key: 'sav', owner: 'lars', title: 'Dyksav med skinne', category: 'vaerktoej', lat: 55.6948, lon: 12.5573, img: 'saw',
    description: 'Dyksav med 1,4 m skinne. Skærer lige snit i plader og bordplader. Brug høreværn.' },
  { key: 'ladcykel', owner: 'ida', title: 'Ladcykel', category: 'transport', lat: 55.6862, lon: 12.5583, img: 'cargobike',
    description: 'Ladcykel med regnkaleche. Plads til to børn eller en stor indkøbstur.' },
];

// Dates relative to today so the demo always looks fresh.
const pad = (n) => String(n).padStart(2, '0');
const day = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString();

const REQUESTS = [
  // Incoming to Peter
  { item: 'telt', borrower: 'sofie', start: 2, end: 4, status: 'pending', created: 1,
    message: 'Hej Peter! Vi skal på weekendtur til Møns Klint. Må vi låne dit telt?' },
  { item: 'symaskine', borrower: 'lars', start: 3, end: 3, status: 'pending', created: 5,
    message: 'Skal lige lægge et par bukser op 🙂' },
  { item: 'hoejttaler', borrower: 'ida', start: 0, end: 1, status: 'approved', created: 26,
    message: 'Til min datters fødselsdag i gården på lørdag!' },
  { item: 'symaskine', borrower: 'freja', start: -6, end: -1, status: 'handed_out', created: 24 * 8, handedOut: 24 * 6,
    message: 'Skal sy gardiner til den nye lejlighed.' },
  { item: 'telt', borrower: 'mads', start: -30, end: -28, status: 'returned', created: 24 * 33, handedOut: 24 * 30, returned: 24 * 28 },
  // Outgoing from Peter
  { item: 'hoejtryksrenser', borrower: 'peter', start: 3, end: 3, status: 'approved', created: 20,
    message: 'Skal have gjort altanen ren før jul.' },
  { item: 'plaeneklipper', borrower: 'peter', start: -1, end: 2, status: 'handed_out', created: 24 * 3, handedOut: 24 },
  { item: 'cykelanhaenger', borrower: 'peter', start: -2, end: -1, status: 'declined', created: 24 * 4 },
  { item: 'stige', borrower: 'peter', start: -20, end: -18, status: 'returned', created: 24 * 22, handedOut: 24 * 20, returned: 24 * 18 },
];

async function findUserId(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email === email);
    if (u) return u.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  console.log(`Seeding ${url}`);

  // 1. Demo accounts: create them the first time, reuse them afterwards
  //    (so phones that are logged in as a demo user stay logged in).
  const userIds = {};
  for (const u of USERS) {
    const metadata = { name: u.name, street: u.street, avatar_color: u.color };
    let id = await findUserId(u.email);
    if (!id) {
      const { data, error } = await sb.auth.admin.createUser({
        email: u.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: metadata,
      });
      if (error) throw error;
      id = data.user.id;
    }
    userIds[u.key] = id;
  }

  // 2. Remove the demo users' old items (their loan requests are deleted with them).
  const { error: delError } = await sb.from('items').delete().in('owner_id', Object.values(userIds));
  if (delError) throw delError;

  // 3. Items
  const itemIds = {};
  for (const [i, it] of ITEMS.entries()) {
    const { data, error } = await sb
      .from('items')
      .insert({
        owner_id: userIds[it.owner],
        title: it.title,
        description: it.description,
        category: it.category,
        image_url: img(it.img),
        latitude: it.lat,
        longitude: it.lon,
        created_at: hoursAgo(24 * (2 + i * 6)),
      })
      .select('id')
      .single();
    if (error) throw error;
    itemIds[it.key] = data.id;
  }

  // 4. Loan requests in every state
  for (const r of REQUESTS) {
    const owner = ITEMS.find((i) => i.key === r.item).owner;
    const { error } = await sb.from('loan_requests').insert({
      item_id: itemIds[r.item],
      owner_id: userIds[owner],
      borrower_id: userIds[r.borrower],
      start_date: day(r.start),
      end_date: day(r.end),
      message: r.message ?? null,
      status: r.status,
      created_at: hoursAgo(r.created),
      updated_at: hoursAgo(Math.min(r.created, r.handedOut ?? r.created, r.returned ?? r.created)),
      handed_out_at: r.handedOut ? hoursAgo(r.handedOut) : null,
      returned_at: r.returned ? hoursAgo(r.returned) : null,
    });
    if (error) throw error;
  }

  console.log(`✓ ${USERS.length} users, ${ITEMS.length} items, ${REQUESTS.length} loan requests`);
  console.log(`  Log in as peter@example.com / ${DEMO_PASSWORD} (all demo accounts use the same password)`);
}

main().catch((e) => {
  console.error('Seed failed:', e.message ?? e);
  process.exit(1);
});
