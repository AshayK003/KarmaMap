// Positive matching check: volunteer location via app RPC -> gig create -> matched_count>=1 -> cleanup.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
function envMap(path) { const m = {}; for (const l of readFileSync(path, 'utf8').split(/\r?\n/)) { const mm = l.match(/^\s*([^#=\s]+)\s*=\s*(.*)$/); if (mm) m[mm[1].trim()] = mm[2].trim(); } return m; }
function loadEnv(path, keys) { return existsSync(path) ? envMap(path) : Object.fromEntries(keys.map((k) => [k, process.env[k] ?? process.env[k.replace(/^VITE_/, '')] ?? ''])); }
const be = loadEnv(resolve(ROOT, 'backend/.env'), ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']), fe = loadEnv(resolve(ROOT, 'frontend/.env'), ['VITE_SUPABASE_ANON_KEY']);
const SB = be.SUPABASE_URL.replace(/\/$/, ''), SVC = be.SUPABASE_SERVICE_ROLE_KEY, ANON = fe.VITE_SUPABASE_ANON_KEY || SVC, API = 'http://127.0.0.1:3001';
let pass = 0, fail = 0;
const check = (n, c, x = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? ' — ' + x : ''}`); c ? pass++ : fail++; };
async function req(method, url, { key, token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers.apikey = key;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(25000) });
  const t = await res.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { status: res.status, json: j, text: t.slice(0, 250) };
}
const stamp = Date.now(), PW = 'E2eVerify!12345';
let ngoId = null, volId = null, gigId = null;
try {
  const ngo = await req('POST', `${SB}/auth/v1/admin/users`, { key: SVC, token: SVC, body: { email: `m-ngo-${stamp}@example.com`, password: PW, email_confirm: true, user_metadata: { name: 'Match NGO', role: 'ngo', skills: [] } } });
  ngoId = ngo.json?.id;
  const vol = await req('POST', `${SB}/auth/v1/admin/users`, { key: SVC, token: SVC, body: { email: `m-vol-${stamp}@example.com`, password: PW, email_confirm: true, user_metadata: { name: 'Match Vol', role: 'volunteer', skills: ['teaching'] } } });
  volId = vol.json?.id;
  const nl = await req('POST', `${SB}/auth/v1/token?grant_type=password`, { key: ANON, body: { email: `m-ngo-${stamp}@example.com`, password: PW } });
  const vl = await req('POST', `${SB}/auth/v1/token?grant_type=password`, { key: ANON, body: { email: `m-vol-${stamp}@example.com`, password: PW } });
  check('test users created + signed in', !!(nl.json?.access_token && vl.json?.access_token));
  // app path for location: RPC update_profile_location(lat,lng) as the volunteer (anon client + user JWT)
  const loc = await req('POST', `${SB}/rest/v1/rpc/update_profile_location`, { key: ANON, token: vl.json.access_token, body: { lat: 26.852, lng: 80.912 } });
  check('volunteer location set via RPC', loc.status === 200 || loc.status === 204, `HTTP ${loc.status} ${loc.text}`);
  const gigRes = await req('POST', `${API}/api/gigs`, { token: nl.json.access_token, body: { title: `Matching Verify Gig ${stamp}`, description: 'Throwaway gig to verify PostGIS volunteer matching, deleted after.', lat: 26.85, lng: 80.91, required_skills: ['teaching'], volunteers_needed: 1, gig_date: new Date(Date.now() + 2 * 3600e3).toISOString() } });
  gigId = gigRes.json?.gig?.id ?? null;
  check('gig created', gigRes.status === 201 && !!gigId, `HTTP ${gigRes.status}`);
  check('PostGIS matching found test volunteer', gigRes.json?.matched_count >= 1, `matched_count=${gigRes.json?.matched_count}`);
  const notif = await req('GET', `${SB}/rest/v1/notifications?user_id=eq.${volId}&select=id,message`, { key: SVC, token: SVC });
  check('in-app match notification inserted', Array.isArray(notif.json) && notif.json.length >= 1, `count=${notif.json?.length} msg=${notif.json?.[0]?.message ?? ''}`);
  const near = await req('POST', `${SB}/rest/v1/rpc/nearby_gigs`, { key: ANON, token: vl.json.access_token, body: { lat: 26.851, lng: 80.911, radius_meters: 5000 } });
  check('nearby_gigs RPC returns the test gig', near.status === 200 && Array.isArray(near.json) && near.json.some(g => g.id === gigId), `HTTP ${near.status} count=${near.json?.length} dist=${near.json?.[0]?.distance_meters}`);
} catch (e) { check('matching flow no exceptions', false, String(e).slice(0, 200)); }
finally {
  console.log('--- cleanup ---');
  try {
    if (gigId) { const d = await req('DELETE', `${SB}/rest/v1/gigs?id=eq.${gigId}`, { key: SVC, token: SVC }); check('cleanup gig', d.status === 204, `HTTP ${d.status}`); }
    if (volId) { const d = await req('DELETE', `${SB}/auth/v1/admin/users/${volId}`, { key: SVC, token: SVC }); check('cleanup volunteer', d.status === 200, `HTTP ${d.status}`); }
    if (ngoId) { const d = await req('DELETE', `${SB}/auth/v1/admin/users/${ngoId}`, { key: SVC, token: SVC }); check('cleanup ngo', d.status === 200, `HTTP ${d.status}`); }
  } catch (e) { check('cleanup ok', false, String(e).slice(0, 200)); }
}
console.log(`\nTOTAL: ${pass} PASS, ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
