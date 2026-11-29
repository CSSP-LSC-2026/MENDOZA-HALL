// Generates KAPPAmilihan-day1-plan.json and validates every table id against LAYOUT.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cleanImport, LAYOUT } from '../lib/model.js';

const valid = new Set(LAYOUT.map(b => b.id));
const need = ['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12','T13','T14','T15','T16','T17','T18','T19',
  'B1','B2','B3','B4','BAND'];
for (const id of need) if (!valid.has(id)) throw new Error(`Missing layout id: ${id}`);

const day1 = {
  T1:  { org: "Hakmandu's Collectives & Sugar Snap", rep: 'Axl Roze Contreras', description: 'both business', status: 'assigned' },
  T7:  { org: 'Sundae Crumbs', rep: 'Fiona Dela Cruz & Nico', description: 'Fiona & Nico', status: 'assigned' },
  T2:  { org: 'Sweet Lavah', rep: 'Adora Maria Bulaong', status: 'assigned' },
  T3:  { org: 'Waffle Workers', rep: 'Cherry Mae Barruga', status: 'assigned' },
  T12: { org: 'Ysa Bakes · Tob.ery', rep: 'Isabel Franco · Audrey Garcia', status: 'assigned' },
  T11: { org: "L'Oven it! · PAUZLY'S CRAFTS", rep: 'Almira De Guzman · Paul Rafal', status: 'assigned' },
  T4:  { org: 'Art by Cessy', rep: 'Princess Fiona Punzalan', status: 'assigned' },
  T9:  { org: 'Sketch To Pin Portraits · lialoves', rep: 'Euella Santos · Gracy Lianne Reyes', status: 'assigned' },
  T17: { org: 'Z-Ink · Merocotton', rep: 'Ziya Ellie Solomon · Vyera Santos', status: 'assigned' },
  T5:  { org: 'petalheartx', rep: 'Nicole Borromeo', status: 'assigned' },
  T6:  { org: 'CRESITA CRAFT', rep: 'Criselle Carreon', status: 'assigned' },
  T18: { org: 'AURELIA FINDS · Make(it)up Corner', rep: 'Merry Jenelle Pascual · Cassandra Cabrera', status: 'assigned' },
  T8:  { org: 'Hales Shop', rep: 'Zaida Hael', status: 'assigned' },
  T10: { org: 'Psyche Seek Tarot Reading', rep: 'Althea Lumanog', status: 'assigned' },
  T13: { org: 'Partum Z', rep: 'Zaira Roxas', status: 'assigned' },
  T14: { org: 'Arcana by Mar', rep: 'Edmar Louie Policarpio', status: 'assigned' },
  T15: { org: 'dooknickie', rep: 'Nicole Ann Joy Salon', status: 'assigned' },
  T16: { org: 'Astramoire', rep: 'Alexa Marie Furaque', status: 'assigned' },
  T19: { org: 'Obra Boothopia', rep: 'Anne Chloe Alvear', status: 'assigned' },
  B1:  { org: 'Kome & Cocoa · Kroshey yarn', rep: 'Princess Shara Jane Mercurio · Loriel Lachica', status: 'assigned' },
  B2:  { org: 'Wake Cups Cafe', rep: 'Keiko Aricheta', status: 'assigned' },
  B3:  { org: 'For Beaded Love', rep: 'Keilah Dame', status: 'assigned' },
  B4:  { org: 'Nail Hive', rep: 'Gemara Quito', status: 'assigned' },
  // Band stage: assignable, no performer assigned yet (per request).
  BAND: { org: '', rep: '', description: 'Band performance area — assign the performer', status: 'available' }
};

const state = {
  version: 3,
  revision: 0,
  updatedAt: 0,
  days: {
    '1': { title: 'KAPPAmilihan', booths: day1, rooms: {} },
    '2': { title: 'KAPPAmilihan', booths: {}, rooms: {} },
    '3': { title: 'KAPPAmilihan', booths: {}, rooms: {} }
  }
};

// Throws if any id is unknown or data is malformed.
cleanImport(JSON.parse(JSON.stringify(state)));

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'KAPPAmilihan-day1-plan.json');
writeFileSync(out, JSON.stringify(state, null, 2) + '\n');
console.log(`Wrote ${out} with ${Object.keys(day1).length} assigned tables (Day 1).`);
