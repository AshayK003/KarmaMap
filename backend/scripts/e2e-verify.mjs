// KarmaMap E2E verification against local dev backend (3001) + cloud Supabase.
// Creates throwaway NGO + volunteer, runs gig lifecycle, then deletes EVERYTHING.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
function envMap(path) {
  const m = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const mm = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)$/);
    if (mm) m[mm[1].trim()] = mm[2].trim();
  }
  return m;
}
function loadEnv(path, keys) {
  if (existsSync(path)) return envMap(path);
  return Object.fromEntries(
    keys.map((k) => [k, process.env[k] ?? process.env[k.replace(/^VITE_/, '')] ?? '']),
  );
}
const be = loadEnv(resolve(ROOT, 'backend/.env'), ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);
const fe = loadEnv(resolve(ROOT, 'frontend/.env'), ['VITE_SUPABASE_ANON_KEY']);
const SB = be.SUPABASE_URL.replace(/\/$/, '');
const SVC = be.SUPABASE_SERVICE_ROLE_KEY;
const ANON = fe.VITE_SUPABASE_ANON_KEY || SVC;
const API = 'http://127.0.0.1:3001';

let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  cond ? pass++ : fail++;
  return cond;
}
async function req(method, url, { key, token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers.apikey = key;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method, headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  return { status: res.status, json, text: text.slice(0, 300) };
}

const stamp = Date.now();
const ngoEmail = `e2e-ngo-${stamp}@example.com`;
const volEmail = `e2e-vol-${stamp}@example.com`;
const PW = 'E2eVerify!12345';
let ngoId = null, volId = null, gigId = null, partId = null, baseline = null;

try {
  // 0. baseline stats (to prove cleanup restores state)
  const st0 = await req('POST', `${SB}/rest/v1/rpc/get_public_stats`, { key: ANON, token: ANON, body: {} });
  baseline = st0.json;
  check('baseline public stats', st0.status === 200, JSON.stringify(baseline));

  // 1. create users via Admin API (email_confirm:true) — triggers handle_new_user
  const ngo = await req('POST', `${SB}/auth/v1/admin/users`, {
    key: SVC, token: SVC,
    body: { email: ngoEmail, password: PW, email_confirm: true, user_metadata: { name: 'E2E NGO Org', role: 'ngo', skills: [] } },
  });
  ngoId = ngo.json?.id ?? null;
  check('create NGO user (admin API)', (ngo.status === 200 || ngo.status === 201) && !!ngoId, `HTTP ${ngo.status}`);

  const vol = await req('POST', `${SB}/auth/v1/admin/users`, {
    key: SVC, token: SVC,
    body: { email: volEmail, password: PW, email_confirm: true, user_metadata: { name: 'E2E Volunteer', role: 'volunteer', skills: ['teaching'] } },
  });
  volId = vol.json?.id ?? null;
  check('create volunteer user (admin API)', (vol.status === 200 || vol.status === 201) && !!volId, `HTTP ${vol.status}`);

  // 2. sign in both (real Auth flow)
  const ngoLogin = await req('POST', `${SB}/auth/v1/token?grant_type=password`, { key: ANON, body: { email: ngoEmail, password: PW } });
  const ngoToken = ngoLogin.json?.access_token;
  check('NGO sign-in', !!ngoToken, `HTTP ${ngoLogin.status}`);

  const volLogin = await req('POST', `${SB}/auth/v1/token?grant_type=password`, { key: ANON, body: { email: volEmail, password: PW } });
  const volToken = volLogin.json?.access_token;
  check('volunteer sign-in', !!volToken, `HTTP ${volLogin.status}`);

  // 3. profiles created by trigger with correct roles
  const prof = await req('GET', `${SB}/rest/v1/profiles?id=in.(${ngoId},${volId})&select=id,role,name,karma_points`, { key: SVC, token: SVC });
  check('profiles auto-created by signup trigger', prof.status === 200 && Array.isArray(prof.json) && prof.json.length === 2,
    Array.isArray(prof.json) ? prof.json.map(p => `${p.role}/${p.karma_points}kp`).join(',') : prof.text);

  // 3b. give test volunteer a location so PostGIS matching can find them.
  // Use the app path (update_profile_location RPC as the volunteer): a raw
  // GeoJSON PATCH against the geography column 500s in PostgREST.
  const locRes = await req('POST', `${SB}/rest/v1/rpc/update_profile_location`, { key: ANON, token: volToken, body: { lat: 26.85, lng: 80.91 } });
  check('test volunteer location set via RPC', locRes.status === 200 || locRes.status === 204, `HTTP ${locRes.status}`);

  // 4. NGO creates gig via backend (JWT + role + Zod + insert_gig RPC + matching)
  const gigDate = new Date(Date.now() + 2 * 3600e3).toISOString();
  const gigRes = await req('POST', `${API}/api/gigs`, {
    token: ngoToken,
    body: { title: `E2E Verify Gig ${stamp}`, description: 'Throwaway gig for automated verification, deleted after.', lat: 26.85, lng: 80.91, required_skills: ['teaching'], volunteers_needed: 2, gig_date: gigDate },
  });
  gigId = gigRes.json?.gig?.id ?? gigRes.json?.id ?? null;
  check('NGO creates gig via backend', gigRes.status === 201 && !!gigId,
    `HTTP ${gigRes.status}${gigRes.json && 'matched_count' in gigRes.json ? ' matched_count=' + gigRes.json.matched_count : ''}`);

  // 5. volunteer joins via backend (join_gig RPC, atomic capacity)
  const join = await req('POST', `${API}/api/participations/join/${gigId}`, { token: volToken, body: {} });
  partId = join.json?.participation?.id ?? join.json?.id ?? join.json?.data?.id ?? null;
  check('volunteer joins gig', (join.status === 200 || join.status === 201) && !!partId, `HTTP ${join.status}${partId ? '' : ' keys=' + Object.keys(join.json ?? {}).join(',')}`);

  // 6. duplicate join rejected 409
  const dup = await req('POST', `${API}/api/participations/join/${gigId}`, { token: volToken, body: {} });
  check('duplicate join rejected', dup.status === 409, `HTTP ${dup.status}`);

  // 7. complete BEFORE gig starts -> 409 guidance (lifecycle guard)
  const early = await req('PATCH', `${API}/api/participations/${partId}/complete`, { token: volToken, body: { hours: 2 } });
  check('complete before start rejected 409', early.status === 409, `HTTP ${early.status}`);

  // 8. NGO starts gig (status transition open -> in_progress)
  const tr = await req('PATCH', `${API}/api/gigs/${gigId}/status`, { token: ngoToken, body: { status: 'in_progress' } });
  check('NGO starts gig', tr.status === 200, `HTTP ${tr.status}`);

  // 9. illegal transition in_progress -> open rejected 409
  const ill = await req('PATCH', `${API}/api/gigs/${gigId}/status`, { token: ngoToken, body: { status: 'open' } });
  check('illegal gig transition rejected 409', ill.status === 409, `HTTP ${ill.status}`);

  // 10. volunteer completes 2h -> karma awarded atomically
  const comp = await req('PATCH', `${API}/api/participations/${partId}/complete`, { token: volToken, body: { hours: 2 } });
  check('volunteer completes gig', comp.status === 200, `HTTP ${comp.status} karma_earned=${comp.json?.karma_earned}`);

  // 11. karma landed on profile (REST, service key)
  const after = await req('GET', `${SB}/rest/v1/profiles?id=eq.${volId}&select=karma_points,streak`, { key: SVC, token: SVC });
  const kp = after.json?.[0]?.karma_points;
  check('karma_points = 20 after completion', kp === 20, `karma_points=${kp}`);

  // 12. duplicate complete rejected 409 (no double-pay)
  const dupComp = await req('PATCH', `${API}/api/participations/${partId}/complete`, { token: volToken, body: { hours: 2 } });
  check('duplicate complete rejected 409', dupComp.status === 409, `HTTP ${dupComp.status}`);

  // 13. leave after complete rejected 400
  const leave = await req('PATCH', `${API}/api/participations/${partId}/leave`, { token: volToken, body: {} });
  check('leave after complete rejected 400', leave.status === 400, `HTTP ${leave.status}`);

  // 14. role guards: volunteer cannot create gig (403), ngo cannot join (403)
  const rg1 = await req('POST', `${API}/api/gigs`, { token: volToken, body: { title: 'Role Guard Gig', description: 'should be forbidden for volunteers', lat: 1, lng: 1, gig_date: gigDate } });
  check('volunteer create-gig forbidden 403', rg1.status === 403, `HTTP ${rg1.status}`);
  const rg2 = await req('POST', `${API}/api/participations/join/${gigId}`, { token: ngoToken, body: {} });
  check('NGO join forbidden 403', rg2.status === 403, `HTTP ${rg2.status}`);
} catch (e) {
  check('E2E flow completed without exceptions', false, String(e).slice(0, 200));
} finally {
  // ---- CLEANUP: delete gig, then both test users; verify state restored ----
  console.log('--- cleanup ---');
  try {
    if (gigId) {
      const d = await req('DELETE', `${SB}/rest/v1/gigs?id=eq.${gigId}`, { key: SVC, token: SVC });
      check('cleanup: test gig deleted', d.status === 204 || d.status === 200, `HTTP ${d.status}`);
    }
    if (volId) {
      const d = await req('DELETE', `${SB}/auth/v1/admin/users/${volId}`, { key: SVC, token: SVC });
      check('cleanup: test volunteer deleted', d.status === 200, `HTTP ${d.status}`);
    }
    if (ngoId) {
      const d = await req('DELETE', `${SB}/auth/v1/admin/users/${ngoId}`, { key: SVC, token: SVC });
      check('cleanup: test NGO deleted', d.status === 200, `HTTP ${d.status}`);
    }
    if (volId && ngoId) {
      const left = await req('GET', `${SB}/rest/v1/profiles?id=in.(${ngoId},${volId})&select=id`, { key: SVC, token: SVC });
      check('cleanup: no test profiles remain', Array.isArray(left.json) && left.json.length === 0, `remaining=${left.json?.length}`);
    }
    if (baseline) {
      // Poll briefly: stats are global state — another concurrent run (or a
      // local invocation) may still have its throwaway NGO/gig alive at this
      // instant. CI serializes runs via job concurrency; this covers the rest.
      let st1 = null;
      let same = false;
      for (let attempt = 0; attempt < 10 && !same; attempt++) {
        st1 = await req('POST', `${SB}/rest/v1/rpc/get_public_stats`, { key: ANON, token: ANON, body: {} });
        same = JSON.stringify(st1.json) === JSON.stringify(baseline);
        if (!same) await new Promise((r) => setTimeout(r, 2000));
      }
      check('cleanup: public stats back to baseline', same, `before=${JSON.stringify(baseline)} after=${JSON.stringify(st1.json)}`);
    }
  } catch (e) {
    check('cleanup completed', false, String(e).slice(0, 200));
  }
}
console.log(`\nTOTAL: ${pass} PASS, ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
