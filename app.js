// The Olympic Club by PT-Palm — แอปติดตามอาหารและการเทรน (ลูกค้า / เทรนเนอร์ / เจ้าของระบบ)
import { firebaseConfig, OWNER_EMAIL, LOGIN_DOMAIN, RECAPTCHA_SITE_KEY } from './firebase-config.js?v=20260929b';
import { FOODS, FOOD, MEALS, TH_M, BUFFETS, QUICK, NOODLE, MOOPING, KTOD, MIX_GROUPS, MIX_SUM, MIX_ATE, CLEAN_MENUS, CLEAN_GROUPS, BAG, NAMPRIK, NP_SETS, quickCalc, noodleCalc, mpCalc, ktCalc, mixCalc, bagCalc, npCalc, frac, normTh } from './foods.js?v=20261127b';
import { CAFE, cafeCalc, bakeryCalc, cafeTemps } from './cafe.js?v=20261126a';

const FBV = 'https://www.gstatic.com/firebasejs/11.10.0/';
const VER = '20261224a';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = x => Math.round(Number(x) || 0).toLocaleString('en-US');
const r1 = x => Math.round((Number(x) || 0) * 10) / 10;
const num = x => { const v = parseFloat(String(x ?? '').replace(/,/g, '')); return Number.isFinite(v) ? v : null; };
/* น้ำหนักท่าเล่น: เก็บ kg เสมอ (ใช้คิดสถิติ/Volume) + lb + หน่วยที่โค้ชใส่ (m.u) */
const LB = 0.45359237;
const r2 = x => Math.round((Number(x) || 0) * 100) / 100;
// ช่องน้ำหนักต่อเซ็ตรับข้อความได้ เช่น 10/12 · 12.5 · 20-22 · 10+10 — คำนวณ (สถิติ/วอลุ่ม/kg) ใช้ตัวเลขที่หนักที่สุดในช่อง แต่เก็บข้อความตามที่พิมพ์ไว้แสดง
const W_RE = /\d+(?:\.\d+)?/g;
const wNums = w => (String(w ?? '').match(W_RE) || []).map(Number).filter(Number.isFinite);
const wMax = w => { const a = wNums(w); return a.length ? Math.max(...a) : null; };
const wPlain = w => /^\s*\d+(?:\.\d+)?\s*$/.test(String(w ?? ''));
const wConv = (w, toLb) => String(w ?? '').trim().replace(W_RE, n => r1(toLb ? n / LB : n * LB));
const convTxt = (u, w) => { if (!wNums(w).length) return '&nbsp;'; const ou = u === 'lb' ? 'kg' : 'lb'; return wPlain(w) ? `≈ ${r1(u === 'lb' ? num(w) * LB : num(w) / LB)} ${ou}` : `≈ ${esc(wConv(w, u !== 'lb'))} ${ou}`; };
const setKg = (u, w) => u === 'lb' ? (wMax(w) || 0) * LB : (wMax(w) || 0);
const wBoth = (x, u) => { if (x.t) { const ou = u === 'lb' ? 'kg' : 'lb'; return [`${esc(x.t)} ${u === 'lb' ? 'lb' : 'kg'}`, `${esc(wConv(x.t, u !== 'lb'))} ${ou}`]; } const kg = +x.kg || 0; const lb = x.lb != null ? +x.lb : kg / LB; return u === 'lb' ? [`${r1(lb)} lb`, `${r1(kg)} kg`] : [`${r1(kg)} kg`, `${r1(lb)} lb`]; };
const convHint = (el, m) => { const c = document.querySelector(`[data-conv="${el.dataset.mi}-${el.dataset.si}"]`); if (c) c.innerHTML = convTxt(m.u, el.value); };
const wText = (kg, u) => u === 'lb' ? `${r1(kg / LB)} lb (${r1(kg)} kg)` : `${r1(kg)} kg (${r1(kg / LB)} lb)`;
const TH_D = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const TH_DL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

/* ============ วันที่ (เวลาไทย) ============ */
const todayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
const nowHM = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' });
function addDays(ds, n) { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const dowOf = ds => new Date(ds + 'T12:00:00Z').getUTCDay();
function thDate(ds, full) { const d = new Date(ds + 'T12:00:00Z'); return (full ? TH_DL : TH_D)[d.getUTCDay()] + (full ? ' ' : '. ') + d.getUTCDate() + ' ' + TH_M[d.getUTCMonth()]; }
const weekStart = ds => addDays(ds, -((dowOf(ds) + 6) % 7));
const TH_MF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
// ชื่อเดือนของสัปดาห์ (พ.ศ.): "ธันวาคม 2569" หรือคร่อมเดือน "ธ.ค. 2569 – ม.ค. 2570"
function weekMonth(ws) {
  const we = addDays(ws, 6), m1 = +ws.slice(5, 7) - 1, m2 = +we.slice(5, 7) - 1, y1 = +ws.slice(0, 4) + 543, y2 = +we.slice(0, 4) + 543;
  if (m1 === m2) return `${TH_MF[m1]} ${y1}`;
  return y1 === y2 ? `${TH_M[m1]} – ${TH_M[m2]} ${y2}` : `${TH_M[m1]} ${y1} – ${TH_M[m2]} ${y2}`;
}
// แถบหัวสัปดาห์: ‹ เดือน › (+ ปุ่มกลับสัปดาห์นี้)
function weekHead(title, ds, act, todayAct) {
  const ws = weekStart(ds), cur = ws === weekStart(todayStr());
  return `<div class="between"><h1>${title}</h1>${cur && ds === todayStr() ? '' : `<button class="chip" data-act="${todayAct}" data-v="${todayStr()}">กลับไปวันนี้</button>`}</div>
    <div class="wkhead"><button class="iconbtn" data-act="${act}" data-d="-7" aria-label="สัปดาห์ก่อน">‹</button><b class="wkm" aria-live="polite">${weekMonth(ws)}</b><button class="iconbtn" data-act="${act}" data-d="7" aria-label="สัปดาห์ถัดไป">›</button></div>`;
}
// ป้ายเดือนเล็กบนวันที่ 1 ของเดือน (ให้รู้ว่าข้ามเดือนตรงไหน)
const dayMon = d => d.slice(8) === '01' ? ` <i class="dm">${TH_M[+d.slice(5, 7) - 1]}</i>` : '';

/* ============ ค่าคงที่ ============ */
const ACT = {
  swim: ['ว่ายน้ำ', 7], pt: ['เทรนกับ PT', 5], coach: ['เทรนกับโค้ช', 5], class: ['เข้าคลาส', 7], walk: ['เดิน / วิ่ง', 5],
  bike: ['ปั่นจักรยาน', 6], yoga: ['โยคะ / พิลาทิส', 3], weights: ['เวทเทรนนิ่งเอง', 5], other: ['อื่นๆ', 5]
};
// รายงานหลังออกกำลังกาย (ลูกค้าเล่าให้โค้ช): เก็บในเอกสารกิจกรรม feel/memo/pain/painTxt/feelTxt · โค้ชตอบ coachReply
const FEEL = [[5, '💪', 'ดีมาก'], [4, '🙂', 'ดี'], [3, '😐', 'พอไหว'], [2, '😮‍💨', 'เหนื่อยมาก'], [1, '😣', 'ไม่ไหว']];
const feelOf = v => FEEL.find(f => f[0] === +v);
const PAIN_AREAS = ['คอ', 'ไหล่', 'สะบัก / หลังบน', 'ศอก', 'ข้อมือ / มือ', 'อก', 'หลังล่าง / เอว', 'สะโพก', 'ก้น', 'ต้นขาหน้า', 'ต้นขาหลัง', 'เข่า', 'น่อง', 'ข้อเท้า / เท้า'];
const PAIN_SIDE = [['L', 'ซ้าย'], ['R', 'ขวา'], ['B', 'ทั้งสองข้าง']];
const PAIN_WHEN = [['during', 'ระหว่างเล่น'], ['after', 'หลังเล่น'], ['next', 'วันถัดมา']];
const PAIN_KIND = ['ปวดตึง', 'ปวดแปลบ', 'ปวดตื้อ', 'บวม', 'ชา / เสียว', 'ตะคริว', 'ขยับไม่สุด', 'มีเสียงในข้อ'];
const painLvTxt = lv => lv >= 7 ? 'มาก' : lv >= 4 ? 'ปานกลาง' : 'เล็กน้อย';
function painText(pn) {
  if (!pn) return '';
  const areas = [...(pn.areas || []), ...(pn.other ? [pn.other] : [])].join(', ') || 'ไม่ระบุตำแหน่ง';
  const side = PAIN_SIDE.find(x => x[0] === pn.side)?.[1]; const when = PAIN_WHEN.find(x => x[0] === pn.when)?.[1];
  return [areas + (side ? ` (${side})` : ''), pn.lv ? `${pn.lv}/10 ${painLvTxt(pn.lv)}` : '', when || '', (pn.kinds || []).join(', ')].filter(Boolean).join(' · ');
}
// ประเภทการเทรน: 1 วันเลือกได้หลายอย่าง (เช่น Push + Pull + Legs) เก็บเป็น types[] และ type = 'Push + Pull + Legs' (ข้อความเดิมยังใช้ได้ทุกที่)
const SESSION_TYPES = ['Full body', 'Push', 'Pull', 'Legs', 'Shoulders', 'Arms', 'Core', 'คาร์ดิโอ'];
const TYPE_TH = { 'Full body': 'ทั้งตัว', Push: 'ดัน · อก', Pull: 'ดึง · หลัง', Legs: 'ขา · ก้น', Shoulders: 'ไหล่', Arms: 'แขน', Core: 'แกนกลาง', 'คาร์ดิโอ': '' };
const typeList = x => { const a = Array.isArray(x?.types) && x.types.length ? x.types : String(x?.type || '').split(/\s*\+\s*/); return [...new Set(a.map(t => String(t).trim()).filter(Boolean))]; };
const typeText = a => (a && a.length ? a : ['Full body']).join(' + ');
const typeChip = (t, on, act) => `<button type="button" class="chip" data-act="${act}" data-v="${esc(t)}" aria-pressed="${on}">${on ? '✓ ' : ''}${esc(t)}${TYPE_TH[t] ? ` <span class="xs" style="opacity:.7">${TYPE_TH[t]}</span>` : ''}</button>`;
// คลังท่ามาตรฐานแยกหมวด (ท่าเดิมทุกท่ายังอยู่)
const MOVE_GROUPS = {
  Push: ['Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Chest Press', 'Pec Deck Fly', 'Cable Fly', 'Push-up', 'Chest Dip'],
  Pull: ['Lat Pulldown', 'Seated Cable Row', 'One-arm Dumbbell Row', 'Barbell Row', 'Assisted Pull-up', 'Pull-up', 'Straight-arm Pulldown', 'Deadlift', 'Back Extension'],
  Legs: ['Squat', 'Goblet Squat', 'Leg Press', 'Romanian Deadlift', 'Hip Thrust', 'Lunge', 'Bulgarian Split Squat', 'Step-up', 'Leg Curl', 'Leg Extension', 'Hip Abduction', 'Hip Adduction', 'Glute Kickback', 'Calf Raise'],
  Shoulders: ['Shoulder Press', 'Arnold Press', 'Lateral Raise', 'Front Raise', 'Face Pull', 'Rear Delt Fly', 'Upright Row'],
  Arms: ['Dumbbell Curl', 'Hammer Curl', 'Barbell Curl', 'Cable Curl', 'Triceps Pushdown', 'Overhead Triceps Extension', 'Skull Crusher', 'Bench Dip'],
  Core: ['Plank', 'Side Plank', 'Dead Bug', 'Bird Dog', 'Crunch', 'Cable Crunch', 'Russian Twist', 'Hanging Knee Raise', 'Pallof Press']
};
const MOVE_GROUP_KEYS = Object.keys(MOVE_GROUPS);
const MOVES = [...new Set(Object.values(MOVE_GROUPS).flat())];
const MOVE_GROUP = Object.fromEntries(Object.entries(MOVE_GROUPS).flatMap(([g, a]) => a.map(m => [m, g])));
const P = {
  plate: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0 M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0',
  dumb: 'M3 10v4 M6.5 7v10 M17.5 7v10 M21 10v4 M6.5 12h11',
  chart: 'M4 20V11 M10 20V5 M16 20v-7 M21 20H3',
  cal: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  users: 'M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M2 21v-1a7 7 0 0 1 14 0v1 M16 3.5a4 4 0 0 1 0 7.5 M22 21v-1a6 6 0 0 0-4-5.6',
  chat: 'M4 5h16v11H9l-5 4z',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  person: 'M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M5 21a7 7 0 0 1 14 0',
  sliders: 'M4 7h10 M18 7h2 M16 5v4 M4 17h4 M12 17h8 M10 15v4',
  cam: 'M4 7h3l2-3h6l2 3h3v13H4z M12 17a4 4 0 1 0 0-8a4 4 0 1 0 0 8',
  video: 'M3 6h12v12H3z M15 10l6-3.5v11L15 14',
  clip: 'M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13',
  spark: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z'
};
// แก๊งสัตว์ออกกำลังกาย (ธีมการ์ตูน)
const ANI = { swim: ['penguin', 'swim'], walk: ['rabbit', 'run'], bike: ['rabbit', 'run'], yoga: ['rabbit', 'run'], class: ['cat', 'lift'], pt: ['cat', 'lift'], coach: ['cat', 'lift'], weights: ['cat', 'lift'], other: ['bear', 'coach'] };
const ani = (n, s = 46) => `<img src="img/${n}.svg?v=1" width="${s}" height="${s}" alt="" aria-hidden="true">`;
const actAv = a => { const x = ANI[a.type] || (a.source === 'coach' ? ANI.coach : ANI.other); return `<span class="av ${x[1]}">${ani(x[0])}</span>`; };
const svg = (k, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const TABS = {
  member: [['today', 'วันนี้', 'plate'], ['exercise', 'ออกกำลัง', 'dumb'], ['body', 'ร่างกาย', 'chart'], ['coach', 'โค้ช', 'cal'], ['more', 'เพิ่มเติม', 'more']],
  trainer: [['clients', 'ลูกค้า', 'users'], ['schedule', 'ตารางงาน', 'cal'], ['log', 'บันทึกเทรน', 'dumb'], ['summary', 'สรุปวันนี้', 'chat'], ['more', 'เพิ่มเติม', 'more']],
  owner: [['overview', 'ภาพรวม', 'grid'], ['clients', 'ลูกค้า', 'users'], ['trainers', 'เทรนเนอร์', 'person'], ['system', 'ระบบ', 'sliders'], ['more', 'เพิ่มเติม', 'more']]
};
const CONSENT_TEXT = [
  'แอปนี้เก็บข้อมูลอาหาร การออกกำลังกาย น้ำหนัก และผลวัดร่างกายของคุณ เพื่อใช้ติดตามผลกับโค้ช',
  'ผู้ที่เห็นข้อมูลของคุณ: ตัวคุณเอง โค้ชที่ดูแลคุณ และเจ้าของระบบ (ผู้ดูแลแอป) ลูกค้าคนอื่นมองไม่เห็นข้อมูลของคุณ',
  'รูปที่แนบเป็นหลักฐานจะเก็บไว้กับรายการนั้น ถ้ากดให้ AI อ่านรูป รูปจะถูกส่งให้ AI ของ Google อ่านตัวเลขเท่านั้น',
  'ขอลบข้อมูลหรือเลิกใช้งานได้ตลอดเวลา โดยแจ้งโค้ชหรือเจ้าของระบบ'
];

/* ============ สถานะ ============ */
let fb = null, app = null, auth = null, db = null, auth2 = null;
const S = { me: null, config: {}, view: null, cache: new Map(), photoCache: new Map(), vidMeta: new Map(), vidUrl: new Map() };
const ui = { pgA: null, pgB: null, pgK: 'waist', tab: null, date: todayStr(), exDate: todayStr(), schedDate: todayStr(), log: null, wkSel: 0, wkMove: null, filter: 'all', sumDate: todayStr() };
let sheet = null; // ข้อมูลของหน้าต่างที่เปิดอยู่

/* ============ UI พื้นฐาน ============ */
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), ms); }
function setMain(html) { $('#main').innerHTML = html; }
const digAm = () => (S.config?.digestTime || '21:00') < '12:00';
const digWhen = () => digAm() ? `ทุกเช้า ${S.config.digestTime} (สรุปของเมื่อวาน)` : `ทุกวันเวลา ${S.config?.digestTime || '21:00'}`;
function isStaff() { return S.me && (S.me.role === 'owner' || S.me.role === 'trainer'); }
// หัวหน้าเทรนเนอร์ = เทรนเนอร์ที่เจ้าของระบบให้สิทธิ์สร้าง/พักงาน/ลบเทรนเนอร์ และย้ายลูกค้าระหว่างเทรนเนอร์
function isHead() { return S.me?.role === 'trainer' && S.me.person?.canManageTrainers === true; }
function canManageTeam() { return S.me?.role === 'owner' || isHead(); }
// เทรนเนอร์คนนี้ถูกจัดการโดยผู้ใช้ปัจจุบันได้ไหม (หัวหน้าจัดการตัวเองหรือหัวหน้าคนอื่นไม่ได้)
function canManageTrainer(t) { if (S.me?.role === 'owner') return true; return isHead() && t.role === 'trainer' && !t.canManageTrainers && t.id !== S.me.pid; }
function viewingClient() { return isStaff() && !!S.view; }
function roleTabs() {
  if (S.me.role === 'member' || viewingClient()) return TABS.member;
  if (isHead()) return [...TABS.trainer.slice(0, 4), ['team', 'ทีม', 'person'], TABS.trainer[4]];
  return TABS[S.me.role];
}
function renderTabs() {
  const bar = $('#tabbar'); const tabs = roleTabs();
  bar.hidden = false;
  bar.innerHTML = `<div class="in">${tabs.map(([k, l, ic]) => `<button class="tab" data-act="tab" data-v="${k}" ${ui.tab === k || (k === 'body' && (ui.tab === 'progress' || ui.tab === 'plan')) ? 'aria-current="page"' : ''}>${svg(ic, 24)}<span>${l}</span></button>`).join('')}</div>`;
  const v = $('#viewing');
  if (viewingClient()) { v.hidden = false; v.innerHTML = `<span>กำลังดูข้อมูลของ <b>${esc(S.cache.get('p:' + S.view)?.name || '')}</b></span><button class="btn sm ghost" style="color:#fff;border-color:#C9D3DF;background:transparent" data-act="exitClient">‹ กลับ</button>`; }
  else v.hidden = true;
}
function openSheet(title, body, ctx = {}) {
  sheet = { ...ctx, title };
  $('#sheetRoot').innerHTML = `<div class="sheet-bg" data-act="sheetBg"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="head"><h2>${esc(title)}</h2><button class="iconbtn" data-act="closeSheet" aria-label="ปิด" style="font-size:24px">×</button></div><div id="sheetBody" style="display:flex;flex-direction:column;gap:12px">${body}</div></div></div>`;
}
function refreshSheet(body) { const b = $('#sheetBody'); if (b) b.innerHTML = body; }
function closeSheet() { if (vidJob) vidJob.cancel = true; if (sheet?.kind === 'vid' && sheet.url) URL.revokeObjectURL(sheet.url); sheet = null; $('#sheetRoot').innerHTML = ''; }

/* ============ Firebase ============ */
async function boot() {
  try {
    const [appM, authM, fsM] = await Promise.all([import(FBV + 'firebase-app.js'), import(FBV + 'firebase-auth.js'), import(FBV + 'firebase-firestore.js')]);
    fb = { ...appM, ...authM, ...fsM };
    app = fb.initializeApp(firebaseConfig);
    auth = fb.getAuth(app);
    try { db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) }); } catch (e) { db = fb.getFirestore(app); }
    try { await fb.getRedirectResult(auth); } catch (e) { /* ไม่มี redirect ค้าง */ }
    fb.onAuthStateChanged(auth, u => handleUser(u).catch(err => { console.error(err); setMain(`<section class="card"><h2>เปิดข้อมูลไม่สำเร็จ</h2><p class="small muted">${esc(err.message)}</p><button class="btn" data-act="logout">ออกจากระบบ</button></section>`); }));
  } catch (e) { console.error(e); setMain('<section class="card"><h2>โหลดไม่สำเร็จ</h2><p class="small">ตรวจสอบอินเทอร์เน็ตแล้วรีเฟรชหน้านี้</p></section>'); }
}
const D = (...p) => fb.doc(db, ...p);
const C = (...p) => fb.collection(db, ...p);
async function get(ref) { const s = await fb.getDoc(ref); return s.exists() ? { id: s.id, ...s.data() } : null; }
async function list(q) { const s = await fb.getDocs(q); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
function secondaryAuth() {
  if (!auth2) { const a2 = fb.initializeApp(firebaseConfig, 'creator'); auth2 = fb.initializeAuth(a2, { persistence: fb.inMemoryPersistence }); }
  return auth2;
}

/* ============ เข้าสู่ระบบ ============ */
function renderLogin(msg = '') {
  $('#tabbar').hidden = true; $('#viewing').hidden = true;
  setMain(`<section class="card login">
    <div class="gang">${ani('cat', 64)}${ani('penguin', 64)}${ani('rabbit', 64)}${ani('bear', 64)}</div>
    <h1>เข้าสู่ระบบ</h1>
    <p class="small muted">ใช้ชื่อผู้ใช้และรหัสผ่านที่โค้ชหรือเจ้าของระบบให้ไว้</p>
    ${msg ? `<div class="warn">${esc(msg)}</div>` : ''}
    <label class="f">ชื่อผู้ใช้<input class="in" id="lgUser" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
    <label class="f">รหัสผ่าน<input class="in" id="lgPass" type="password" autocomplete="current-password"></label>
    <button class="btn pri block" data-act="login">เข้าสู่ระบบ</button>
    <div class="hr"></div>
    <button class="btn ghost" data-act="ownerLogin">เจ้าของระบบ: เข้าด้วย Google</button>
    <a class="small center" href="manual.html">คู่มือการใช้งาน</a>
  </section>`);
}
async function doLogin() {
  const u = ($('#lgUser').value || '').trim().toLowerCase(); const pw = $('#lgPass').value || '';
  if (!u || !pw) return toast('กรอกชื่อผู้ใช้และรหัสผ่าน');
  try {
    const lg = await get(D('logins', u));
    if (!lg) return renderLogin('ไม่พบชื่อผู้ใช้นี้ ตรวจตัวสะกดอีกครั้ง');
    await fb.signInWithEmailAndPassword(auth, lg.email, pw);
  } catch (e) {
    const c = e.code || '';
    renderLogin(c.includes('invalid-credential') || c.includes('wrong-password') ? 'รหัสผ่านไม่ถูกต้อง' : c.includes('too-many') ? 'ลองผิดหลายครั้ง รอสักครู่แล้วลองใหม่' : 'เข้าสู่ระบบไม่สำเร็จ (' + c + ')');
  }
}
async function ownerLogin() {
  const pr = new fb.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
  try { await fb.signInWithPopup(auth, pr); }
  catch (e) { if (String(e.code).includes('popup')) await fb.signInWithRedirect(auth, pr); else toast('เข้าด้วย Google ไม่สำเร็จ (' + e.code + ')'); }
}
async function handleUser(u) {
  S.cache.clear(); S.view = null; ui.log = null; S.moveLib = null; closeSheet();
  if (!u) { S.me = null; return renderLogin(); }
  if ((u.email || '').toLowerCase() === OWNER_EMAIL && u.emailVerified) {
    S.me = { role: 'owner', name: 'เจ้าของระบบ', pid: null, uid: u.uid };
    S.config = (await get(D('config', 'app'))) || {};
    if (!S.config.createdAt) { S.config = { name: 'The Olympic Club by PT-Palm', aiOn: true, aiModel: 'gemini-3.5-flash', digestTime: '21:00', workoutDelayMin: 60, createdAt: fb.serverTimestamp() }; await fb.setDoc(D('config', 'app'), S.config, { merge: true }); }
  } else {
    const acc = await get(D('accounts', u.uid));
    if (!acc) { S.me = null; return renderLogin('บัญชีนี้ยังไม่ได้รับสิทธิ์ใช้งาน ติดต่อโค้ชหรือเจ้าของระบบ'); }
    const person = await get(D('people', acc.pid));
    if (!person || person.active !== true) { await fb.signOut(auth); return renderLogin('บัญชีนี้ถูกปิดการใช้งาน ติดต่อโค้ชหรือเจ้าของระบบ'); }
    S.me = { role: acc.role, pid: acc.pid, name: person.name, uid: u.uid, person };
    S.cache.set('p:' + acc.pid, person);
    S.config = (await get(D('config', 'app'))) || {};
    if (acc.role === 'member' && !person.consentAt) return renderConsent();
  }
  startApp();
}
function renderConsent() {
  $('#tabbar').hidden = true;
  setMain(`<section class="card"><h1>ก่อนเริ่มใช้งาน</h1>
    ${CONSENT_TEXT.map(t => `<p class="small" style="margin:0">• ${esc(t)}</p>`).join('')}
    <button class="btn gold block" data-act="consent">ยินยอมและเริ่มใช้งาน</button>
    <button class="btn ghost" data-act="logout">ไม่ยินยอม / ออกจากระบบ</button></section>`);
}
/* ============ LINE (ผ่าน Apps Script relay ยืนยันตัวตนด้วย Firebase ID token) ============ */
const line = { info: null, busy: false };
// ใครได้รับอะไร: config/app.alerts[k] = { on, types } · k = 'owner' หรือ pid · ถ้ายังไม่ตั้ง ใช้ค่าเริ่มต้นตามบทบาท (ตรงกับ ocWants_ ใน Apps Script)
const ALERT_TYPES = [['digest', 'สรุปรายวัน'], ['workout', 'ผลการเทรน'], ['pain', 'ลูกค้าแจ้งอาการเจ็บ']];
const ALERT_LABEL = Object.fromEntries(ALERT_TYPES);
const ALERT_HINT = {
  owner: 'สรุปรายวัน = ลูกค้าทุกคน · แจ้งอาการเจ็บ = ทุกคน ส่งทันที · ผลการเทรนไม่ส่งสำเนามาที่เจ้าของ (ดูในแอปได้)',
  trainer: 'สรุปรายวัน = ลูกค้าของตัวเอง · แจ้งอาการเจ็บ = ส่งทันทีเมื่อลูกค้าของตัวเองแจ้ง (เปิดไว้เป็นค่าเริ่มต้น) · ผลการเทรนไม่ส่งกลับมาที่โค้ช',
  member: 'สรุปรายวัน = ของตัวเองคนเดียว · ผลการเทรน = เฉพาะผลของตัวเอง หลังโค้ชบันทึก'
};
// ผลการเทรนส่งถึงลูกค้าเจ้าของผลคนเดียว: เทรนเนอร์/เจ้าของเลือกได้แค่สรุปรายวัน
// อาการเจ็บส่งถึงโค้ช/เจ้าของเท่านั้น
const alertTypesFor = role => ALERT_TYPES.filter(([t]) => role === 'member' ? t !== 'pain' : t !== 'workout');
function alertOf(k, role) {
  const a = (S.config.alerts || {})[k];
  if (a) { // ตั้งไว้ก่อนมีหัวข้ออาการเจ็บ (ไม่มี painSet) → โค้ชได้รับอาการเจ็บเป็นค่าเริ่มต้น
    const types = (Array.isArray(a.types) ? a.types : []).filter(t => role === 'member' ? t !== 'pain' : t !== 'workout');
    if (role === 'trainer' && !a.painSet && !types.includes('pain')) types.push('pain');
    return { on: a.on !== false, types };
  }
  if (role === 'owner') return { on: !!S.config.digestToOwner, types: S.config.digestToOwner ? ['digest'] : [] };
  return { on: true, types: role === 'trainer' ? ['digest', 'pain'] : ['workout'] };
}
async function saveAlert(k, a) {
  a = { ...a, painSet: true };
  const alerts = { ...(S.config.alerts || {}), [k]: a };
  await fb.setDoc(D('config', 'app'), { alerts: { [k]: a } }, { merge: true }); S.config.alerts = alerts;
}
function lineOn() { return !!(S.config.lineUrl && S.config.lineOn !== false); }
async function relay(oc, extra = {}) {
  if (!S.config.lineUrl) throw new Error('เจ้าของระบบยังไม่ได้ตั้งค่า LINE');
  const idToken = await auth.currentUser.getIdToken();
  const r = await fetch(S.config.lineUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ oc, idToken, ...extra }) });
  return r.json();
}
async function lineInfo(force) {
  if (!S.config.lineUrl) return null;
  if (line.info && !force) return line.info;
  try { line.info = await relay('info'); } catch (e) { line.info = { ok: false, error: 'เชื่อมต่อระบบ LINE ไม่ได้' }; }
  return line.info;
}
async function lineLink() {
  toast('กำลังเปิด LINE…', 6000);
  const r = await relay('start', { back: location.origin + location.pathname });
  if (!r.ok) return toast(r.error || 'เปิด LINE ไม่สำเร็จ');
  location.href = r.url;
}
function lineCardHtml() {
  if (!S.config.lineUrl) return '';
  const i = line.info; const L = i?.link;
  const myA = alertOf(S.me.role === 'owner' ? 'owner' : S.me.pid, S.me.role);
  const what = myA.on && myA.types.length ? myA.types.map(t => t === 'digest' ? `สรุปรายวัน (${esc(S.config.digestTime || '21:00')})` : ALERT_LABEL[t]).join(' และ ') : 'ยังไม่มีหัวข้อที่เปิดรับ (เจ้าของระบบเป็นคนเลือก)';
  return `<section class="card"><div class="between"><b>LINE ของฉัน</b>${!i ? '<span class="tag grey">กำลังตรวจ…</span>' : L ? `<span class="tag blue">เชื่อมแล้ว · ${esc(L.name || '')}</span>` : '<span class="tag alert">ยังไม่เชื่อม</span>'}</div>
    <div class="pill-note">บัญชีในแอปที่จะผูก: <b>${esc(S.me.name)}</b> · ${S.me.role === 'owner' ? 'เจ้าของระบบ' : S.me.role === 'trainer' ? 'เทรนเนอร์' : 'ลูกค้า'}${S.me.person?.username ? ' (@' + esc(S.me.person.username) + ')' : ''}</div>
    <span class="small muted">เชื่อมครั้งเดียว แล้วจะได้รับ ${what} เป็นแชต 1:1 จาก LINE OA</span>
    ${S.me.role === 'member' ? '<span class="xs muted">กดเชื่อมจากมือถือที่เปิด LINE ของตัวเองเท่านั้น (1 LINE ต่อลูกค้า 1 คน) ระบบจะส่งเฉพาะผลเทรนของคุณ</span>' : ''}
    ${i && !i.ok ? `<div class="warn">${esc(i.error || 'เชื่อมต่อไม่ได้')}</div>` : ''}
    ${L && L.friend === false ? '<div class="warn">ยังไม่ได้เพิ่มเพื่อน LINE OA ต้องเพิ่มเพื่อนก่อนถึงจะได้รับข้อความ กด “เชื่อมใหม่” แล้วเลือกเพิ่มเพื่อน</div>' : ''}
    <div class="row"><button class="btn ${L ? '' : 'gold'}" data-act="lineLink">${L ? 'เชื่อมใหม่' : 'เชื่อม LINE'}</button>
    ${L ? `<button class="btn" data-act="lineTest">ส่งทดสอบถึงฉัน</button>${isStaff() ? '<button class="btn" data-act="lineDigestTest">ส่งสรุปวันนี้ถึงฉัน</button>' : ''}<button class="btn ghost danger" data-act="lineUnlink">ยกเลิกการเชื่อม</button>` : ''}</div></section>`;
}
async function refreshLineCard() { await lineInfo(true); if (['more', 'system'].includes(ui.tab) && !viewingClient()) render(); }
function startApp() {
  const qp = new URLSearchParams(location.search);
  if (qp.has('u')) { qp.delete('u'); history.replaceState(null, '', location.pathname + (qp.toString() ? '?' + qp : '') + location.hash); }
  if (qp.has('line')) { const v = qp.get('line'); history.replaceState(null, '', location.pathname); setTimeout(() => toast(v === 'linked' ? 'เชื่อม LINE แล้ว ✅' : v === 'cancel' ? 'ยกเลิกการเชื่อม LINE' : 'เชื่อม LINE ไม่สำเร็จ ลองใหม่อีกครั้ง', 3500), 300); line.info = null; }
  if (S.me.role === 'member') { S.view = S.me.pid; ui.tab = 'today'; }
  else ui.tab = TABS[S.me.role][0][0];
  render();
}
async function logout() { await fb.signOut(auth); }

/* ============ เปลี่ยนรหัสผ่านของตัวเอง ============ */
// ใช้ได้กับบัญชีชื่อผู้ใช้ + รหัสผ่าน (ลูกค้าและเทรนเนอร์) · เจ้าของเข้าด้วย Google จึงไม่มีรหัสในแอป
function hasPwLogin() { return !!auth?.currentUser?.providerData?.some(x => x.providerId === 'password'); }
function pwCardHtml() {
  if (!hasPwLogin() || viewingClient()) return '';
  return `<section class="card"><div class="between"><b>รหัสผ่านของฉัน</b><button class="btn sm" data-act="changePw">เปลี่ยนรหัสผ่าน</button></div>
    <span class="small muted">ตั้งรหัสใหม่ที่จำได้เอง ไม่ต้องรอโค้ช · ใช้กับชื่อผู้ใช้ @${esc(S.me.person?.username || '')}</span></section>`;
}
function pwSheetBody(msg = '') {
  const t = sheet?.show ? 'text' : 'password';
  return `${msg ? `<div class="warn">${esc(msg)}</div>` : ''}
    <label class="f">รหัสผ่านปัจจุบัน<input class="in" id="cpOld" type="${t}" autocomplete="current-password"></label>
    <label class="f">รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)<input class="in" id="cpNew" type="${t}" autocomplete="new-password"></label>
    <label class="f">พิมพ์รหัสผ่านใหม่อีกครั้ง<input class="in" id="cpNew2" type="${t}" autocomplete="new-password"></label>
    <button class="btn sm ghost" data-act="pwShow" style="align-self:flex-start">${sheet?.show ? 'ซ่อนรหัส' : 'แสดงรหัส'}</button>
    <button class="btn gold block" data-act="savePw">บันทึกรหัสผ่านใหม่</button>
    <span class="xs muted">ลืมรหัสปัจจุบัน? แจ้งโค้ช (หรือหัวหน้าเทรนเนอร์/เจ้าของระบบ) ให้กด “ตั้งรหัสผ่านใหม่” ให้</span>`;
}
function openChangePw() { openSheet('เปลี่ยนรหัสผ่าน', '', { kind: 'pw', show: false }); refreshSheet(pwSheetBody()); setTimeout(() => $('#cpOld')?.focus(), 50); }
function pwVals() { return { o: $('#cpOld')?.value || '', n: $('#cpNew')?.value || '', n2: $('#cpNew2')?.value || '' }; }
function pwRedraw(msg) { const v = pwVals(); refreshSheet(pwSheetBody(msg)); $('#cpOld').value = v.o; $('#cpNew').value = v.n; $('#cpNew2').value = v.n2; }
async function savePw() {
  if (!sheet || sheet.kind !== 'pw' || sheet.busy) return;
  const { o, n, n2 } = pwVals(); const u = auth.currentUser;
  const uname = (S.me.person?.username || '').toLowerCase();
  const err = !o ? 'กรอกรหัสผ่านปัจจุบัน'
    : n.length < 6 ? 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัว'
    : /\s/.test(n) ? 'รหัสผ่านใหม่ห้ามมีช่องว่าง'
    : n !== n2 ? 'รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน'
    : n === o ? 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม'
    : uname && n.toLowerCase() === uname ? 'รหัสผ่านต้องไม่เหมือนชื่อผู้ใช้'
    : '';
  if (err) return pwRedraw(err);
  if (!u || !hasPwLogin()) return pwRedraw('บัญชีนี้ไม่ได้ใช้รหัสผ่าน');
  sheet.busy = true; const b = document.querySelector('[data-act="savePw"]'); if (b) { b.disabled = true; b.textContent = 'กำลังบันทึก…'; }
  try {
    await fb.reauthenticateWithCredential(u, fb.EmailAuthProvider.credential(u.email, o));
    await fb.updatePassword(u, n);
    closeSheet(); toast('เปลี่ยนรหัสผ่านแล้ว ✅ ครั้งหน้าใช้รหัสใหม่เข้าสู่ระบบ', 4000);
  } catch (e) {
    const c = String(e.code || '');
    sheet.busy = false;
    pwRedraw(c.includes('invalid-credential') || c.includes('wrong-password') ? 'รหัสผ่านปัจจุบันไม่ถูกต้อง'
      : c.includes('too-many') ? 'ลองผิดหลายครั้ง รอสักครู่แล้วลองใหม่'
      : c.includes('weak-password') ? 'รหัสผ่านใหม่ง่ายเกินไป ลองตั้งให้ยาวขึ้น'
      : c.includes('password-does-not-meet') ? 'รหัสผ่านใหม่ยังไม่ตรงตามเงื่อนไขของระบบ ลองตั้งให้ยาวขึ้นและผสมตัวเลข'
      : c.includes('network') ? 'อินเทอร์เน็ตขัดข้อง ลองใหม่อีกครั้ง'
      : 'เปลี่ยนรหัสผ่านไม่สำเร็จ (' + c + ')');
  }
}

/* ============ ข้อมูล ============ */
async function person(pid, fresh) {
  const k = 'p:' + pid;
  if (!fresh && S.cache.has(k)) return S.cache.get(k);
  const p = await get(D('people', pid)); S.cache.set(k, p); return p;
}
async function dayDoc(pid, ds) { return (await get(D('people', pid, 'days', ds))) || { meals: {}, water: 0 }; }
async function actsRange(pid, a, b) {
  const rows = await list(fb.query(C('people', pid, 'activities'), fb.where('date', '>=', a), fb.where('date', '<=', b)));
  return rows.sort((x, y) => (x.date + (x.t || '')).localeCompare(y.date + (y.t || '')));
}
async function bodyRows(pid) { return (await list(C('people', pid, 'body'))).sort((a, b) => (a.date + (a.t || '')).localeCompare(b.date + (b.t || ''))); }
async function sessionsFor(pid) {
  let q;
  let rows;
  try { rows = await list(fb.query(C('sessions'), fb.where('memberPid', '==', pid))); }
  catch (e) {
    if (S.me.role !== 'trainer') throw e;
    // สำรอง: อ่านเฉพาะรอบที่ตัวเองเป็นโค้ช
    rows = await list(fb.query(C('sessions'), fb.where('trainerPid', '==', S.me.pid), fb.where('memberPid', '==', pid)));
  }
  return rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
// วันเทรน: โค้ชเลือกเองรายวัน (day.train = true/false) ถ้ายังไม่เลือก ดูจากนัดเทรนวันนั้นที่ไม่ได้ยกเลิก
function trainOf(day, sess, ds, acts) {
  const auto = (sess || []).some(x => x.date === ds && x.status !== 'cancelled') || (acts || []).some(a => a.date === ds && (a.type === 'pt' || a.type === 'coach'));
  const v = day?.train;
  return { auto, on: v === true || (v !== false && auto), set: v === true || v === false ? v : null };
}
// เป้าของวันนั้น: วันเทรนเพิ่มคาร์บตามที่โค้ชตั้ง (คาร์บ 1 g = 4 kcal)
function goalOf(t, on) {
  const xc = on ? (num(t?.trainC) || 0) : 0; const k = num(t?.kcal), c = num(t?.c);
  return { k: k != null ? k + xc * 4 : null, p: num(t?.p), c: c != null ? c + xc : null, f: num(t?.f), xc };
}
async function myMembers() {
  const q = S.me.role === 'owner' ? fb.query(C('people'), fb.where('role', '==', 'member')) : fb.query(C('people'), fb.where('trainerPid', '==', S.me.pid));
  const rows = (await list(q)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'th'));
  rows.forEach(r => S.cache.set('p:' + r.id, r));
  return rows;
}
async function trainers() { return (await list(fb.query(C('people'), fb.where('role', '==', 'trainer')))).sort((a, b) => String(a.name).localeCompare(String(b.name), 'th')); }
function mealItems(day) { const out = []; for (const m of MEALS) (day.meals?.[m] || []).forEach((it, i) => out.push({ ...it, meal: m, i })); return out; }
function dayTotals(day) {
  const t = { k: 0, p: 0, c: 0, f: 0, byMeal: {} };
  for (const m of MEALS) {
    const items = day.meals?.[m] || []; let mk = 0;
    for (const it of items) { t.k += +it.k || 0; t.p += +it.p || 0; t.c += +it.c || 0; t.f += +it.f || 0; mk += +it.k || 0; }
    if (items.length) t.byMeal[m] = mk;
  }
  return t;
}
// ขาด/เกินเป้าวันนี้ ใช้ในคอมเมนต์อาหาร (ห่างเป้าเกิน 10% หรือ 5 g / 50 kcal ถึงนับ)
function dayGaps(tot, G, kGoal) {
  const out = []; const chk = (l, v, tg, u, min) => { if (tg == null || !(tg > 0)) return; const d = v - tg; if (Math.abs(d) < Math.max(min, tg * 0.1)) return; out.push({ l, d, u, txt: `${l}${d < 0 ? 'ขาด' : 'เกิน'} ${n0(Math.abs(d))} ${u}` }); };
  chk('แคล', tot.k, kGoal, 'kcal', 50); chk('โปรตีน', tot.p, G.p, 'g', 5); chk('คาร์บ', tot.c, G.c, 'g', 5); chk('ไขมัน', tot.f, G.f, 'g', 5);
  return out;
}
const burnOf = acts => acts.reduce((a, x) => a + (+x.kcal || 0), 0);
function latestWeight(rows) { for (let i = rows.length - 1; i >= 0; i--) if (num(rows[i].weight)) return num(rows[i].weight); return null; }
function foodCalc(f, q) { const x = f.u === 'g' ? q / 100 : q; return { k: Math.round(f.k * x), p: r1(f.p * x), c: r1(f.c * x), f: r1(f.f * x) }; }

/* ============ รูปภาพ ============ */
function readFile(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
async function compress(file) {
  const src = await readFile(file);
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  let max = 1400, q = 0.82, out = src;
  for (let k = 0; k < 7; k++) {
    const sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * sc); c.height = Math.round(im.naturalHeight * sc);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    out = c.toDataURL('image/jpeg', q);
    if (out.length < 380000) break;
    max = Math.round(max * 0.8); q = Math.max(0.5, q - 0.08);
  }
  return out;
}
async function savePhoto(pid, dataUrl) {
  const ref = await fb.addDoc(C('photos'), { pid, data: dataUrl, byUid: auth.currentUser.uid, at: fb.serverTimestamp() });
  S.photoCache.set(ref.id, dataUrl); return ref.id;
}
async function photoData(id) {
  if (S.photoCache.has(id)) return S.photoCache.get(id);
  const p = await get(D('photos', id)); const d = p?.data || ''; S.photoCache.set(id, d); if (p?.kind === 'video') S.vidMeta.set(id, p); return d;
}
// โหลดรูปย่อพร้อมกันทีละ 4 รูป (เดิมโหลดทีละรูป หน้าที่มีหลายรูป เช่น หน้าโค้ช ช้ามาก)
// เปิดไม่ได้ → ขึ้นไอคอนบอกเหตุ แทนช่องว่างเปล่า
async function fillThumbs(root = document) {
  const q = [...root.querySelectorAll('img[data-photo]')].filter(img => { if (img.src) { markVid(img); return false; } return true; });
  const one = async img => {
    try { const d = await photoData(img.dataset.photo); if (d) { img.src = d; markVid(img); } else phErr(img, 'gone'); }
    catch (e) { console.warn('photo', img.dataset.photo, e?.code || e); phErr(img, e?.code === 'permission-denied' ? 'deny' : 'err'); }
  };
  await Promise.all([...Array(Math.min(4, q.length))].map(async () => { while (q.length) await one(q.shift()); }));
}
function phErr(img, why) {
  const t = { deny: ['🔒', 'ไม่มีสิทธิ์เปิดรูปนี้'], gone: ['🗑️', 'รูปนี้ถูกลบไปแล้ว'], err: ['⚠️', 'โหลดรูปไม่สำเร็จ แตะเพื่อลองใหม่'] }[why];
  const sp = document.createElement('span'); sp.className = 'pherr'; sp.textContent = t[0]; sp.title = t[1]; sp.setAttribute('aria-label', t[1]);
  img.replaceWith(sp);
}
// ภาพย่อของคลิป: รูปปก + ปุ่มเล่น + ความยาว
function markVid(img) {
  const m = S.vidMeta.get(img.dataset.photo); const t = img.closest('.thumb');
  if (!m || !t || t.classList.contains('vid')) return;
  t.classList.add('vid'); t.querySelector('button[data-act="viewPhoto"]')?.setAttribute('aria-label', 'เล่นคลิป ' + fmtDur(m.dur));
  t.insertAdjacentHTML('beforeend', `<span class="vplay" aria-hidden="true"></span><span class="vbadge" aria-hidden="true">${fmtDur(m.dur)}</span>`);
}
// รูปอาหารเล็กหน้ารายการ แตะดูเต็มจอ (มีหลายรูปปัดดูได้)
const fThumb = (ph, n) => `<button type="button" class="fthumb" data-act="viewPhoto" data-id="${ph[0]}" data-set="${ph.join(',')}" data-i="0" aria-label="ดูรูป ${esc(n || 'อาหาร')}"><img data-photo="${ph[0]}" alt="">${ph.length > 1 ? `<span>${ph.length}</span>` : ''}</button>`;
const clipTag = ph => (ph && ph.length) ? ` <span class="clip">${svg('clip', 13)} ${ph.length} รูป</span>` : '';
function thumbsHtml(ids, editable) {
  return (ids || []).map((id, i) => `<div class="thumb"><button type="button" style="border:none;padding:0;width:100%;height:100%;background:none" data-act="viewPhoto" data-id="${id}" data-set="${(ids || []).join(',')}" data-i="${i}" aria-label="ดูรูป ${i + 1}"><img data-photo="${id}" alt=""></button>${editable ? `<button type="button" class="x" data-act="rmPhoto" data-i="${i}" aria-label="ลบรูป ${i + 1}">×</button>` : ''}</div>`).join('');
}
/* ---------- ตัวดูรูปเต็มจอ ---------- */
const lb = { ids: [], i: 0, x: null };
function openViewer(ids, i = 0) {
  if (!ids.length) return;
  lb.ids = ids; lb.i = Math.max(0, Math.min(i, ids.length - 1));
  let el = document.getElementById('viewer');
  if (!el) {
    el = document.createElement('div'); el.id = 'viewer'; el.className = 'lb'; el.dataset.act = 'lbBg';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'ดูรูป');
    el.addEventListener('click', e => { if (e.target === el || e.target.classList.contains('lb-stage')) closeViewer(); });
    el.addEventListener('touchstart', e => { lb.x = e.touches.length === 1 && e.target.tagName !== 'VIDEO' ? e.touches[0].clientX : null; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (lb.x == null || el.querySelector('img.zoom')) return; const dx = e.changedTouches[0].clientX - lb.x; lb.x = null;
      if (Math.abs(dx) > 50) navViewer(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.body.appendChild(el);
  }
  document.body.style.overflow = 'hidden';
  drawViewer();
}
async function drawViewer() {
  const el = document.getElementById('viewer'); if (!el) return;
  const n = lb.ids.length, i = lb.i, id = lb.ids[i];
  el.innerHTML = `<button type="button" class="lb-x" data-act="lbClose" aria-label="ปิด">×</button>
    <div class="lb-stage"><div class="lb-load">กำลังโหลดรูป…</div></div>
    ${n > 1 ? `<div class="lb-bar"><button type="button" class="lb-nav" data-act="lbNav" data-d="-1" aria-label="รูปก่อนหน้า" ${i ? '' : 'disabled'}>‹</button><span>${i + 1} / ${n}</span><button type="button" class="lb-nav" data-act="lbNav" data-d="1" aria-label="รูปถัดไป" ${i < n - 1 ? '' : 'disabled'}>›</button></div>` : ''}`;
  let d = '', why = ''; try { d = await photoData(id); } catch (e) { console.error(e); why = e?.code === 'permission-denied' ? 'บัญชีนี้ไม่มีสิทธิ์เปิดรูปนี้ (รูปไม่ได้อยู่กับลูกค้าที่คุณดูแล)' : 'โหลดรูปไม่สำเร็จ ตรวจเน็ตแล้วลองใหม่'; }
  if (lb.ids[lb.i] !== id || !document.getElementById('viewer')) return;
  const st = el.querySelector('.lb-stage');
  const vm = S.vidMeta.get(id);
  if (d && vm) { // คลิปวิดีโอ: โชว์รูปปกระหว่างโหลดชิ้นส่วนคลิป
    st.innerHTML = `<div class="lb-vwait"><img src="${d}" alt=""><div class="lb-load">กำลังโหลดคลิป ${fmtDur(vm.dur)}…</div></div>`;
    try {
      const u = await videoUrl(id);
      if (lb.ids[lb.i] !== id || !document.getElementById('viewer')) return;
      st.innerHTML = `<video src="${u}" poster="${d}" controls playsinline preload="auto" aria-label="คลิปที่ ${i + 1}"></video>`;
      st.querySelector('video')?.play().catch(() => {});
    } catch (e) { console.error(e); if (lb.ids[lb.i] === id) st.innerHTML = '<div class="lb-load">เปิดคลิปนี้ไม่ได้ (อาจถูกลบไปแล้ว)</div>'; }
    lb.ids.forEach(x => { if (x !== id) photoData(x).catch(() => {}); });
    return;
  }
  st.innerHTML = d ?`<img src="${d}" alt="รูปที่ ${i + 1}" data-act="lbZoom" title="แตะเพื่อซูม">` : `<div class="lb-load">${why || 'เปิดรูปนี้ไม่ได้ (อาจถูกลบไปแล้ว)'}</div>`;
  lb.ids.forEach(x => { if (x !== id) photoData(x).catch(() => {}); });
}
function navViewer(d) { const j = lb.i + d; if (j < 0 || j >= lb.ids.length) return; lb.i = j; drawViewer(); }
function closeViewer() { document.getElementById('viewer')?.remove(); document.body.style.overflow = ''; }
// หน้าสแกนรูปอาหาร/ฉลาก: แนบรูปเอง (เลือกจากอัลบั้มหรือถ่ายใหม่ก็ได้ ตามที่มือถือเสนอ) แล้วโชว์รูปใหญ่ทันที
// AI ไม่อ่านอัตโนมัติแล้ว (ช้า) · ผู้ใช้กดปุ่มให้ AI อ่านเองเมื่อต้องการ หรือกรอกเองได้เลย
function camPicker(what) {
  const ph = sheet?.ph || [], pend = sheet?.pendImgs || [], n = ph.length + pend.length;
  const inp = '<input type="file" accept="image/*" multiple hidden data-act="pickPhoto">';
  if (!n) return `<label class="attachbox">${svg('cam', 30)}<b>แนบรูป${what}</b><span class="xs muted">เลือกจากอัลบั้ม หรือถ่ายใหม่ · แนบได้หลายรูป</span>${inp}</label>`;
  const bigId = ph[ph.length - 1], big = pend.length ? `<img src="${pend[pend.length - 1]}" alt="รูป${what}">` : `<button type="button" data-act="viewPhoto" data-id="${bigId}" data-set="${ph.join(',')}" data-i="${ph.length - 1}" aria-label="ดูรูป${what}เต็มจอ"><img data-photo="${bigId}" alt="รูป${what}"></button>`;
  return `<div class="foodpic">${big}${pend.length ? '<span class="fp-wait">กำลังเก็บรูป…</span>' : ''}</div>
    <div class="thumbs mini" id="thumbs">${thumbsHtml(ph, true)}${pend.map(d => `<div class="thumb"><img src="${d}" alt=""></div>`).join('')}<label class="addthumb">${svg('cam', 18)}เพิ่มรูป${inp}</label></div>`;
}
function photoPicker(label = 'แนบรูป') {
  return `<div class="thumbs" id="thumbs">${thumbsHtml(sheet?.ph, true)}<label class="addthumb">${svg('cam', 22)}${label}<input type="file" accept="image/*" multiple hidden data-act="pickPhoto"></label></div>`;
}

/* ============ คลิปวิดีโอสั้น (เทรนเนอร์แนบตอนบันทึกเทรน) ============
   ไม่ต้องเปิด Firebase Storage: ย่อคลิปในเครื่อง (สูงสุด 30 วินาที ด้านยาว 720px) แล้วแบ่งเก็บเป็นหลายเอกสารใน photos
   ใช้ Firestore Rules เดิมของรูป (เอกสารละไม่เกิน 400,000 ตัวอักษร · คนที่เห็นคลิป = คนที่เห็นรูปของลูกค้าคนนั้น)
   - เอกสารหลัก { pid, data: รูปปก JPEG, kind: 'video', mime, dur, w, h, size, parts: [id…] } → id นี้ใส่ใน ph[] เหมือนรูป
     ทุกจุดที่โชว์รูป (ผลเทรน กิจกรรม) จึงเห็นรูปปก + ปุ่มเล่น แตะแล้วเล่นในตัวดูเต็มจอ
   - เอกสารย่อย { pid, data: base64 ช่วงหนึ่งของไฟล์, kind: 'vpart', i, n } */
const VID = { maxSec: 30, keepBytes: 3_000_000, maxBytes: 7_000_000, part: 390_000, abps: 64_000, q: [{ dim: 720, vbps: 1_000_000 }, { dim: 480, vbps: 450_000 }] };
let vidJob = null; // งานย่อคลิปที่กำลังทำ (ปิดหน้าต่าง = ยกเลิก)
const fmtDur = s => { const t = Math.max(0, Math.round(+s || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const uErr = m => Object.assign(new Error(m), { userMsg: m });
const wait = ms => new Promise(r => setTimeout(r, ms));
function recMime() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
  // เลือก H.264 ก่อน (เล่นได้ทั้ง iPhone / Android / คอม)
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || null;
}
// ตัวเล่นที่ซ่อนไว้ (iPhone ต้องอยู่ในหน้าเว็บ + playsinline ถึงจะถอดภาพได้)
function mkVid(url) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto';
  v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';
  document.body.appendChild(v); v.src = url; return v;
}
function vidReady(v, ms = 20000) {
  if (v.readyState >= 1 && v.videoWidth) return Promise.resolve(v);
  return new Promise((res, rej) => {
    const to = setTimeout(() => rej(uErr('เปิดไฟล์วิดีโอนี้ไม่ได้')), ms);
    v.addEventListener('loadedmetadata', () => { clearTimeout(to); res(v); }, { once: true });
    v.addEventListener('error', () => { clearTimeout(to); rej(uErr('เครื่องนี้เปิดไฟล์วิดีโอนี้ไม่ได้ ลองไฟล์ .mp4 หรืออัดคลิปใหม่จากกล้อง')); }, { once: true });
    try { v.load(); } catch (e) { }
  });
}
function vidSeek(v, t) {
  return new Promise(res => {
    const to = setTimeout(res, 4000);
    v.addEventListener('seeked', () => { clearTimeout(to); res(); }, { once: true });
    v.currentTime = Math.max(0, t);
  });
}
async function vidProbe(url) {
  const v = mkVid(url);
  try { await vidReady(v); return { dur: Number.isFinite(v.duration) ? v.duration : null, w: v.videoWidth, h: v.videoHeight }; } finally { v.removeAttribute('src'); v.remove(); }
}
async function vidPoster(v, t) {
  await vidSeek(v, t); await wait(60);
  let max = 480, q = 0.72, out = '';
  for (let k = 0; k < 5; k++) {
    const sc = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(v.videoWidth * sc)); c.height = Math.max(2, Math.round(v.videoHeight * sc));
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    out = c.toDataURL('image/jpeg', q);
    if (out.length < 150000) break;
    max = Math.round(max * 0.8); q = Math.max(0.5, q - 0.08);
  }
  return out;
}
// ย่อคลิป: เล่นคลิปในเครื่อง วาดลงผืนผ้าใบขนาดเล็ก แล้วอัดใหม่ (ใช้เวลาเท่าความยาวคลิปที่เก็บ)
async function vidRecord(pre, url, start, dur, mime, q, job, onP) {
  let v = pre?.v, actx = pre?.actx || null, dst = pre?.dst || null, stream = null, rec = null;
  if (!v) v = mkVid(url);
  try {
    await vidReady(v);
    if (actx) { await Promise.race([actx.resume().catch(() => {}), wait(800)]); if (actx.state !== 'running') { // เสียงใช้ไม่ได้: เปลี่ยนไปใช้ตัวเล่นใหม่ที่ไม่มีเสียง
      actx.close().catch(() => {}); actx = null; dst = null; v.remove(); v = mkVid(url); await vidReady(v); } }
    const sc = Math.min(1, q.dim / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(v.videoWidth * sc / 2) * 2); c.height = Math.max(2, Math.round(v.videoHeight * sc / 2) * 2);
    const g = c.getContext('2d');
    await vidSeek(v, start); g.drawImage(v, 0, 0, c.width, c.height);
    stream = c.captureStream(30);
    if (dst) { v.muted = false; dst.stream.getAudioTracks().forEach(t => stream.addTrack(t)); }
    rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: q.vbps, audioBitsPerSecond: VID.abps });
    const chunks = []; rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    const stopped = new Promise(r => { rec.onstop = r; });
    await new Promise((res, rej) => {
      let fin = false, lastT = -1, lastAt = performance.now();
      const end = () => { if (fin) return; fin = true; clearInterval(dog); v.pause(); res(); };
      const fail = m => { if (fin) return; fin = true; clearInterval(dog); v.pause(); rej(uErr(m)); };
      const frame = () => { if (fin) return; g.drawImage(v, 0, 0, c.width, c.height); const t = v.currentTime - start; onP(Math.min(1, t / dur)); if (t >= dur || v.ended) return end(); tick(); };
      const tick = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(frame) : requestAnimationFrame(frame);
      const dog = setInterval(() => {
        if (job.cancel) return fail('ยกเลิกแล้ว');
        if (v.ended || v.currentTime - start >= dur) return end();
        if (v.currentTime !== lastT) { lastT = v.currentTime; lastAt = performance.now(); }
        else if (performance.now() - lastAt > 7000) fail('คลิปหยุดเล่นระหว่างย่อ (อย่าสลับแอปหรือปิดจอ) กดลองใหม่อีกครั้ง');
      }, 400);
      v.addEventListener('ended', end, { once: true });
      rec.start(1000);
      v.play().then(tick).catch(async () => { v.muted = true; try { await v.play(); tick(); } catch (e) { fail('เล่นคลิปเพื่อย่อไม่ได้ ลองใหม่อีกครั้ง'); } });
    });
    rec.stop(); await stopped;
    return new Blob(chunks, { type: (rec.mimeType || mime).split(';')[0] });
  } finally {
    if (rec && rec.state !== 'inactive') try { rec.stop(); } catch (e) { }
    stream?.getTracks().forEach(t => t.stop()); actx?.close().catch(() => {}); v.removeAttribute('src'); v.remove();
  }
}
async function saveVideo(pid, blob, meta, onP) {
  const b64 = (await readFile(blob)).split(',')[1] || '';
  const n = Math.ceil(b64.length / VID.part), ids = new Array(n), uid = auth.currentUser.uid; let done = 0;
  for (let k = 0; k < n; k += 3) await Promise.all(Array.from({ length: Math.min(3, n - k) }, async (_, j) => {
    const i = k + j; const r = await fb.addDoc(C('photos'), { pid, data: b64.slice(i * VID.part, (i + 1) * VID.part), kind: 'vpart', i, n, byUid: uid, at: fb.serverTimestamp() });
    ids[i] = r.id; onP(++done / (n + 1));
  }));
  const doc = { pid, data: meta.poster, kind: 'video', mime: meta.mime, dur: meta.dur, w: meta.w, h: meta.h, size: blob.size, parts: ids, byUid: uid, at: fb.serverTimestamp() };
  const ref = await fb.addDoc(C('photos'), doc); onP(1);
  S.photoCache.set(ref.id, meta.poster); S.vidMeta.set(ref.id, doc); S.vidUrl.set(ref.id, URL.createObjectURL(blob));
  return ref.id;
}
async function videoUrl(id) {
  if (S.vidUrl.has(id)) return S.vidUrl.get(id);
  let m = S.vidMeta.get(id); if (!m) { m = await get(D('photos', id)); if (m?.kind === 'video') { S.vidMeta.set(id, m); S.photoCache.set(id, m.data || ''); } }
  if (!m?.parts?.length) throw new Error('ไม่มีข้อมูลคลิป');
  const parts = await Promise.all(m.parts.map(p => get(D('photos', p))));
  if (parts.some(x => !x)) throw new Error('ชิ้นส่วนคลิปหาย');
  const bin = atob(parts.map(x => x.data).join('')); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u8], { type: m.mime || 'video/mp4' })); S.vidUrl.set(id, url); return url;
}
// ลบคลิปที่เพิ่งแนบแต่ไม่ได้ใช้ (กด × หรือยกเลิกการบันทึก) ไม่ให้กินพื้นที่ฐานข้อมูล
async function dropVideo(id) {
  try { const m = S.vidMeta.get(id) || await get(D('photos', id)); await Promise.all([...(m?.parts || []), id].map(x => fb.deleteDoc(D('photos', x)).catch(() => {}))); } catch (e) { console.warn('dropVideo', e); }
  S.vidMeta.delete(id); S.photoCache.delete(id); const u = S.vidUrl.get(id); if (u) URL.revokeObjectURL(u); S.vidUrl.delete(id);
}
async function openVidSheet(file) {
  if (!/^video\//.test(file.type || '') && !/\.(mp4|m4v|mov|webm|3gp)$/i.test(file.name || '')) return toast('เลือกไฟล์วิดีโอ');
  const url = URL.createObjectURL(file);
  let info; try { info = await vidProbe(url); } catch (e) { URL.revokeObjectURL(url); return toast(e.userMsg || 'เปิดไฟล์วิดีโอนี้ไม่ได้', 4000); }
  openSheet('แนบคลิปวิดีโอ', '', { kind: 'vid', file, url, dur: info.dur, w: info.w, h: info.h, size: file.size });
  refreshSheet(vidSheetHtml());
}
function vidSheetHtml() {
  const s = sheet; const long = !s.dur || s.dur > VID.maxSec + 0.5; const maxStart = s.dur ? Math.max(0, Math.floor(s.dur - VID.maxSec)) : 0;
  const fast = !long && s.size <= VID.keepBytes && /^video\/mp4$/i.test(s.file.type);
  return `<video id="vidPrev" src="${s.url}" controls playsinline muted preload="metadata" style="width:100%;max-height:44vh;border-radius:12px;background:#000"></video>
    <div class="small muted">ความยาว ${s.dur ? fmtDur(s.dur) : 'ไม่ทราบ'} · ไฟล์ ${r1(s.size / 1e6)} MB${long ? ` · <b style="color:var(--ink)">เก็บได้ไม่เกิน ${VID.maxSec} วินาที</b>` : ''}</div>
    ${long && maxStart ? `<div class="card sand" style="gap:8px"><label class="f">เริ่มเก็บตั้งแต่วินาทีที่ (0–${maxStart})<input class="in" id="vidStart" inputmode="decimal" value="0"></label>
      <button type="button" class="btn sm ghost" data-act="vidUseNow">ใช้ตำแหน่งที่หยุดคลิปไว้ด้านบน</button>
      <span class="xs muted">เลื่อนคลิปด้านบนไปจุดที่ต้องการ กดหยุด แล้วกดปุ่มนี้ แอปจะเก็บ ${VID.maxSec} วินาทีนับจากจุดนั้น</span></div>` : ''}
    <div id="vidProg" class="small" role="status" style="font-weight:600;min-height:20px"></div>
    <button class="btn gold block" id="vidGo" data-act="vidGo">${fast ? 'แนบคลิป' : 'ย่อและแนบคลิป'}</button>
    <p class="xs muted" style="margin:0">${fast ? 'คลิปเล็กพออยู่แล้ว แนบได้ทันที' : `แอปย่อคลิปให้เล็กลงก่อนเก็บ ใช้เวลาประมาณเท่าความยาวคลิป (ไม่เกิน ${VID.maxSec} วินาที) ระหว่างนั้นเปิดหน้านี้ค้างไว้ อย่าสลับแอปหรือปิดจอ`}</p>`;
}
async function vidGo() {
  const s = sheet; if (!s || s.kind !== 'vid' || s.busy || !ui.log) return;
  const long = !s.dur || s.dur > VID.maxSec + 0.5; const maxStart = s.dur ? Math.max(0, s.dur - VID.maxSec) : 0;
  const start = long ? Math.min(maxStart, Math.max(0, num($('#vidStart')?.value) || 0)) : 0;
  const dur = Math.min(VID.maxSec, s.dur ? s.dur - start : VID.maxSec);
  const fast = !long && s.size <= VID.keepBytes && /^video\/mp4$/i.test(s.file.type);
  const btn = $('#vidGo'); const prog = t => { const p = $('#vidProg'); if (p) p.textContent = t; };
  // เตรียมตัวเล่น + เสียงทันทีตอนกดปุ่ม (iPhone อนุญาตให้เล่นมีเสียงเฉพาะตอนที่ผู้ใช้แตะ)
  let pre = null;
  if (!fast) {
    const v = mkVid(s.url); pre = { v };
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { const actx = new AC(); const src = actx.createMediaElementSource(v); const dst = actx.createMediaStreamDestination(); src.connect(dst); actx.resume().catch(() => {}); v.muted = false; Object.assign(pre, { actx, dst }); } } catch (e) { console.warn('ไม่มีเสียง', e); v.muted = true; }
    v.play().then(() => v.pause()).catch(() => {});
  }
  const job = vidJob = { cancel: false }; s.busy = true; if (btn) btn.disabled = true;
  const memberPid = ui.log.memberPid;
  try {
    let blob, mime, pv = pre?.v;
    const tmp = pv ? null : mkVid(s.url);
    prog('กำลังทำรูปปก…'); await vidReady(pv || tmp);
    const poster = await vidPoster(pv || tmp, start + Math.min(0.5, dur / 2)); const w = (pv || tmp).videoWidth, h = (pv || tmp).videoHeight;
    if (tmp) { tmp.removeAttribute('src'); tmp.remove(); }
    if (fast) { blob = s.file; mime = 'video/mp4'; }
    else {
      const rm = recMime(); if (!rm) throw uErr('เครื่อง/เบราว์เซอร์นี้ย่อวิดีโอไม่ได้ ลองเปิดแอปด้วย Safari หรือ Chrome รุ่นใหม่ หรือตัดคลิปให้ไม่เกิน 3 MB');
      blob = await vidRecord(pre, s.url, start, dur, rm, VID.q[0], job, p => prog(`กำลังย่อคลิป ${Math.round(p * 100)}%`));
      if (blob.size > VID.maxBytes && !job.cancel) blob = await vidRecord(null, s.url, start, dur, rm, VID.q[1], job, p => prog(`คลิปยังใหญ่ไป ย่ออีกรอบ ${Math.round(p * 100)}%`));
      if (blob.size > VID.maxBytes) throw uErr('คลิปใหญ่เกินไป ลองเลือกช่วงที่สั้นลง');
      if (blob.size < 2000) throw uErr('ย่อคลิปไม่สำเร็จ (ไฟล์ว่าง) ลองใหม่อีกครั้ง');
      mime = blob.type || rm.split(';')[0];
    }
    if (job.cancel) return;
    const id = await saveVideo(memberPid, blob, { poster, mime, dur: Math.round(dur * 10) / 10, w, h }, p => prog(`กำลังอัปโหลด ${Math.round(p * 100)}%`));
    if (job.cancel || !ui.log || ui.log.memberPid !== memberPid) { dropVideo(id); return; }
    ui.log.ph.push(id); (ui.log.newVids = ui.log.newVids || []).push(id);
    URL.revokeObjectURL(s.url); closeSheet(); toast(`แนบคลิปแล้ว (${r1(blob.size / 1e6)} MB)`); render();
  } catch (e) {
    if (job.cancel) return; console.error(e);
    prog('❌ ' + (e.userMsg || 'แนบคลิปไม่สำเร็จ: ' + (e.code || e.message || e)));
    if (btn) { btn.disabled = false; btn.textContent = 'ลองใหม่'; } s.busy = false;
  } finally {
    if (vidJob === job) vidJob = null;
    if (pre?.v?.isConnected) { pre.v.removeAttribute('src'); pre.v.remove(); } pre?.actx?.close().catch(() => {});
  }
}

/* ============ AI อ่านรูป ============ */
const AI_PROMPT = {
  watch: 'This is a screenshot from a fitness watch, fitness app or gym machine. Read only what is visible. Reply JSON: {"activity": one of "swim","walk","bike","class","weights","yoga","other" or null, "minutes": number or null, "kcal": number or null (active/total calories burned), "note": short English text or null}. Use null when not clearly visible. Never guess.',
  label: 'These photos show ONE food product: Thai/English packaging (e.g. 7-Eleven ready meal, snack, drink, frozen food) and/or the food itself. Several photos may show the front, back or nutrition table of the same product. Copy printed numbers exactly; never invent a printed value. Reply JSON: {"name": product name as printed (Thai if printed) or a short Thai description of the food, "kind": "table" if a Nutrition Information table (ข้อมูลโภชนาการ) is readable, "gda" if only the front energy/sugar/fat/sodium label is readable, "food" if no nutrition label is readable, "serving": serving size text as printed (e.g. "1 กล่อง (250 ก.)") or null, "servings": servings per package (จำนวนหน่วยบริโภคต่อ...) as a number or null, "per_serving": {"kcal","protein","carb","fat"} per ONE serving from the nutrition table (numbers or null), "gda": {"kcal","sugar","fat","sodium"} printed on the front GDA label, which are for the WHOLE package (numbers or null), "est": {"kcal","protein","carb","fat"} your best estimate for the WHOLE package or plate from the product type, net weight and what you see (always fill all four), "weight_g": net weight in grams or null}. Energy in kcal; if only kJ is printed divide by 4.184. Carb = total carbohydrate.',
  plate: 'These photos show ONE meal the person ate: a plate, bowl or several dishes eaten together, usually Thai food. Estimate what the person eats. Split it into the main parts that matter for calories (rice or noodles, each meat/fish/egg/tofu, each side dish, vegetables, visible oil, sauce, dressing, curry or soup, drinks, desserts). Estimate grams from the plate or bowl size, utensils, hands and other objects in the photo; if nothing helps, use typical Thai portions. Include cooking oil in fried or stir-fried items. If a nutrition label is visible, use its printed numbers. Reply JSON: {"summary": one short Thai sentence saying what you see and what the user should double-check, "items": [{"name": short Thai name, "qty": Thai portion text such as "1 ทัพพี" or "1 ฟอง", "g": grams eaten as a number, or null for countable or packaged items, "kcal": number, "protein": grams, "carb": grams, "fat": grams, "conf": "h" if clearly visible or read from a label, "m" if the portion is estimated, "l" if hard to see or the ingredients are guessed, "note": short Thai note on your assumption such as "ผัดน้ำมัน 1 ช้อนโต๊ะ" or ""}]}. Numbers only, no units.',
  inbody: 'This is a body composition result sheet (e.g. InBody). Read only what is printed. Reply JSON: {"date": "YYYY-MM-DD" or null, "weight": kg, "smm": skeletal muscle mass kg, "fatKg": body fat mass kg, "fatPct": percent body fat, "bmr": kcal, "visceral": visceral fat level, "water": total body water kg}. Every value is a number or null. Never guess.'
};
let aiInitP = null;
function aiInit() {
  if (fb.aiMod) return Promise.resolve();
  return aiInitP || (aiInitP = (async () => {
    if (!fb.appCheck && RECAPTCHA_SITE_KEY) {
      const ac = await import(FBV + 'firebase-app-check.js');
      fb.appCheck = ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });
    }
    const m = await import(FBV + 'firebase-ai.js'); fb.ai = m.getAI(app, { backend: new m.GoogleAIBackend() }); fb.aiMod = m;
  })().catch(e => { aiInitP = null; throw e; }));
}
// เปิดหน้าสแกนแล้วเตรียม AI ไว้ก่อน (ระหว่างที่กำลังถ่ายรูป) · ไม่รอผล
function aiWarm() { if (S.config.aiOn !== false && fb) aiInit().catch(() => { }); }
// ย่อรูปเฉพาะที่ส่งให้ AI (รูปที่เก็บในแอปยังเป็นขนาดเดิม) · อัปโหลดเล็กลง = ตอบไวขึ้น
const AI_MAX = { plate: 768, label: 1280, watch: 1024, inbody: 1400 };
async function aiShrink(d, max) {
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = d; });
    const sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)); if (sc >= 1) return d;
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * sc); c.height = Math.round(im.naturalHeight * sc);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.78);
  } catch (e) { return d; }
}
async function aiRead(kind, dataUrl, extra = '') {
  if (S.config.aiOn === false) throw new Error('เจ้าของระบบปิดการใช้ AI ไว้');
  const [, imgs] = await Promise.all([aiInit(), Promise.all([].concat(dataUrl).filter(Boolean).map(d => aiShrink(d, AI_MAX[kind] || 1024)))]);
  const parts = [AI_PROMPT[kind] + (extra ? '\n' + extra : ''), ...imgs.map(d => ({ inlineData: { data: d.split(',')[1], mimeType: 'image/jpeg' } }))];
  const models = [S.config.aiModel || 'gemini-3.5-flash', 'gemini-3.5-flash-lite'].filter((m, i, a) => a.indexOf(m) === i);
  const gc = () => fb.noThink ? { responseMimeType: 'application/json' } : { responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'LOW' } };
  let r, lastErr;
  for (const name of models) {
    try {
      try { r = await fb.aiMod.getGenerativeModel(fb.ai, { model: name, generationConfig: gc() }).generateContent(parts); }
      catch (e) { if (fb.noThink || !/think|\[400|invalid.?argument/i.test(e.message)) throw e; fb.noThink = true; r = await fb.aiMod.getGenerativeModel(fb.ai, { model: name, generationConfig: gc() }).generateContent(parts); }
      break;
    } catch (e) { lastErr = e; if (!/\[(429|500|503)|high demand|overloaded/i.test(e.message)) throw e; }
  }
  if (!r) throw new Error('AI ไม่ว่างชั่วคราว ลองใหม่อีกครั้ง หรือกรอกเองได้เลย');
  const txt = r.response.text().replace(/^```json|```$/g, '').trim();
  return JSON.parse(txt);
}

/* ============ วาดหน้า ============ */
async function render() {
  if (!S.me) return;
  renderTabs();
  const t = ui.tab; const pid = S.view;
  try {
    if (S.me.role === 'member' || viewingClient()) {
      if (t === 'today') return await renderToday(pid);
      if (t === 'exercise') return await renderExercise(pid);
      if (t === 'workouts') return await renderWorkouts(pid);
      if (t === 'body') return await renderBody(pid);
      if (t === 'progress') return await renderProgress(pid);
      if (t === 'plan') return await renderPlan(pid);
      if (t === 'coach') return await renderCoach(pid);
      return await renderMore();
    }
    if (t === 'clients') return await renderClients();
    if (t === 'schedule') return await renderSchedule();
    if (t === 'log') return await renderLog();
    if (t === 'summary') return await renderSummary();
    if (t === 'overview') return await renderOverview();
    if (t === 'trainers') return await renderTrainers();
    if (t === 'team' && isHead()) return await renderTeam();
    if (t === 'system') return await renderSystem();
    return await renderMore();
  } catch (e) {
    console.error(e);
    setMain(`<section class="card"><h2>เปิดหน้านี้ไม่สำเร็จ</h2><p class="small muted">${esc(e.message || e)}</p><button class="btn" data-act="reload">ลองใหม่</button></section>`);
  }
}
function dateNav(ds, act) {
  const isToday = ds === todayStr();
  return `<div class="between" style="align-items:center"><button class="iconbtn" data-act="${act}" data-d="-1" aria-label="วันก่อนหน้า" style="font-size:22px">‹</button>
    <div class="center"><b>${thDate(ds, true)}</b>${isToday ? '' : `<br><button class="btn sm ghost" data-act="${act}" data-d="0">กลับไปวันนี้</button>`}</div>
    <button class="iconbtn" data-act="${act}" data-d="1" aria-label="วันถัดไป" style="font-size:22px">›</button></div>`;
}

/* ---------- ลูกค้า: วันนี้ ---------- */
async function renderToday(pid) {
  const [p, day, acts, sess] = await Promise.all([person(pid, true), dayDoc(pid, ui.date), actsRange(pid, ui.date, ui.date), sessionsFor(pid).catch(() => [])]);
  ui.dayCache = { pid, ds: ui.date, day };
  const t = p?.targets || {}; const tot = dayTotals(day); const burn = burnOf(acts);
  const tr = trainOf(day, sess, ui.date, acts); const G = goalOf(t, tr.on); const xcSet = num(t.trainC) > 0;
  const addBurn = t.addBurn !== false; const goal = G.k;
  const trMode = tr.set === true ? 'on' : tr.set === false ? 'off' : 'auto';
  const trainHtml = (xcSet || isStaff()) ? `<section class="card ${tr.on ? 'sand' : ''}" aria-label="วันเทรน"><div class="between"><b>${tr.on ? '🏋️ วันเทรน' : 'วันพัก'}</b><span class="xs muted">${tr.set != null ? 'โค้ชเลือก' : tr.auto ? 'ตามนัด/กิจกรรมเทรน' : 'ไม่มีนัดเทรน'}</span></div>
      <span class="small">${xcSet ? (tr.on ? `เป้าวันนี้เพิ่มคาร์บ ${n0(t.trainC)} g (+${n0(t.trainC * 4)} kcal) ให้มีแรงเทรน` : `วันเทรนแอปจะเพิ่มคาร์บ ${n0(t.trainC)} g ให้อัตโนมัติ`) : 'ยังไม่ได้ตั้งคาร์บเพิ่มสำหรับวันเทรน (ตั้งได้ที่ปุ่ม ตั้งเป้าหมาย)'}</span>
      ${isStaff() ? `<div class="chips">${[['auto', 'อัตโนมัติ (ตามนัด)'], ['on', 'วันเทรน'], ['off', 'วันพัก']].map(([k, l]) => `<button class="chip" data-act="setTrain" data-v="${k}" aria-pressed="${trMode === k}">${l}</button>`).join('')}</div>` : ''}</section>` : '';
  const remain = goal != null ? goal - tot.k + (addBurn ? burn : 0) : null;
  const pct = goal ? Math.min(100, Math.round(tot.k / (goal + (addBurn ? burn : 0)) * 100)) : 0;
  const macro = (label, v, tg, color) => `<div class="stat"><span>${label}</span><b style="font-size:16px">${r1(v)}<span class="xs muted" style="font-weight:400"> ${tg ? '/ ' + tg + ' g' : 'g'}</span></b><div class="bar"><i style="width:${tg ? Math.min(100, Math.round(v / tg * 100)) : 0}%;background:${color}"></i></div></div>`;
  const water = +day.water || 0; const wGoal = num(t.water) || 2500;
  const mealRows = MEALS.map(m => {
    const items = day.meals?.[m] || []; const mk = items.reduce((a, x) => a + (+x.k || 0), 0);
    return `<div class="li" style="align-items:flex-start;flex-direction:column;gap:6px">
      <div class="between" style="width:100%"><b class="goldt small">${m}</b><span class="small"><b>${items.length ? n0(mk) + ' kcal' : ''}</b></span></div>
      ${items.map((it, i) => `<div class="between" style="width:100%;align-items:center;gap:10px">${itPh(it) ? fThumb(itPh(it), it.n) : ''}<button type="button" class="small grow fname" data-act="editFood" data-m="${m}" data-i="${i}" aria-label="แก้มื้อของ ${esc(it.n)}">${esc(it.n)}${it.q ? ` <span class="muted">· ${esc(it.qs || it.q)}</span>` : ''}${!it.ph?.length && it.rph?.length ? ' <span class="xs muted">· กินซ้ำ ใช้รูปเดิม</span>' : ''}</button><span class="small">${n0(it.k)}</span><button class="iconbtn" style="width:36px;height:36px;font-size:16px" data-act="editFood" data-m="${m}" data-i="${i}" aria-label="แก้มื้อ ${esc(it.n)}">✎</button><button class="iconbtn" style="width:36px;height:36px" data-act="rmFood" data-m="${m}" data-i="${i}" aria-label="ลบ ${esc(it.n)}">×</button></div>`).join('')}
      <button class="btn sm ghost" data-act="addFood" data-m="${m}">+ เพิ่ม${m}</button></div>`;
  }).join('');
  setMain(`
    ${isStaff() ? '' : `<div class="hello">${ani('cat', 60)}<div class="t"><b>สวัสดี ${esc(p?.name || '')}!</b><span>${p?.trainerName ? 'โค้ช ' + esc(p.trainerName) + ' · ' : ''}วันนี้สู้ ๆ นะ</span></div></div>`}
    ${dateNav(ui.date, 'dayNav')}
    <section class="card dark" aria-label="สรุปพลังงาน">
      ${goal != null ? `<div class="between"><div><div class="small muted">เหลือกินได้อีก</div><span class="big ${remain < 0 ? '' : 'gold'}" style="${remain < 0 ? 'color:#A63A16' : ''}">${n0(remain)}</span> <span class="muted">kcal</span></div><div class="xs muted" style="text-align:right">กินไปแล้ว ${pct}%<br>ของงบวันนี้</div></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="grid3"><div><div class="xs muted">เป้าหมาย</div><b>${n0(goal)}</b></div><div><div class="xs muted">− กินไป</div><b>${n0(tot.k)}</b></div><div><div class="xs muted">${addBurn ? '+ เผาผลาญ' : 'เผาผลาญ (ไม่นับคืน)'}</div><b style="color:#0F6B45">${n0(burn)}</b></div></div>`
      : `<div><div class="small muted">กินไปแล้ว</div><span class="big gold">${n0(tot.k)}</span> <span class="muted">kcal</span></div><div class="small muted">เผาผลาญ ${n0(burn)} kcal · โค้ชยังไม่ได้ตั้งเป้าหมาย</div>`}
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm gold" data-act="snapFood">📎 แนบรูปอาหาร</button>${isStaff() ? `<button class="btn sm gold" data-act="editTargets">ตั้งเป้าหมาย</button>` : ''}</div>
    </section>
    ${trainHtml}
    <section class="grid3" aria-label="สารอาหาร">${macro('โปรตีน', tot.p, G.p, '#FF7A59')}${macro('คาร์บ', tot.c, G.c, '#FFC93C')}${macro('ไขมัน', tot.f, G.f, '#B9A5FF')}</section>
    <section class="card" aria-label="น้ำ"><div class="row"><div class="grow" style="flex:1"><b>น้ำ ${r1(water / 1000)}</b> <span class="muted">/ ${r1(wGoal / 1000)} ลิตร</span><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, Math.round(water / wGoal * 100))}%"></i></div></div><button class="btn sm ghost" data-act="water" data-v="-250" aria-label="ลดน้ำ 250 มล.">−</button><button class="btn sm" data-act="water" data-v="250">+250 มล.</button></div></section>
    <section aria-label="มื้ออาหาร" style="display:flex;flex-direction:column;gap:8px"><h2>มื้ออาหาร</h2><div class="list">${mealRows}</div></section>
    ${noteCard(pid, day, tot, G, goal != null ? goal + (addBurn ? burn : 0) : null)}
    ${day.coachNote ? `<section class="card sand"><b class="xs" style="color:#5E440D">โน้ตจากโค้ช ${esc(p?.trainerName || '')}</b><span>${esc(day.coachNote)}</span></section>` : ''}
    ${isStaff() ? `<section class="card"><label class="f">โน้ตถึงลูกค้าสำหรับวันนี้<textarea class="in" id="coachNote">${esc(day.coachNote || '')}</textarea></label><button class="btn sm pri" data-act="saveCoachNote">บันทึกโน้ต</button></section>` : ''}
  `);
  fillThumbs();
}
function noteCard(pid, day, tot, G, kGoal) {
  const mine = !isStaff() && pid === S.me?.pid; const saved = day.memberNote || '';
  const at = day.memberNoteAt ? new Date(day.memberNoteAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '';
  const gaps = tot.k ? dayGaps(tot, G, kGoal) : [];
  const gapChips = !tot.k ? '<span class="xs muted">ยังไม่มีรายการอาหารวันนี้</span>' : gaps.length
    ? gaps.map(g => mine ? `<button class="chip" style="min-height:34px;padding:0 12px;font-size:13px;border-color:${g.d < 0 ? 'var(--navy)' : 'var(--alert)'};color:${g.d < 0 ? 'var(--navy)' : 'var(--alert)'}" data-act="noteAdd" data-v="${esc(g.txt)}">${g.d < 0 ? '▼' : '▲'} ${esc(g.txt)}</button>` : `<span class="tag ${g.d < 0 ? 'blue' : 'alert'}">${g.d < 0 ? '▼' : '▲'} ${esc(g.txt)}</span>`).join('')
    : (G.p != null || kGoal != null) ? '<span class="tag blue">✓ ใกล้เป้าทุกตัว</span>' : '<span class="xs muted">โค้ชยังไม่ได้ตั้งเป้า</span>';
  if (!mine) return saved || (isStaff() && tot.k) ? `<section class="card" aria-label="คอมเมนต์อาหารของลูกค้า"><b class="small">💬 คอมเมนต์อาหารของลูกค้า</b>${saved ? `<span style="white-space:pre-wrap">${esc(saved)}</span>${at ? `<span class="xs muted">บันทึกเมื่อ ${at} น.</span>` : ''}` : '<span class="xs muted">ลูกค้ายังไม่ได้คอมเมนต์วันนี้</span>'}<div class="row" style="gap:6px;flex-wrap:wrap">${gapChips}</div></section>` : '';
  const dr = ui.noteDraft?.pid === pid && ui.noteDraft?.ds === ui.date ? ui.noteDraft.v : saved;
  return `<section class="card" aria-label="คอมเมนต์อาหารวันนี้"><div class="between"><b>💬 คอมเมนต์อาหารวันนี้</b>${at && dr === saved ? `<span class="xs muted">บันทึกแล้ว ${at} น.</span>` : dr !== saved ? '<span class="xs alert">ยังไม่บันทึก</span>' : ''}</div>
    <div class="xs muted">เทียบเป้าวันนี้ แตะเพื่อใส่ลงคอมเมนต์</div><div class="row" style="gap:6px;flex-wrap:wrap">${gapChips}</div>
    <div class="xs muted">มื้อไหน</div><div class="row" style="gap:6px;flex-wrap:wrap">${MEALS.map(m => `<button class="chip" style="min-height:34px;padding:0 12px;font-size:13px" data-act="noteAdd" data-v="${m}: " data-nl="1">${m}</button>`).join('')}</div>
    <textarea class="in" id="myNote" rows="3" maxlength="500" placeholder="เช่น เย็น: กินข้าวเยอะไป คาร์บเกิน · พรุ่งนี้เพิ่มไข่มื้อเช้าให้โปรตีนถึง">${esc(dr)}</textarea>
    <div class="row" style="gap:8px"><button class="btn sm pri" data-act="saveMyNote">บันทึกคอมเมนต์</button>${saved ? '<button class="btn sm ghost" data-act="clearMyNote">ลบ</button>' : ''}<span class="xs muted grow" style="text-align:right">โค้ชเห็นในแอป</span></div></section>`;
}
async function mutateDay(pid, ds, fn) {
  const ref = D('people', pid, 'days', ds);
  await fb.runTransaction(db, async tx => {
    const s = await tx.get(ref); const d = s.exists() ? s.data() : { meals: {}, water: 0 };
    d.meals = d.meals || {}; fn(d); d.updatedAt = fb.serverTimestamp(); d.date = ds;
    tx.set(ref, d);
  });
  if (S.hist?.pid === pid) S.hist.at = 0;
}

/* ---------- เพิ่มอาหาร ---------- */
function foodSheetBody() {
  const s = sheet;
  if (s.mode === 'manual') return `
    ${foodModeChips()}
    <label class="f">ชื่ออาหาร<input class="in" id="mfName" value="${esc(s.mf.n || '')}"></label>
    <div class="grid2"><label class="f">แคลอรี (kcal)<input class="in" id="mfK" inputmode="decimal" value="${esc(s.mf.k ?? '')}"></label><label class="f">โปรตีน (g)<input class="in" id="mfP" inputmode="decimal" value="${esc(s.mf.p ?? '')}"></label>
    <label class="f">คาร์บ (g)<input class="in" id="mfC" inputmode="decimal" value="${esc(s.mf.c ?? '')}"></label><label class="f">ไขมัน (g)<input class="in" id="mfF" inputmode="decimal" value="${esc(s.mf.f ?? '')}"></label></div>
    <p class="xs muted" style="margin:0">ดูค่าจากฉลากโภชนาการ ถ้าฉลากบอกต่อหน่วยบริโภค ให้คูณจำนวนที่กินจริง · มีฉลาก? ใช้ <button type="button" class="chip" style="min-height:30px" data-act="foodMode" data-v="label">📷 สแกนฉลาก</button> ให้ AI อ่านและคูณให้</p>
    ${pinNewBtn()}${mealSel()}${photoPicker('รูปจาน/ฉลาก')}
    <button class="btn pri block" data-act="saveFood">บันทึก</button>`;
  if (s.mode === 'label') return labSheetBody();
  if (s.mode === 'plate') return plateSheetBody();
  if (s.mode === 'quick') return quickSheetBody();
  if (s.mode === 'noodle') return noodleSheetBody();
  if (s.mode === 'cafe') return cafeSheetBody();
  if (s.mode === 'mp') return mpSheetBody();
  if (s.mode === 'kt') return ktSheetBody();
  if (s.mode === 'bag') return bagSheetBody();
  if (s.mode === 'mix') return mixSheetBody();
  if (s.mode === 'hist') return histSheetBody();
  const q = (s.q || '').trim().toLowerCase(), qn = normTh(q);
  const f = s.pick ? FOOD[s.pick] : null;
  const g = FG.find(x => x.k === s.grp);
  // เลือกแล้ว: การ์ดปริมาณอยู่บนสุด ซ่อนรายการ เพื่อไม่ต้องเลื่อนหา
  if (f) return `${foodBack(g ? g.ic + ' ' + g.n : 'หมวดอาหาร', 'fUnpick')}${pickCard(f, s)}${mealSel()}${photoPicker('รูปจาน')}
    <button class="btn pri block" data-act="saveFood">บันทึก</button>`;
  if (!g) {
    // หน้าแรก: ค้นหาทุกหมวด + ที่เคยทานบ่อย + ปุ่มหมวด
    const search = `<label class="f">ค้นหาทุกหมวด<input class="in" id="fSearch" value="${esc(s.q || '')}" placeholder="เช่น กะเพรา อกไก่ ลาเต้ ทุเรียน" autocomplete="off"></label>`;
    if (q) return `${search}${allSearchHtml(q, qn)}`;
    return `${search}${histStripHtml()}${myMenuStripHtml()}
      <div class="ftiles">${FG.map(x => `<button type="button" class="ftile" style="background:${x.bg}" data-act="fgo" data-v="${x.k}"><span class="ic" aria-hidden="true">${x.ic}</span><b>${x.n}</b><span>${x.d}</span></button>`).join('')}</div>`;
  }
  // หน้าหมวด
  const all = fgFoods(g);
  const subs = g.cats.filter(c => all.some(x => x.cat === c));
  const sub = subs.includes(s.sub) ? s.sub : '';
  const inSub = all.filter(x => !sub || x.cat === sub);
  const res = q ? inSub.filter(x => foodMatch(x, q, qn)) : inSub;
  const LIM = 60;
  const lres = g.labels ? (labLib() || []).map((x, i) => ({ x, i })).filter(({ x }) => !q || x.n.toLowerCase().includes(q) || (qn && normTh(x.n).includes(qn))).slice(0, 12) : [];
  return `${foodBack('หมวดอาหาร', 'fgo', '')}<h2 style="margin:-4px 0 0">${g.ic} ${g.n}</h2>
    ${g.tools?.length ? `<div class="ftools">${g.tools.map(([m, l]) => `<button class="btn gold" data-act="foodMode" data-v="${m}">${l} ›</button>`).join('')}</div>` : ''}
    ${g.sets ? `<div class="xs muted">ชุดบุฟเฟ่ต์ตั้งต้น แตะแล้วปรับจำนวนจานที่กินจริงได้</div><div class="chips">${BUFFETS.map(b => `<button class="chip" data-act="bfLoad" data-k="${b.k}">${esc(b.n)} ›</button>`).join('')}</div>` : ''}
    ${lres.length ? `<div class="xs muted">ของที่เคยสแกนฉลากไว้</div><div class="foodres">${lres.map(({ x, i }) => `<button type="button" data-act="labPick" data-i="${i}">📦 ${esc(x.n)} <span class="xs muted">· ${n0(labPack(x).k)} kcal/แพ็ก</span></button>`).join('')}</div>` : ''}
    ${subs.length > 1 ? `<div class="chips">${['', ...subs].map(c => `<button class="chip" data-act="fSub" data-v="${esc(c)}" aria-pressed="${c === sub}">${c ? esc(c) : 'ทั้งหมด'}</button>`).join('')}</div>` : ''}
    <label class="f">ค้นหาใน${g.n}<input class="in" id="fSearch" value="${esc(s.q || '')}" placeholder="พิมพ์ชื่อ เช่น ${esc(g.eg || '')}" autocomplete="off"></label>
    ${res.length ? `<div class="foodres tall">${res.slice(0, LIM).map(x => foodBtn(x)).join('')}</div>${res.length > LIM ? `<p class="xs muted" style="margin:0">แสดง ${LIM} จาก ${res.length} รายการ · พิมพ์ค้นหาเพื่อหาเพิ่ม</p>` : ''}`
      : `<p class="small muted" style="margin:0">ไม่พบในหมวดนี้ · ลองค้นหาทุกหมวดที่หน้าแรก หรือกด “กรอกเอง”</p>`}`;
}
/* ---------- หมวดอาหาร (จัดกลุ่มใหม่ 27 พ.ย. 2026) ---------- */
const FG = [
  { k: 'hist', ic: '⭐', n: 'อาหารที่เคยทาน', d: 'รวมที่ 📌 จำไว้ กดซ้ำได้เลย', bg: '#FFF1C9' },
  { k: 'plate', ic: '📎', n: 'แนบรูปอาหาร', d: 'แนบรูปจาน AI ประมาณให้', bg: '#DDF3FC' },
  { k: 'label', ic: '🏷️', n: 'สแกนจากฉลาก', d: 'ของมีฉลาก AI อ่านให้', bg: '#DDF3FC' },
  { k: 'jd', ic: '🍛', n: 'อาหารจานด่วน', d: 'ตามสั่ง ข้าวราด ก๋วยเตี๋ยว', bg: '#FFE1D8', eg: 'กะเพรา ข้าวผัด', cats: ['อาหารจานด่วน/ตามสั่ง', 'อาหารจานเดียว'], tools: [['quick', '🍳 ประกอบจานตามสั่งเอง'], ['noodle', '🍜 ประกอบชามก๋วยเตี๋ยว']] },
  { k: 'food', ic: '🍲', n: 'อาหาร', d: 'ร้านอาหาร กับข้าว แกง น้ำพริก', bg: '#FFE1D8', eg: 'ต้มยำ แกงเขียวหวาน', cats: ['ร้านอาหาร/สั่งกลับบ้าน', 'กับข้าวถุง (แกง/ต้ม)', 'น้ำพริก/ผักจิ้ม', 'ผัดผัก (ไม่มีเนื้อสัตว์)', 'คาเฟ่/เบเกอรี่', 'ขนม/บิสกิต'], tools: [['bag', '🥘 กับข้าวถุง / ชุดน้ำพริก']] },
  { k: 'home', ic: '🍳', n: 'อาหารทำเอง', d: 'วัตถุดิบ + มิกซ์เป็นจานเดียว', bg: '#D3F5E7', eg: 'อกไก่ ไข่ ข้าวกล้อง', cats: ['ไข่', 'ไก่', 'หมู', 'ปลา', 'กุ้ง/ทะเล', 'เนื้อวัว', 'เนื้อแปรรูป/ลูกชิ้น', 'ผัก', 'แป้ง', 'เส้น/บะหมี่กึ่งสำเร็จรูป', 'นม/โยเกิร์ต', 'ถั่ว', 'เมล็ด/ถั่ว', 'ไขมัน', 'เครื่องปรุง/น้ำสลัด', 'เสริม'], tools: [['mix', '🥣 ทำเอง · มิกซ์หลายวัตถุดิบ']] },
  { k: 's711', ic: '🏪', n: 'อาหารจาก 7-11', d: 'ข้าวกล่อง อกไก่ ซาลาเปา นม', bg: '#D3F5E7', eg: 'ซาลาเปา อกไก่ ข้าวกล่อง', cats: ['7-Eleven'], labels: 1, tools: [['label', '🏷️ สแกนฉลากสินค้า']] },
  { k: 'drink', ic: '🥤', n: 'เครื่องดื่ม', d: 'กาแฟ ชา นม น้ำผลไม้', bg: '#E4DCFF', eg: 'ลาเต้ ชาเขียว นม', cats: ['เครื่องดื่ม', 'คาเฟ่/เครื่องดื่ม', 'นม/โยเกิร์ต'], tools: [['cafe', '☕ ประกอบแก้วคาเฟ่ + ขนม']] },
  { k: 'fried', ic: '🍤', n: 'อาหารทอด', d: 'KFC ไก่ทอด หมูทอด กล้วยทอด', bg: '#FFF1C9', eg: 'KFC อก น่อง ปีก', cats: ['KFC', 'ของทอด', 'กล้วยทอด/ของทอด', 'หมูปิ้ง/ข้าวเหนียว'], kw: /ทอด/, tools: [['kt', '🍌 ถุงกล้วยทอด/มันทอด'], ['mp', '🍢 หมูปิ้ง/หมูทอด + ข้าวเหนียว']] },
  { k: 'buffet', ic: '🍽️', n: 'บุฟเฟ่ต์', d: 'ชาบู หมูกระทะ ปิ้งย่าง สลัดบาร์', bg: '#E4DCFF', eg: 'หมูสไลซ์ ซาชิมิ', cats: ['บุฟเฟ่ต์', 'ร้านสเต็ก/สลัดบาร์'], sets: 1 },
  { k: 'fruit', ic: '🍎', n: 'ผลไม้', d: 'ผลไม้สด นับลูกหรือชั่งกรัม', bg: '#D3F5E7', eg: 'ทุเรียน มะม่วง', cats: ['ผลไม้'] },
  { k: 'manual', ic: '✏️', n: 'กรอกเอง', d: 'รู้ค่า kcal อยู่แล้ว', bg: '#FFFFFF' }
];
function fgFoods(g) { return FOODS.filter(x => g.cats.includes(x.cat) || (g.kw && g.kw.test(x.n) && !['ไขมัน'].includes(x.cat))); }
function fgOfFood(x) { return FG.find(g => g.cats?.includes(x.cat)) || (/ทอด/.test(x.n) ? FG.find(g => g.k === 'fried') : null); }
function foodMatch(x, q, qn) { return x.n.toLowerCase().includes(q) || (x.cat || '').includes(q) || (x.al || '').toLowerCase().includes(q) || (qn && (normTh(x.n).includes(qn) || normTh(x.al || '').includes(qn))); }
function foodBtn(x, tag) { return `<button type="button" data-act="pickFood" data-id="${x.id}">${esc(x.n)} <span class="xs muted">· ${x.d} ${x.u === 'g' ? 'g' : esc(x.un || '')} · ${n0(foodCalc(x, x.d).k)} kcal${tag ? ' · ' + tag : ''}</span></button>`; }
function foodBack(label, act, v) { return `<div class="fhead"><button class="btn sm ghost" data-act="${act}"${v != null ? ` data-v="${v}"` : ''}>‹ ${esc(label)}</button></div>`; }
function pickCard(f, s) {
  let pickHtml = '';
  if (f) {
    const qty = num(s.qty) ?? f.d; const v = foodCalc(f, qty);
    pickHtml = `<section class="card gold-edge"><b>${esc(f.n)}</b>
      <label class="f">${f.u === 'g' ? 'น้ำหนัก (กรัม)' : 'จำนวน (' + esc(f.un || 'หน่วย') + ')'}<input class="in" id="fQty" inputmode="decimal" value="${esc(s.qty ?? f.d)}"></label>
      <div class="small">≈ <b>${n0(v.k)} kcal</b> · P ${v.p} · C ${v.c} · F ${v.f} g</div>${f.qk ? `<button class="btn sm ghost" style="margin-top:8px" data-act="qkFrom" data-id="${f.id}">ปรับข้าว ไข่ น้ำมัน หรือสั่งพิเศษ ›</button>` : ''}${f.cf || f.bk ? `<button class="btn sm ghost" style="margin-top:8px" data-act="cfFrom" data-id="${f.id}">${f.cf ? 'ปรับขนาด นม ความหวาน ท็อปปิ้ง หรือเพิ่มขนม ›' : 'เพิ่มเครื่องดื่มคู่กัน ›'}</button>` : ''}<button class="btn sm ghost" style="margin-top:8px" data-act="mxFromPick" data-id="${f.id}">ใส่ลงจานทำเอง · มิกซ์กับวัตถุดิบอื่น ›</button>${f.bg ? `<button class="btn sm ghost" style="margin-top:8px" data-act="bgFrom" data-id="${f.id}">เติมเนื้อสัตว์ใส่แกงนี้ (เช่น ปลาช่อน กุ้ง) · ใส่ว่ากินไปเท่าไร ›</button>` : ''}${f.np ? `<button class="btn sm ghost" style="margin-top:8px" data-act="npFrom" data-id="${f.id}">ประกอบชุดน้ำพริก + ผักจิ้ม + ของทานเล่น ›</button>` : ''}${f.kt ? `<button class="btn sm ghost" style="margin-top:8px" data-act="ktFrom" data-id="${f.id}">ประกอบถุงของทอด ผสมหลายอย่าง · ใส่ว่ากินไปเท่าไร ›</button>` : ''}${f.mp || f.mt ? `<button class="btn sm ghost" style="margin-top:8px" data-act="mpFrom" data-id="${f.id}">${f.mt ? 'ประกอบชุดหมูทอด (ชั่งขีด) + ข้าวเหนียว · ผสมหลายแบบได้ ›' : 'ประกอบชุดหมูปิ้ง/หมูทอด + ข้าวเหนียว · ใส่ว่ากินข้าวไปเท่าไร ›'}</button>` : ''}</section>`;
  }
  return pickHtml;
}
// ค้นหาทุกหมวด: ที่เคยทาน → ของที่เคยสแกน → คลังอาหาร (บอกหมวดท้ายชื่อ) + ทางลัดเครื่องมือที่เกี่ยวข้อง
function allSearchHtml(q, qn) {
  const hh = (histItems() || []).filter(h => h.n.toLowerCase().includes(q) || (qn && normTh(h.n).includes(qn))).slice(0, 6);
  const lres = (labLib() || []).map((x, i) => ({ x, i })).filter(({ x }) => x.n.toLowerCase().includes(q) || (qn && normTh(x.n).includes(qn))).slice(0, 6);
  const res = FOODS.filter(x => foodMatch(x, q, qn)).slice(0, 40);
  const hintCafe = qn && /กาแฟ|ลาเต|อเมิกา|มอคคา|คาปู|เอสเย็น|ชาเย็น|ชานม|โกโก|มทฉ|มจฉ|มัท|ชาเขียว|สมูท|คาเฟ|เบเกอ|ควซอง|คซอง|เคก|บาวนี|มฟฟิน|คุกกี|โอเลียง|นมชมพู|ขนม|latte|mocha|coffee|americano|matcha|cafe/.test(qn);
  const hintQ = qn && /กเพา|ขาว|ผด|บอกโคล|ไขดาว|ตามสง|ราด|กวยเตยว|เสน|บหม|เยนตาโฟ|เกาเหลา|มามา|กวยจบ|วนเสน/.test(qn);
  const hintMp = qn && /หมูป|หมูทอด|หมทอด|สามชน|ซีโคง|เหนียว|เหนยว|sticky|moo ?ping/.test(qn);
  const hintKt = q && /กล้วย|เผือก|มันทอด|มันเทศทอด|ข้าวเม่า|ฟักทอง|ไข่นกกระทา|ปั่นทอด|ปั้นทอด|ของทอด|banana/.test(q);
  const hintBag = qn && /แกง|ตมม|ตมยำ|ตมขา|ตมจืด|ตมโคลง|จบฉาย|พโล|พแนง|ฉฉี|ไตปลา|ถุง|นำพิก|ผกจิม|ผกลวก/.test(qn);
  const hintLab = q && /เซเว่น|เซเวน|7-?11|711|ข้าวกล่อง|แช่แข็ง|ฉลาก|สำเร็จรูป|ซีพี|อีซี่โก|\bcp\b|ซอง|ขวด|กระป๋อง/i.test(q);
  const hintMix = qn && /มามา|ไข|ผกขม|ผกโขม|ปวยเลง|ทำเอง|ทเอง|มกซ|mix/.test(qn);
  const cmHits = qn && qn.length >= 2 ? CLEAN_MENUS.filter(m => /คลน|clean/.test(qn) || normTh(m.n + ' ' + (m.al || '')).includes(qn)).slice(0, 4) : [];
  const tools = [
    hintCafe && ['cafe', '☕ ประกอบแก้วคาเฟ่ + ขนม'], hintQ && ['quick', '🍳 ประกอบจานตามสั่ง'], hintQ && ['noodle', '🍜 ประกอบชามก๋วยเตี๋ยว'],
    hintMp && ['mp', '🍢 หมูปิ้ง/หมูทอด + ข้าวเหนียว'], hintKt && ['kt', '🍌 ถุงของทอด'], hintBag && ['bag', '🥘 กับข้าวถุง/น้ำพริก'],
    hintLab && ['label', '🏷️ สแกนฉลาก'], hintMix && ['mix', '🥣 ทำเอง · มิกซ์วัตถุดิบ']
  ].filter(Boolean);
  return `${hh.length ? `<div class="xs muted">⭐ ที่เคยทาน</div><div class="foodres">${hh.map(h => histBtn(h)).join('')}</div>` : ''}
    ${lres.length ? `<div class="xs muted">📦 ของที่เคยสแกนฉลาก</div><div class="foodres">${lres.map(({ x, i }) => `<button type="button" data-act="labPick" data-i="${i}">📦 ${esc(x.n)} <span class="xs muted">· ${n0(labPack(x).k)} kcal/แพ็ก</span></button>`).join('')}</div>` : ''}
    ${tools.length || cmHits.length ? `<div class="xs muted">เครื่องมือช่วยคำนวณ</div><div class="chips">${tools.map(([m, l]) => `<button class="chip" data-act="foodMode" data-v="${m}">${l} ›</button>`).join('')}${cmHits.map(m => `<button class="chip" data-act="cmLoad" data-k="${m.k}">🥗 ${esc(m.n)} · ${n0(cmCalc(m).k)} kcal ›</button>`).join('')}</div>` : ''}
    ${res.length ? `<div class="xs muted">คลังอาหาร</div><div class="foodres tall">${res.map(x => { const g = fgOfFood(x); return foodBtn(x, g ? g.ic + ' ' + g.n : ''); }).join('')}</div>`
      : (!hh.length && !lres.length ? '<p class="small muted" style="margin:0">ไม่พบ ลองคำอื่น · ของมีฉลากใช้ “🏷️ สแกนจากฉลาก” · หรือ “กรอกเอง”</p>' : '')}
    <button class="btn ghost" data-act="fgo" data-v="manual">✏️ กรอกเอง</button>`;
}
function foodModeChips() {
  // หัวของหน้าเครื่องมือ (ถ่ายรูป สแกนฉลาก ประกอบจาน ฯลฯ): ปุ่มกลับ + ชื่อเครื่องมือ
  const T = { plate: '📎 แนบรูปอาหาร', label: '🏷️ สแกนจากฉลาก', mix: '🥣 ทำเอง · มิกซ์วัตถุดิบ', quick: '🍳 ประกอบจานตามสั่ง', noodle: '🍜 ประกอบชามก๋วยเตี๋ยว', cafe: '☕ ประกอบแก้วคาเฟ่ + ขนม', mp: '🍢 หมูปิ้ง/หมูทอด + ข้าวเหนียว', kt: '🍌 ถุงกล้วยทอด/ของทอด', bag: '🥘 กับข้าวถุง/น้ำพริก', manual: '✏️ กรอกเอง' };
  const g = FG.find(x => x.k === sheet.grp && x.cats);
  return `<div class="fhead"><button class="btn sm ghost" data-act="fBack">‹ ${g ? esc(g.n) : 'หมวดอาหาร'}</button><b>${T[sheet.mode] || ''}</b></div>`;
}
/* ---------- ⭐ อาหารที่เคยทาน: ดึงจากบันทึกเดิม 90 วัน (อ่านอย่างเดียว ไม่แก้ข้อมูลเก่า) ---------- */
function histItems() { return S.hist?.pid === S.view ? S.hist.items : null; }
const histKey = n => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
// ตัวคูณที่ใช้ตอนกินซ้ำ (hm) · รายการเก่าที่ไม่มี hm ดูจาก "×1.5" ท้ายรายละเอียด
function histHm(it) { if (+it?.hm > 0) return +it.hm; const m = String(it?.qs || '').match(/×\s*([\d.]+)\s*$/); return m && +m[1] > 0 ? +m[1] : 1; }
const histQs = it => String(it?.qs || '').replace(/\s*×\s*[\d.]+\s*$/, '');
function histVar(h) { const v = h?.vars?.[sheet?.hvar || 0] || h?.vars?.[0]; return v || (h ? { it: h.it, k: h.k, last: h.last, cnt: h.cnt } : null); }
const H_MUL2 = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1 ที่'], [1.25, '1¼'], [1.5, '1½'], [2, '2 ที่']];
const fracTxt = m => (H_MUL2.find(x => x[0] === m)?.[1]) || `×${m}`;
async function loadHist(force) {
  const pid = S.view; if (!pid) return;
  if (!force && S.hist?.pid === pid && Date.now() - S.hist.at < 5 * 60000) return;
  const a = addDays(todayStr(), -90), b = addDays(todayStr(), 1);
  let docs = [];
  const pinP = get(D('people', pid, 'days', '_pins')).then(x => { S.pins = { pid, list: x?.list || [] }; }).catch(e => console.warn('pins', e));
  try { docs = await list(fb.query(C('people', pid, 'days'), fb.where(fb.documentId(), '>=', a), fb.where(fb.documentId(), '<=', b))); }
  catch (e) { console.warn('hist', e); }
  await pinP;
  // รวมเป็นเมนูเดียวตามชื่อ (กินกี่ปริมาณก็นับเป็นเมนูเดิม) · เก็บ "แบบที่เคยบันทึก" แยกตาม kcal ต่อ 1 ที่ ไว้ให้เลือก
  const map = new Map();
  for (const d of docs) {
    if (!/^\d{4}-\d\d-\d\d$/.test(d.id)) continue;
    for (const m of MEALS) for (const it of (d.meals?.[m] || [])) {
      if (!it?.n || !(+it.k >= 0)) continue;
      const key = histKey(it.n), bk = Math.round((+it.k || 0) / histHm(it));
      const t = (d.id || '') + String(it.t || '').padStart(14, '0');
      let h = map.get(key);
      if (!h) { h = { n: String(it.n).trim(), k: bk, cnt: 0, last: d.id, t: '', meal: m, it, vm: new Map() }; map.set(key, h); }
      if (itPh(it) && t > (h.pt || '')) { h.pt = t; h.ph = itPh(it); }
      h.cnt++; if (t > h.t) Object.assign(h, { t, last: d.id, meal: m, it, k: bk, n: String(it.n).trim() });
      const vk = FOOD[it.id] ? 'db' : bk, v = h.vm.get(vk);
      if (!v) h.vm.set(vk, { it, k: bk, last: d.id, t, cnt: 1 }); else { v.cnt++; if (t > v.t) Object.assign(v, { it, last: d.id, t }); }
    }
  }
  const items = [...map.values()].map(({ vm, ...h }) => ({ ...h, vars: [...vm.values()].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 6) }));
  if (S.view !== pid) return;
  const keep = sheet?.kind === 'food' && sheet.hpick != null ? histKey(histItems()?.[sheet.hpick]?.n) : null;
  S.hist = { pid, at: Date.now(), raw: items, items: histMerge(items) };
  if (keep) { const i = S.hist.items.findIndex(h => histKey(h.n) === keep); sheet.hpick = i < 0 ? null : i; }
  if (sheet?.kind === 'editFood') { readPinName(); refreshSheet(editFoodBody()); fillThumbs($('#sheetBody')); }
  if (sheet?.kind === 'food' && (sheet.mode === 'hist' || (sheet.mode === 'db' && !sheet.grp && !sheet.pick))) redrawFood();
  else if (plFresh() && document.activeElement?.id !== 'plHint') { plRead(); redrawFood(); }
}
/* ---------- 📌 เมนูที่จำไว้: กดจำเอง เก็บถาวร (ไม่หมดอายุ 90 วัน) ที่ people/{คนที่ดูอยู่}/days/_pins ---------- */
const PIN_MAX = 60;
const itPh = it => it?.ph?.length ? it.ph : it?.rph?.length ? it.rph : null;
const pinList = () => (S.pins?.pid === S.view ? S.pins.list : []);
// หาเมนูที่จำไว้จากชื่อ (o = ชื่อเดิมก่อนตั้งชื่อใหม่ตอนกดจำ)
function pinOf(n) { const k = histKey(n); return pinList().find(p => histKey(p.n) === k) || pinList().find(p => p.o === k) || null; }
function histMerge(raw) {
  const out = raw.map(h => ({ ...h }));
  for (const p of pinList()) {
    const it = p.it; if (!it) continue;
    const key = histKey(p.n), k = Math.round((+it.k || 0) / histHm(it));
    let h = out.find(x => histKey(x.n) === key);
    // รายการต้นทางที่ตั้งชื่อใหม่แล้ว และมีครั้งเดียว ไม่ต้องขึ้นซ้ำสองปุ่ม
    if (p.o && p.o !== key) { const j = out.findIndex(x => histKey(x.n) === p.o && x.cnt === 1); if (j >= 0) { const [o] = out.splice(j, 1); if (!h) { h = { ...o, vars: [] }; out.push(h); } } }
    if (!h) { h = { cnt: 0, last: p.d || '', t: '', meal: p.m || '', vars: [] }; out.push(h); }
    const old = h.vars.find(v => v.k === k);
    Object.assign(h, { pin: 1, pat: p.at || 0, n: p.n, it, k, ph: itPh(it) || h.ph, vars: [{ it, k, last: old?.last || p.d || h.last, t: old?.t || '', cnt: old?.cnt || 1 }, ...h.vars.filter(v => v !== old && !FOOD[it.id])] });
  }
  return out;
}
// จำ/เลิกจำ: อ่านของล่าสุดก่อนเขียนเสมอ (transaction) กดจากหลายเครื่องรายการก็ไม่ทับกัน
async function setPins(recs, off) {
  const pid = S.view, keys = [...recs.map(r => histKey(r.n)), ...(off || []).map(histKey)]; let list = [];
  const ref = D('people', pid, 'days', '_pins');
  try {
    await fb.runTransaction(db, async tx => {
      const x = await tx.get(ref); list = [...recs, ...((x.exists() ? x.data().list : null) || []).filter(p => !keys.includes(histKey(p.n)))];
      if (recs.length && list.length > PIN_MAX) throw new Error('PIN_MAX');
      tx.set(ref, { list, at: Date.now() });
    });
  } catch (e) { console.error(e); toast(e.message === 'PIN_MAX' ? `จำได้สูงสุด ${PIN_MAX} เมนู เลิกจำบางเมนูก่อน` : 'จำเมนูไม่สำเร็จ ลองใหม่อีกครั้ง', 3500); return false; }
  S.pins = { pid, list };
  if (S.hist?.pid === pid && S.hist.raw) S.hist.items = histMerge(S.hist.raw);
  return true;
}
function pinRec(src, name, ph) {
  const { t, by, rep, rph, ph: ph0, ...it } = JSON.parse(JSON.stringify(src)), n = String(name || src.n || '').trim().slice(0, 80);
  const pic = ph0?.length ? ph0 : rph?.length ? rph : ph; if (pic?.length) it.ph = pic;
  it.n = n; const o = histKey(src.n), r = { n, it, at: Date.now(), d: ui.date }; if (o !== histKey(n)) r.o = o; return r;
}
const pinNewBtn = () => `<button type="button" class="chip pinbtn" data-act="pinNew" aria-pressed="${!!sheet.pinNew}">${sheet.pinNew ? '📌 จะจำเมนูนี้ไว้' : '📌 จำเมนูนี้ไว้ ครั้งหน้าไม่ต้องถ่ายใหม่'}</button>`;
const readPinName = () => { const e = $('#pinName'); if (e && sheet) sheet.pinName = e.value; };
const plFresh = () => sheet?.kind === 'food' && sheet.mode === 'plate' && !sheet.ph?.length && !sheet.pendImgs?.length && !sheet.pl?.items?.length && !sheet.pl?.busy;
function histSorted(by) { const L = [...(histItems() || [])]; return by === 'cnt' ? L.sort((x, y) => y.cnt - x.cnt || y.t.localeCompare(x.t)) : by === 'pin' ? L.filter(x => x.pin).sort((x, y) => y.pat - x.pat) : L.sort((x, y) => y.t.localeCompare(x.t)); }
function histBtn(h) { const i = (histItems() || []).indexOf(h), ph = h.ph; return `<button type="button" class="hbtn" data-act="hPick" data-i="${i}">${ph?.length ? `<img class="hpic" data-photo="${ph[0]}" alt="">` : ''}<span>${h.pin ? '📌' : '⭐'} ${esc(h.n)} <span class="xs muted">· ${n0(h.k)} kcal${h.cnt ? ` · กิน ${h.cnt} ครั้ง · ล่าสุด ${thDate(h.last)}` : ' · จำไว้'}</span></span></button>`; }
function histStripHtml() {
  const L = histItems();
  if (!L) return `<div class="xs muted">⭐ กำลังโหลดอาหารที่เคยทาน…</div>`;
  if (!L.length) return '';
  const pins = histSorted('pin'), top = [...pins, ...histSorted('cnt').filter(h => !h.pin).slice(0, Math.max(6, 12 - pins.length))];
  return `<div class="between"><b class="small">${pins.length ? '📌 จำไว้ · ' : ''}⭐ กินบ่อย ไม่ต้องถ่ายใหม่</b><button class="btn sm ghost" data-act="fgo" data-v="hist">ดูทั้งหมด ›</button></div>
    <div class="fcards">${top.map(h => { const i = L.indexOf(h); return `<div class="fcard"><button type="button" class="fc-main" data-act="hPick" data-i="${i}" aria-label="เลือกปริมาณ ${esc(h.n)}"><span class="fc-pic">${h.ph?.length ? `<img data-photo="${h.ph[0]}" alt="">` : '<i aria-hidden="true">🍽️</i>'}${h.pin ? '<em aria-label="จำไว้">📌</em>' : ''}</span><b>${esc(h.n)}</b><span class="xs muted">${n0(h.k)} kcal</span></button><button type="button" class="fc-add" data-act="hQuick" data-i="${i}" aria-label="เพิ่ม ${esc(h.n)} ลงมื้อ${esc(sheet.meal)}">+ เพิ่มเลย</button></div>`; }).join('')}</div>
    <p class="xs muted" style="margin:0">แตะรูป = เลือกปริมาณ/มื้อ · <b>+ เพิ่มเลย</b> = ลงมื้อ<b>${esc(sheet.meal)}</b>ทันที ตาม kcal บนการ์ด</p>`;
}
function histSheetBody() {
  const s = sheet, L = histItems();
  const h = s.hpick != null && L ? L[s.hpick] : null;
  if (h) {
    const v = histVar(h), it = v.it, f = FOOD[it.id] && it.q != null ? FOOD[it.id] : null, ph = itPh(it) || h.ph;
    let qtyHtml, val;
    if (f) {
      const qty = num(s.hq) ?? r1(+it.q || f.d); val = foodCalc(f, qty > 0 ? qty : 0); const st = f.u === 'g' ? 10 : 1;
      qtyHtml = `<div class="small"><b>กินครั้งนี้เท่าไร</b> <span class="xs muted">(ครั้งก่อน ${esc(r1(+it.q))} ${f.u === 'g' ? 'g' : esc(mxShort(f.un || ''))})</span></div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap"><button class="btn sm ghost" data-act="hQ" data-v="-${st}" aria-label="ลด">−</button><input class="in" id="hQty" inputmode="decimal" value="${esc(s.hq ?? r1(+it.q))}" style="width:80px;padding:8px;text-align:center" aria-label="ปริมาณ"><span class="small">${f.u === 'g' ? 'g' : esc(mxShort(f.un || ''))}</span><button class="btn sm ghost" data-act="hQ" data-v="${st}" aria-label="เพิ่ม">+</button></div>`;
    } else {
      const m = s.hmul || 1, hm = histHm(it), b = x => r1((+it[x] || 0) / hm * m);
      val = { k: Math.round((+it.k || 0) / hm * m), p: b('p'), c: b('c'), f: b('f') };
      qtyHtml = `<div class="small"><b>กินครั้งนี้เท่าไร</b> <span class="xs muted">(1 ที่ = ${n0((+it.k || 0) / hm)} kcal${hm !== 1 ? ` · ครั้งนั้นกิน ${fracTxt(hm)}` : ''})</span></div>
        <div class="chips">${H_MUL2.map(([x, l]) => `<button class="chip" data-act="hMul" data-v="${x}" aria-pressed="${x === m}">${l}</button>`).join('')}</div>
        <div class="row" style="gap:6px;align-items:center"><button class="btn sm ghost" data-act="hStep" data-v="-0.25" aria-label="ลดทีละ ¼">− ¼</button><b style="min-width:64px;text-align:center">${esc(fracTxt(m))}${H_MUL2.some(x => x[0] === m) ? '' : ' ที่'}</b><button class="btn sm ghost" data-act="hStep" data-v="0.25" aria-label="เพิ่มทีละ ¼">+ ¼</button></div>`;
    }
    const adj = it.src === 'mix' && it.opt?.items?.length ? '<button class="btn sm ghost" data-act="hMix">🍳 ปรับวัตถุดิบ + / − (เช่น ไข่ 1 หรือ 3 ฟอง) ›</button>'
      : it.src === 'quick' && it.opt ? '<button class="btn sm ghost" data-act="hBuild" data-v="quick">🍳 ปรับรายละเอียด (ข้าว ไข่ น้ำมัน กินไปเท่าไร) ›</button>'
      : it.src === 'noodle' && it.opt ? '<button class="btn sm ghost" data-act="hBuild" data-v="noodle">🍜 ปรับรายละเอียด (ขนาด ท็อปปิ้ง น้ำซุป) ›</button>' : '';
    return `${foodBack('อาหารที่เคยทาน', 'hUnpick')}<section class="card gold-edge">${ph?.length ? `<div class="foodpic sm"><button type="button" data-act="viewPhoto" data-id="${ph[0]}" data-set="${ph.join(',')}" data-i="0" aria-label="ดูรูปครั้งก่อน"><img data-photo="${ph[0]}" alt=""></button><span class="fp-wait">รูปครั้งก่อน</span></div>` : ''}<b>${h.pin ? '📌' : '⭐'} ${esc(h.n)}</b>
      <span class="xs muted">${histQs(it) ? esc(histQs(it)) + ' · ' : ''}${h.cnt ? `กินไปแล้ว ${h.cnt} ครั้ง · ล่าสุด ${thDate(h.last)}${h.meal ? ` (${esc(h.meal)})` : ''}` : 'เมนูที่จำไว้'}</span>
      ${h.vars?.length > 1 && !f ? `<div class="xs muted" style="margin-top:4px">แบบที่เคยบันทึก (เลือกเป็นตัวตั้งต้น)</div><div class="chips">${h.vars.map((x, i) => `<button class="chip" data-act="hVar" data-v="${i}" aria-pressed="${x === v}">${n0(x.k)} kcal/ที่ · ${thDate(x.last)}${x.cnt > 1 ? ` · ${x.cnt} ครั้ง` : ''}</button>`).join('')}</div>` : ''}
      ${qtyHtml}
      <div class="small">≈ <b>${n0(val.k)} kcal</b> · P ${val.p} · C ${val.c} · F ${val.f} g</div>${adj}<button type="button" class="chip pinbtn" data-act="hPin" aria-pressed="${!!h.pin}">${h.pin ? '📌 จำไว้แล้ว · แตะเพื่อเลิกจำ' : '📌 จำเมนูนี้ไว้'}</button></section>
      ${mealSel()}${photoPicker('รูปจาน (ไม่ใส่ก็ได้)')}
      <button class="btn pri block" data-act="saveFood">บันทึก</button>`;
  }
  const by = s.hby || 'last', q = (s.q || '').trim().toLowerCase(), qn = normTh(q);
  const items = L ? histSorted(by).filter(x => !q || x.n.toLowerCase().includes(q) || (qn && normTh(x.n).includes(qn))) : [];
  return `${foodBack('หมวดอาหาร', 'fgo', '')}<h2 style="margin:-4px 0 0">⭐ อาหารที่เคยทาน</h2>
    <p class="xs muted" style="margin:0">แอปจำให้อัตโนมัติจาก 90 วันล่าสุด · เมนูที่กด 📌 จำไว้ จะอยู่ตลอดจนกว่าจะเลิกจำ</p>
    <div class="chips">${[['last', 'ล่าสุด'], ['cnt', 'กินบ่อยสุด'], ['pin', '📌 ที่จำไว้']].map(([k, l]) => `<button class="chip" data-act="hSort" data-v="${k}" aria-pressed="${k === by}">${l}</button>`).join('')}</div>
    <label class="f">ค้นหาในที่เคยทาน<input class="in" id="fSearch" value="${esc(s.q || '')}" placeholder="เช่น กะเพรา" autocomplete="off"></label>
    ${!L ? '<p class="small muted" style="margin:0">กำลังโหลด…</p>' : items.length ? `<div class="foodres tall">${items.slice(0, 80).map(x => histBtn(x)).join('')}</div>` : `<p class="small muted" style="margin:0">${by === 'pin' && !q ? 'ยังไม่มีเมนูที่จำไว้ แตะเมนูในรายการแล้วกด 📌 จำเมนูนี้ไว้' : L.length ? 'ไม่พบ ลองคำอื่น' : 'ยังไม่มีประวัติ บันทึกอาหารครั้งแรกแล้วจะขึ้นที่นี่อัตโนมัติ'}</p>`}`;
}
// ตัวรายการจากประวัติ: คัดลอกค่าเดิม (ไม่รวมรูปเก่า) แล้วคูณตามปริมาณที่เลือก
function histItemOut(h, m, qtyIn) {
  const v = histVar(h), { ph, rph, t, by, rep, hm: _hm, ...base } = v.it, old = itPh(v.it) || h.ph, pic = old?.length ? { rph: old } : {}, f = FOOD[base.id] && base.q != null ? FOOD[base.id] : null;
  if (f) { const qty = num(qtyIn) ?? +base.q; if (!(qty > 0)) return null; return { id: f.id, n: base.n, q: qty, qs: qty + ' ' + (f.u === 'g' ? 'g' : (f.un || '')), ...foodCalc(f, qty), rep: 1, ...pic }; }
  const hm = histHm(v.it), o = JSON.parse(JSON.stringify(base)), x = k => (+base[k] || 0) / hm * m; o.n = String(base.n || '').trim();
  o.k = Math.round(x('k')); o.p = r1(x('p')); o.c = r1(x('c')); o.f = r1(x('f'));
  const qs = histQs(base); o.qs = m !== 1 ? `${qs || '1 ที่'} ×${m}` : qs; if (+base.q) o.q = r1(+base.q / hm * m);
  if (m !== 1) o.hm = m; o.rep = 1; return Object.assign(o, pic);
}
/* ---------- จานด่วน / ก๋วยเตี๋ยว: เลือกเหมือนสั่งที่ร้าน แอปคำนวณ kcal ให้ ---------- */
const QK_DEF = { style: 'krapao', protein: 'porkmince', size: 1, oil: 1, rice: 'white', riceG: 200, ate: 100, egg: 'fried', eggN: 1, prikpla: 0 };
const ND_DEF = { type: 'lek', soup: 'clear', tops: ['pork', 'ball'], size: 1, sip: 1, sugar: 0, peanut: 0, kakmoo: 0, garlic: 0 };
function lsGet(k, d) { try { return { ...d, ...(JSON.parse(localStorage.getItem(k) || 'null') || {}) }; } catch (e) { return { ...d }; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ไม่มี storage ก็ใช้ต่อได้ */ } }
function qkState() { if (!sheet.qk) sheet.qk = lsGet('oc_quick', QK_DEF); return sheet.qk; }
function ndState() { if (!sheet.nd) sheet.nd = lsGet('oc_noodle', ND_DEF); return sheet.nd; }
function optChips(list, cur, act, key, sub) {
  return `<div class="chips">${list.map(x => `<button class="chip" data-act="${act}" data-k="${key}" data-v="${x.k}" aria-pressed="${String(cur) === String(x.k)}">${esc(x.n)}${sub && x.k2 != null ? ` <span class="xs" style="opacity:.7">${n0(x.k2)}</span>` : ''}</button>`).join('')}</div>`;
}
function totalBox(r) {
  return `<section class="card gold-edge"><b>${esc(r.name)}</b><div class="xs muted">${esc(r.desc)}</div>
    <div style="margin-top:6px"><span class="big">${n0(r.k)}</span> <span class="muted">kcal</span></div>
    <div class="small">โปรตีน ${r.p} g · คาร์บ ${r.c} g · ไขมัน ${r.f} g</div></section>`;
}
function quickSheetBody() {
  const st = qkState(), r = quickCalc(st), lb = t => `<div class="small"><b>${t}</b></div>`;
  return `${foodModeChips()}
    <p class="xs muted" style="margin:0">เลือกเหมือนสั่งร้านตามสั่ง แอปรวม kcal ให้ · ตัวเลขเล็กบนปุ่มคือ kcal ของส่วนนั้น</p>
    ${lb('1. เมนูผัด')}${optChips(QUICK.styles, st.style, 'qkSet', 'style')}
    ${lb('2. เนื้อสัตว์ (หรือไม่ใส่ = ผักล้วน)')}${optChips(QUICK.proteins, st.protein, 'qkSet', 'protein', 1)}
    ${optChips(QUICK.size, st.size, 'qkSet', 'size')}
    ${lb('3. ข้าว')}${optChips(QUICK.riceG, st.riceG, 'qkSet', 'riceG')}
    ${+st.riceG ? `${optChips(QUICK.riceType, st.rice, 'qkSet', 'rice')}<div class="xs muted">กินข้าวไป</div>${optChips(QUICK.ate, st.ate, 'qkSet', 'ate')}` : ''}
    ${lb('4. ไข่')}${optChips(QUICK.eggs, st.egg, 'qkSet', 'egg', 1)}
    ${st.egg !== 'none' ? optChips(NOODLE.eggN, st.eggN, 'qkSet', 'eggN') : ''}
    ${lb('5. สั่งเพิ่ม')}${optChips(QUICK.oilLv, st.oil, 'qkSet', 'oil')}
    <div class="chips"><button class="chip" data-act="qkSet" data-k="prikpla" data-v="${+st.prikpla ? 0 : 1}" aria-pressed="${!!+st.prikpla}">พริกน้ำปลา</button></div>
    ${totalBox(r)}${mealSel()}${photoPicker('รูปจาน')}
    <button class="btn pri block" data-act="saveBuilt" data-v="quick">บันทึกจานนี้</button>`;
}
function noodleSheetBody() {
  const st = ndState(), r = noodleCalc(st), sp = NOODLE.soups.find(x => x.k === st.soup) || NOODLE.soups[0], lb = t => `<div class="small"><b>${t}</b></div>`;
  return `${foodModeChips()}
    <p class="xs muted" style="margin:0">เลือกเส้น น้ำ และของใส่เหมือนสั่งที่ร้าน · ของใส่เลือกได้หลายอย่าง · ตัวเลขเล็กคือ kcal</p>
    ${lb('1. เส้น')}${optChips(NOODLE.types, st.type, 'ndSet', 'type', 1)}
    ${lb('2. น้ำ / แบบ')}${optChips(NOODLE.soups, st.soup, 'ndSet', 'soup', 1)}
    ${sp.dry ? '' : `<div class="xs muted">น้ำซุป</div>${optChips(NOODLE.sip, st.sip, 'ndSet', 'sip')}`}
    ${lb('3. ของใส่')}<div class="chips">${NOODLE.tops.map(x => `<button class="chip" data-act="ndTop" data-v="${x.k}" aria-pressed="${(st.tops || []).includes(x.k)}">${esc(x.n)} <span class="xs" style="opacity:.7">${n0(x.k2)}</span></button>`).join('')}</div>
    ${(st.tops || []).includes('egg') ? `<div class="xs muted">ไข่กี่ฟอง</div>${optChips(NOODLE.eggN, st.eggN || 1, 'ndSet', 'eggN')}` : ''}
    ${lb('4. ขนาด')}${optChips(NOODLE.size, st.size, 'ndSet', 'size')}
    ${lb('5. ปรุงเพิ่ม')}<div class="xs muted">น้ำตาล (ช้อนชา)</div>${optChips([{ k: 0, n: 'ไม่ใส่' }, { k: 1, n: '1' }, { k: 2, n: '2' }], st.sugar, 'ndSet', 'sugar')}
    <div class="xs muted">ถั่วลิสงป่น (ช้อนชา)</div>${optChips([{ k: 0, n: 'ไม่ใส่' }, { k: 1, n: '1' }, { k: 2, n: '2' }], st.peanut, 'ndSet', 'peanut')}
    <div class="chips"><button class="chip" data-act="ndSet" data-k="kakmoo" data-v="${+st.kakmoo ? 0 : 1}" aria-pressed="${!!+st.kakmoo}">กากหมูเจียว</button><button class="chip" data-act="ndSet" data-k="garlic" data-v="${+st.garlic ? 0 : 1}" aria-pressed="${!!+st.garlic}">กระเทียมเจียวเพิ่ม</button></div>
    ${totalBox(r)}${mealSel()}${photoPicker('รูปชาม')}
    <button class="btn pri block" data-act="saveBuilt" data-v="noodle">บันทึกชามนี้</button>`;
}
/* ---------- คาเฟ่: กาแฟ ชา นม น้ำ + เบเกอรี่ ---------- */
const CF_DEF = { drink: 'americano', temp: 'iced', size: 1, milk: 'whole', sweet: 0, extras: [], drank: 100, noDrink: 0, bk: {}, share: 100 };
function cfState() { if (!sheet.cf) { sheet.cf = lsGet('oc_cafe', CF_DEF); sheet.cf.bk = {}; sheet.cf.share = 100; sheet.cf.noDrink = 0; } return sheet.cf; }
function cfBakery(st) { return Object.entries(st.bk || {}).filter(([, n]) => n > 0).map(([k, n]) => ({ k, ...bakeryCalc(k, n, st.share) })).filter(x => x.name); }
function cafeSheetBody() {
  const st = cfState(), d = CAFE.drinks.find(x => x.k === st.drink) || CAFE.drinks[0], r = cafeCalc(st), bks = cfBakery(st), lb = t => `<div class="small"><b>${t}</b></div>`;
  const on = !+st.noDrink, TL = cafeTemps(d);
  const tot = [...(on ? [r] : []), ...bks].reduce((a, x) => ({ k: a.k + x.k, p: r1(a.p + x.p), c: r1(a.c + x.c), f: r1(a.f + x.f) }), { k: 0, p: 0, c: 0, f: 0 });
  const drinkUi = on ? `
    ${CAFE.groups.map(g => `<div class="xs muted">${g.n}</div><div class="chips">${CAFE.drinks.filter(x => x.g === g.k).map(x => `<button class="chip" data-act="cfSet" data-k="drink" data-v="${x.k}" aria-pressed="${st.drink === x.k}">${esc(x.n)}</button>`).join('')}</div>`).join('')}
    ${d.fix ? '' : `${lb('2. ร้อน / เย็น / ปั่น และขนาดแก้ว')}${optChips(TL, r.temp, 'cfSet', 'temp')}${optChips(CAFE.sizes, st.size, 'cfSet', 'size')}`}
    ${d.milk ? `${lb('3. นม')}${optChips(CAFE.milks, st.milk, 'cfSet', 'milk')}` : ''}
    ${d.nosw ? '' : `${lb('4. ความหวาน')}${optChips(CAFE.sweets, st.sweet ?? d.sw0, 'cfSet', 'sweet')}`}
    ${lb('5. เพิ่มท็อปปิ้ง')}<div class="chips">${CAFE.extras.map(x => `<button class="chip" data-act="cfEx" data-v="${x.k}" aria-pressed="${(st.extras || []).includes(x.k)}">${esc(x.n)} <span class="xs" style="opacity:.7">${n0(x.k2)}</span></button>`).join('')}</div>
    <div class="xs muted">ดื่มไป</div>${optChips(CAFE.drank, st.drank, 'cfSet', 'drank')}` : '';
  return `${foodModeChips()}
    <p class="xs muted" style="margin:0">เลือกเหมือนสั่งที่ร้านคาเฟ่ แอปรวม kcal ให้ · ขนมแตะซ้ำเพื่อเพิ่มจำนวน (สูงสุด 3 แล้ววนกลับเป็น 0)</p>
    ${lb('1. เครื่องดื่ม')}<div class="chips"><button class="chip" data-act="cfSet" data-k="noDrink" data-v="${on ? 1 : 0}" aria-pressed="${!on}">ไม่สั่งเครื่องดื่ม (บันทึกแค่ขนม)</button></div>
    ${drinkUi}
    ${lb('6. เบเกอรี่ / ขนม')}<div class="chips">${CAFE.bakery.map(x => { const n = +(st.bk || {})[x.k] || 0; return `<button class="chip" data-act="cfBk" data-v="${x.k}" aria-pressed="${n > 0}">${n > 1 ? `×${n} ` : ''}${esc(x.n)} <span class="xs" style="opacity:.7">${n0(x.k2)}</span></button>`; }).join('')}</div>
    ${bks.length ? `<div class="xs muted">กินขนมกี่ส่วน</div>${optChips(CAFE.share, st.share, 'cfSet', 'share')}<div class="chips"><button class="chip" data-act="cfBkClr">ล้างขนมที่เลือก</button></div>` : ''}
    <section class="card gold-edge">${on ? `<div><b>${esc(r.name)}</b> <span class="small">${n0(r.k)} kcal</span><div class="xs muted">${esc(r.desc)}</div></div>` : ''}
      ${bks.map(x => `<div style="margin-top:4px"><b>${esc(x.name)}</b> <span class="small">${n0(x.k)} kcal</span>${x.desc !== 'เบเกอรี่/ขนม' ? `<div class="xs muted">${esc(x.desc)}</div>` : ''}</div>`).join('')}
      <div style="margin-top:6px"><span class="big">${n0(tot.k)}</span> <span class="muted">kcal รวม</span></div>
      <div class="small">โปรตีน ${tot.p} g · คาร์บ ${tot.c} g · ไขมัน ${tot.f} g</div></section>
    ${mealSel()}${photoPicker('รูปแก้ว/ขนม')}
    <button class="btn pri block" data-act="saveCafe" ${on || bks.length ? '' : 'disabled'}>บันทึก${on ? 'เครื่องดื่ม' : ''}${on && bks.length ? ' + ' : ''}${bks.length ? 'ขนม' : ''}</button>`;
}
async function saveCafe() {
  const s = sheet, st = cfState(), meal = $('#fMeal').value, on = !+st.noDrink, items = [], now = Date.now();
  if (on) { const r = cafeCalc(st); items.push({ n: r.name, q: 1, qs: r.desc, k: r.k, p: r.p, c: r.c, f: r.f, src: 'cafe', opt: { drink: st.drink, temp: r.temp, size: st.size, milk: st.milk, sweet: st.sweet, extras: [...(st.extras || [])], drank: st.drank } }); }
  cfBakery(st).forEach(x => items.push({ n: x.name, q: 1, qs: x.desc, k: x.k, p: x.p, c: x.c, f: x.f, src: 'bakery' }));
  if (!items.length) return toast('เลือกเครื่องดื่มหรือขนมก่อน');
  items.forEach((it, i) => { it.t = now + i; it.by = S.me.role; });
  if (s.ph?.length) items[0].ph = s.ph;
  const { bk, share, noDrink, ...keep } = st; lsSet('oc_cafe', keep);
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(...items); });
  const k = items.reduce((a, x) => a + x.k, 0);
  closeSheet(); toast(`บันทึก ${items.length} รายการ ${n0(k)} kcal`); render();
}
/* ---------- หมูปิ้ง + ข้าวเหนียว: นับไม้ และใส่ว่ากินข้าวเหนียวไปเท่าไร ---------- */
const MP_DEF = { cnt: { std: 3 }, mt: {}, riceG: 100, ate: 100, fromLeft: 0 };
function mpState() { if (!sheet.mp) { sheet.mp = lsGet('oc_mp', MP_DEF); sheet.mp.cnt = { ...(sheet.mp.cnt || {}) }; sheet.mp.mt = { ...(sheet.mp.mt || {}) }; sheet.mp.fromLeft = 0; if (sheet.mp.ate == null) sheet.mp.ate = 100; } return sheet.mp; }
// ข้าวเหนียวที่กินเหลือไว้ (จำในเครื่องนี้ 3 วัน) ให้กดบันทึกส่วนที่เหลือได้ทีหลังในมื้อถัดไป
function mpLeft() { const l = lsGet('oc_mp_left', {}); return +l.g > 0 && Date.now() - (+l.t || 0) < 3 * 864e5 ? l : null; }
function mpSheetBody() {
  const st = mpState(), r = mpCalc(st), lb = t => `<div class="small"><b>${t}</b></div>`, left = mpLeft();
  const bags = [...MOOPING.bags]; const bagOn = st.fromLeft ? null : bags.find(x => x.k === +st.riceG);
  const ateOn = MOOPING.ate.find(x => x.k === +st.ate);
  return `${foodModeChips()}
    <p class="xs muted" style="margin:0">นับไม้หมูปิ้ง / ใส่หมูทอดเป็นขีดตามที่แม่ค้าชั่ง แล้วใส่ว่าข้าวเหนียวถุงนั้นกินไปเท่าไร แอปคิด kcal ตามที่กินจริง</p>
    ${lb('1. หมูปิ้ง (กด + / − เพื่อนับไม้ ผสมหลายแบบได้)')}
    ${MOOPING.types.map(x => { const n = +(st.cnt || {})[x.k] || 0; return `<div class="between" style="align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><div><b class="small">${esc(x.n)}</b> <span class="xs muted">${esc(x.d)} · ${n0(x.k2)} kcal</span></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ghost" data-act="mpCnt" data-k="${x.k}" data-v="-1" aria-label="ลด ${esc(x.n)}" ${n ? '' : 'disabled'}>−</button><b style="min-width:22px;text-align:center">${n}</b><button class="btn sm ghost" data-act="mpCnt" data-k="${x.k}" data-v="1" aria-label="เพิ่ม ${esc(x.n)}">+</button></div></div>`; }).join('')}
    ${lb('2. หมูทอด · ชั่งเป็นขีด (1 ขีด = 100 g · กด + / − ทีละครึ่งขีด หรือพิมพ์เอง เช่น 0.7)')}
    ${MOOPING.fried.map(x => { const v = Math.round((+(st.mt || {})[x.k] || 0) * 100) / 100; return `<div class="between" style="align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><div><b class="small">${esc(x.n)}</b> <span class="xs muted">${esc(x.d)} · ${n0(x.k2)} kcal/ขีด</span></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ghost" data-act="mtCnt" data-k="${x.k}" data-v="-1" aria-label="ลด ${esc(x.n)} ครึ่งขีด" ${v ? '' : 'disabled'}>−</button><input class="in" data-mtk="${x.k}" inputmode="decimal" aria-label="${esc(x.n)} กี่ขีด" style="width:58px;text-align:center;padding:6px 4px" value="${v || ''}" placeholder="0"><button class="btn sm ghost" data-act="mtCnt" data-k="${x.k}" data-v="1" aria-label="เพิ่ม ${esc(x.n)} ครึ่งขีด">+</button></div></div>`; }).join('')}
    ${lb('3. ข้าวเหนียว · ถุงที่ซื้อมา')}
    <div class="chips">${bags.map(x => `<button class="chip" data-act="mpSet" data-k="riceG" data-v="${x.k}" aria-pressed="${bagOn?.k === x.k}">${esc(x.n)}</button>`).join('')}${left ? `<button class="chip" data-act="mpLeft" aria-pressed="${!!st.fromLeft}">ที่เหลือจาก${left.m ? 'มื้อ' + esc(left.m) : 'ครั้งก่อน'}${left.d && left.d !== ui.date ? ' ' + thDate(left.d) : ''} ~${n0(left.g)} g</button>` : ''}</div>
    ${+st.riceG ? `<label class="f">หรือใส่น้ำหนักทั้งถุงเอง (กรัม · ถ้าชั่งได้)<input class="in" id="mpRiceG" inputmode="numeric" value="${esc(st.riceG)}"></label>
    ${lb('4. กินข้าวเหนียวไปเท่าไร')}${optChips(MOOPING.ate, ateOn ? ateOn.k : '', 'mpSet', 'ate')}
    <label class="f">หรือใส่เป็น % ที่กิน<input class="in" id="mpAte" inputmode="numeric" value="${esc(st.ate)}"></label>
    <p class="xs muted" style="margin:0">กินจริง ≈ <b>${n0(r.g)} g</b>${r.left > 0 ? ` · เหลือ ≈ ${n0(r.left)} g (แอปจำไว้ ให้กดบันทึกส่วนที่เหลือได้ในมื้อถัดไป)` : ''}</p>` : ''}
    <section class="card gold-edge">${r.pork ? `<div><b>${esc(r.pork.name)}</b> <span class="small">${n0(r.pork.k)} kcal</span><div class="xs muted">${esc(r.pork.desc)}</div></div>` : ''}
      ${r.fried.map(x => `<div style="margin-top:4px"><b>${esc(x.name)}</b> <span class="small">${n0(x.k)} kcal</span><div class="xs muted">${esc(x.desc)} · P ${x.p} · C ${x.c} · F ${x.f} g</div></div>`).join('')}
      ${r.rice ? `<div style="margin-top:4px"><b>${esc(r.rice.name)}</b> <span class="small">${n0(r.rice.k)} kcal</span><div class="xs muted">${esc(r.rice.desc)}</div></div>` : ''}
      ${r.pork || r.fried.length || r.rice ? '' : '<div class="small muted">ยังไม่ได้เลือกหมูปิ้ง หมูทอด หรือข้าวเหนียว</div>'}
      <div style="margin-top:6px"><span class="big">${n0(r.tot.k)}</span> <span class="muted">kcal รวม</span></div>
      <div class="small">โปรตีน ${r.tot.p} g · คาร์บ ${r.tot.c} g · ไขมัน ${r.tot.f} g</div></section>
    ${mealSel()}${photoPicker('รูปหมูปิ้ง/หมูทอด/ข้าวเหนียว')}
    <button class="btn pri block" data-act="saveMp" ${r.pork || r.fried.length || r.rice ? '' : 'disabled'}>บันทึก${[r.pork && 'หมูปิ้ง', r.fried.length && 'หมูทอด', r.rice && 'ข้าวเหนียว'].filter(Boolean).join(' + ')}</button>`;
}
function mpReadInputs() {
  const st = mpState(), g = $('#mpRiceG'), a = $('#mpAte');
  if (g) { const v = num(g.value); if (v != null && v >= 0 && v !== +st.riceG) { st.riceG = Math.min(1000, Math.round(v)); st.fromLeft = 0; } }
  if (a) { const v = num(a.value); if (v != null) st.ate = Math.min(100, Math.max(1, Math.round(v))); }
  document.querySelectorAll('[data-mtk]').forEach(el => { const k = el.dataset.mtk, v = num(el.value); st.mt = { ...(st.mt || {}) }; if (v != null && v > 0) st.mt[k] = Math.min(30, Math.round(v * 100) / 100); else delete st.mt[k]; });
}
async function saveMp() {
  mpReadInputs();
  const s = sheet, st = mpState(), r = mpCalc(st), meal = $('#fMeal').value, items = [], now = Date.now();
  if (r.pork) items.push({ n: r.pork.name, q: r.pork.n, qs: r.pork.desc, k: r.pork.k, p: r.pork.p, c: r.pork.c, f: r.pork.f, src: 'mp', opt: { cnt: { ...st.cnt } } });
  r.fried.forEach(x => items.push({ n: x.name, q: x.g, qs: x.desc, k: x.k, p: x.p, c: x.c, f: x.f, src: 'mp', opt: { mt: x.k, khid: x.kd } }));
  if (r.rice) items.push({ n: r.rice.name, q: r.rice.g, qs: r.rice.desc, k: r.rice.k, p: r.rice.p, c: r.rice.c, f: r.rice.f, src: 'mp', opt: { bag: +st.riceG, ate: +st.ate, fromLeft: +st.fromLeft || 0 } });
  if (!items.length) return toast('เลือกหมูปิ้ง หมูทอด หรือข้าวเหนียวก่อน');
  items.forEach((it, i) => { it.t = now + i; it.by = S.me.role; });
  if (s.ph?.length) items[0].ph = s.ph;
  // จำข้าวเหนียวที่เหลือ: กินไม่หมดก็จำส่วนที่เหลือ · กินส่วนที่เหลือหมดแล้วก็ล้างทิ้ง
  if (r.rice && r.left > 0) lsSet('oc_mp_left', { g: r.left, t: now, d: ui.date, m: meal });
  else if (r.rice && st.fromLeft) { try { localStorage.removeItem('oc_mp_left'); } catch (e) { } }
  if (!st.fromLeft) lsSet('oc_mp', { cnt: st.cnt, mt: st.mt || {}, riceG: st.riceG, ate: 100 });
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(...items); });
  closeSheet(); toast(`บันทึก ${items.map(x => x.n).join(' + ')} · ${n0(r.tot.k)} kcal${r.left > 0 ? ` · จำข้าวเหนียวที่เหลือ ~${n0(r.left)} g ไว้แล้ว` : ''}`, 4000); render();
}
/* ---------- กล้วยทอด/ของทอดรถเข็น: นับชิ้นหลายอย่าง · ความมัน · กินไปเท่าไร ---------- */
const KT_DEF = { cnt: { banana: 4 }, oil: 100, ate: 100 };
function ktState() { if (!sheet.kt) { sheet.kt = lsGet('oc_kt', KT_DEF); sheet.kt.cnt = { ...(sheet.kt.cnt || {}) }; sheet.kt.ate = 100; } return sheet.kt; }
function ktRead() { const st = ktState(), a = $('#ktAte'); if (a) { const v = num(a.value); if (v != null) st.ate = Math.min(100, Math.max(1, Math.round(v))); } }
function ktSheetBody() {
  const st = ktState(), r = ktCalc(st), lb = t => `<div class="small"><b>${t}</b></div>`, ateOn = KTOD.ate.find(x => x.k === +st.ate);
  return `${foodModeChips()}
    <p class="xs muted" style="margin:0">ของทอดรถเข็น นับชิ้นที่ซื้อมา ผสมหลายอย่างในถุงเดียวได้ · ตัวเลขเล็กคือ kcal ต่อชิ้น · ถุง 20 บาท มัก 4–6 ชิ้น</p>
    ${lb('1. ในถุงมีอะไรบ้าง (กด + / − นับชิ้น)')}
    ${KTOD.types.map(x => { const n = +(st.cnt || {})[x.k] || 0; return `<div class="between" style="align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><div><b class="small">${esc(x.n)}</b> <span class="xs muted">${esc(x.d)} · ${n0(x.k2)} kcal</span></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ghost" data-act="ktCnt" data-k="${x.k}" data-v="-1" aria-label="ลด ${esc(x.n)}" ${n ? '' : 'disabled'}>−</button><b style="min-width:22px;text-align:center">${n}</b><button class="btn sm ghost" data-act="ktCnt" data-k="${x.k}" data-v="1" aria-label="เพิ่ม ${esc(x.n)}">+</button></div></div>`; }).join('')}
    ${lb('2. ความมัน')}${optChips(KTOD.oil, +st.oil || 100, 'ktSet', 'oil')}
    ${lb('3. กินไปเท่าไรของที่ซื้อมา (แบ่งกันกินก็ใส่ตรงนี้)')}${optChips(KTOD.ate, ateOn ? ateOn.k : '', 'ktSet', 'ate')}
    <label class="f">หรือใส่เป็น % ที่กิน<input class="in" id="ktAte" inputmode="numeric" value="${esc(st.ate)}"></label>
    <section class="card gold-edge">${r.item ? `<div><b>${esc(r.item.name)}</b><div class="xs muted">${esc(r.item.desc)}</div></div>` : '<div class="small muted">ยังไม่ได้เลือกของทอด</div>'}
      <div style="margin-top:6px"><span class="big">${n0(r.tot.k)}</span> <span class="muted">kcal รวม</span></div>
      <div class="small">โปรตีน ${r.tot.p} g · คาร์บ ${r.tot.c} g · ไขมัน ${r.tot.f} g</div></section>
    ${mealSel()}${photoPicker('รูปถุงของทอด')}
    <button class="btn pri block" data-act="saveKt" ${r.item ? '' : 'disabled'}>บันทึกของทอด</button>`;
}
async function saveKt() {
  ktRead();
  const s = sheet, st = ktState(), r = ktCalc(st), meal = $('#fMeal').value;
  if (!r.item) return toast('เลือกของทอดก่อน');
  const it = { n: r.item.name, q: r.item.ne, qs: r.item.desc, k: r.item.k, p: r.item.p, c: r.item.c, f: r.item.f, src: 'kt', opt: { cnt: { ...st.cnt }, oil: +st.oil || 100, ate: +st.ate }, t: Date.now(), by: S.me.role };
  if (s.ph?.length) it.ph = s.ph;
  lsSet('oc_kt', { cnt: st.cnt, oil: +st.oil || 100, ate: 100 });
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(it); });
  closeSheet(); toast(`บันทึก ${it.n} · ${n0(it.k)} kcal`); render();
}
/* ---------- กับข้าวถุง: ถุงแกง/ต้มสำเร็จ + เติมเนื้อสัตว์เอง · ชุดน้ำพริก/ผักจิ้ม ---------- */
const BG_DEF = { tab: 'curry', base: 'yellow', bagG: 300, ate: 100, adds: { snakehead: 230 }, addQ: {}, rice: 'riceladle', ladle: 0, np: {} };
function bgState() { if (!sheet.bg) { sheet.bg = lsGet('oc_bag', BG_DEF); const b = sheet.bg; b.adds = { ...(b.adds || {}) }; b.addQ = { ...(b.addQ || {}) }; b.np = { ...(b.np || {}) }; b.ate = 100; } return sheet.bg; }
// อ่านช่องกรอกในหน้า (น้ำหนักถุง % ที่กิน และน้ำหนักเนื้อแต่ละอย่าง) ก่อนวาดใหม่
function bgRead() {
  const st = bgState(), g = $('#bgG'), a = $('#bgAte');
  if (g) { const v = num(g.value); if (v != null && v >= 0) st.bagG = Math.min(2000, Math.round(v)); }
  if (a) { const v = num(a.value); if (v != null) st.ate = Math.min(100, Math.max(1, Math.round(v))); }
  document.querySelectorAll('[data-bgq]').forEach(i => { const v = num(i.value), id = i.dataset.bgq; if (v != null && v >= 0 && st.adds[id] != null) { st.adds[id] = Math.round(v * 10) / 10; if (v > 0) st.addQ[id] = st.adds[id]; } });
}
function bagSheetBody() {
  const st = bgState(), lb = t => `<div class="small"><b>${t}</b></div>`;
  const tabs = `<div class="chips">${[['curry', 'แกง/ต้มถุง + เติมเนื้อ'], ['np', 'ชุดน้ำพริก/ผักจิ้ม']].map(([k, l]) => `<button class="chip" data-act="bagTab" data-v="${k}" aria-pressed="${st.tab === k}">${l}</button>`).join('')}</div>`;
  const riceRow = r => `${lb('ข้าวที่กินคู่ (ไม่บังคับ · 1 ทัพพี ~60 g)')}
    ${optChips(BAG.rices, st.rice, 'bgSet', 'rice')}
    <div class="between" style="align-items:center"><span class="small">จำนวนทัพพี</span>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ghost" data-act="bgLadle" data-v="-1" aria-label="ลดข้าว" ${+st.ladle ? '' : 'disabled'}>−</button><b style="min-width:22px;text-align:center">${+st.ladle || 0}</b><button class="btn sm ghost" data-act="bgLadle" data-v="1" aria-label="เพิ่มข้าว">+</button></div></div>
    ${r ? `<p class="xs muted" style="margin:0">${esc(r.name)} ≈ ${n0(r.k)} kcal</p>` : ''}`;
  if (st.tab === 'np') {
    const r = npCalc(st.np), rc = bagCalc(st).rice, tot = rc ? { k: r.tot.k + rc.k, p: Math.round((r.tot.p + rc.p) * 10) / 10, c: Math.round((r.tot.c + rc.c) * 10) / 10, f: Math.round((r.tot.f + rc.f) * 10) / 10 } : r.tot;
    return `${foodModeChips()}${tabs}
    <p class="xs muted" style="margin:0">กดชุดสำเร็จเพื่อใส่ของในชุดให้ครบ แล้วกด + / − ปรับตามที่กินจริง (ทีละครึ่งส่วนได้) · ตัวเลขเล็กคือ kcal ต่อ 1 ส่วน</p>
    ${lb('ชุดสำเร็จ (ใส่ให้ทั้งชุด)')}<div class="chips">${NP_SETS.map(x => `<button class="chip" data-act="npSet" data-v="${x.k}">${esc(x.n)}</button>`).join('')}<button class="chip" data-act="npClear">ล้าง</button></div>
    ${NAMPRIK.map(x => { const n = +st.np[x.id] || 0; return `<div class="between" style="align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><div><b class="small">${esc(x.n)}</b> <span class="xs muted">${esc(x.un)} · ${n0(x.k)} kcal</span></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ghost" data-act="npCnt" data-k="${x.id}" data-v="-0.5" aria-label="ลด ${esc(x.n)}" ${n ? '' : 'disabled'}>−</button><b style="min-width:26px;text-align:center">${n ? frac(n) : 0}</b><button class="btn sm ghost" data-act="npCnt" data-k="${x.id}" data-v="0.5" aria-label="เพิ่ม ${esc(x.n)}">+</button></div></div>`; }).join('')}
    ${riceRow(rc)}
    <section class="card gold-edge">${r.items.length ? r.items.map(x => `<div class="between small"><span>${esc(x.name)}</span><span>${n0(x.k)} kcal</span></div>`).join('') : '<div class="small muted">ยังไม่ได้เลือกอะไร</div>'}
      <div style="margin-top:6px"><span class="big">${n0(tot.k)}</span> <span class="muted">kcal รวม${rc ? 'ข้าว' : ''}</span></div>
      <div class="small">โปรตีน ${tot.p} g · คาร์บ ${tot.c} g · ไขมัน ${tot.f} g</div></section>
    ${mealSel()}${photoPicker('รูปชุดน้ำพริก')}
    <button class="btn pri block" data-act="saveBag" ${r.items.length || rc ? '' : 'disabled'}>บันทึกชุดน้ำพริก</button>`;
  }
  const r = bagCalc(st), b = r.base, bagOn = BAG.bags.find(x => x.k === +st.bagG), ateOn = BAG.ate.find(x => x.k === +st.ate);
  const grp = g => BAG.bases.filter(x => x.g === g);
  return `${foodModeChips()}${tabs}
    <p class="xs muted" style="margin:0">เลือกแกงถุงที่ซื้อมา (ค่าแกงคิดเฉพาะน้ำแกง + ผักที่มากับถุง) แล้วเติมเนื้อสัตว์ที่ใส่เอง ชั่งดิบหลังละลาย/สะเด็ดน้ำ · ตัวเลขเล็กคือ kcal ต่อ 100 g</p>
    ${lb('1. แกง/ต้ม · น้ำใส')}${optChips(grp('ใส'), st.base, 'bgBase', 'base')}
    ${lb('แกง/ต้ม · มีกะทิ/นม (ไขมันสูงกว่า)')}${optChips(grp('กะทิ'), st.base, 'bgBase', 'base')}
    <p class="xs muted" style="margin:0">ในถุง: ${esc(b.inc)} · ${n0(b.k2)} kcal/100 g</p>
    ${lb('2. ขนาดถุง')}<div class="chips">${BAG.bags.map(x => `<button class="chip" data-act="bgSet" data-k="bagG" data-v="${x.k}" aria-pressed="${bagOn?.k === x.k}">${esc(x.n)}</button>`).join('')}</div>
    <label class="f">หรือใส่น้ำหนักถุงเอง (กรัม · ดูที่ฉลาก/ชั่ง)<input class="in" id="bgG" inputmode="numeric" value="${esc(st.bagG)}"></label>
    ${lb('3. เนื้อสัตว์ที่เติมเอง (แตะเพื่อเพิ่ม แล้วแก้น้ำหนัก)')}
    <div class="chips">${BAG.adds.map(id => { const f = FOOD[id]; const on = st.adds[id] != null; return `<button class="chip" data-act="bgAdd" data-v="${id}" aria-pressed="${on}">${esc(f.sn || f.n.replace(/\s*\(.*\)$/, ''))}</button>`; }).join('')}</div>
    ${Object.keys(st.adds).map(id => { const f = FOOD[id]; if (!f) return ''; const ln = r.lines.find(x => x.id === id); return `<div class="between" style="align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid var(--line)"><div style="flex:1"><b class="small">${esc(f.n)}</b><div class="xs muted">${ln ? `${n0(ln.k)} kcal · P ${ln.p} g` : 'ใส่น้ำหนัก'}</div></div>
      <input class="in" style="width:84px" data-bgq="${id}" inputmode="decimal" value="${esc(st.adds[id])}" aria-label="${f.u === 'g' ? 'กรัม' : esc(f.un || 'หน่วย')} ${esc(f.n)}"><span class="xs">${f.u === 'g' ? 'g' : esc(f.un || '')}</span>
      <button class="btn sm ghost" data-act="bgAdd" data-v="${id}" aria-label="เอา ${esc(f.n)} ออก">×</button></div>`; }).join('')}
    ${lb('4. กินไปเท่าไร (ทั้งแกงและเนื้อในถุงนี้)')}${optChips(BAG.ate, ateOn ? ateOn.k : '', 'bgSet', 'ate')}
    <label class="f">หรือใส่เป็น % ที่กิน<input class="in" id="bgAte" inputmode="numeric" value="${esc(st.ate)}"></label>
    ${riceRow(r.rice)}
    <section class="card gold-edge"><b>${esc(r.name)}</b><div class="xs muted">${esc(r.desc)}</div>
      ${r.lines.map(x => `<div class="between xs"><span>${esc(x.n)} · ${esc(x.qs)}</span><span>${n0(x.k)} kcal · P ${x.p} · C ${x.c} · F ${x.f}</span></div>`).join('')}
      ${r.share < 1 ? `<div class="xs muted">ทั้งถุง ${n0(r.all.k)} kcal → กินจริง ${n0(r.eat.k)} kcal</div>` : ''}
      ${r.rice ? `<div class="between xs"><span>${esc(r.rice.name)}</span><span>${n0(r.rice.k)} kcal</span></div>` : ''}
      <div style="margin-top:6px"><span class="big">${n0(r.tot.k)}</span> <span class="muted">kcal รวม</span></div>
      <div class="small">โปรตีน ${r.tot.p} g · คาร์บ ${r.tot.c} g · ไขมัน ${r.tot.f} g</div></section>
    ${mealSel()}${photoPicker('รูปแกง/กับข้าว')}
    <button class="btn pri block" data-act="saveBag">บันทึก${esc(b.n)}${r.rice ? ' + ข้าว' : ''}</button>`;
}
async function saveBag() {
  bgRead();
  const s = sheet, st = bgState(), meal = $('#fMeal').value, items = [], now = Date.now(), r = bagCalc(st);
  if (st.tab === 'np') {
    npCalc(st.np).items.forEach(x => items.push({ n: x.name, q: x.n, qs: x.desc, k: x.k, p: x.p, c: x.c, f: x.f, src: 'np', opt: { id: x.id, n: x.n } }));
  } else {
    items.push({ n: r.name, q: 1, qs: r.desc + ' · ' + r.lines.map(x => `${x.n.replace(/\s*\(.*\)$/, '')} ${x.qs}`).join(' + '), k: r.eat.k, p: r.eat.p, c: r.eat.c, f: r.eat.f, src: 'bag', opt: { base: st.base, bagG: +st.bagG, ate: +st.ate, adds: { ...st.adds } } });
  }
  if (r.rice) items.push({ n: r.rice.name, q: r.rice.n, qs: r.rice.desc, k: r.rice.k, p: r.rice.p, c: r.rice.c, f: r.rice.f, src: 'bag', opt: { rice: st.rice, ladle: +st.ladle } });
  if (!items.length) return toast('เลือกของในชุดก่อน');
  items.forEach((it, i) => { it.t = now + i; it.by = S.me.role; });
  if (s.ph?.length) items[0].ph = s.ph;
  lsSet('oc_bag', { tab: st.tab, base: st.base, bagG: st.bagG, adds: st.adds, addQ: st.addQ, rice: st.rice, ladle: st.ladle, np: st.np });
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(...items); });
  const k = items.reduce((a, x) => a + x.k, 0);
  closeSheet(); toast(`บันทึก ${items.length} รายการ · ${n0(k)} kcal`, 3500); render();
}
/* ---------- จานทำเอง: มิกซ์วัตถุดิบหลายอย่างเป็นจานเดียว แอปรวม kcal/P/C/F ให้ ---------- */
// สูตรที่จำไว้เก็บที่ people/{คนที่ดูอยู่}/days/_mixes ใช้ซ้ำได้ทุกเครื่อง (อยู่ในข้อมูลของคนนั้นตาม Rules เดิม)
const mixLibRef = () => D('people', S.view, 'days', '_mixes');
function mxState() { if (!sheet.mx) sheet.mx = { items: [], ate: 100, name: '', q: '', fav: 1, g: 'pop' }; return sheet.mx; }
function mixLib() { return S.mixLib?.pid === S.view ? S.mixLib.list : null; }
async function loadMixLib() {
  if (mixLib()) return;
  const pid = S.view; let list = [];
  try { list = (await get(mixLibRef()))?.list || []; } catch (e) { console.warn('mixLib', e); }
  S.mixLib = { pid, list };
  if (sheet?.kind === 'food' && (sheet.mode === 'mix' || (sheet.mode === 'db' && !sheet.grp && !sheet.pick && !sheet.q))) redrawFood();
}
// 🍳 เมนูของฉัน: แถบบนหน้าแรกของ "เพิ่มอาหาร" แตะเมนู → วัตถุดิบตามเมนูขึ้นมา กด + / − ปรับวันนี้ได้ เมนูที่จำไว้ไม่เปลี่ยน
function myMenuStripHtml() {
  const L = mixLib(); if (!L) { loadMixLib(); return ''; }
  if (!L.length) return '';
  return `<div class="between"><b class="small">🍳 เมนูของฉัน · แตะแล้วปรับวัตถุดิบ + / − ได้</b><button class="btn sm ghost" data-act="foodMode" data-v="mix">ทั้งหมด ›</button></div>
    <div class="fstrip">${L.slice(0, 12).map((m, i) => `<button type="button" class="chip" data-act="mxLoad" data-i="${i}">${esc(m.n.length > 26 ? m.n.slice(0, 25) + '…' : m.n)} · ${n0(mixCalc(m.items || [], 100, FOOD).k)}</button>`).join('')}</div>`;
}
// เทียบจานตอนนี้กับเมนูที่โหลดมา: บอกว่าวันนี้ปรับอะไรไปบ้าง เช่น ไข่ไก่ 2 → 3 ฟอง
function mxUnit(f) { return f?.u === 'g' ? 'g' : mxShort(f?.un || ''); }
function mxDiff(st) {
  if (!st.from || !st.base) return [];
  const b = new Map(st.base.map(x => [x.id, +x.q])), out = [];
  st.items.forEach(it => { const f = FOOD[it.id]; if (!f) return; const o = b.get(it.id);
    if (o == null) out.push(`เพิ่ม ${mxShort(f.n)} ${it.q} ${mxUnit(f)}`); else if (o !== +it.q) out.push(`${mxShort(f.n)} ${o} → ${it.q} ${mxUnit(f)}`); b.delete(it.id); });
  b.forEach((q, id) => { const f = FOOD[id]; if (f) out.push(`ไม่ใส่ ${mxShort(f.n)}`); });
  return out;
}
const mxSameName = st => String(st.name || '').trim().toLowerCase() === String(st.from || '').trim().toLowerCase();
function mxFromHtml(st) {
  if (!st.from) return '';
  const d = mxDiff(st);
  return `<section class="card" style="padding:10px 12px;background:#FFF6DA"><b class="small">🍳 จากเมนูของฉัน: ${esc(st.from)}</b>
    <div class="xs">${d.length ? 'วันนี้ปรับ: ' + d.map(esc).join(' · ') : 'ปริมาณตามเมนูเดิม · กด + / − ที่วัตถุดิบเพื่อปรับตามที่ทำวันนี้'}</div>
    <div class="xs muted">${st.fromLib ? 'บันทึกแล้วเมนูที่จำไว้ไม่เปลี่ยน (ถ้าอยากให้เปลี่ยน เลือกปุ่มอัปเดตเมนูด้านล่าง)' : 'โหลดจากอาหารที่เคยทาน'}</div>
    ${d.length ? '<div class="chips" style="margin-top:4px"><button class="chip" data-act="mxReset">↺ กลับเป็นปริมาณตามเมนู</button></div>' : ''}</section>`;
}
const mxShort = n => String(n || '').replace(/ \(.*?\)/g, '').trim();
function mixAutoName(lines) { const n = lines.map(x => { const f = FOOD[x.id], u = mxShort(f?.un); return mxShort(x.n) + (f && f.u !== 'g' && +x.q !== 1 && !/ช้อน/.test(u) ? ` ${x.q} ${u}` : ''); }); return n.slice(0, 4).join(' + ') + (n.length > 4 ? ' ฯลฯ' : ''); }
function mixDesc(r) { const a = r.lines.map(x => `${mxShort(x.n)} ${x.qs}`); if (r.share < 1) a.push(`กิน ${Math.round(r.share * 100)}% ของทั้งจาน (ทั้งจาน ${n0(r.all.k)} kcal)`); return 'ทำเอง · ' + a.join(' · '); }
function mxRead() { const st = sheet?.mx; if (!st) return; const dm = document.querySelector('[data-mxmore]'); if (dm) sheet.mxMore = dm.open ? 1 : 0; const dc = document.querySelector('[data-cmopen]'); if (dc) sheet.cmOpen = dc.open ? 1 : 0; const ds = document.querySelector('[data-cmsteps]'); if (ds) sheet.cmSteps = ds.open ? 1 : 0; const n = $('#mxName'); if (n) st.name = n.value; document.querySelectorAll('[data-mxg]').forEach(el => { const it = st.items[+el.dataset.mxg], v = num(el.value); if (it && v != null && v >= 0) it.q = Math.min(5000, r1(v)); }); }
function mxAdd(id) {
  const f = FOOD[id]; if (!f) return; const st = mxState(), it = st.items.find(x => x.id === id);
  if (it) it.q = r1(+it.q + (f.u === 'g' ? f.d : 1));
  else st.items.push({ id, q: f.u === 'g' ? f.d : (f.d >= 3 ? f.d : 1) });
}
function mxTag(n) { const m = String(n || '').match(/\((ดิบ|สุก)/); return m ? m[1] : ''; }
function mxChip(f, st) {
  const it = st.items.find(x => x.id === f.id), tag = mxTag(f.n), per = f.u === 'g' ? `${n0(f.k)}/100 g` : `${n0(f.k)}/${mxShort(f.un)}`;
  return `<button class="chip" data-act="mxAdd" data-id="${f.id}" aria-pressed="${!!it}">+ ${esc(mxShort(f.n))}${tag ? ` (${tag})` : ''}${it ? ` · ${esc(it.q)}${f.u === 'g' ? ' g' : ''}` : ''} <span class="xs muted">${esc(per)}</span></button>`;
}
function mixSumHtml(r) {
  if (!r.lines.length) return '';
  const a = MIX_SUM.map(([n, cats]) => [n, r.lines.filter(l => cats.includes(FOOD[l.id]?.cat)).reduce((t, l) => t + l.k, 0)]);
  const other = r.lines.reduce((t, l) => t + l.k, 0) - a.reduce((t, x) => t + x[1], 0); if (other > 0) a.push(['อื่น ๆ', other]);
  const sh = r.share < 1 ? r.share : 1, used = a.filter(x => x[1] > 0);
  return used.length > 1 ? `<div class="xs" style="margin-top:4px">มาจาก: ${used.map(([n, k]) => `${n} <b>${n0(k * sh)}</b>`).join(' · ')} kcal</div>` : '';
}
function cmCalc(m) { return mixCalc(m.items, 100, FOOD); }
function cleanMenusHtml(st) {
  const g = sheet.cmG || 'all', list = CLEAN_MENUS.filter(m => g === 'all' || m.g === g), open = sheet.cmOpen ?? (st.items.length ? 0 : 1);
  return `<details class="card" style="padding:10px 12px"${open ? ' open' : ''} data-cmopen><summary class="small"><b>🥗 เมนูคลีนทำเอง (ไก่ ปลา กุ้ง · ของว่าง) · ${CLEAN_MENUS.length} เมนู</b></summary>
    <p class="xs muted" style="margin:6px 0">แตะเมนู แอปใส่วัตถุดิบทั้งหมดลงจานให้ แล้วกด × เอาอันที่ไม่กินออก หรือแก้กรัมตามที่ชั่งจริง · ถูกใจแล้วกด “จำเป็นเมนูของฉัน” ครั้งหน้าแตะเดียว</p>
    <div class="chips">${CLEAN_GROUPS.map(x => `<button class="chip" data-act="cmGrp" data-v="${x.k}" aria-pressed="${g === x.k}">${esc(x.n)}</button>`).join('')}</div>
    <div class="chips">${list.map(m => { const r = cmCalc(m); return `<button class="chip" data-act="cmLoad" data-k="${m.k}" aria-pressed="${st.cm === m.k}">${esc(m.n)} <span class="xs muted">${n0(r.k)} kcal · P ${Math.round(r.p)}</span></button>`; }).join('')}</div></details>`;
}
function cleanStepsHtml(st) {
  const m = st.cm && CLEAN_MENUS.find(x => x.k === st.cm); if (!m) return '';
  return `<details class="card" style="padding:10px 12px"${sheet.cmSteps ? ' open' : ''} data-cmsteps><summary class="small"><b>วิธีทำ ${esc(m.n)}</b></summary><ol class="small" style="margin:6px 0 0;padding-left:20px">${m.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="xs muted" style="margin:6px 0 0">ค่าในจานเป็นค่าตั้งต้น ชั่งจริงได้เท่าไรแก้กรัมในรายการด้านล่างได้เลย</p></details>`;
}
function mixSheetBody() {
  const st = mxState(), r = mixCalc(st.items, st.ate, FOOD), lb = t => `<div class="small"><b>${t}</b></div>`, lib = mixLib();
  if (!lib) loadMixLib();
  const grp = MIX_GROUPS.find(g => g.k === st.g) || MIX_GROUPS[0], more = FOODS.filter(f => grp.cats.includes(f.cat) && !grp.q.includes(f.id));
  const cnt = {}; st.items.forEach(it => { const c = FOOD[it.id]?.cat; MIX_GROUPS.forEach(g => { if (g.cats.includes(c)) cnt[g.k] = (cnt[g.k] || 0) + 1; }); });
  const q = (st.q || '').trim().toLowerCase(), qn = normTh(q);
  const res = q ? FOODS.filter(f => !f.qk && (f.n.toLowerCase().includes(q) || (f.cat || '').includes(q) || (f.al || '').toLowerCase().includes(q) || (qn && (normTh(f.n).includes(qn) || normTh(f.al).includes(qn))))).slice(0, 25) : [];
  const rows = st.items.map((it, i) => { const f = FOOD[it.id]; if (!f) return ''; const v = foodCalc(f, +it.q || 0);
    const ctl = f.u === 'g'
      ? `<button class="btn sm ghost" data-act="mxStep" data-i="${i}" data-v="-10" aria-label="ลด 10 กรัม">−</button><input class="in" data-mxg="${i}" inputmode="decimal" value="${esc(it.q)}" style="width:58px;padding:8px 4px;text-align:center" aria-label="กรัม ${esc(f.n)}"><span class="xs">g</span><button class="btn sm ghost" data-act="mxStep" data-i="${i}" data-v="10" aria-label="เพิ่ม 10 กรัม">+</button>`
      : `<button class="btn sm ghost" data-act="mxStep" data-i="${i}" data-v="-1" aria-label="ลด">−</button><b style="min-width:26px;text-align:center">${esc(it.q)}</b><button class="btn sm ghost" data-act="mxStep" data-i="${i}" data-v="1" aria-label="เพิ่ม">+</button>`;
    return `<div class="between" style="align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)"><div style="min-width:0"><b class="small">${esc(f.n)}</b><div class="xs muted">${f.u === 'g' ? '' : esc(f.un || '') + ' · '}${n0(v.k)} kcal · P ${v.p} · C ${v.c} · F ${v.f}</div></div>
      <div class="row" style="gap:6px;flex-wrap:nowrap;align-items:center">${ctl}<button class="btn sm ghost" data-act="mxDel" data-i="${i}" aria-label="เอาออก ${esc(f.n)}">×</button></div></div>`; }).join('');
  return `${foodModeChips()}
    <p class="xs muted" style="margin:0">ทำกินเอง ใส่หลายอย่างในจานเดียว เช่น ข้าว 2 ทัพพี + เนื้อ + หมูสับ + ปลา + ไข่ หรือ มาม่าห่อใหญ่ + ไข่ 3 ฟอง + ผักโขม · แอปรวม kcal โปรตีน คาร์บ ไขมัน ทั้งจานให้</p>
    ${lib?.length ? `${lb('🍳 เมนูของฉัน (แตะแล้วปรับวัตถุดิบ + / − ได้)')}<div class="chips">${lib.map((m, i) => `<button class="chip" data-act="mxLoad" data-i="${i}" aria-pressed="${!!st.fromLib && st.from === m.n}">${esc(m.n)} <span class="xs muted">${n0(mixCalc(m.items || [], 100, FOOD).k)} kcal</span></button>`).join('')}</div>
      <div class="chips"><button class="chip" data-act="mxLibEdit" aria-pressed="${!!sheet.mxLibEdit}">${sheet.mxLibEdit ? 'เสร็จ' : 'ลบเมนูที่ไม่ใช้'}</button>${sheet.mxLibEdit ? lib.map((m, i) => `<button class="chip" data-act="mxLibDel" data-i="${i}">× ${esc(m.n)}</button>`).join('') : ''}</div>` : (lib ? '<p class="xs muted" style="margin:0">🍳 ยังไม่มีเมนูของฉัน · ใส่วัตถุดิบด้านล่าง แล้วกด “จำเป็นเมนูของฉัน” ครั้งหน้าแตะเดียว ปรับ + / − ได้</p>' : '')}
    ${cleanMenusHtml(st)}
    ${lb('1. เลือกวัตถุดิบตามหมวด (แตะได้หลายอย่าง แตะซ้ำ = เพิ่มจำนวน)')}
    <div class="chips">${MIX_GROUPS.map(g => `<button class="chip" data-act="mxGrp" data-v="${g.k}" aria-pressed="${grp.k === g.k}">${esc(g.n)}${(cnt[g.k] || 0) ? ` (${cnt[g.k]})` : ''}</button>`).join('')}</div>
    <div class="chips">${grp.q.map(id => FOOD[id]).filter(Boolean).map(f => mxChip(f, st)).join('')}</div>
    ${more.length ? `<details${sheet.mxMore ? ' open' : ''} data-mxmore><summary class="small">ดูทั้งหมดในหมวด${esc(grp.n)} (${more.length} รายการ)</summary><div class="foodres">${more.map(x => `<button type="button" data-act="mxAdd" data-id="${x.id}">${esc(x.n)} <span class="xs muted">· ${x.u === 'g' ? '100 g' : '1 ' + esc(x.un || '')} = ${n0(foodCalc(x, x.u === 'g' ? 100 : 1).k)} kcal</span></button>`).join('')}</div></details>` : ''}
    <label class="f">หรือค้นวัตถุดิบ<input class="in" id="mxSearch" value="${esc(st.q || '')}" placeholder="เช่น สันในไก่ อกไก่ ปลากะพง ข้าว คะน้า ขิง" autocomplete="off"></label>
    ${res.length ? `<div class="foodres">${res.map(x => `<button type="button" data-act="mxAdd" data-id="${x.id}">${esc(x.n)} <span class="xs muted">· ${x.u === 'g' ? '100 g' : '1 ' + esc(x.un || '')} = ${n0(foodCalc(x, x.u === 'g' ? 100 : 1).k)} kcal</span></button>`).join('')}</div>` : (q ? '<p class="small muted" style="margin:0">ไม่พบวัตถุดิบนี้ ลองคำอื่น</p>' : '')}
    ${lb(`2. ในจานนี้ (${st.items.length} อย่าง)`)}
    ${mxFromHtml(st)}${cleanStepsHtml(st)}
    ${rows || '<p class="small muted" style="margin:0">ยังไม่มีวัตถุดิบ แตะปุ่มด้านบนหรือค้นหาเพื่อเพิ่ม</p>'}
    ${st.items.length ? `<div class="chips"><button class="chip" data-act="mxAdd" data-id="oiltsp">+ น้ำมัน 1 ช้อนชา</button><button class="chip" data-act="mxAdd" data-id="oiltbsp">+ น้ำมัน 1 ช้อนโต๊ะ</button><button class="chip" data-act="mxClr">ล้างจาน</button></div>` : ''}
    ${lb('3. กินไปเท่าไร (ทำแบ่งกับคนอื่น หรือกินไม่หมด)')}${optChips(MIX_ATE, st.ate, 'mxSet', 'ate')}
    <label class="f">ชื่อจาน (ไม่ใส่ก็ได้ แอปตั้งให้)<input class="in" id="mxName" value="${esc(st.name || '')}" placeholder="${esc(r.lines.length ? mixAutoName(r.lines) : 'เช่น มาม่าไข่ผักโขม')}"></label>
    ${(() => { const upd = st.fromLib && mxSameName(st), chg = mxDiff(st).length || !mxSameName(st);
      if (st.fromLib && !chg) return '<p class="xs muted" style="margin:0">ปริมาณตามเมนูเดิม บันทึกได้เลย</p>';
      return `<div class="chips"><button class="chip" data-act="mxSet" data-k="fav" data-v="${+st.fav ? 0 : 1}" aria-pressed="${!!+st.fav}">${upd ? `อัปเดตเมนู “${esc(st.from)}” เป็นปริมาณนี้ด้วย` : st.fromLib ? 'จำเป็นเมนูใหม่ชื่อนี้ (เมนูเดิมยังอยู่)' : 'จำเป็นเมนูของฉัน ใช้ซ้ำได้ทุกเครื่อง'}</button></div>${upd && !+st.fav ? '<p class="xs muted" style="margin:0">ไม่กดปุ่มนี้ = ปรับเฉพาะวันนี้ เมนูเดิมไม่เปลี่ยน</p>' : ''}`; })()}
    <section class="card gold-edge"><b>${esc((st.name || '').trim() || (r.lines.length ? mixAutoName(r.lines) : 'จานทำเอง'))}</b>
      ${r.lines.length ? `<div class="xs muted">${esc(mixDesc(r))}</div>` : ''}
      <div style="margin-top:6px"><span class="big">${n0(r.k)}</span> <span class="muted">kcal${r.share < 1 ? ' (ส่วนที่กิน)' : ''}</span></div>
      <div class="small">โปรตีน ${r.p} g · คาร์บ ${r.c} g · ไขมัน ${r.f} g</div>
      ${mixSumHtml(r)}
      ${r.share < 1 ? `<div class="xs muted">ทั้งจาน ${n0(r.all.k)} kcal · P ${r.all.p} · C ${r.all.c} · F ${r.all.f}</div>` : ''}</section>
    ${mealSel()}${photoPicker('รูปจาน')}
    <button class="btn pri block" data-act="saveMix" ${r.lines.length ? '' : 'disabled'}>บันทึกจานนี้</button>
    ${r.lines.length && !(st.fromLib && mxSameName(st) && !mxDiff(st).length) ? `<button class="btn ghost block" data-act="mxSaveOnly">💾 ${st.fromLib && mxSameName(st) ? 'อัปเดตเมนูอย่างเดียว' : 'จำเป็นเมนูของฉันอย่างเดียว'} (ยังไม่ลงอาหารวันนี้)</button>` : ''}`;
}
async function saveMixLib(name, items) {
  const k = x => String(x || '').trim().toLowerCase(), sig = a => a.map(x => x.id + ':' + x.q).sort().join('|'), me = sig(items);
  const list = [{ n: name, items, at: Date.now() }, ...(mixLib() || []).filter(m => k(m.n) !== k(name) && sig(m.items || []) !== me)].slice(0, 40);
  S.mixLib = { pid: S.view, list };
  try { await fb.setDoc(mixLibRef(), { list, at: Date.now() }); } catch (e) { console.error(e); toast('จำเมนูไม่สำเร็จ แต่บันทึกอาหารแล้ว'); }
}
async function saveMix() {
  mxRead();
  const s = sheet, st = mxState(), r = mixCalc(st.items, st.ate, FOOD), meal = $('#fMeal').value;
  if (!r.lines.length) return toast('เพิ่มวัตถุดิบก่อน');
  const name = (st.name || '').trim().slice(0, 80) || mixAutoName(r.lines), items = r.lines.map(x => ({ id: x.id, q: x.q }));
  const item = { n: name, q: 1, qs: mixDesc(r), k: r.k, p: r.p, c: r.c, f: r.f, src: 'mix', opt: { items, ate: +st.ate || 100 } };
  if (s.ph?.length) item.ph = s.ph;
  item.t = Date.now(); item.by = S.me.role;
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(item); });
  if (+st.fav) await saveMixLib(name, items);
  closeSheet(); toast(`บันทึก ${name} ${n0(r.k)} kcal${+st.fav ? (st.fromLib && mxSameName(st) ? ' · อัปเดตเมนูแล้ว' : ' · จำเป็นเมนูของฉันแล้ว') : ''}`, 3500); render();
}
function qkNum(k, v) { return ['size', 'oil', 'riceG', 'ate', 'eggN', 'prikpla', 'sip', 'sugar', 'peanut', 'kakmoo', 'garlic'].includes(k) ? +v : v; }
function fTop() { refreshSheet(foodSheetBody()); fillThumbs($('#sheetBody')); const p = $('#sheetBody')?.parentElement; if (p) p.scrollTop = 0; }
function redrawFood() { const y = $('#sheetBody')?.parentElement?.scrollTop; refreshSheet(foodSheetBody()); fillThumbs($('#sheetBody')); const sh = $('#sheetBody')?.parentElement; if (sh && y != null) sh.scrollTop = y; }
async function saveBuilt(el) {
  const s = sheet, kind = el.dataset.v, st = kind === 'quick' ? qkState() : ndState(), r = kind === 'quick' ? quickCalc(st) : noodleCalc(st), meal = $('#fMeal').value;
  const item = { n: r.name, q: 1, qs: r.desc, k: r.k, p: r.p, c: r.c, f: r.f, src: kind, opt: { ...st } };
  if (s.ph?.length) item.ph = s.ph;
  item.t = Date.now(); item.by = S.me.role;
  lsSet(kind === 'quick' ? 'oc_quick' : 'oc_noodle', st);
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(item); });
  closeSheet(); toast(`บันทึก ${r.name} ${n0(r.k)} kcal`); render();
}
function editFoodBody() {
  const s = sheet, it = s.it, eph = itPh(it), pin = pinOf(it.n);
  return `<section class="card gold-edge" style="gap:8px">${eph ? `<div class="foodpic sm"><button type="button" data-act="viewPhoto" data-id="${eph[0]}" data-set="${eph.join(',')}" data-i="0" aria-label="ดูรูปอาหาร"><img data-photo="${eph[0]}" alt=""></button></div>` : ''}
      <b>${esc(it.n)}</b><span class="small">${n0(it.k)} kcal · P ${r1(it.p)} · C ${r1(it.c)} · F ${r1(it.f)} g</span>${it.qs ? `<span class="xs muted">${esc(it.qs)}</span>` : ''}
      <span class="xs muted">ตอนนี้อยู่มื้อ <b>${esc(s.from)}</b> · ${thDate(ui.date)}</span></section>
    <section class="card sand" style="gap:8px"><b class="small">📌 จำเมนูนี้ ครั้งหน้าไม่ต้องถ่ายใหม่</b>
      ${pin ? `<span class="small">จำไว้แล้วในชื่อ <b>${esc(pin.n)}</b></span><button type="button" class="btn sm ghost" data-act="efUnpin">เลิกจำ</button>`
      : `<label class="f">ชื่อที่จะจำ (แก้ให้สั้นได้)<input class="in" id="pinName" maxlength="80" value="${esc(s.pinName ?? it.n)}"></label><button type="button" class="btn gold block" data-act="efPin">📌 จำเมนูนี้</button>`}</section>
    <div><div class="small" style="font-weight:600;margin-bottom:6px">ย้ายไปมื้อ</div>
      <div class="chips">${MEALS.map(m => `<button type="button" class="chip" data-act="efMeal" data-v="${m}" aria-pressed="${m === s.to}">${m}${m === s.from ? ' (เดิม)' : ''}</button>`).join('')}</div></div>
    <p class="xs muted" style="margin:0">ย้ายทั้งรายการ แคล สารอาหาร และรูปเดิมอยู่ครบ ยอดรวมแต่ละมื้อปรับให้เอง</p>
    <button class="btn pri block" data-act="efSave" ${s.to === s.from ? 'disabled' : ''}>${s.to === s.from ? 'เลือกมื้อที่ถูกต้อง' : `ย้ายไปมื้อ${s.to}`}</button>`;
}
function mealSel() { return `<label class="f">มื้อ<select class="in" id="fMeal">${MEALS.map(m => `<option ${m === sheet.meal ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`; }
/* ---------- 📷 สแกนฉลาก: ถ่ายฉลาก/หน้ากล่อง/อาหาร ให้ AI อ่าน kcal P C F แล้วคูณตามที่กินจริง ---------- */
// ของที่เคยสแกนเก็บที่ people/{คนที่ดูอยู่}/days/_labels (อยู่ในข้อมูลของคนนั้นตาม Rules เดิม เหมือนสูตรของฉัน)
const labLibRef = () => D('people', S.view, 'days', '_labels');
const LAB_K = [['k', 'แคลอรี (kcal)'], ['p', 'โปรตีน (g)'], ['c', 'คาร์บ (g)'], ['f', 'ไขมัน (g)']];
function labState() { if (!sheet.lab) sheet.lab = { n: '', basis: 'pack', v: {}, spp: 1, sd: '', est: [], ai: {}, ate: 1, kind: '', msg: '', busy: 0, fav: 1, lq: '' }; return sheet.lab; }
function labLib() { return S.labLib?.pid === S.view ? S.labLib.list : null; }
async function loadLabLib() {
  if (labLib()) return;
  const pid = S.view; let list = [];
  try { list = (await get(labLibRef()))?.list || []; } catch (e) { console.warn('labLib', e); }
  S.labLib = { pid, list };
  if (sheet?.kind === 'food' && sheet.mode === 'label') redrawFood();
}
const labSpp = st => { const v = num(st.spp); return v && v > 0 ? v : 1; };
function labPack(st) { const m = st.basis === 'serv' ? labSpp(st) : 1, o = {}; for (const [k] of LAB_K) o[k] = (num(st.v?.[k]) || 0) * m; return o; }
function labAteText(st) {
  const a = +st.ate || 0, spp = labSpp(st);
  if (Math.abs(a - 1) < 1e-6) return 'ทั้งแพ็ก';
  if (Math.abs(a - 0.5) < 1e-6) return 'ครึ่งแพ็ก';
  if (spp > 1 && Math.abs(a - 1 / spp) < 1e-6) return `1 หน่วยบริโภค (จาก ${r1(spp)})`;
  return `${r1(a * 100)}% ของแพ็ก`;
}
function labSumHtml(st) {
  const pk = labPack(st), a = +st.ate || 0, spp = labSpp(st);
  const est = st.est.length ? `<div class="xs" style="color:#8A5A00;margin-top:4px">มีค่าที่ AI ประมาณ (${st.est.map(k => ({ k: 'แคล', p: 'โปรตีน', c: 'คาร์บ', f: 'ไขมัน' }[k])).join(' ')}) ไม่ได้มาจากฉลาก</div>` : '';
  return `<div class="small">ทั้งแพ็ก ≈ <b>${n0(pk.k)} kcal</b> · P ${r1(pk.p)} · C ${r1(pk.c)} · F ${r1(pk.f)} g${spp > 1 ? ` <span class="muted">(${r1(spp)} หน่วยบริโภค)</span>` : ''}</div>
    <div style="margin-top:6px">กิน${labAteText(st)} ≈ <b class="goldt" style="font-size:18px">${n0(pk.k * a)} kcal</b></div>
    <div class="small">โปรตีน <b>${r1(pk.p * a)}</b> · คาร์บ ${r1(pk.c * a)} · ไขมัน ${r1(pk.f * a)} g</div>${est}`;
}
function labAteChips(st) {
  const spp = labSpp(st), opts = [[1, 'ทั้งแพ็ก'], [0.5, 'ครึ่ง'], [0.25, '¼']];
  if (spp > 1 && Math.abs(spp - 2) > 1e-6 && Math.abs(spp - 4) > 1e-6) opts.splice(1, 0, [1 / spp, `1 หน่วยบริโภค`]);
  return opts.map(([v, l]) => `<button type="button" class="chip" data-act="labAte" data-v="${v}" aria-pressed="${Math.abs((+st.ate || 0) - v) < 1e-6}">${l}</button>`).join('');
}
function labSheetBody() {
  const s = sheet, st = labState(), lib = labLib(), imgs = labImgs(), aiOff = S.config.aiOn === false;
  const lq = (st.lq || '').trim().toLowerCase(), lqn = normTh(lq);
  const libRows = (lib || []).map((x, i) => ({ x, i })).filter(({ x }) => !lq || x.n.toLowerCase().includes(lq) || (lqn && normTh(x.n).includes(lqn))).slice(0, lq ? 20 : 8);
  const estTag = k => st.est.includes(k) ? ' <span class="tag" style="background:#FBEFD3;color:#8A5A00;padding:1px 7px;font-size:11px">ประมาณ</span>' : '';
  const has = st.n || LAB_K.some(([k]) => num(st.v[k]) != null);
  return `${foodModeChips()}
    <section class="card gold-edge" style="gap:8px">
      <b>📎 แนบรูปฉลาก หรือหน้ากล่อง</b>
      <p class="xs muted" style="margin:0">ได้ค่าครบที่สุด: แนบรูป <b>ตาราง “ข้อมูลโภชนาการ”</b> ด้านหลัง/ข้างกล่อง (มีโปรตีน คาร์บ ไขมัน) · ฉลากหน้ากล่องแบบ หวาน มัน เค็ม มีแค่แคล น้ำตาล ไขมัน โซเดียม · แนบได้หลายรูปของสินค้าเดียวกัน · ไม่มีฉลาก แนบรูปอาหารได้ AI จะประมาณให้ · แนบแล้วกดปุ่มให้ AI อ่าน หรือกรอกเองได้เลย</p>
      ${camPicker('ฉลาก')}
      ${aiOff ? '<p class="xs muted" style="margin:0">เจ้าของระบบปิด AI ไว้ · กรอกตัวเลขจากฉลากด้านล่างเองได้ แอปคูณตามที่กินให้</p>'
        : imgs.length ? `<button class="btn gold block" data-act="labAi" ${st.busy ? 'disabled' : ''}>${svg('spark', 18)} ${st.busy ? 'AI กำลังอ่านฉลาก…' : has ? 'ให้ AI อ่านรูปทั้งหมดใหม่' : 'ให้ AI อ่านฉลาก'}</button>` : ''}
      ${st.msg ? `<p class="small" style="margin:0;${st.msgWarn ? 'color:#8A5A00' : ''}">${esc(st.msg)}</p>` : ''}
    </section>
    ${lib && lib.length ? `<details ${lq || !has ? 'open' : ''}><summary class="small" style="font-weight:600;cursor:pointer">📦 ของที่เคยสแกน (${lib.length}) · แตะเพื่อใช้ซ้ำ ไม่ต้องถ่ายใหม่</summary>
      <input class="in" id="labLq" style="margin:8px 0" placeholder="ค้นของที่เคยสแกน" value="${esc(st.lq || '')}" autocomplete="off">
      <div class="foodres">${libRows.map(({ x, i }) => `<div class="between" style="align-items:center"><button type="button" class="grow" style="text-align:left" data-act="labPick" data-i="${i}">${esc(x.n)} <span class="xs muted">· ${n0(labPack(x).k)} kcal/แพ็ก</span></button><button type="button" class="iconbtn" style="width:34px;height:34px;min-height:34px;padding:0;flex:none" data-act="labLibDel" data-i="${i}" aria-label="ลบ ${esc(x.n)}">×</button></div>`).join('') || '<p class="small muted" style="margin:0">ไม่พบ</p>'}</div></details>` : ''}
    <label class="f">ชื่อสินค้า/อาหาร<input class="in" id="labN" value="${esc(st.n)}" placeholder="เช่น ข้าวกะเพราไก่ไข่ดาว (เซเว่น)"></label>
    <div><div class="small" style="font-weight:600;margin-bottom:6px">ตัวเลขด้านล่างเป็นค่า</div>
      <div class="chips"><button type="button" class="chip" data-act="labBasis" data-v="serv" aria-pressed="${st.basis === 'serv'}">ต่อ 1 หน่วยบริโภค</button><button type="button" class="chip" data-act="labBasis" data-v="pack" aria-pressed="${st.basis === 'pack'}">ทั้งแพ็ก/ทั้งกล่อง</button></div>
      <p class="xs muted" style="margin:4px 0 0">เลือกให้ตรงกับที่ฉลากเขียน ตารางข้อมูลโภชนาการมักเป็น “ต่อหนึ่งหน่วยบริโภค”</p></div>
    <div class="grid2">${LAB_K.map(([k, l]) => `<label class="f">${l}${estTag(k)}<input class="in" id="labV${k}" data-lab="1" inputmode="decimal" value="${esc(st.v[k] ?? '')}"></label>`).join('')}</div>
    <div class="grid2"><label class="f">จำนวนหน่วยบริโภคต่อแพ็ก<input class="in" id="labSpp" data-lab="1" inputmode="decimal" value="${esc(st.spp ?? 1)}"></label>
      <label class="f">กินไป (% ของแพ็ก)<input class="in" id="labPct" data-lab="1" inputmode="decimal" value="${r1((+st.ate || 0) * 100)}"></label></div>
    ${st.sd ? `<p class="xs muted" style="margin:-4px 0 0">หนึ่งหน่วยบริโภคบนฉลาก: ${esc(st.sd)}</p>` : ''}
    <div><div class="small" style="font-weight:600;margin-bottom:6px">กินไปเท่าไร</div><div class="chips" id="labAteChips">${labAteChips(st)}</div></div>
    <section class="card sand" id="labSum">${labSumHtml(st)}</section>
    ${mealSel()}
    <label class="row small" style="gap:8px"><input type="checkbox" id="labFav" ${st.fav ? 'checked' : ''}> จำไว้ใน “ของที่เคยสแกน” ครั้งหน้าซื้อซ้ำแตะเลือกได้เลย</label>
    <button class="btn pri block" data-act="saveLabel">บันทึก</button>`;
}
function labImgs() { const m = sheet?.imgMap || {}; return [...(sheet?.ph || []).map(id => m[id] || S.photoCache.get(id)), ...(sheet?.pendImgs || [])].filter(Boolean).slice(-3); }
function labRead() {
  const st = sheet?.lab; if (!st) return;
  const n = $('#labN'); if (n) st.n = n.value;
  for (const [k] of LAB_K) { const el = $('#labV' + k); if (!el) continue; st.v[k] = el.value; if (st.est.includes(k) && num(el.value) !== num(st.ai[k])) st.est = st.est.filter(x => x !== k); }
  const sp = $('#labSpp'); if (sp) st.spp = sp.value;
  const pc = $('#labPct'); if (pc && num(pc.value) != null) st.ate = Math.max(0, num(pc.value)) / 100;
  const fv = $('#labFav'); if (fv) st.fav = fv.checked ? 1 : 0;
  const lq = $('#labLq'); if (lq) st.lq = lq.value;
}
function labLive(el) {
  const st = sheet.lab; labRead();
  if (el?.id === 'labSpp') { const c = $('#labAteChips'); if (c) c.innerHTML = labAteChips(st); }
  else if (el?.id === 'labPct') document.querySelectorAll('[data-act="labAte"]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs((+st.ate || 0) - +b.dataset.v) < 1e-6)));
  const s = $('#labSum'); if (s) s.innerHTML = labSumHtml(st);
}
function labApply(r) {
  const st = labState(), ps = r.per_serving || {}, g = r.gda || {}, e = r.est || {}, spp = num(r.servings) > 0 ? num(r.servings) : 1;
  const v = {}, est = [], F = { k: 'kcal', p: 'protein', c: 'carb', f: 'fat' };
  let kind = r.kind;
  if (num(ps.kcal) != null) {
    kind = 'table'; st.basis = 'serv';
    for (const [k] of LAB_K) { const x = num(ps[F[k]]); if (x != null) v[k] = r1(x); else if (num(e[F[k]]) != null) { v[k] = r1(num(e[F[k]]) / spp); est.push(k); } }
  } else if (num(g.kcal) != null) {
    kind = 'gda'; st.basis = 'pack'; v.k = r1(num(g.kcal));
    if (num(g.fat) != null) v.f = r1(num(g.fat)); else if (num(e.fat) != null) { v.f = r1(num(e.fat)); est.push('f'); }
    for (const k of ['p', 'c']) if (num(e[F[k]]) != null) { v[k] = r1(num(e[F[k]])); est.push(k); }
  } else {
    kind = 'food'; st.basis = 'pack';
    for (const [k] of LAB_K) if (num(e[F[k]]) != null) { v[k] = r1(num(e[F[k]])); est.push(k); }
  }
  if (!Object.keys(v).length) { st.msg = 'AI อ่านค่าจากรูปนี้ไม่ได้ ลองถ่ายตารางข้อมูลโภชนาการให้ชัด ๆ หรือกรอกเอง'; st.msgWarn = 1; return; }
  if (r.name) st.n = String(r.name).slice(0, 80);
  st.v = v; st.ai = { ...v }; st.est = est; st.spp = spp; st.sd = r.serving ? String(r.serving).slice(0, 60) : ''; st.kind = kind; st.ate = 1;
  st.msgWarn = kind !== 'table' ? 1 : 0;
  st.msg = kind === 'table' ? `อ่านจากตารางข้อมูลโภชนาการแล้ว${spp > 1 ? ` · แพ็กนี้มี ${r1(spp)} หน่วยบริโภค แอปคูณให้แล้ว` : ''} · ตรวจตัวเลขกับฉลากก่อนบันทึก`
    : kind === 'gda' ? 'อ่านฉลากหน้ากล่องแล้ว (มีแค่แคล ไขมัน) · โปรตีนกับคาร์บ AI ประมาณให้ ถ้าจะให้แม่น ถ่ายตารางข้อมูลโภชนาการด้านหลังเพิ่มอีกรูป'
    : 'ไม่เห็นฉลากโภชนาการ · ค่าทั้งหมด AI ประมาณจากรูป ตรวจและแก้ได้ก่อนบันทึก';
}
/* ---------- 📷 ถ่ายรูปจาน: AI ประมาณแต่ละอย่างในจานก่อน แล้วแก้ทุกช่องได้ก่อนบันทึก ---------- */
function plState() { if (!sheet.pl) sheet.pl = { items: [], sum: '', msg: '', msgWarn: 0, busy: 0, hint: '', mode: 'one', name: '' }; return sheet.pl; }
function mealByTime() { const h = new Date().getHours(), m = h < 10 ? 'เช้า' : h < 14 ? 'กลางวัน' : h < 17 ? 'ว่าง' : 'เย็น'; return MEALS.includes(m) ? m : MEALS[0]; }
const plAmt = x => x.g != null ? x.g : x.m;
function plRebase(x) { x.b = { a: plAmt(x) || 1, k: +x.k || 0, p: +x.p || 0, c: +x.c || 0, f: +x.f || 0 }; }
function plTot(items) { return items.reduce((a, x) => ({ k: a.k + (+x.k || 0), p: a.p + (+x.p || 0), c: a.c + (+x.c || 0), f: a.f + (+x.f || 0) }), { k: 0, p: 0, c: 0, f: 0 }); }
function plDesc(x) { return x.g != null ? `${n0(x.g)} g` : (Math.abs(x.m - 1) < 1e-6 ? (x.q0 || '1 ที่') : `${x.q0 || '1 ที่'} ×${r2(x.m)}`); }
function plEdited(x) { return !x.e || ['k', 'p', 'c', 'f'].some(k => Math.abs((+x[k] || 0) - (+x.e[k] || 0)) > 0.05); }
function plSumHtml(st) {
  const T = plTot(st.items);
  return `<div class="between"><b>รวม <span class="big" style="font-size:24px">${n0(T.k)}</span> kcal</b><span class="small muted">${st.items.length} อย่าง</span></div>
    <div class="small">โปรตีน <b>${r1(T.p)}</b> · คาร์บ ${r1(T.c)} · ไขมัน ${r1(T.f)} g</div>`;
}
const PL_CONF = { h: ['tag blue', 'มั่นใจสูง'], m: ['tag', 'กะปริมาณ'], l: ['tag alert', 'ควรตรวจ'] };
function plRow(x, i) {
  const cf = PL_CONF[x.conf], inp = (k, l, v, step) => `<label>${l}<input class="in" id="pl${k}_${i}" data-pl="${i}" data-k="${k}" inputmode="decimal" step="${step}" value="${esc(v)}"></label>`;
  return `<div class="plrow${x.conf === 'l' ? ' low' : ''}" id="plr_${i}">
    <div class="between" style="align-items:center"><input class="in grow" data-pl="${i}" data-k="n" value="${esc(x.n)}" placeholder="ชื่ออาหาร" aria-label="ชื่ออาหาร"><button type="button" class="iconbtn" style="width:40px;height:40px;flex:none" data-act="plDel" data-i="${i}" aria-label="เอาออก ${esc(x.n)}">×</button></div>
    <div class="plgrid">${inp('a', x.g != null ? 'กรัม' : 'จำนวน (เท่า)', plAmt(x), x.g != null ? 10 : 0.25)}${inp('k', 'kcal', x.k, 1)}${inp('p', 'โปรตีน g', x.p, 0.5)}${inp('c', 'คาร์บ g', x.c, 0.5)}${inp('f', 'ไขมัน g', x.f, 0.5)}</div>
    <div class="xs muted" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${cf ? `<span class="${cf[0]}" style="font-size:11px;padding:1px 8px${x.conf === 'm' ? ';background:#FBEFD3;color:#8A5A00' : ''}">${cf[1]}</span>` : ''}${x.q0 ? `<span>AI กะไว้ ${esc(x.q0)}</span>` : ''}${x.note ? `<span>· ${esc(x.note)}</span>` : ''}${x.e ? '' : '<span>เพิ่มเอง</span>'}</div>
  </div>`;
}
function plateSheetBody() {
  const st = plState(), imgs = labImgs(), aiOff = S.config.aiOn === false, n = st.items.length;
  return `${foodModeChips()}${plFresh() ? histStripHtml() : ''}
    <section class="card gold-edge" style="gap:8px">
      <b>📎 แนบรูปจาน แล้วให้ AI ประมาณ หรือกรอกเอง</b>
      <p class="xs muted" style="margin:0">ใช้กับอาหารจานจริง ข้าวราด กับข้าว อาหารร้าน หรือทำเอง · แนบรูปจากอัลบั้มหรือถ่ายใหม่ก็ได้ · รูปจากด้านบนเห็นทั้งจาน มีช้อนหรือมือในรูปจะกะขนาดแม่นขึ้น · แนบได้หลายรูป · รูปจะเก็บไว้กับรายการอาหารนี้ · ของมีฉลากใช้แท็บ 📷 สแกนฉลาก</p>
      ${camPicker('จาน')}
      <label class="f">บอกเพิ่มให้แม่นขึ้น (ไม่บังคับ)<textarea class="in" id="plHint" rows="2" placeholder="เช่น ข้าวครึ่งทัพพี ไม่กินหนัง ผัดน้ำมันน้อย กินไปครึ่งจาน">${esc(st.hint)}</textarea></label>
      ${aiOff ? '<p class="xs muted" style="margin:0">เจ้าของระบบปิด AI ไว้ · กด “+ เพิ่มรายการ” แล้วกรอกเองได้</p>'
        : `<button class="btn gold block" data-act="plAi" ${st.busy || (!imgs.length && !st.hint.trim()) ? 'disabled' : ''}>${svg('spark', 18)} ${st.busy ? 'AI กำลังดูจาน… (กรอกเองระหว่างรอได้)' : n ? 'ประเมินใหม่ (ใช้รูปและข้อความล่าสุด)' : imgs.length ? 'ให้ AI ประเมินจากรูป' : 'แนบรูป หรือพิมพ์ว่ากินอะไร'}</button>`}
      ${st.msg ? `<p class="small" style="margin:0;${st.msgWarn ? 'color:#8A5A00' : ''}">${esc(st.msg)}</p>` : ''}
    </section>
    ${st.sum ? `<section class="card sand small" style="gap:4px"><b class="xs" style="color:#5E440D">AI เห็นว่า</b>${esc(st.sum)}</section>` : ''}
    ${n ? `<div class="small"><b>ในจานนี้</b> <span class="xs muted">· แก้กรัม = ทุกค่าปรับตามสัดส่วน · แก้โปรตีน/คาร์บ/ไขมัน = kcal ปรับตาม (4/4/9 ต่อกรัม) · พิมพ์ kcal เองได้ แล้ว kcal รายการนั้นจะคงที่</span></div>
      <div style="display:flex;flex-direction:column;gap:8px">${st.items.map(plRow).join('')}</div>` : ''}
    ${n || st.tried || imgs.length || aiOff ? `<div class="chips"><button class="chip" data-act="plAdd">${n ? '+ เพิ่มรายการ' : '✍️ กรอกเอง (ไม่ใช้ AI)'}</button></div>` : ''}
    ${n ? `<div><div class="small" style="font-weight:600;margin-bottom:6px">บันทึกเป็น</div>
      <div class="chips"><button type="button" class="chip" data-act="plMode" data-v="one" aria-pressed="${st.mode === 'one'}">รวมเป็น 1 จาน</button><button type="button" class="chip" data-act="plMode" data-v="each" aria-pressed="${st.mode === 'each'}">แยกทีละรายการ</button></div></div>
      ${st.mode === 'one' ? `<label class="f">ชื่อจาน (ไม่ใส่ก็ได้)<input class="in" id="plName" value="${esc(st.name)}" placeholder="${esc(st.items.map(x => x.n).filter(Boolean).join(' + ').slice(0, 60))}"></label>` : ''}
      <section class="card sand" id="plSum">${plSumHtml(st)}</section>
      ${pinNewBtn()}${mealSel()}
      <button class="btn pri block" data-act="savePlate">บันทึก ${n0(plTot(st.items).k)} kcal</button>` : ''}`;
}
function plRead() {
  const st = sheet?.pl; if (!st) return;
  const h = $('#plHint'); if (h) st.hint = h.value;
  const nm = $('#plName'); if (nm) st.name = nm.value;
}
function plInput(el) {
  const st = plState(), i = +el.dataset.pl, k = el.dataset.k, x = st.items[i]; if (!x) return;
  if (k === 'n') { x.n = el.value; return; }
  const v = num(el.value); if (v == null || v < 0) return;
  const set = (kk, val) => { x[kk] = val; const o = $(`#pl${kk}_${i}`); if (o && o !== el) o.value = val; };
  if (k === 'a') {
    if (!(v > 0)) return; const b = x.b, s = v / (b.a || 1);
    if (x.g != null) x.g = Math.round(v); else x.m = v;
    set('k', Math.round(b.k * s)); set('p', r1(b.p * s)); set('c', r1(b.c * s)); set('f', r1(b.f * s));
  } else if (k === 'k') { x.k = Math.round(v); x.kLock = 1; plRebase(x); }
  else { const d = v - (+x[k] || 0); x[k] = r1(v); if (!x.kLock) set('k', Math.max(0, Math.round((+x.k || 0) + d * (k === 'f' ? 9 : 4)))); plRebase(x); }
  const s = $('#plSum'); if (s) s.innerHTML = plSumHtml(st);
  const b = document.querySelector('[data-act="savePlate"]'); if (b) b.textContent = `บันทึก ${n0(plTot(st.items).k)} kcal`;
}
function plApply(r) {
  const st = plState(), raw = Array.isArray(r) ? r : (Array.isArray(r?.items) ? r.items : []), nz = v => Math.max(0, num(v) || 0);
  const items = raw.filter(x => x && x.name).slice(0, 15).map(x => {
    const g = Math.round(nz(x.g));
    const it = { n: String(x.name).slice(0, 60), q0: String(x.qty || '').slice(0, 40), g: g > 0 ? g : null, m: 1, k: Math.round(nz(x.kcal)), p: r1(nz(x.protein ?? x.p)), c: r1(nz(x.carb ?? x.c)), f: r1(nz(x.fat ?? x.f)), conf: ['h', 'm', 'l'].includes(x.conf) ? x.conf : 'm', note: String(x.note || '').slice(0, 80) };
    it.e = { k: it.k, p: it.p, c: it.c, f: it.f, g: it.g }; plRebase(it); return it;
  });
  st.tried = 1;
  if (!items.length) { st.msg = 'AI มองไม่เห็นอาหารในรูปนี้ ลองถ่ายใหม่ให้ชัดขึ้น พิมพ์บอกว่ากินอะไร หรือกด “+ เพิ่มรายการ” กรอกเอง'; st.msgWarn = 1; return; }
  st.items = items; st.sum = r?.summary ? String(r.summary).slice(0, 200) : '';
  const low = items.filter(x => x.conf === 'l').length;
  st.msg = `ประมาณเสร็จแล้ว ${items.length} อย่าง · ตรวจและแก้ตัวเลขได้ทุกช่องก่อนบันทึก${low ? ` · ${low} อย่างติดป้าย “ควรตรวจ”` : ''}`; st.msgWarn = low ? 1 : 0;
}
async function savePlate() {
  if (sheet?.phSaving) await sheet.phSaving;
  plRead();
  const s = sheet, st = plState(), meal = $('#fMeal').value, items = st.items.filter(x => (x.n || '').trim());
  if (!items.length) return toast('ยังไม่มีรายการ ให้ AI ประเมิน หรือกด + เพิ่มรายการ');
  const tag = items.some(plEdited) ? 'AI ประมาณ · แก้แล้ว' : 'AI ประมาณ';
  const stamp = it => { it.t = Date.now(); it.by = S.me.role; return it; };
  let out;
  if (st.mode === 'each') {
    out = items.map((x, i) => stamp({ n: x.n.trim(), q: 1, qs: `${plDesc(x)} · ${plEdited(x) ? 'AI ประมาณ · แก้แล้ว' : 'AI ประมาณ'}`, k: Math.round(x.k), p: r1(x.p), c: r1(x.c), f: r1(x.f), src: 'plate', opt: { g: x.g, m: x.m, ai: x.e || null }, ...(i === 0 && s.ph?.length ? { ph: s.ph } : {}) }));
  } else {
    const T = plTot(items), name = (st.name || '').trim().slice(0, 80) || items.map(x => x.n.trim()).join(' + ').slice(0, 80);
    out = [stamp({ n: name, q: 1, qs: `${items.map(x => `${x.n.trim()} ${plDesc(x)}`).join(' · ')} · ${tag}`.slice(0, 300), k: Math.round(T.k), p: r1(T.p), c: r1(T.c), f: r1(T.f), src: 'plate', opt: { items: items.map(x => ({ n: x.n.trim(), g: x.g, m: x.m, k: Math.round(x.k), p: r1(x.p), c: r1(x.c), f: r1(x.f), ai: x.e || null })) }, ...(s.ph?.length ? { ph: s.ph } : {}) })];
  }
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(...out); });
  const pinned = s.pinNew && await setPins(out.map(x => ({ ...pinRec(x, x.n, s.ph), m: meal })));
  const K = out.reduce((a, x) => a + x.k, 0);
  closeSheet(); toast(`บันทึก${out.length > 1 ? ` ${out.length} รายการ` : ` ${out[0].n}`} ${n0(K)} kcal ลงมื้อ${meal}แล้ว${pinned ? ' · 📌 จำไว้แล้ว' : ''}`, 3500); render();
}
async function saveLabel() {
  if (sheet?.phSaving) await sheet.phSaving;
  labRead(); const s = sheet, st = s.lab, meal = $('#fMeal').value;
  const n = (st.n || '').trim(); const pk = labPack(st); const a = +st.ate || 0;
  if (!n) return toast('ใส่ชื่อสินค้า/อาหาร');
  if (num(st.v.k) == null) return toast('ยังไม่มีแคลอรี ถ่ายฉลากให้ AI อ่าน หรือกรอกเอง');
  if (!(a > 0)) return toast('ใส่ว่ากินไปเท่าไร');
  const item = { n, q: r2(a), qs: labAteText(st) + (st.est.length ? ' · ค่าประมาณ' : ''), k: Math.round(pk.k * a), p: r1(pk.p * a), c: r1(pk.c * a), f: r1(pk.f * a), src: 'label', opt: { basis: st.basis, v: { ...st.v }, spp: labSpp(st), kind: st.kind || 'manual' } };
  if (st.est.length) item.est = st.est;
  if (s.ph?.length) item.ph = s.ph;
  item.t = Date.now(); item.by = S.me.role;
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(item); });
  if (st.fav) await saveLabLib(st);
  closeSheet(); toast(`บันทึก ${n} ${n0(item.k)} kcal${st.fav ? ' · จำไว้แล้ว' : ''}`, 3500); render();
}
async function saveLabLib(st) {
  const key = x => normTh(x) || String(x).trim().toLowerCase();
  const rec = { n: st.n.trim(), basis: st.basis, v: Object.fromEntries(LAB_K.map(([k]) => [k, num(st.v[k])])), spp: labSpp(st), sd: st.sd || '', est: st.est || [], kind: st.kind || 'manual', at: Date.now() };
  const list = [rec, ...(labLib() || []).filter(x => key(x.n) !== key(rec.n))].slice(0, 80);
  S.labLib = { pid: S.view, list };
  try { await fb.setDoc(labLibRef(), { list, at: Date.now() }); } catch (e) { console.error(e); toast('จำสินค้าไม่สำเร็จ แต่บันทึกอาหารแล้ว'); }
}
async function saveFood() {
  const s = sheet; const meal = $('#fMeal').value; let item;
  if (s.mode === 'manual') {
    const n = $('#mfName').value.trim(); const k = num($('#mfK').value);
    if (!n || k == null) return toast('กรอกชื่ออาหารและแคลอรี');
    item = { n, k: Math.round(k), p: r1(num($('#mfP').value) || 0), c: r1(num($('#mfC').value) || 0), f: r1(num($('#mfF').value) || 0), src: 'manual' };
  } else if (s.mode === 'hist') {
    const h = histItems()?.[s.hpick]; if (!h) return toast('เลือกอาหารก่อน');
    item = histItemOut(h, s.hmul || 1, $('#hQty')?.value); if (!item) return toast('ใส่ปริมาณที่กินก่อน');
  } else {
    if (!FOOD[s.pick]) return toast('เลือกอาหารก่อน');
    const f = FOOD[s.pick]; const qty = num($('#fQty').value) ?? f.d; const v = foodCalc(f, qty);
    item = { id: f.id, n: f.n, q: qty, qs: qty + ' ' + (f.u === 'g' ? 'g' : (f.un || '')), ...v };
  }
  if (s.ph?.length) { item.ph = s.ph; delete item.rph; }
  item.t = Date.now(); item.by = S.me.role;
  await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(item); });
  const pinned = s.mode === 'manual' && s.pinNew && await setPins([{ ...pinRec(item), m: meal }]);
  closeSheet(); toast(pinned ? 'บันทึกแล้ว · 📌 จำไว้แล้ว' : 'บันทึกแล้ว'); render();
}

/* ---------- ลูกค้า: ออกกำลังกาย ---------- */
async function renderExercise(pid) {
  const ws = weekStart(ui.exDate); const we = addDays(ws, 6);
  const [acts, sess] = await Promise.all([actsRange(pid, ws, we), sessionsFor(pid)]);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const planned = sess.filter(s => s.status === 'planned');
  const dayActs = acts.filter(a => a.date === ui.exDate);
  const burn = burnOf(dayActs); const mins = dayActs.reduce((a, x) => a + (+x.min || 0), 0);
  const next = planned.filter(s => (s.date + s.time) >= (todayStr() + nowHM())).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  setMain(`
    ${weekHead('ออกกำลังกาย', ui.exDate, 'exWeek', 'exDay')}
    <nav class="week" aria-label="เลือกวัน">${days.map(d => { const has = acts.some(a => a.date === d); const ap = planned.some(s => s.date === d);
      return `<button class="day ${ap ? 'appt' : ''}" data-act="exDay" data-v="${d}" aria-pressed="${d === ui.exDate}" aria-label="${thDate(d, true)}"><small>${TH_D[dowOf(d)]}${dayMon(d)}</small><b>${+d.slice(8)}</b><em>${ap ? 'นัด' : has ? 'ทำแล้ว' : ''}</em></button>`; }).join('')}</nav>
    <section class="card" style="flex-direction:row;align-items:center;gap:12px;background:#D3F5E7">${ani('rabbit', 68)}<div style="display:flex;flex-direction:column;gap:2px;min-width:0"><div class="small muted">เผาผลาญ${thDate(ui.exDate, true)}</div><div><span class="big blue">${n0(burn)}</span> <span class="muted">kcal</span></div><div class="small muted">${dayActs.length} กิจกรรม · ${n0(mins)} นาที · นำไปคำนวณในหน้าแรกให้อัตโนมัติ</div></div></section>
    ${painWeek(acts)}
    <section style="display:flex;flex-direction:column;gap:8px"><h2>กิจกรรม</h2>
      ${dayActs.length ? `<div class="list">${dayActs.map(a => `<div class="li" style="align-items:flex-start">${actAv(a)}<div class="grow"><b>${esc(a.name || ACT[a.type]?.[0] || 'กิจกรรม')}</b><div class="small muted">${n0(a.min)} นาที · ${a.source === 'coach' ? 'บันทึกโดยโค้ช' : 'บันทึกเอง'}${clipTag(a.ph)}</div>
        ${a.ph?.length ? `<div class="thumbs" style="margin-top:6px">${thumbsHtml(a.ph)}</div>` : ''}${rptHtml(a)}
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${a.source === 'coach' ? `<button class="btn sm ghost" data-act="tab" data-v="workouts">ดูผลการเทรน</button>` : ''}${rptButtons(a)}</div></div>
        <b class="blue">${n0(a.kcal)}</b>${(a.source !== 'coach' || isStaff()) ? `<button class="iconbtn" data-act="rmAct" data-id="${a.id}" aria-label="ลบกิจกรรม">${svg('trash', 18)}</button>` : ''}</div>`).join('')}</div>` : `<div class="row" style="gap:10px;flex-wrap:nowrap">${ani('penguin', 56)}<span class="small muted">ยังไม่มีกิจกรรมในวันนี้ ไปขยับกันหน่อยไหม</span></div>`}
    </section>
    ${next ? `<section class="card dark"><div class="between"><div><div class="xs muted">นัดเทรนถัดไป</div><b>${thDate(next.date)} · ${esc(next.time)} · ${esc(next.type)}</b></div><span class="tag gold">${esc(next.trainerName || 'โค้ช')}</span></div></section>` : ''}
    <button class="btn gold block" data-act="addAct">+ เพิ่มกิจกรรม</button>
    <button class="btn ghost" data-act="tab" data-v="workouts">ผลการเทรนกับโค้ชทั้งหมด</button>
  `);
  fillThumbs();
}
async function openAddAct() {
  const rows = await bodyRows(S.view); const p = await person(S.view);
  sheet = null;
  openSheet('เพิ่มกิจกรรม', '', { kind: 'act', type: 'swim', date: ui.exDate, min: 30, kcal: '', mode: 'manual', name: '', ph: [], lastImg: null, rpt: newRpt(), weight: latestWeight(rows) || num(p?.weight) || 65 });
  refreshSheet(actSheetBody());
}
function actSheetBody() {
  const s = sheet; const met = ACT[s.type][1]; const est = Math.round(met * s.weight * ((num(s.min) || 0) / 60));
  const named = { class: ['ชื่อคลาส', 'เช่น Body Combat, Zumba'], other: ['ชื่อกิจกรรม', 'เช่น แบดมินตัน, ปีนผา'], pt: ['ท่าหรือส่วนที่เล่น (ไม่บังคับ)', 'เช่น Push + Pull, ขา'] }[s.type];
  return `<label class="f">วันที่<input class="in" type="date" id="aDate" value="${s.date}"></label>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">ประเภทกิจกรรม</div><div class="chipgrid">${Object.entries(ACT).filter(([k]) => k !== 'coach').map(([k, v]) => `<button type="button" class="chip" data-act="actType" data-v="${k}" aria-pressed="${s.type === k}">${v[0]}</button>`).join('')}</div></div>
    ${named ? `<label class="f">${named[0]}<input class="in" id="aName" value="${esc(s.name)}" placeholder="${named[1]}"></label>` : ''}
    ${s.type === 'pt' ? `<p class="xs muted" style="margin:0">ถ้าโค้ชบันทึกผลเทรนในแอปแล้ว กิจกรรม “เทรนกับโค้ช” จะขึ้นให้เอง ไม่ต้องเพิ่มซ้ำ ใช้ปุ่มนี้เมื่อโค้ชยังไม่ได้บันทึก วันนั้นจะนับเป็นวันเทรนให้อัตโนมัติ</p>` : ''}
    <label class="f">ระยะเวลา (นาที)<input class="in" id="aMin" inputmode="numeric" value="${esc(s.min)}"></label>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">แคลอรีที่เผาผลาญ</div>
      <div class="chips"><button type="button" class="chip" data-act="actMode" data-v="manual" aria-pressed="${s.mode === 'manual'}">กรอกเอง</button><button type="button" class="chip" data-act="actMode" data-v="auto" aria-pressed="${s.mode === 'auto'}">ให้แอปประมาณ</button></div>
      ${s.mode === 'manual' ? `<label class="f" style="margin-top:8px">ดูตัวเลขจากนาฬิกา หรือหน้าจอเครื่องในคลาส<input class="in" id="aKcal" inputmode="numeric" value="${esc(s.kcal)}" placeholder="kcal"></label>`
      : `<div class="card" style="margin-top:8px"><b class="blue" style="font-size:20px">≈ ${n0(est)} kcal</b><span class="xs muted">ประมาณจากประเภทกิจกรรม × เวลา × น้ำหนักตัวล่าสุด (${r1(s.weight)} kg)</span></div>`}</div>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">รูปหลักฐาน <span class="muted" style="font-weight:400">(ไม่บังคับ)</span></div>${photoPicker()}
      <p class="xs muted" style="margin:6px 0 0">รูปหน้าจอนาฬิกา แอปออกกำลังกาย หรือหน้าจอเครื่องในคลาส</p>
      ${s.lastImg ? `<button class="btn gold block" style="margin-top:8px" data-act="aiWatch">${svg('spark', 18)} ${s.aiMsg || 'ให้ AI อ่านเวลาและแคลจากรูป'}</button>` : ''}</div>
    ${isStaff() ? '' : `<div class="hr"></div>${rptFields(s.rpt, s.type)}`}
    <button class="btn pri block" data-act="saveAct">บันทึกกิจกรรม</button>`;
}
function readActForm() {
  const s = sheet; s.date = $('#aDate')?.value || s.date; s.min = $('#aMin')?.value ?? s.min;
  if ($('#aKcal')) s.kcal = $('#aKcal').value; if ($('#aName')) s.name = $('#aName').value;
  readRpt();
}
async function saveAct() {
  readActForm(); const s = sheet;
  const min = num(s.min) || 0; const est = Math.round(ACT[s.type][1] * s.weight * (min / 60));
  const kcal = s.mode === 'manual' ? num(s.kcal) : est;
  if (kcal == null) return toast('กรอกแคลอรี หรือเลือก “ให้แอปประมาณ”');
  const name = (s.type === 'class' || s.type === 'other' || s.type === 'pt') && s.name.trim() ? `${ACT[s.type][0]} · ${s.name.trim()}` : ACT[s.type][0];
  const rp = rptData(s.rpt); if (rp === false) return;
  await fb.addDoc(C('people', S.view, 'activities'), { date: s.date, type: s.type, name, min, kcal: Math.round(kcal), source: isStaff() ? 'staff' : 'self', ph: s.ph || [], t: Date.now(), byUid: auth.currentUser.uid, ...(rp || {}) });
  ui.exDate = s.date; closeSheet(); toast(rp?.painAlert ? 'บันทึกแล้ว · แจ้งอาการให้โค้ชแล้ว' : 'บันทึกกิจกรรมแล้ว'); render();
}

/* ---------- เล่าให้โค้ช / แจ้งอาการเจ็บ (ต่อกิจกรรม) ---------- */
function newRpt(a) {
  const pn = a?.pain || null;
  return { feel: a?.feel || 0, memo: a?.memo || '', painOn: !!pn, pain: { areas: [...(pn?.areas || [])], side: pn?.side || '', lv: pn?.lv || 0, when: pn?.when || '', kinds: [...(pn?.kinds || [])], other: pn?.other || '' } };
}
function rptFields(r, type) {
  const hint = type === 'swim' ? 'เช่น ว่าย 1,500 ม. ฟรีสไตล์ 30 รอบ · ช่วงท้ายไหล่ขวาเริ่มตึง' : type === 'weights' ? 'เช่น Squat 3×10 @20 kg ทำครบ · Lat Pulldown ข้อศอกซ้ายเสียวตอนดึงสุด' : 'เช่น ทำได้ครบตามแผน เหนื่อยกว่าปกติเพราะนอนน้อย';
  const p = r.pain; const lvC = lv => lv >= 7 ? 'var(--alert)' : lv >= 4 ? 'var(--gold-text)' : 'var(--navy)';
  return `<div style="display:flex;flex-direction:column;gap:10px">
    <div><b>เล่าให้โค้ชฟัง</b> <span class="xs muted">(ไม่บังคับ · โค้ชเห็นในแอปและในสรุปรายวัน)</span></div>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">วันนี้รู้สึกยังไง</div><div class="chips">${FEEL.map(([v, e, l]) => `<button type="button" class="chip" data-act="rptFeel" data-v="${v}" aria-pressed="${r.feel === v}">${e} ${l}</button>`).join('')}</div></div>
    <label class="f">เป็นยังไงบ้าง<textarea class="in" id="rMemo" rows="3" maxlength="500" placeholder="${hint}">${esc(r.memo)}</textarea></label>
    <button type="button" class="chip" style="align-self:flex-start;${r.painOn ? 'background:var(--alert);border-color:var(--alert);color:#fff' : 'border-color:var(--alert);color:var(--alert)'}" data-act="rptPainOn" aria-pressed="${r.painOn}">${r.painOn ? '✓ ' : ''}⚠️ มีอาการเจ็บ / ผิดปกติ</button>
    ${r.painOn ? `<div class="card" style="background:#FBF3EE;border:1px solid #F1D3C2;gap:10px">
      <div><div class="small" style="font-weight:600;margin-bottom:8px">เจ็บตรงไหน <span class="muted" style="font-weight:400">(เลือกได้หลายจุด)</span></div><div class="chips">${PAIN_AREAS.map(x => `<button type="button" class="chip" style="min-height:36px;font-size:13px" data-act="rptArea" data-v="${esc(x)}" aria-pressed="${p.areas.includes(x)}">${esc(x)}</button>`).join('')}</div>
        <input class="in" id="rOther" style="margin-top:8px" maxlength="60" value="${esc(p.other)}" placeholder="จุดอื่น ระบุเอง เช่น นิ้วโป้งเท้าขวา"></div>
      <div><div class="small" style="font-weight:600;margin-bottom:8px">ข้างไหน</div><div class="chips">${PAIN_SIDE.map(([k, l]) => `<button type="button" class="chip" data-act="rptSide" data-v="${k}" aria-pressed="${p.side === k}">${l}</button>`).join('')}</div></div>
      <div><div class="small" style="font-weight:600;margin-bottom:8px">ระดับความเจ็บ ${p.lv ? `<b style="color:${lvC(p.lv)}">${p.lv}/10 · ${painLvTxt(p.lv)}</b>` : '<span class="muted" style="font-weight:400">(1 = นิดเดียว · 10 = เจ็บที่สุด)</span>'}</div>
        <div style="display:grid;grid-template-columns:repeat(10,1fr);gap:4px">${[...Array(10)].map((_, i) => { const v = i + 1; const on = p.lv === v; return `<button type="button" class="chip" style="min-height:40px;padding:0;border-radius:10px;font-weight:700;${on ? `background:${lvC(v)};border-color:${lvC(v)};color:#fff` : `color:${lvC(v)}`}" data-act="rptLv" data-v="${v}" aria-pressed="${on}" aria-label="ระดับ ${v}">${v}</button>`; }).join('')}</div></div>
      <div><div class="small" style="font-weight:600;margin-bottom:8px">เริ่มเจ็บตอนไหน</div><div class="chips">${PAIN_WHEN.map(([k, l]) => `<button type="button" class="chip" data-act="rptWhen" data-v="${k}" aria-pressed="${p.when === k}">${l}</button>`).join('')}</div></div>
      <div><div class="small" style="font-weight:600;margin-bottom:8px">ลักษณะอาการ</div><div class="chips">${PAIN_KIND.map(x => `<button type="button" class="chip" style="min-height:36px;font-size:13px" data-act="rptKind" data-v="${esc(x)}" aria-pressed="${p.kinds.includes(x)}">${esc(x)}</button>`).join('')}</div></div>
      <p class="xs muted" style="margin:0">ระบบแจ้งโค้ชทาง LINE ทันทีที่บันทึก (ถ้าโค้ชเปิดรับ) · ถ้าเจ็บมาก บวมมาก ชา หรือขยับไม่ได้ ให้หยุดออกกำลังกายและไปพบแพทย์</p>
    </div>` : ''}
  </div>`;
}
function readRpt() { const r = sheet?.rpt; if (!r) return; if ($('#rMemo')) r.memo = $('#rMemo').value; if ($('#rOther')) r.pain.other = $('#rOther').value; }
// แปลงฟอร์มเป็นฟิลด์ที่เก็บ · คืน null = ไม่ได้กรอกอะไร · false = กรอกไม่ครบ (แจ้งแล้ว)
function rptData(r, prev) {
  if (!r) return null;
  const memo = String(r.memo || '').trim().slice(0, 500);
  let pain = null;
  if (r.painOn) {
    const p = r.pain; pain = { areas: p.areas, side: p.side || '', lv: +p.lv || 0, when: p.when || '', kinds: p.kinds, other: String(p.other || '').trim().slice(0, 60) };
    if (!pain.areas.length && !pain.other) { toast('เลือกจุดที่เจ็บก่อน (หรือพิมพ์ในช่อง จุดอื่น)'); return false; }
    if (!pain.lv) { toast('เลือกระดับความเจ็บ 1–10'); return false; }
  }
  if (!r.feel && !memo && !pain && !prev) return null;
  const painTxt = painText(pain); const f = feelOf(r.feel);
  const out = { feel: r.feel || 0, feelTxt: f ? `${f[1]} ${f[2]}` : '', memo, pain, painTxt, rptAt: Date.now() };
  // แจ้ง LINE โค้ชเมื่อเพิ่งแจ้งอาการ หรืออาการเปลี่ยน (ไม่ส่งซ้ำถ้าแก้แค่ข้อความเล่า)
  out.painAlert = !!pain && painTxt !== (prev?.painTxt || '');
  if (!out.painAlert && prev?.painAlert && pain) out.painAlert = true; // ยังไม่ทันส่ง ให้คงสถานะรอส่ง
  return out;
}
function rptHtml(a) {
  const rows = [];
  if (a.feelTxt || a.memo) rows.push(`<div class="small" style="background:var(--soft);border-radius:10px;padding:6px 10px;white-space:pre-wrap">${a.feelTxt ? `<b>${esc(a.feelTxt)}</b>${a.memo ? ' · ' : ''}` : ''}${esc(a.memo || '')}</div>`);
  if (a.painTxt) rows.push(`<div class="small" style="background:#FBE9DD;color:#7A2E0B;border-radius:10px;padding:6px 10px"><b>⚠️ เจ็บ:</b> ${esc(a.painTxt)}</div>`);
  if (a.coachReply) rows.push(`<div class="small" style="background:var(--sand);border-radius:10px;padding:6px 10px;white-space:pre-wrap"><b class="goldt">💬 ${esc(a.coachReplyBy || 'โค้ช')}:</b> ${esc(a.coachReply)}</div>`);
  else if (a.painTxt) rows.push(`<span class="xs ${isStaff() ? 'alert' : 'muted'}">${isStaff() ? 'ลูกค้ารอโค้ชตอบกลับ' : 'แจ้งโค้ชแล้ว · รอโค้ชตอบกลับ'}</span>`);
  return rows.length ? `<div style="display:flex;flex-direction:column;gap:4px;margin-top:6px">${rows.join('')}</div>` : '';
}
function rptButtons(a) {
  const mine = !isStaff() && S.view === S.me?.pid;
  const has = a.feelTxt || a.memo || a.painTxt;
  if (mine) return `<button class="btn sm ${a.painTxt ? '' : 'ghost'}" data-act="openRpt" data-id="${a.id}">📝 ${has ? 'แก้ที่เล่า / อาการ' : 'เล่าให้โค้ช / แจ้งอาการ'}</button>`;
  if (isStaff() && (has || a.coachReply)) return `<button class="btn sm ${a.painTxt && !a.coachReply ? 'gold' : 'ghost'}" data-act="openReply" data-id="${a.id}">💬 ${a.coachReply ? 'แก้คำตอบ' : 'ตอบกลับลูกค้า'}</button>`;
  return '';
}
// การ์ดสรุปอาการเจ็บของสัปดาห์ที่เลือก (ให้โค้ชเห็นภาพรวม / ลูกค้าเห็นว่าโค้ชตอบหรือยัง)
function painWeek(acts) {
  const ps = acts.filter(a => a.painTxt);
  if (!ps.length) return '';
  return `<section class="card" style="background:#FFE9E1"><b class="alert">⚠️ อาการเจ็บในสัปดาห์นี้ (${ps.length})</b>
    ${ps.map(a => `<button class="li" style="width:100%;border:none;background:transparent;text-align:left;cursor:pointer;padding:6px 0;min-height:0;flex-direction:column;align-items:stretch;gap:2px" data-act="exDay" data-v="${a.date}"><span class="small"><b>${thDate(a.date)}</b> · ${esc(a.name || '')}</span><span class="small">${esc(a.painTxt)}</span><span class="xs ${a.coachReply ? 'blue' : 'alert'}">${a.coachReply ? '✓ โค้ชตอบแล้ว' : 'ยังไม่ได้ตอบ'}</span></button>`).join('')}</section>`;
}
async function openRpt(id) {
  const a = await get(D('people', S.view, 'activities', id)); if (!a) return toast('ไม่พบกิจกรรมนี้');
  sheet = null;
  openSheet('เล่าให้โค้ช / แจ้งอาการ', '', { kind: 'rpt', id, prev: a, rpt: newRpt(a) });
  refreshSheet(rptSheetBody());
}
function rptSheetBody() {
  const a = sheet.prev;
  return `<div class="pill-note"><b>${esc(a.name || ACT[a.type]?.[0] || 'กิจกรรม')}</b> · ${thDate(a.date)} · ${n0(a.min)} นาที · ${n0(a.kcal)} kcal</div>
    ${rptFields(sheet.rpt, a.type)}
    ${a.coachReply ? `<div class="small" style="background:var(--sand);border-radius:10px;padding:8px 10px;white-space:pre-wrap"><b class="goldt">💬 ${esc(a.coachReplyBy || 'โค้ช')} ตอบ:</b> ${esc(a.coachReply)}</div>` : ''}
    <button class="btn pri block" data-act="saveRpt">บันทึก</button>
    ${a.feelTxt || a.memo || a.painTxt ? '<button class="btn ghost danger" data-act="clearRpt">ลบที่เล่าทั้งหมด</button>' : ''}`;
}
async function saveRpt() {
  readRpt(); const s = sheet; const rp = rptData(s.rpt, s.prev); if (rp === false) return;
  const data = rp || { feel: 0, feelTxt: '', memo: '', pain: null, painTxt: '', painAlert: false, rptAt: Date.now() };
  await fb.updateDoc(D('people', S.view, 'activities', s.id), data);
  closeSheet(); toast(data.painAlert ? 'บันทึกแล้ว · แจ้งอาการให้โค้ชแล้ว' : 'บันทึกแล้ว'); render();
}
async function clearRpt() {
  if (!confirm('ลบที่เล่าและอาการของกิจกรรมนี้?')) return;
  await fb.updateDoc(D('people', S.view, 'activities', sheet.id), { feel: 0, feelTxt: '', memo: '', pain: null, painTxt: '', painAlert: false, rptAt: Date.now() });
  closeSheet(); toast('ลบแล้ว'); render();
}
// โค้ชตอบกลับ (ลูกค้าเห็นใต้กิจกรรมนั้น)
const REPLY_QUICK = ['รับทราบครับ เดี๋ยวคุยกันตอนเทรนครั้งถัดไป', 'พักส่วนนั้น 2–3 วัน งดท่าที่ทำให้เจ็บ', 'ประคบเย็น 15–20 นาที วันละ 2–3 ครั้ง', 'ครั้งหน้าลดน้ำหนัก/ระยะลงก่อน แล้วค่อยเพิ่ม', 'ยืดเหยียดเบาๆ ได้ ถ้าไม่เจ็บเพิ่ม', 'ถ้า 2–3 วันไม่ดีขึ้น หรือบวม/ชา ให้ไปพบแพทย์'];
async function openReply(id) {
  const a = await get(D('people', S.view, 'activities', id)); if (!a) return toast('ไม่พบกิจกรรมนี้');
  openSheet('ตอบกลับลูกค้า', `<div class="pill-note"><b>${esc(a.name || 'กิจกรรม')}</b> · ${thDate(a.date)} · ${n0(a.min)} นาที</div>
    ${rptHtml({ ...a, coachReply: '' }).replace('ลูกค้ารอโค้ชตอบกลับ', '')}
    <div class="xs muted">แตะเพื่อเติมข้อความ</div><div class="chips">${REPLY_QUICK.map(q => `<button type="button" class="chip" style="min-height:34px;font-size:13px" data-act="replyAdd" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <textarea class="in" id="rReply" rows="4" maxlength="500" placeholder="คำแนะนำถึงลูกค้า">${esc(a.coachReply || '')}</textarea>
    <button class="btn pri block" data-act="saveReply">ส่งคำตอบ</button><p class="xs muted center" style="margin:0">ลูกค้าเห็นใต้กิจกรรมนี้ในแท็บออกกำลังกาย</p>`, { kind: 'reply', id });
}
async function saveReply() {
  const v = ($('#rReply')?.value || '').trim().slice(0, 500);
  await fb.updateDoc(D('people', S.view, 'activities', sheet.id), { coachReply: v, coachReplyBy: v ? S.me.name : '', coachReplyAt: v ? Date.now() : null });
  closeSheet(); toast(v ? 'ส่งคำตอบแล้ว' : 'ลบคำตอบแล้ว'); render();
}
function rptRefresh() { if (sheet?.kind === 'rpt') refreshSheet(rptSheetBody()); else { refreshSheet(actSheetBody()); fillThumbs($('#sheetBody')); } }

/* ---------- ลูกค้า: ผลการเทรนกับโค้ช ---------- */
async function renderWorkouts(pid) {
  const logged = (await sessionsFor(pid)).filter(s => s.status === 'logged').sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  if (!logged.length) return setMain(`<button class="btn sm ghost" data-act="tab" data-v="exercise">‹ ออกกำลังกาย</button><section class="card"><h1>ผลการเทรนกับโค้ช</h1><p class="small muted">ยังไม่มีครั้งที่โค้ชบันทึกผล ผลจะขึ้นที่นี่เมื่อโค้ชบันทึกแล้ว</p></section>`);
  const sel = logged[Math.min(ui.wkSel, logged.length - 1)];
  const chrono = [...logged].reverse();
  const topKg = (s, name) => Math.max(0, ...((s.moves || []).filter(m => m.name === name).flatMap(m => m.sets.map(x => +x.kg || 0))));
  const moves = (sel.moves || []).map(m => {
    const top = Math.max(0, ...m.sets.map(x => +x.kg || 0));
    const before = chrono.filter(s => (s.date + s.time) < (sel.date + sel.time)).map(s => topKg(s, m.name));
    const pr = top > 0 && before.length && top > Math.max(0, ...before);
    return `<section class="card"><div class="between"><b>${esc(m.name)}</b>${pr ? `<span class="tag gold">สถิติใหม่ ${wText(top, m.u)}</span>` : ''}</div>
      <div class="sets xs muted" style="grid-template-columns:64px 1fr 1.3fr"><span>เซ็ต</span><span>ครั้ง</span><span>น้ำหนัก</span></div>
      ${m.sets.map((x, i) => { const [a, b] = wBoth(x, m.u); return `<div class="sets" style="grid-template-columns:64px 1fr 1.3fr"><span class="muted small">เซ็ต ${i + 1}</span><b>${esc(x.r)} ครั้ง</b><span><b>${a}</b> <span class="small muted" style="white-space:nowrap">· ${b}</span></span></div>`; }).join('')}</section>`;
  }).join('');
  const allMoves = [...new Set(chrono.flatMap(s => (s.moves || []).map(m => m.name)))];
  const mv = allMoves.includes(ui.wkMove) ? ui.wkMove : (sel.moves?.[0]?.name || allMoves[0]);
  const pts = chrono.map(s => ({ d: s.date, v: topKg(s, mv) })).filter(x => x.v > 0).slice(-8);
  setMain(`<button class="btn sm ghost" data-act="tab" data-v="exercise">‹ ออกกำลังกาย</button>
    <h1>ผลการเทรนกับโค้ช</h1><p class="small muted" style="margin:0">แสดงเฉพาะครั้งที่โค้ชบันทึกผลแล้ว</p>
    <nav class="chips">${logged.slice(0, 8).map((s, i) => `<button class="chip" data-act="wkSel" data-v="${i}" aria-pressed="${s.id === sel.id}">${thDate(s.date)} · ${esc(s.type)}</button>`).join('')}</nav>
    <div class="small muted">${n0(sel.min)} นาที · เผาผลาญ ${n0(sel.kcal)} kcal · โค้ช ${esc(sel.trainerName || '')}</div>
    ${moves || '<p class="small muted">ครั้งนี้โค้ชไม่ได้ใส่รายละเอียดท่า</p>'}
    ${sel.note ? `<section class="card sand"><b class="xs" style="color:#5E440D">โน้ตจากโค้ช</b><span>${esc(sel.note)}</span></section>` : ''}
    ${sel.ph?.length ? `<div class="thumbs">${thumbsHtml(sel.ph)}</div>` : ''}
    ${mv ? `<section class="card dark"><div class="between"><b>พัฒนาการ</b><select class="in" style="max-width:60%;min-height:40px" data-act="wkMove" aria-label="เลือกท่า">${allMoves.map(m => `<option ${m === mv ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
      <span class="xs muted">น้ำหนักสูงสุดในแต่ละครั้งที่โค้ชบันทึก (kg${pts.length ? ` · ล่าสุด ${wText(pts[pts.length - 1].v)}` : ''})</span>${lineChart(pts, '#1E2235', true)}</section>` : ''}`);
  fillThumbs();
}
function lineChart(pts, color, dark) {
  if (!pts.length) return '<p class="small muted" style="margin:0">ยังไม่มีข้อมูลพอทำกราฟ</p>';
  const W = 320, H = 130, pad = 18; const vs = pts.map(p => p.v); const lo = Math.min(...vs), hi = Math.max(...vs); const span = hi - lo || 1;
  const x = i => pts.length === 1 ? W / 2 : pad + i * (W - 2 * pad) / (pts.length - 1); const y = v => H - pad - (v - lo) / span * (H - 2 * pad);
  const grid = dark ? '#FFFFFF' : '#EFE7D6'; const txt = dark ? '#3A3F55' : '#4A5068';
  return `<svg class="chart" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="กราฟ ${pts.map(p => thDate(p.d) + ' ' + r1(p.v)).join(', ')}">
    <path d="M0 ${pad}H${W} M0 ${H / 2}H${W} M0 ${H - pad}H${W}" stroke="${grid}"/>
    <polyline points="${pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="${i === pts.length - 1 ? 5.5 : 4}" fill="${color}"/><text x="${x(i)}" y="${H + 12}" fill="${txt}" font-size="10" text-anchor="middle">${r1(p.v)}</text>`).join('')}</svg>`;
}

/* ---------- ลูกค้า: ร่างกาย ---------- */
async function renderBody(pid) {
  const rows = await bodyRows(pid);
  const w = rows.filter(r => num(r.weight)).slice(-12).map(r => ({ d: r.date, v: num(r.weight) }));
  const scans = rows.filter(r => num(r.smm) || num(r.fatPct)); const last = scans[scans.length - 1]; const prev = scans[scans.length - 2];
  const delta = (k, unit) => (last && prev && num(last[k]) != null && num(prev[k]) != null) ? `<span class="xs blue">${num(last[k]) - num(prev[k]) >= 0 ? '+' : ''}${r1(num(last[k]) - num(prev[k]))}${unit}</span>` : '';
  const cell = (label, k, unit) => `<div><div class="xs muted">${label}</div><b style="font-size:18px">${last && num(last[k]) != null ? r1(last[k]) + unit : '—'}</b>${unit === ' kg' && last && num(last[k]) != null ? `<span class="xs muted"> ${lbOf(num(last[k]))} lb</span>` : ''}<br>${delta(k, unit)}</div>`;
  const wd = w.length > 1 ? w[w.length - 1].v - w[0].v : null;
  setMain(`<h1>ร่างกาย</h1>
    <div class="grid2"><button class="btn gold" data-act="tab" data-v="progress">${svg('chart', 18)} สรุปความคืบหน้า</button><button class="btn pri" data-act="tab" data-v="plan">${svg('spark', 18)} วิเคราะห์ InBody · แผนเดือนหน้า</button></div>
    <section class="card"><div class="between"><b>น้ำหนัก</b>${wd != null ? `<span class="small blue"><b>${wd >= 0 ? '+' : ''}${r1(wd)} kg</b> <span class="xs muted">(${wd >= 0 ? '+' : ''}${lbOf(wd)} lb)</span></span>` : ''}</div>${lineChart(w, '#1F5F8B')}${w.length ? `<p class="xs muted" style="margin:0">ล่าสุด ${kgTxt(w[w.length - 1].v)}</p>` : ''}</section>
    <section class="card"><div class="between"><b>ผลสแกนล่าสุด</b><span class="xs muted">${last ? thDate(last.date) : ''}</span></div>
      ${last ? `<div class="grid3">${cell('น้ำหนัก', 'weight', ' kg')}${cell('กล้ามเนื้อ SMM', 'smm', ' kg')}${cell('ไขมัน', 'fatPct', '%')}</div>${last.ph?.length ? `<div class="thumbs">${thumbsHtml(last.ph)}</div>` : ''}` : '<p class="small muted" style="margin:0">ยังไม่มีผลสแกน กด “เพิ่มผลสแกน” แล้วแนบใบ InBody ได้เลย</p>'}</section>
    ${measCard(rows)}
    <div class="grid3"><button class="btn pri" data-act="addBody" data-v="weight">บันทึกน้ำหนัก</button><button class="btn gold" data-act="addBody" data-v="meas">วัดสัดส่วน</button><button class="btn" data-act="addBody" data-v="scan">เพิ่มผลสแกน</button></div>
    ${rows.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2>ประวัติ</h2><div class="list">${[...rows].reverse().slice(0, 30).map(r => `<div class="li"><div class="grow"><b class="small">${thDate(r.date)}</b>${r.lu === 'in' ? ' <span class="tag grey">กรอกเป็นนิ้ว</span>' : ''}${r.wu === 'lb' ? ' <span class="tag grey">กรอกเป็น lb</span>' : ''}<div class="xs muted">${histText(r)}${clipTag(r.ph)}</div></div><button class="iconbtn" data-act="rmBody" data-id="${r.id}" aria-label="ลบรายการ">${svg('trash', 18)}</button></div>`).join('')}</div></section>` : ''}`);
  fillThumbs();
}
// [key, ป้าย, หน่วย] หน่วย 'w' = น้ำหนัก เลือกกรอก kg หรือ lb ได้ (เก็บเป็น kg เสมอ)
const SCAN_FIELDS = [['weight', 'น้ำหนัก', 'w'], ['smm', 'กล้ามเนื้อ SMM', 'w'], ['fatKg', 'ไขมัน', 'w'], ['fatPct', 'ไขมัน', '%'], ['bmr', 'BMR', 'kcal'], ['visceral', 'ไขมันช่องท้อง', 'ระดับ'], ['water', 'น้ำในร่างกาย', 'kg']];
const W_KEYS = SCAN_FIELDS.filter(f => f[2] === 'w').map(f => f[0]);
// สัดส่วนจากสายวัด เก็บเป็น cm เสมอ [key, ป้ายในฟอร์ม, ป้ายสั้น]
const CIRC = [['bust', 'รอบอก (ระดับเนินอก)', 'อก'], ['chest', 'รอบอกบน / ใต้รักแร้', 'อกบน'], ['underbust', 'รอบใต้อก', 'ใต้อก'], ['waist', 'รอบเอว (ระดับสะดือ)', 'เอว'], ['belly', 'รอบหน้าท้อง (จุดที่ใหญ่สุด)', 'หน้าท้อง'], ['hip', 'รอบสะโพก (จุดที่ใหญ่สุด)', 'สะโพก'], ['armR', 'ต้นแขนขวา', 'แขน ข'], ['armL', 'ต้นแขนซ้าย', 'แขน ซ'], ['thighR', 'ต้นขาขวา', 'ขา ข'], ['thighL', 'ต้นขาซ้าย', 'ขา ซ'], ['calfR', 'น่องขวา', 'น่อง ข'], ['calfL', 'น่องซ้าย', 'น่อง ซ'], ['arm', 'รอบแขน (ข้อมูลเดิม)', 'แขน']];
const CIRC_FORM = CIRC.filter(([k]) => k !== 'arm');
const BODY_FIELDS = [...SCAN_FIELDS, ...CIRC];
const IN = 2.54;
const inchOf = cm => r1(cm / IN);
const lbOf = kg => r1(kg / LB);
const lenTxt = cm => `${r1(cm)} cm (${inchOf(cm)} นิ้ว)`;
const kgTxt = kg => `${r1(kg)} kg (${lbOf(kg)} lb)`;
function prefGet(k, d) { try { return localStorage.getItem('oc.' + k) || d; } catch (e) { return d; } }
function prefSet(k, v) { try { localStorage.setItem('oc.' + k, v); } catch (e) { } }
function histText(r) {
  const out = [];
  if (num(r.weight) != null) out.push('น้ำหนัก ' + kgTxt(num(r.weight)));
  if (num(r.smm) != null) out.push('SMM ' + kgTxt(num(r.smm)));
  if (num(r.fatKg) != null) out.push('ไขมัน ' + kgTxt(num(r.fatKg)));
  if (num(r.fatPct) != null) out.push('ไขมัน ' + r1(num(r.fatPct)) + '%');
  if (num(r.visceral) != null) out.push('ไขมันช่องท้อง ' + r1(num(r.visceral)));
  for (const [k, , sh] of CIRC) if (num(r[k]) != null) out.push(sh + ' ' + lenTxt(num(r[k])));
  return out.join(' · ');
}
function measCard(rows) {
  const ms = rows.filter(r => CIRC.some(([k]) => num(r[k]) != null)); const last = ms[ms.length - 1];
  if (!last) return '<section class="card"><b>สัดส่วน (สายวัด)</b><p class="small muted" style="margin:6px 0 0">ยังไม่มีผลวัด กด “วัดสัดส่วน” แล้วกรอกรอบอก เอว สะโพก แขน ขา ได้เลย</p></section>';
  const prevOf = k => { for (let i = rows.indexOf(last) - 1; i >= 0; i--) if (num(rows[i][k]) != null) return num(rows[i][k]); return null; };
  const firstOf = k => { for (const r of rows) if (num(r[k]) != null) return { v: num(r[k]), d: r.date }; return null; };
  const cells = CIRC.filter(([k]) => num(last[k]) != null).map(([k, , sh]) => { const v = num(last[k]), pv = prevOf(k), f = firstOf(k); const d = pv != null ? r1(v - pv) : null; const tot = f && f.d !== last.date ? r1(v - f.v) : null;
    return `<div><div class="xs muted">${sh}</div><b style="font-size:18px">${r1(v)}</b><span class="xs muted"> cm</span><div class="xs muted">${inchOf(v)} นิ้ว</div>${d != null ? `<span class="xs ${d <= 0 ? 'blue' : 'goldt'}">${d > 0 ? '+' : ''}${d} cm ครั้งก่อน</span>` : ''}${tot != null ? `<br><span class="xs muted">${tot > 0 ? '+' : ''}${tot} cm จากครั้งแรก</span>` : ''}</div>`; }).join('');
  return `<section class="card"><div class="between"><b>สัดส่วนล่าสุด (สายวัด)</b><span class="xs muted">${thDate(last.date)}</span></div><div class="grid3" style="margin-top:8px">${cells}</div>${last.ph?.length && !num(last.smm) ? `<div class="thumbs">${thumbsHtml(last.ph)}</div>` : ''}</section>`;
}
function bodyFields(s) { return s.mode === 'weight' ? SCAN_FIELDS.slice(0, 1) : s.mode === 'meas' ? CIRC_FORM : SCAN_FIELDS; }
function unitOf(s, f) { return s.mode === 'meas' ? (s.unit === 'in' ? 'นิ้ว' : 'cm') : f[2] === 'w' ? (s.wu === 'lb' ? 'lb' : 'kg') : f[2]; }
function bodyConv(s, k, raw) {
  const v = num(raw); if (v == null) return '';
  if (s.mode === 'meas') return s.unit === 'in' ? `= ${r1(v * IN)} cm` : `= ${inchOf(v)} นิ้ว`;
  if (W_KEYS.includes(k)) return s.wu === 'lb' ? `= ${r1(v * LB)} kg` : `= ${lbOf(v)} lb`;
  return '';
}
function bodySheetBody() {
  const s = sheet; const fields = bodyFields(s); const inch = s.mode === 'meas' && s.unit === 'in'; const hasW = fields.some(f => f[2] === 'w');
  const uChips = s.mode === 'meas'
    ? `<div><div class="xs muted" style="margin-bottom:6px">หน่วยที่กรอก</div><div class="chips"><button class="chip" data-act="measUnit" data-v="cm" aria-pressed="${!inch}">เซนติเมตร (cm)</button><button class="chip" data-act="measUnit" data-v="in" aria-pressed="${inch}">นิ้ว (inch)</button></div></div><p class="xs muted" style="margin:0">กรอกหน่วยไหนก็ได้ แอปเก็บและแสดงผลเป็น cm พร้อมบอกค่านิ้วให้เสมอ · วัดตอนเช้าก่อนกินอาหาร สายวัดแนบผิวพอดี ไม่รัด กรอกเฉพาะจุดที่วัด${s.prevHint ? ' · ตัวเลขจาง ๆ ในช่องคือผลครั้งก่อน' : ''}</p>`
    : hasW ? `<div><div class="xs muted" style="margin-bottom:6px">หน่วยน้ำหนักที่กรอก</div><div class="chips"><button class="chip" data-act="wUnit" data-v="kg" aria-pressed="${s.wu !== 'lb'}">กิโลกรัม (kg)</button><button class="chip" data-act="wUnit" data-v="lb" aria-pressed="${s.wu === 'lb'}">ปอนด์ (lb)</button></div></div>${s.wu === 'lb' ? '<p class="xs muted" style="margin:0">กรอกเป็นปอนด์ได้เลย แอปแปลงเป็น kg ให้ตอนบันทึก</p>' : ''}` : '';
  return `<label class="f">วันที่วัด<input class="in" type="date" id="bDate" value="${esc(s.v.date)}"></label>
    ${uChips}
    ${s.mode === 'scan' ? `<div><div class="small" style="font-weight:600;margin-bottom:8px">ใบผลสแกน <span class="muted" style="font-weight:400">(ไม่บังคับ)</span></div>${photoPicker('แนบใบ InBody')}
      ${s.lastImg ? `<button class="btn gold block" style="margin-top:8px" data-act="aiInbody">${svg('spark', 18)} ${s.aiMsg || 'ให้ AI กรอกให้'}</button>` : ''}</div>` : ''}
    <div class="grid2">${fields.map(f => { const [k, l] = f; const pv = s.mode === 'meas' && s.prev?.[k] != null ? (inch ? inchOf(s.prev[k]) : r1(s.prev[k])) : '';
      return `<label class="f">${l} (${unitOf(s, f)})<input class="in" inputmode="decimal" data-bf="${k}" value="${esc(s.v[k] ?? '')}" placeholder="${esc(String(pv))}" style="${s.aiKeys?.includes(k) ? 'border-color:#E0A526;border-width:2px' : ''}"><span class="xs muted" data-bconv="${k}" style="min-height:16px">${bodyConv(s, k, s.v[k]) || '&nbsp;'}</span></label>`; }).join('')}</div>
    ${s.aiKeys?.length ? '<p class="xs goldt" style="margin:0">ช่องกรอบทองคือค่าที่ AI อ่าน ตรวจกับใบผลอีกครั้งก่อนบันทึก</p>' : ''}
    ${s.mode === 'weight' ? photoPicker('รูปตาชั่ง') : ''}${s.mode === 'meas' ? photoPicker('รูปสายวัด / ใบจดผล') : ''}
    <button class="btn pri block" data-act="saveBody">บันทึก</button>`;
}
function readBodyForm() { const s = sheet; s.v.date = $('#bDate')?.value || s.v.date; document.querySelectorAll('[data-bf]').forEach(el => { s.v[el.dataset.bf] = el.value; }); }
async function saveBody() {
  readBodyForm(); const s = sheet; const rec = { date: s.v.date, t: Date.now(), ph: s.ph || [] };
  let any = false;
  for (const f of bodyFields(s)) {
    const k = f[0]; let v = num(s.v[k]); if (v == null) continue;
    if (s.mode === 'meas' && s.unit === 'in') v = r2(v * IN);
    else if (f[2] === 'w' && s.wu === 'lb') v = r2(v * LB);
    rec[k] = v; any = true;
  }
  if (!any) return toast('กรอกอย่างน้อย 1 ค่า');
  if (s.mode === 'meas' && s.unit === 'in') rec.lu = 'in';
  if (s.mode !== 'meas' && s.wu === 'lb' && W_KEYS.some(k => rec[k] != null)) rec.wu = 'lb';
  await fb.addDoc(C('people', S.view, 'body'), rec); closeSheet(); toast(rec.lu === 'in' ? 'บันทึกแล้ว แปลงนิ้วเป็น cm ให้แล้ว' : rec.wu === 'lb' ? 'บันทึกแล้ว แปลง lb เป็น kg ให้แล้ว' : 'บันทึกแล้ว'); render();
}

/* ---------- ลูกค้า: สรุปความคืบหน้า (เปรียบเทียบผลวัด) ---------- */
// ทิศที่ดี: -1 = ลดลงดี, 1 = เพิ่มขึ้นดี, 0 = ดูประกอบ (แขน ขา น่อง อาจเป็นกล้ามเนื้อ)
const PG_DIR = { weight: -1, smm: 1, fatKg: -1, fatPct: -1, visceral: -1, bust: -1, chest: -1, underbust: -1, waist: -1, belly: -1, hip: -1 };
const PG_COMP = [['weight', 'น้ำหนัก', 'kg'], ['smm', 'กล้ามเนื้อ SMM', 'kg'], ['fatKg', 'มวลไขมัน', 'kg'], ['fatPct', 'เปอร์เซ็นต์ไขมัน', '%'], ['visceral', 'ไขมันช่องท้อง', 'ระดับ']];
const PG_TORSO = ['bust', 'chest', 'underbust', 'waist', 'belly', 'hip'];
function bodySnaps(rows) {
  const m = new Map();
  for (const r of rows) { const o = m.get(r.date) || { date: r.date }; for (const [k] of BODY_FIELDS) if (num(r[k]) != null) o[k] = num(r[k]); m.set(r.date, o); }
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date));
}
function pgVal(snaps, k, a, b, end) {
  const inR = snaps.filter(x => x.date >= a && x.date <= b && x[k] != null); if (!inR.length) return null;
  const x = end ? inR[inR.length - 1] : inR[0]; return { v: x[k], d: x.date };
}
function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
function sgn(v, dp = 1) { const r = dp === 2 ? r2(v) : r1(v); return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r); }
function pgTone(k, d) { const dir = PG_DIR[k] || 0; if (!dir || Math.abs(d) < 0.05) return 'muted'; return d * dir > 0 ? 'pg-good' : 'pg-bad'; }
async function pgBehavior(pid, a, b) {
  const [days, acts, ss, p] = await Promise.all([
    list(fb.query(C('people', pid, 'days'), fb.where(fb.documentId(), '>=', a), fb.where(fb.documentId(), '<=', b))).catch(() => []),
    actsRange(pid, a, b).catch(() => []), sessionsFor(pid).catch(() => []), person(pid)]);
  const logged = days.map(d => ({ d, t: dayTotals(d) })).filter(x => x.t.k > 0);
  const n = logged.length; const span = Math.max(1, daysBetween(a, b) + 1); const wk = span / 7;
  const avg = k => n ? logged.reduce((s2, x) => s2 + x.t[k], 0) / n : null;
  const t = p?.targets || {}; const goal = num(t.kcal);
  const burnBy = {}; for (const x of acts) burnBy[x.date] = (burnBy[x.date] || 0) + (+x.kcal || 0);
  const within = goal ? logged.filter(x => x.t.k <= goalOf(t, trainOf(x.d, ss, x.d.id, acts).on).k + (t.addBurn === false ? 0 : (burnBy[x.d.id] || 0)) + 100).length : null;
  const coach = ss.filter(x => x.status === 'logged' && x.date >= a && x.date <= b).length;
  const own = acts.filter(x => x.type !== 'coach' && x.type !== 'pt').length;
  const coachDays = new Set(ss.filter(x => x.status === 'logged').map(x => x.date));
  const coachAll = coach + new Set(acts.filter(x => x.type === 'pt' && x.date >= a && x.date <= b && !coachDays.has(x.date)).map(x => x.date)).size;
  return { span, n, kcal: avg('k'), prot: avg('p'), goal, goalP: num(t.p), within, acts: own, actsWk: own / wk, burnWk: acts.reduce((s2, x) => s2 + (+x.kcal || 0), 0) / wk, coach: coachAll, coachWk: coachAll / wk };
}
function pgInsights(A, B, get, beh, lastDate) {
  const out = []; const add = (tone, title, txt) => out.push({ tone, title, txt });
  const d = k => { const x = get(k); return x ? x.b.v - x.a.v : null; };
  const dW = d('weight'), dS = d('smm'), dF = num(d('fatKg')) ?? null, dFp = d('fatPct'), dWa = d('waist') ?? d('belly');
  const torso = PG_TORSO.map(k => d(k)).filter(v => v != null); const torsoSum = torso.reduce((x, y) => x + y, 0);
  const wObj = get('weight'); const wk = Math.max(1, daysBetween(A, B)) / 7;
  if (dWa != null && dWa <= -1) add('good', `รอบเอวลด ${Math.abs(r1(dWa))} cm`, 'ไขมันช่วงลำตัวลดลง แผนอาหารและการออกกำลังตอนนี้ได้ผล ทำแบบเดิมต่อ');
  if (dWa != null && dWa >= 1) add('bad', `รอบเอวเพิ่ม ${r1(dWa)} cm`, 'ทบทวนอาหาร: แคลรวม ของทอด ของหวาน เครื่องดื่มหวาน แอลกอฮอล์ และมื้อดึก ' + (beh.goal && beh.kcal != null ? `(ช่วงนี้กินเฉลี่ย ${n0(beh.kcal)} kcal/วัน เป้า ${n0(beh.goal)})` : ''));
  if (dW != null && wObj) {
    const pct = dW / wObj.a.v * 100 / wk;
    if (pct < -1) add('bad', `น้ำหนักลดเร็ว ${Math.abs(r1(dW / wk))} kg/สัปดาห์`, 'เร็วกว่า 1% ของน้ำหนักตัวต่อสัปดาห์ เสี่ยงเสียกล้ามเนื้อและโยโย่ ลองเพิ่มแคลขึ้นเล็กน้อยและคุยกับโค้ช');
    else if (pct <= -0.25) add('good', `น้ำหนักลด ${Math.abs(r1(dW / wk))} kg/สัปดาห์`, 'อยู่ในช่วงที่เหมาะสม (ประมาณ 0.25–1% ของน้ำหนักตัวต่อสัปดาห์) ลดแบบนี้รักษากล้ามได้ดี');
    else if (Math.abs(dW) < 0.5 && torsoSum <= -2) add('good', 'น้ำหนักนิ่ง แต่รอบตัวลด', `รอบลำตัวรวมลด ${Math.abs(r1(torsoSum))} cm แปลว่าไขมันลดและกล้ามเนื้อเพิ่ม (body recomposition) ไม่ต้องลดแคลเพิ่ม ดูสายวัดมากกว่าตาชั่ง`);
    else if (Math.abs(dW) < 0.5 && torsoSum > -1) add('watch', 'น้ำหนักและรอบตัวยังนิ่ง', 'ถ้าเป้าหมายคือลดไขมัน ลองลดแคลวันละ 150–250 kcal หรือเพิ่มคาร์ดิโอ/ก้าวเดิน แล้ววัดซ้ำใน 2 สัปดาห์');
    else if (dW >= 0.5 && dWa != null && dWa > 0) add('bad', `น้ำหนักเพิ่ม ${r1(dW)} kg และเอวเพิ่ม`, 'น่าจะเป็นไขมัน ตรวจแคลที่กินเทียบเป้า และความสม่ำเสมอในการบันทึกอาหาร');
  }
  if (dS != null && dS <= -0.5) add('bad', `กล้ามเนื้อ SMM ลด ${Math.abs(r1(dS))} kg`, 'เพิ่มโปรตีนให้ถึงเป้าทุกวัน กระจายทุกมื้อ และคงเวทเทรนนิ่งอย่างน้อย 2–3 ครั้ง/สัปดาห์ อย่าลดแคลมากเกิน');
  if (dS != null && dS >= 0.3) add('good', `กล้ามเนื้อ SMM เพิ่ม ${r1(dS)} kg`, 'เวทเทรนนิ่งกับโปรตีนได้ผล ทำต่อ');
  if (dF != null && dF <= -0.5) add('good', `ไขมันลด ${Math.abs(r1(dF))} kg`, dFp != null ? `เปอร์เซ็นต์ไขมัน ${sgn(dFp)}%` : 'ตามผลสแกน');
  const limbs = [['armR', 'armL', 'ต้นแขน'], ['thighR', 'thighL', 'ต้นขา'], ['calfR', 'calfL', 'น่อง']];
  const limbUp = limbs.some(([r, l]) => (d(r) ?? 0) >= 0.5 || (d(l) ?? 0) >= 0.5);
  if (limbUp && dWa != null && dWa < 0) add('good', 'แขน/ขาเพิ่ม ขณะที่เอวลด', 'มีแนวโน้มเป็นกล้ามเนื้อที่เพิ่มจากการเทรน ไม่ใช่ไขมัน');
  for (const [r, l, n] of limbs) { const x = get(r), y = get(l); if (x && y && Math.abs(x.b.v - y.b.v) >= 2) add('watch', `${n}ซ้าย-ขวาต่างกัน ${r1(Math.abs(x.b.v - y.b.v))} cm`, 'ฝึกท่าทีละข้าง (single-arm / single-leg) เริ่มจากข้างที่เล็กกว่า ให้จำนวนครั้งเท่ากัน'); }
  if (beh.n) {
    if (beh.goal && beh.kcal != null && beh.kcal > beh.goal + 150) add('bad', `กินเกินเป้าเฉลี่ย ${n0(beh.kcal - beh.goal)} kcal/วัน`, `ตรงเป้า ${beh.within}/${beh.n} วันที่บันทึก จุดที่ปรับง่าย: เครื่องดื่ม ขนม และน้ำมันในอาหาร`);
    else if (beh.goal && beh.kcal != null && beh.kcal < beh.goal * 0.75) add('watch', 'กินน้อยกว่าเป้ามาก', `เฉลี่ย ${n0(beh.kcal)} จากเป้า ${n0(beh.goal)} kcal ถ้าน้อยเกินไปนาน ๆ กล้ามเนื้อจะลดและเผาผลาญช้าลง`);
    if (beh.goalP && beh.prot != null && beh.prot < beh.goalP * 0.85) add('watch', `โปรตีนยังไม่ถึงเป้า (${n0(beh.prot)}/${n0(beh.goalP)} g)`, 'เพิ่มไข่ ปลา กุ้ง โยเกิร์ต นม หรือเต้าหู้ ในมื้อที่โปรตีนน้อย');
    if (beh.n < beh.span * 0.6) add('watch', `บันทึกอาหาร ${beh.n} จาก ${beh.span} วัน`, 'ยิ่งบันทึกครบ การอ่านผลยิ่งแม่น ลองบันทึกให้ได้อย่างน้อย 5 วัน/สัปดาห์');
  }
  if (beh.actsWk + beh.coachWk < 2.5 && beh.span >= 7) add('watch', `ออกกำลังเฉลี่ย ${r1(beh.actsWk + beh.coachWk)} ครั้ง/สัปดาห์`, 'ตั้งเป้า 3–5 ครั้ง/สัปดาห์ ผสมเวทกับคาร์ดิโอ');
  const age = daysBetween(lastDate, todayStr());
  if (age > 14) add('watch', `วัดครั้งล่าสุด ${age} วันก่อน`, 'วัดสัดส่วนซ้ำทุก 2 สัปดาห์ ตอนเช้าก่อนกินอาหาร ตำแหน่งเดิมทุกครั้ง');
  if (!out.length) add('watch', 'ข้อมูลยังน้อย', 'วัดสัดส่วนและบันทึกน้ำหนักอย่างน้อย 2 ครั้ง ห่างกัน 2 สัปดาห์ แล้วระบบจะอ่านผลให้');
  return out;
}
async function renderProgress(pid) {
  const rows = await bodyRows(pid); const snaps = bodySnaps(rows);
  const back = `<button class="btn sm ghost" style="align-self:flex-start" data-act="tab" data-v="body">‹ ร่างกาย</button>`;
  if (snaps.length < 2) return setMain(`${back}<section class="card"><h1>สรุปความคืบหน้า</h1><p class="small muted" style="margin:0">ต้องมีผลวัดอย่างน้อย 2 วันจึงจะเปรียบเทียบได้ ตอนนี้มี ${snaps.length} วัน กด “วัดสัดส่วน” หรือ “บันทึกน้ำหนัก” ที่แท็บร่างกาย</p></section>`);
  const dates = snaps.map(x => x.date); ui.pgDates = dates;
  let A = dates.includes(ui.pgA) ? ui.pgA : dates[0], B = dates.includes(ui.pgB) ? ui.pgB : dates[dates.length - 1];
  if (A > B) [A, B] = [B, A];
  const get = k => { const a = pgVal(snaps, k, A, B, false), b = pgVal(snaps, k, A, B, true); return a && b && a.d !== b.d ? { a, b } : null; };
  const beh = await pgBehavior(pid, A, B);
  const span = daysBetween(A, B); const wk = Math.max(1, span) / 7;
  // หัวสรุป
  const circKeys = CIRC.filter(([k]) => k !== 'arm' || !get('armR')).map(([k]) => k);
  const circD = circKeys.map(k => get(k)).filter(Boolean).map(x => x.b.v - x.a.v); const circSum = circD.reduce((x, y) => x + y, 0);
  const wG = get('weight'), waG = get('waist'), hiG = get('hip');
  const whr = (x, y) => x && y ? r2(x / y) : null;
  const whrA = waG && hiG ? whr(waG.a.v, hiG.a.v) : null, whrB = waG && hiG ? whr(waG.b.v, hiG.b.v) : null;
  const head = (label, main, sub, tone) => `<div class="stat"><span class="xs muted">${label}</span><b class="${tone || ''}" style="font-size:20px">${main}</b><span class="xs muted">${sub || '&nbsp;'}</span></div>`;
  const quick = [['first', 'ครั้งแรก → ล่าสุด'], ['prev', 'ครั้งก่อน → ล่าสุด'], ['30', '30 วันล่าสุด'], ['90', '90 วันล่าสุด']];
  const rowHtml = (k, label, unit, isLen) => { const x = get(k); if (!x) return '';
    const dv = x.b.v - x.a.v; const pct = x.a.v ? dv / x.a.v * 100 : 0; const tone = pgTone(k, dv);
    const sub = v => isLen ? `<div class="xs muted">${inchOf(v)}″</div>` : unit === 'kg' ? `<div class="xs muted">${lbOf(v)} lb</div>` : '';
    const dsub = isLen ? `<div class="xs muted">${sgn(dv / IN)}″</div>` : unit === 'kg' ? `<div class="xs muted">${sgn(dv / LB)} lb</div>` : '';
    const note = (x.a.d !== A || x.b.d !== B) ? `<div class="xs muted">${thDate(x.a.d)} → ${thDate(x.b.d)}</div>` : '';
    return `<tr><td><b class="small">${label}</b>${note}</td><td class="n">${r1(x.a.v)}${sub(x.a.v)}</td><td class="n">${r1(x.b.v)}${sub(x.b.v)}</td><td class="n ${tone}"><b>${sgn(dv)}</b> <span class="xs">${unit}</span>${dsub}</td><td class="n ${tone} xs">${sgn(pct)}%</td></tr>`; };
  const compRows = PG_COMP.map(([k, l, u]) => rowHtml(k, l, u, false)).join('');
  const circRows = CIRC.map(([k, , sh]) => rowHtml(k, sh, 'cm', true)).join('');
  const table = (title, body) => body ? `<section class="card"><b>${title}</b><div style="overflow-x:auto"><table class="pgt"><thead><tr><th></th><th>${thDate(A)}</th><th>${thDate(B)}</th><th>เปลี่ยน</th><th>%</th></tr></thead><tbody>${body}</tbody></table></div></section>` : '';
  // กราฟทีละจุด
  const keysWithData = [...PG_COMP.map(([k, l]) => [k, l]), ...CIRC.map(([k, , sh]) => [k, sh])].filter(([k]) => snaps.filter(x => x[k] != null).length >= 2);
  const gk = keysWithData.some(([k]) => k === ui.pgK) ? ui.pgK : keysWithData[0]?.[0];
  const gpts = gk ? snaps.filter(x => x[gk] != null).slice(-12).map(x => ({ d: x.date, v: x[gk] })) : [];
  const ins = pgInsights(A, B, get, beh, dates[dates.length - 1]);
  const icon = { good: ['pg-good', '✓'], bad: ['pg-bad', '!'], watch: ['goldt', '•'] };
  setMain(`${back}<h1>สรุปความคืบหน้า</h1>
    <section class="card"><div class="chips">${quick.map(([k, l]) => `<button class="chip" data-act="pgQuick" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="grid2"><label class="f">ตั้งแต่<select class="in" data-act="pgA">${dates.map(x => `<option value="${x}" ${x === A ? 'selected' : ''}>${thDate(x, true)}</option>`).join('')}</select></label>
      <label class="f">ถึง<select class="in" data-act="pgB">${dates.map(x => `<option value="${x}" ${x === B ? 'selected' : ''}>${thDate(x, true)}</option>`).join('')}</select></label></div>
      <p class="xs muted" style="margin:0">ช่วง ${span} วัน (${r1(span / 7)} สัปดาห์) · ค่าที่แสดงเป็น cm และ kg พร้อมค่านิ้ว/ปอนด์ · <span class="pg-good">สีเขียว = ไปในทางที่ดี</span> <span class="pg-bad">สีส้ม = ต้องปรับ</span></p></section>
    <div class="grid2">
      ${head('สัดส่วนรวมทุกจุด', circD.length ? `${sgn(circSum)} cm` : '—', circD.length ? `${sgn(circSum / IN)} นิ้ว · ${circD.length} จุด` : 'ยังไม่มีผลวัดสองครั้ง', circD.length ? (circSum < 0 ? 'pg-good' : circSum > 0 ? 'pg-bad' : '') : '')}
      ${head('น้ำหนัก', wG ? `${sgn(wG.b.v - wG.a.v)} kg` : '—', wG ? `${sgn((wG.b.v - wG.a.v) / LB)} lb · ${sgn((wG.b.v - wG.a.v) / wk, 2)} kg/สัปดาห์` : '', wG ? pgTone('weight', wG.b.v - wG.a.v) : '')}
      ${head('รอบเอว', waG ? `${sgn(waG.b.v - waG.a.v)} cm` : '—', waG ? `${sgn((waG.b.v - waG.a.v) / IN)} นิ้ว · ตอนนี้ ${r1(waG.b.v)} cm` : '', waG ? pgTone('waist', waG.b.v - waG.a.v) : '')}
      ${head('สัดส่วนเอว/สะโพก', whrB != null ? String(whrB) : '—', whrA != null ? `จาก ${whrA} · ยิ่งต่ำยิ่งดี` : 'ต้องมีทั้งเอวและสะโพก', whrA != null ? pgTone('waist', whrB - whrA) : '')}
    </div>
    <section class="card dark"><b>อ่านผล และสิ่งที่ควรปรับ</b>${ins.map(x => `<div class="row" style="align-items:flex-start;flex-wrap:nowrap;gap:10px"><b class="${icon[x.tone][0]}" style="width:22px;text-align:center;font-size:16px">${icon[x.tone][1]}</b><div><b class="small">${esc(x.title)}</b><div class="xs" style="color:#3A3F55">${esc(x.txt)}</div></div></div>`).join('')}</section>
    ${table('สัดส่วน (สายวัด)', circRows)}
    ${table('น้ำหนักและองค์ประกอบร่างกาย', compRows)}
    <section class="card"><b>พฤติกรรมช่วงนี้</b><div class="grid2">
      ${head('บันทึกอาหาร', `${beh.n}/${beh.span} วัน`, beh.goal && beh.n ? `ตรงเป้า ${beh.within} วัน` : '')}
      ${head('แคลเฉลี่ย/วัน', beh.kcal != null ? n0(beh.kcal) : '—', beh.goal ? `เป้า ${n0(beh.goal)} kcal` : 'ยังไม่ตั้งเป้า')}
      ${head('โปรตีนเฉลี่ย/วัน', beh.prot != null ? n0(beh.prot) + ' g' : '—', beh.goalP ? `เป้า ${n0(beh.goalP)} g` : '')}
      ${head('ออกกำลัง/สัปดาห์', r1(beh.actsWk + beh.coachWk) + ' ครั้ง', `เทรนกับโค้ช ${beh.coach} ครั้ง · เผา ${n0(beh.burnWk)} kcal/สัปดาห์`)}
    </div></section>
    ${gk ? `<section class="card"><div class="between"><b>กราฟทีละจุด</b><select class="in" style="max-width:55%;min-height:40px" data-act="pgK" aria-label="เลือกจุดที่วัด">${keysWithData.map(([k, l]) => `<option value="${k}" ${k === gk ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${lineChart(gpts, '#1F5F8B')}<p class="xs muted" style="margin:0">หน่วย ${CIRC.some(([k]) => k === gk) ? 'cm' : (PG_COMP.find(([k]) => k === gk) || [])[2] || ''} · ${gpts.length} ครั้งล่าสุด</p></section>` : ''}
    <p class="xs muted center">อ่านผลอัตโนมัติจากตัวเลขที่บันทึก ใช้ประกอบการคุยกับโค้ช ไม่ใช่คำวินิจฉัยทางการแพทย์</p>`);
}

/* ---------- ลูกค้า: วิเคราะห์ InBody + แผนเดือนถัดไป ---------- */
// แผนและข้อมูลประกอบเก็บที่ people/{pid}/days/_plans (อยู่ในสิทธิ์ข้อมูลรายวันเดิม ไม่ต้องแก้ Rules)
// { info: { sex: 'f'|'m', height, goalSmm, goalFatPct }, list: [แผนแต่ละรอบ { start, base (วันที่สแกนที่ใช้ตั้งแผน), nextScan, kcal, p, c, f, water, strengthWk, cardioMin, target{} }] }
const planRef = pid => D('people', pid, 'days', '_plans');
const CARDIO_T = ['swim', 'walk', 'bike', 'class'];
const STRENGTH_T = ['coach', 'weights'];
const E_FAT = 9440, E_FFM = 1816; // พลังงานที่สะสม/ปล่อยออก ต่อไขมัน 1 kg และมวลไร้ไขมัน 1 kg (Hall 2008)
const SEX_TH = { f: 'หญิง', m: 'ชาย' };
const MACRO_SPLITS = [['Moderate carb', 'สายกลาง', 30, 35, 35], ['Lower carb', 'ลดคาร์บ', 40, 40, 20], ['Higher carb', 'หนักคาร์บ', 30, 20, 50]];
const FOCUS_TH = { recomp: 'เพิ่มกล้าม + ลดไขมันไปพร้อมกัน', cut: 'เน้นลดไขมัน/น้ำหนัก' };
function scanSnaps(rows) {
  let lastW = null; // ผลสแกนที่ไม่มีน้ำหนัก ใช้น้ำหนักที่ชั่งล่าสุดก่อนหน้า
  return bodySnaps(rows).map(x => { if (x.weight != null) lastW = x.weight; return { ...x, weightAuto: x.weight == null && lastW != null, weight: x.weight ?? lastW }; }).filter(x => x.smm != null || x.fatKg != null || x.fatPct != null).map(x => {
    const w = x.weight ?? null;
    const fatKg = x.fatKg ?? (w != null && x.fatPct != null ? w * x.fatPct / 100 : null);
    const fatPct = x.fatPct ?? (w && fatKg != null ? fatKg / w * 100 : null);
    return { ...x, fatKg, fatPct, ffm: w != null && fatKg != null ? w - fatKg : null };
  });
}
async function planBehavior(pid, a, b) {
  const [days, acts, ss] = await Promise.all([
    list(fb.query(C('people', pid, 'days'), fb.where(fb.documentId(), '>=', a), fb.where(fb.documentId(), '<=', b))).catch(() => []),
    actsRange(pid, a, b).catch(() => []), sessionsFor(pid).catch(() => [])]);
  return planBehCalc(a, b, days, acts, ss);
}
function planBehCalc(a, b, days, acts, ss) {
  const span = Math.max(1, daysBetween(a, b) + 1); const wk = span / 7;
  const dd = days.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.id) && d.id >= a && d.id <= b);
  const logged = dd.map(d => ({ d, t: dayTotals(d) })).filter(x => x.t.k > 0); const n = logged.length;
  const avg = k => n ? logged.reduce((s, x) => s + x.t[k], 0) / n : null;
  const meal = {};
  for (const m of MEALS) {
    const v = logged.filter(x => (x.d.meals?.[m] || []).length).map(x => x.d.meals[m].reduce((s, it) => s + (+it.p || 0), 0));
    if (v.length) meal[m] = { p: v.reduce((s, x) => s + x, 0) / v.length, n: v.length };
  }
  const wd = dd.filter(d => +d.water > 0);
  const by = {};
  for (const x of acts) { if (x.date < a || x.date > b) continue; const o = by[x.type || 'other'] || (by[x.type || 'other'] = { n: 0, min: 0, kcal: 0 }); o.n++; o.min += +x.min || 0; o.kcal += +x.kcal || 0; }
  const sum = (ks, f) => ks.reduce((s, k) => s + (by[k]?.[f] || 0), 0);
  const coach = ss.filter(x => x.status === 'logged' && x.date >= a && x.date <= b).sort((x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || '')));
  const grp = {}; for (const s of coach) for (const t of typeList(s)) grp[t] = (grp[t] || 0) + 1;
  // ท่าที่น้ำหนักขึ้น: น้ำหนักสูงสุดครั้งแรกกับครั้งล่าสุดของแต่ละท่าในช่วงนี้
  const tops = {};
  for (const s of coach) for (const m of s.moves || []) { const top = Math.max(0, ...(m.sets || []).map(x => setKg(m.u, x.w))); if (top > 0) (tops[m.name] || (tops[m.name] = [])).push(top); }
  const rep = Object.values(tops).filter(v => v.length >= 2);
  return {
    a, b, span, wk, n, kcal: avg('k'), p: avg('p'), c: avg('c'), f: avg('f'), meal,
    water: wd.length ? wd.reduce((s, d) => s + (+d.water), 0) / wd.length : null, waterN: wd.length,
    by, burnDay: sum(Object.keys(by), 'kcal') / span, strengthWk: sum(STRENGTH_T, 'n') / wk,
    cardioMinWk: sum(CARDIO_T, 'min') / wk, cardioWk: sum(CARDIO_T, 'n') / wk,
    coachN: coach.length, grp, movesRep: rep.length, movesUp: rep.filter(v => v[v.length - 1] > v[0]).length
  };
}
// วิเคราะห์ล้วน ๆ (ไม่แตะฐานข้อมูล) L = สแกนล่าสุด, P = สแกนก่อนหน้า, beh = พฤติกรรมช่วงระหว่างสองสแกน
function planAnalyze({ L, P, info = {}, beh, t = {}, evalPlan }) {
  const sex = info.sex; const W = L.weight; const ffm = L.ffm; const fp = L.fatPct;
  const hiFat = fp != null && fp >= (sex === 'm' ? 25 : sex === 'f' ? 35 : 30);
  const midFat = fp != null && fp >= (sex === 'm' ? 20 : sex === 'f' ? 28 : 24);
  const fatRange = sex === 'm' ? [10, 20] : sex === 'f' ? [18, 28] : null;
  const bmr = L.bmr ?? (ffm != null ? 370 + 21.6 * ffm : null); const bmrEst = L.bmr == null && bmr != null;
  // 1) ผลเทียบครั้งก่อน
  let res = null;
  if (P) {
    const days = Math.max(1, daysBetween(P.date, L.date)); const k = 28 / days;
    const d = key => L[key] != null && P[key] != null ? L[key] - P[key] : null;
    const dS = d('smm'), dF = d('fatKg'), dW = d('weight'), dM = d('ffm'), dFp = d('fatPct'), dV = d('visceral');
    const sUp = dS != null && dS >= 0.2, sDn = dS != null && dS <= -0.3, fDn = dF != null && dF <= -0.3, fUp = dF != null && dF >= 0.3;
    let r;
    if (fDn && sUp) r = ['good', 'ไขมันลด กล้ามเพิ่ม (Body recomposition)', 'ผลที่ดีที่สุดสำหรับเป้าเพิ่มกล้ามลดไขมัน แผนช่วงที่ผ่านมาได้ผล ทำต่อ และค่อย ๆ เพิ่มน้ำหนักที่ยก'];
    else if (fDn && !sDn) r = ['good', 'ไขมันลด รักษากล้ามไว้ได้', 'ลดไขมันได้โดยไม่เสียกล้าม เดือนหน้าเน้นเพิ่มน้ำหนักยกหรือจำนวนเซ็ต เพื่อให้กล้ามขึ้นด้วย'];
    else if (fDn && sDn) r = ['bad', 'ไขมันลด แต่กล้ามเนื้อลดด้วย', 'ขาดพลังงานมากเกินไป หรือโปรตีนและเวทยังไม่พอ เดือนหน้าลดส่วนที่ขาดลง เพิ่มโปรตีน และคงเวทอย่างน้อย 3 ครั้ง/สัปดาห์'];
    else if (sUp && !fUp) r = ['good', 'กล้ามเพิ่ม ไขมันยังนิ่ง', 'เวทกับโปรตีนได้ผลแล้ว ถ้าอยากให้ไขมันลดด้วย ลดแคลลงเล็กน้อยหรือเพิ่มคาร์ดิโอ'];
    else if (sUp && fUp) r = ['watch', 'กล้ามเพิ่ม แต่ไขมันเพิ่มด้วย', 'กินมากกว่าที่ใช้จริง ถ้าเป้าคือลดไขมัน ปรับแคลให้ต่ำกว่าที่ใช้จริง'];
    else if (fUp) r = ['bad', 'ไขมันเพิ่ม', 'กินมากกว่าที่ใช้จริง ตรวจแคลที่บันทึกเทียบเป้า และของที่อาจไม่ได้บันทึก (เครื่องดื่ม ขนม น้ำมัน)'];
    else if (sDn) r = ['bad', 'กล้ามเนื้อลด', 'เพิ่มโปรตีนให้ถึงเป้าทุกวัน และเพิ่มความถี่เวท'];
    else r = ['watch', 'ไขมันและกล้ามยังเปลี่ยนไม่ชัด', 'ปรับทีละอย่าง: ลดแคล 150–250 kcal/วัน หรือเพิ่มคาร์ดิโอ 30–60 นาที/สัปดาห์ พร้อมเพิ่มน้ำหนักยก'];
    const leanShare = dW != null && dW <= -0.5 && dM != null ? Math.max(0, -dM) / -dW : null;
    let tdeeReal = null, tdeeWhy = '';
    if (beh.kcal == null) tdeeWhy = 'ยังไม่มีบันทึกอาหารในช่วงนี้';
    else if (dF == null || dM == null) tdeeWhy = 'ผลสแกนไม่มีมวลไขมัน';
    else if (beh.n / beh.span < 0.6) tdeeWhy = `บันทึกอาหาร ${beh.n} จาก ${beh.span} วัน น้อยเกินไปที่จะคำนวณ`;
    else if (days < 14) tdeeWhy = 'ผลสแกนห่างกันไม่ถึง 14 วัน';
    else {
      const v = beh.kcal - (E_FAT * dF + E_FFM * dM) / days;
      if (bmr && (v < bmr * 1.05 || v > bmr * 2.4)) tdeeWhy = `คำนวณได้ ${n0(v)} kcal ซึ่งไม่สมเหตุสมผล อาจมีอาหารที่ไม่ได้บันทึก`; else tdeeReal = v;
    }
    res = { days, k, dS, dF, dW, dM, dFp, dV, tone: r[0], title: r[1], txt: r[2], leanShare, tdeeReal, tdeeWhy, sDn };
  }
  // 2) พลังงานและเป้าอาหาร
  const tdeeEst = bmr ? bmr * 1.25 + beh.burnDay : null;
  const coachTdee = num(info.coachTdee);
  // ลำดับความแม่น: จากการเปลี่ยนแปลงจริง > TDEE ที่โค้ชให้ > ประมาณจาก BMR
  const tdee = res?.tdeeReal ?? coachTdee ?? tdeeEst;
  const tdeeSrc = res?.tdeeReal != null ? 'real' : coachTdee ? 'coach' : 'est';
  // เป้าหลัก: recomp = เพิ่มกล้ามและลดไขมันไปพร้อมกัน (ขาดน้อย ~16% ของ TDEE) · cut = เน้นลดไขมัน (ขาดตามระดับไขมัน)
  const focus = info.focus || (num(info.goalSmm) ? 'recomp' : 'cut');
  const why = [];
  // ส่วนที่ขาดต่อวัน: ไขมันมากขาดได้มากกว่า (≈0.5–0.7% ของน้ำหนักตัว/สัปดาห์) ไขมันน้อยขาดน้อยเพื่อรักษากล้าม
  let deficit = focus === 'recomp' ? Math.min(500, Math.max(250, Math.round((tdee || 0) * 0.16 / 10) * 10)) : hiFat ? 750 : midFat ? 500 : 350;
  if (focus === 'recomp') why.push('เป้าเพิ่มกล้ามไปพร้อมลดไขมัน จึงขาดน้อยกว่า −500');
  const wkPct = res && res.dW != null && P?.weight ? -res.dW / P.weight * 100 * 7 / res.days : 0;
  if (res?.sDn) { deficit -= 200; why.push('กล้ามลดในรอบที่แล้ว'); }
  else if (wkPct > 1) { deficit -= 150; why.push('น้ำหนักลดเร็วกว่า 1%/สัปดาห์'); }
  else if (res?.tone === 'good' && res.tdeeReal != null && beh.kcal != null && res.tdeeReal - beh.kcal > deficit) { deficit = Math.min(1000, res.tdeeReal - beh.kcal); why.push('แคลที่กินช่วงที่ผ่านมาได้ผลดี จึงคงไว้ใกล้เดิม'); }
  else if (res && res.dF != null && res.dF > -0.3 && beh.n / beh.span >= 0.6) why.push('ไขมันยังไม่ลด');
  deficit = Math.max(200, deficit);
  const floor = Math.max(bmr || 0, sex === 'm' ? 1500 : 1200);
  const total = tdee ? Math.max(floor, Math.round((tdee - deficit) / 10) * 10) : null;
  if (total != null && tdee) deficit = Math.max(0, tdee - total); // ถ้าชนขั้นต่ำ BMR ส่วนที่ขาดจริงจะน้อยลง
  const addBurn = t.addBurn !== false;
  const kcal = total == null ? null : addBurn ? Math.max(Math.round((bmr || 0) / 10) * 10, Math.round((total - beh.burnDay) / 10) * 10) : total;
  const pLo = Math.max(1.2 * W, ffm != null ? 2.0 * ffm : 0), pHi = Math.max(pLo, Math.min(2.2 * W, Math.max(1.6 * W, ffm != null ? 2.6 * ffm : 0)));
  const prot = Math.round((res?.sDn || focus === 'recomp' ? pHi : (pLo + pHi) / 2) / 5) * 5; // เน้นเพิ่มกล้ามขณะกินขาด ใช้โปรตีนช่วงบน
  const fatG = kcal ? Math.round((addBurn ? total : kcal) * 0.30 / 9) : null; // ไขมัน 30% ของพลังงานที่กินจริงทั้งวัน
  const carb = kcal ? Math.max(0, Math.round((kcal - prot * 4 - fatG * 9) / 4)) : null;
  const water = Math.min(4000, Math.max(2000, Math.round(W * 33 / 100) * 100));
  // 2.1) ตารางสัดส่วนอาหารแบบโค้ช: รักษาน้ำหนัก (TDEE) และลดน้ำหนัก (TDEE − 500) × 3 สัดส่วน โปรตีน/ไขมัน/คาร์บ (%)
  let macro = null;
  if (tdee) {
    const sp = (k, pP, fP, cP) => ({ k: Math.round(k), p: Math.round(k * pP / 400), f: Math.round(k * fP / 900), c: Math.round(k * cP / 400) });
    const cutK = Math.max(floor, Math.round((tdee - 500) / 10) * 10);
    const rows = MACRO_SPLITS.map(([n, th, pP, fP, cP]) => ({ n, th, pct: `${pP}/${fP}/${cP}`, m: sp(tdee, pP, fP, cP), d: sp(cutK, pP, fP, cP) }));
    // แผนแนะนำ: แคลตามแผน โปรตีนเป็นกรัม (ไม่ลดตามแคล) ไขมัน 30% คาร์บที่เหลือ · วันเวท/คาร์ดิโอนาน +25 g คาร์บ วันพัก −25 g
    const rf = Math.round(total * 0.30 / 9), rc = Math.max(0, Math.round((total - prot * 4 - rf * 9) / 4));
    const rec = { k: total, p: prot, f: rf, c: rc, pct: `${Math.round(prot * 400 / total)}/${Math.round(rf * 900 / total)}/${Math.round(rc * 400 / total)}`, cTrain: rc + 25, cRest: Math.max(0, rc - 25), kTrain: total + 100, kRest: total - 100 };
    const notes = [];
    notes.push(`ตารางแบบ % ทำให้โปรตีนขึ้นลงตามแคล (Moderate ${rows[0].m.p} → ${rows[0].d.p} g) แผนแนะนำตั้งโปรตีนเป็นกรัมคงที่ ${prot} g (${r1(prot / W)} g/kg${ffm ? ` · ${r1(prot / ffm)} g/kg มวลไร้ไขมัน` : ''}) ไม่ลดตามแคล เพื่อรักษากล้ามช่วงกินขาด`);
    if (rows[1].d.c < 100) notes.push(`Lower carb ช่วงลด คาร์บเหลือ ${rows[1].d.c} g อาจไม่พอสำหรับเวทและคาร์ดิโอ แรงยกมักตก`);
    if (W && rows[2].d.f < 0.6 * W) notes.push(`Higher carb ช่วงลด ไขมันเหลือ ${rows[2].d.f} g ต่ำกว่าขั้นต่ำ ${n0(0.6 * W)} g (0.6 g/kg) ที่ร่างกายควรได้`);
    if (cutK > tdee - 500) notes.push(`TDEE − 500 ต่ำกว่า BMR จึงตั้งช่วงลดไว้ที่ ${n0(cutK)} kcal เพื่อรักษากล้าม`);
    macro = { maint: Math.round(tdee), cut: cutK, rows, rec, notes };
  }
  // 3) เป้าการออกกำลังกาย
  const sW = beh.strengthWk, cM = beh.cardioMinWk;
  const strengthT = sW >= 3 ? Math.min(4, Math.round(sW)) : 3;
  let cardioT = cM < 150 ? 150 : cM > 300 && res?.sDn ? 240 : Math.round(cM / 10) * 10;
  if (res && !res.sDn && res.dF != null && res.dF > -0.3 && cM >= 150 && cM <= 300) cardioT = Math.round((cM + 45) / 10) * 10;
  // 4) เป้า InBody ครั้งหน้า (4 สัปดาห์)
  // ไขมันที่ลดได้ใน 4 สัปดาห์ = ส่วนที่ขาด × 28 วัน ÷ 9,440 kcal (ถ้ายังคำนวณพลังงานไม่ได้ ใช้ 0.5% ของน้ำหนักตัว/สัปดาห์)
  const fatLoss = L.fatKg != null ? r1(total != null ? deficit * 28 / E_FAT : W * 0.005 * 4) : null;
  const smmGain = L.smm != null ? r1((sex === 'm' ? 0.5 : 0.3) * (sW >= 2 ? 1 : 0.7)) : null;
  const ratio = L.smm && ffm ? L.smm / ffm : 0.55;
  const tg = {};
  if (smmGain != null) tg.smm = r1(L.smm + smmGain);
  if (fatLoss != null) tg.fatKg = r1(L.fatKg - fatLoss);
  if (W != null) tg.weight = r1(W - (fatLoss || 0) + (smmGain || 0) / ratio);
  if (tg.fatKg != null && tg.weight) tg.fatPct = r1(tg.fatKg / tg.weight * 100);
  const goalSmm = num(info.goalSmm); const monthsToGoal = goalSmm && L.smm != null && smmGain ? Math.max(0, Math.ceil((goalSmm - L.smm) / smmGain)) : null;
  const goalFp = num(info.goalFatPct); const monthsToFp = goalFp && fp != null && tg.fatPct != null && fp - tg.fatPct > 0 ? Math.max(0, Math.ceil((fp - goalFp) / (fp - tg.fatPct))) : null;
  // 5) คำแนะนำทีละข้อ
  const food = [], ex = [], add = (arr, tone, title, txt) => arr.push({ tone, title, txt });
  if (kcal) add(food, 'plan', `พลังงาน ${n0(kcal)} kcal/วัน${addBurn ? ' + แคลที่ออกกำลังกาย' : ''}`,
    `${res?.tdeeReal != null ? `ใช้พลังงานจริงประมาณ ${n0(tdee)} kcal/วัน (คำนวณจากไขมันและกล้ามที่เปลี่ยนจริง)` : coachTdee ? `ใช้ TDEE จากโค้ช ${n0(tdee)} kcal/วัน` : `ประมาณจาก BMR ${n0(bmr)} kcal${bmrEst ? ' (ประมาณจากมวลไร้ไขมัน)' : ''} รวมการออกกำลังกาย ≈ ${n0(tdee)} kcal/วัน`} ตั้งให้ขาด ${n0(deficit)} kcal/วัน (ไขมันลดราว ${r1(deficit * 28 / E_FAT)} kg ใน 4 สัปดาห์)${why.length ? ' · ' + why.join(' · ') : ''}${addBurn ? ` · แอปนับแคลที่เผาคืนให้ (เฉลี่ย ${n0(beh.burnDay)} kcal/วัน) รวมแล้วกินได้ราว ${n0(total)} kcal/วัน` : ''} · ไม่ต่ำกว่า BMR เพื่อรักษากล้าม`);
  if (t.kcal && kcal && Math.abs(t.kcal - kcal) >= 100) add(food, 'watch', `เป้าเดิม ${n0(t.kcal)} → แนะนำ ${n0(kcal)} kcal`,
    kcal > t.kcal ? 'เพิ่มเป้าขึ้นเพื่อไม่ให้เสียกล้าม'
      : beh.kcal != null && beh.kcal < t.kcal - 150 ? `ช่วงที่ผ่านมากินจริงเฉลี่ย ${n0(beh.kcal)} kcal/วัน ต่ำกว่าเป้าเดิมอยู่แล้ว จึงตั้งเป้าให้ตรงกับที่กินจริงและได้ผล` : 'ลดเป้าลงเพื่อให้ไขมันลดต่อเนื่อง');
  if (beh.kcal != null && kcal && beh.kcal > kcal + (addBurn ? beh.burnDay : 0) + 150) add(food, 'bad', `ช่วงที่ผ่านมากินเฉลี่ย ${n0(beh.kcal)} kcal/วัน เกินเป้า`, 'จุดที่ปรับง่าย: เครื่องดื่มหวาน/กาแฟใส่นม ขนม เบเกอรี่ และน้ำมันในอาหาร');
  add(food, 'plan', `โปรตีน ${prot} g/วัน (${r1(prot / W)} g/kg)`, `ขั้นต่ำ ${n0(pLo)} g · มื้อหลักละ ${n0(prot / 3.5)}–${n0(prot / 3)} g แบ่งให้ใกล้เคียงกันทุกมื้อ ดีต่อการสร้างกล้ามมากกว่ากินมากมื้อเดียว`);
  if (beh.p != null && beh.p < pLo * 0.9) add(food, 'bad', `โปรตีนช่วงที่ผ่านมาเฉลี่ย ${n0(beh.p)} g/วัน ยังต่ำ`, 'เพิ่ม ไข่ ปลา กุ้ง อกไก่ เต้าหู้ กรีกโยเกิร์ต หรือนม ในมื้อที่โปรตีนน้อย');
  const mealLow = MEALS.filter(m => m !== 'ว่าง' && beh.meal[m] && beh.meal[m].p < prot / 4).map(m => `${m} ${n0(beh.meal[m].p)} g`);
  if (mealLow.length) add(food, 'watch', 'มื้อที่โปรตีนน้อย', `${mealLow.join(' · ')} (เฉลี่ยต่อมื้อ) เพิ่มโปรตีนในมื้อนี้ให้ได้ ${n0(prot / 3.5)} g ขึ้นไป`);
  if (carb != null) add(food, 'plan', `คาร์บ ${carb} g · ไขมัน ${fatG} g`, 'คาร์บเน้นข้าวกล้อง/ไรซ์เบอร์รี่ มันเทศ ผลไม้ จัดไว้มื้อก่อนหรือหลังเทรน ไขมันจากปลา ไข่ ถั่ว น้ำมันมะกอก · ผักครึ่งจานทุกมื้อหลัก');
  add(food, beh.water != null && beh.water < water - 300 ? 'watch' : 'plan', `น้ำ ${n0(water)} มล./วัน`, `${beh.water != null ? `ช่วงที่ผ่านมาเฉลี่ย ${n0(beh.water)} มล. · ` : ''}วันที่ออกกำลังกายเพิ่มอีก 500 มล.`);
  if (beh.n / beh.span < 0.7) add(food, 'watch', `บันทึกอาหาร ${beh.n} จาก ${beh.span} วัน`, 'บันทึกให้ได้อย่างน้อย 6 วัน/สัปดาห์ ระบบจะคำนวณพลังงานที่ใช้จริงได้แม่นขึ้นเมื่อ InBody ครั้งหน้าเข้ามา');
  add(ex, sW < 3 ? 'watch' : 'plan', `เวทเทรนนิ่ง ${strengthT} ครั้ง/สัปดาห์`, `ช่วงที่ผ่านมา ${r1(sW)} ครั้ง/สัปดาห์ (เทรนกับโค้ช + เวทเอง) ${sW < 3 ? '· เพิ่มเวทเองอีก 1 วัน ใช้ท่าหลักที่โค้ชสอน' : '· คงความถี่นี้ไว้'} พักกลุ่มกล้ามเดิมอย่างน้อย 48 ชม.`);
  if (beh.movesRep) add(ex, beh.movesUp / beh.movesRep >= 0.5 ? 'good' : 'watch', `ท่าที่น้ำหนักขึ้น ${beh.movesUp} จาก ${beh.movesRep} ท่า`, beh.movesUp / beh.movesRep >= 0.5 ? 'มีการพัฒนาดี ทำ progressive overload ต่อ: ถ้าทำครบทุกเซ็ตตามจำนวนครั้ง ครั้งหน้าเพิ่มน้ำหนัก 2.5–5%' : 'น้ำหนักยกยังไม่ขึ้น เดือนหน้าเพิ่มทีละน้อย (2.5–5%) หรือเพิ่ม 1–2 ครั้งต่อเซ็ต เพื่อให้กล้ามได้แรงกระตุ้นใหม่');
  else add(ex, 'plan', 'เพิ่มน้ำหนักยกทีละน้อย (Progressive overload)', 'ทำ 3–4 เซ็ต เซ็ตละ 8–12 ครั้ง ให้เหลือแรงอีก 1–2 ครั้งตอนจบเซ็ต ทำครบแล้วครั้งหน้าเพิ่มน้ำหนัก 2.5–5%');
  const g = beh.grp; const fb2 = g['Full body'] || 0; const push = (g.Push || 0) + fb2, pull = (g.Pull || 0) + fb2, legs = (g.Legs || 0) + fb2;
  if (beh.coachN >= 3 && legs < Math.max(push, pull) * 0.6) add(ex, 'watch', `ขาเทรนน้อยกว่าส่วนอื่น (ขา ${legs} · ดัน ${push} · ดึง ${pull})`, 'ขาและก้นเป็นกล้ามเนื้อมัดใหญ่ ช่วยเพิ่ม SMM และการเผาผลาญได้มากที่สุด เพิ่มท่าขา 1–2 ท่าทุกครั้งที่เทรน');
  else if (beh.coachN >= 3 && pull < push * 0.6) add(ex, 'watch', `ดึง/หลังน้อยกว่าดัน (ดึง ${pull} · ดัน ${push})`, 'เพิ่มท่าดึง เช่น Lat Pulldown, Seated Row ให้สมดุล ช่วยท่าทางและไหล่');
  add(ex, cM < 150 ? 'watch' : 'plan', `คาร์ดิโอ ${cardioT} นาที/สัปดาห์`, `ช่วงที่ผ่านมา ${n0(cM)} นาที/สัปดาห์${Object.keys(beh.by).filter(k => CARDIO_T.includes(k)).map(k => ` · ${ACT[k][0]} ${n0(beh.by[k].min / beh.wk)} นาที`).join('')} · เน้นระดับเหนื่อยปานกลาง (ยังพูดเป็นประโยคได้) ถ้าวันเดียวกับเวท ให้เวทก่อน`);
  if (L.visceral != null && L.visceral >= 10) add(ex, 'watch', `ไขมันช่องท้องระดับ ${r1(L.visceral)} (ควรต่ำกว่า 10)`, 'คาร์ดิโอสม่ำเสมอ ลดน้ำตาลและแอลกอฮอล์ และนอนให้ได้ 7–8 ชม. ช่วยลดไขมันช่องท้องได้ดี');
  add(ex, 'plan', 'เดินเพิ่มในชีวิตประจำวัน', 'เดินให้ได้ 7,000–8,000 ก้าว/วัน หรือเดินเบา ๆ 10–15 นาทีหลังมื้อ ช่วยเผาผลาญโดยไม่กระทบการฟื้นตัวของกล้าม');
  // 6) ประเมินแผนรอบที่แล้ว
  let ev = null;
  if (evalPlan && res) {
    const rows = [];
    const cmp = (label, k, unit, dir) => { const tg0 = num(evalPlan.target?.[k]), a0 = P[k], a1 = L[k]; if (tg0 == null || a0 == null || a1 == null) return;
      const want = tg0 - a0, got = a1 - a0; const ok = want === 0 ? Math.abs(got) < 0.3 : got / want >= 0.8; const part = want !== 0 && got * dir > 0 && !ok;
      rows.push({ label, unit, start: a0, target: tg0, actual: a1, ok, part }); };
    cmp('กล้ามเนื้อ SMM', 'smm', 'kg', 1); cmp('มวลไขมัน', 'fatKg', 'kg', -1); cmp('น้ำหนัก', 'weight', 'kg', -1); cmp('เปอร์เซ็นต์ไขมัน', 'fatPct', '%', -1);
    const adh = [];
    const ad = (label, plan, act, unit, better) => { if (plan == null || act == null) return; const ok = better === 'le' ? act <= plan * 1.07 : act >= plan * 0.9; adh.push({ label, plan, act, unit, ok }); };
    ad('แคลเฉลี่ย/วัน', evalPlan.kcal != null ? evalPlan.kcal + (evalPlan.addBurn !== false ? beh.burnDay : 0) : null, beh.kcal, 'kcal', 'le');
    ad('โปรตีน/วัน', evalPlan.p, beh.p, 'g', 'ge');
    ad('เวท/สัปดาห์', evalPlan.strengthWk, beh.strengthWk, 'ครั้ง', 'ge');
    ad('คาร์ดิโอ/สัปดาห์', evalPlan.cardioMin, beh.cardioMinWk, 'นาที', 'ge');
    ad('บันทึกอาหาร', 6, beh.n / beh.wk, 'วัน/สัปดาห์', 'ge');
    const hit = rows.filter(x => x.ok).length;
    ev = { plan: evalPlan, rows, adh, hit, adhOk: adh.filter(x => x.ok).length };
  }
  return { sex, fatRange, hiFat, bmr, bmrEst, res, tdee, tdeeEst, tdeeSrc, coachTdee, focus, macro, deficit, total, kcal, addBurn, prot, pLo, pHi, fatG, carb, water, strengthT, cardioT, fatLoss, smmGain, tg, goalSmm, monthsToGoal, goalFp, monthsToFp, food, ex, ev };
}
function planText(name, L, an, nextScan) {
  const lines = [`แผนเดือนถัดไป · ${name || ''}`, `จาก InBody ${thDate(L.date, true)}: น้ำหนัก ${r1(L.weight)} kg · SMM ${r1(L.smm)} kg · ไขมัน ${r1(L.fatKg)} kg (${r1(L.fatPct)}%)`];
  if (an.res) lines.push(`เทียบครั้งก่อน: ${an.res.title} (SMM ${sgn(an.res.dS ?? 0)} kg · ไขมัน ${sgn(an.res.dF ?? 0)} kg ใน ${an.res.days} วัน)`);
  lines.push('', 'อาหาร');
  if (an.kcal) lines.push(`• พลังงาน ${n0(an.kcal)} kcal/วัน${an.addBurn ? ' + แคลที่ออกกำลังกาย' : ''}`);
  lines.push(`• โปรตีน ${an.prot} g · คาร์บ ${an.carb ?? '—'} g · ไขมัน ${an.fatG ?? '—'} g`, `• น้ำ ${n0(an.water)} มล./วัน`, '', 'ออกกำลังกาย', `• เวทเทรนนิ่ง ${an.strengthT} ครั้ง/สัปดาห์ เพิ่มน้ำหนักทีละ 2.5–5%`, `• คาร์ดิโอ ${an.cardioT} นาที/สัปดาห์`, '', `เป้า InBody ครั้งหน้า (${thDate(nextScan, true)})`);
  if (an.tg.smm != null) lines.push(`• SMM ${an.tg.smm} kg (+${an.smmGain})`);
  if (an.tg.fatKg != null) lines.push(`• ไขมัน ${an.tg.fatKg} kg (−${an.fatLoss}) · ${an.tg.fatPct}%`);
  if (an.tg.weight != null) lines.push(`• น้ำหนักประมาณ ${an.tg.weight} kg`);
  const M = an.macro;
  if (M) {
    const row = (r, x) => `• ${r.n} (${r.pct}) P ${x.p} g · F ${x.f} g · C ${x.c} g`;
    lines.push('', `ตารางสัดส่วนอาหาร (โปรตีน/ไขมัน/คาร์บ %)`, `รักษาน้ำหนัก ${n0(M.maint)} kcal/วัน (${n0(M.maint * 7)}/สัปดาห์)`, ...M.rows.map(r => row(r, r.m)), `ลดน้ำหนัก −500 = ${n0(M.cut)} kcal/วัน`, ...M.rows.map(r => row(r, r.d)),
      `แนะนำ (${FOCUS_TH[an.focus]}): ${n0(M.rec.k)} kcal · P ${M.rec.p} g · F ${M.rec.f} g · C ${M.rec.c} g (${M.rec.pct})`, `วันเวท/คาร์ดิโอนาน คาร์บ ${M.rec.cTrain} g · วันพัก ${M.rec.cRest} g`);
  }
  return lines.join('\n');
}
async function renderPlan(pid) {
  const back = `<button class="btn sm ghost" style="align-self:flex-start" data-act="tab" data-v="body">‹ ร่างกาย</button>`;
  const [rows, pdoc, p] = await Promise.all([bodyRows(pid), get(planRef(pid)).catch(() => null), person(pid)]);
  const info = pdoc?.info || {}; const plans = (pdoc?.list || []).slice().sort((a, b) => String(a.start).localeCompare(String(b.start)));
  const scans = scanSnaps(rows); const L = scans[scans.length - 1], P = scans[scans.length - 2];
  if (!L) return setMain(`${back}<section class="card"><h1>วิเคราะห์ InBody</h1><p class="small muted" style="margin:0">ยังไม่มีผล InBody ไปที่แท็บร่างกาย กด “เพิ่มผลสแกน” แนบรูปใบ InBody แล้วให้ AI กรอกให้ จากนั้นกลับมาที่หน้านี้</p></section>`);
  if (L.weight == null) return setMain(`${back}<section class="card"><h1>วิเคราะห์ InBody</h1><p class="small muted" style="margin:0">ผลสแกนวันที่ ${thDate(L.date, true)} ยังไม่มีน้ำหนัก เพิ่มน้ำหนักในผลสแกน หรือกด “บันทึกน้ำหนัก” ที่แท็บร่างกาย</p></section>`);
  const today = todayStr();
  const a = P ? P.date : addDays(L.date, -27), b = P ? addDays(L.date, -1) : L.date;
  const beh = await planBehavior(pid, a, b < a ? a : b);
  const evalPlan = P ? [...plans].reverse().find(x => x.base === P.date || (x.start > P.date && x.start <= L.date)) : null;
  const t = p?.targets || {};
  const an = planAnalyze({ L, P, info, beh, t, evalPlan });
  const active = plans.filter(x => x.base === L.date).pop() || null;
  const nextScan = active?.nextScan || (addDays(L.date, 28) > today ? addDays(L.date, 28) : addDays(today, 28));
  ui.planCur = { pid, L, an, nextScan, name: p?.name };
  // ติดตามแผนปัจจุบัน
  let trackHtml = '';
  if (active) {
    const tb = await planBehavior(pid, active.start, today);
    const left = daysBetween(today, active.nextScan);
    const bar = (label, act, plan, unit, mode) => { if (plan == null) return ''; const pct = act == null ? 0 : Math.min(100, Math.round(act / plan * 100)); const ok = act != null && (mode === 'le' ? act <= plan * 1.07 : act >= plan * 0.9);
      return `<div><div class="between small"><span>${label}</span><b class="${act == null ? 'muted' : ok ? 'pg-good' : 'pg-bad'}">${act == null ? '—' : n0(act)} / ${n0(plan)} ${unit}</b></div><div style="height:8px;border-radius:4px;background:#EFEAE0;overflow:hidden"><div style="height:100%;width:${pct}%;background:${ok ? '#43D19E' : '#FFC93C'}"></div></div></div>`; };
    trackHtml = `<section class="card"><div class="between"><b>ติดตามแผนรอบนี้</b><span class="xs muted">เริ่ม ${thDate(active.start)} · ${active.by ? 'ตั้งโดย ' + esc(active.by) : ''}</span></div>
      <p class="small" style="margin:0">${left > 0 ? `อีก <b>${left} วัน</b> ถึงวัด InBody ครั้งหน้า (${thDate(active.nextScan, true)})` : left === 0 ? '<b>วันนี้</b> ครบกำหนดวัด InBody ครั้งหน้า' : `<b class="pg-bad">เลยกำหนดวัด InBody มา ${-left} วัน</b> วัดแล้วเพิ่มผลสแกนที่แท็บร่างกาย`}</p>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${bar('แคลเฉลี่ย/วัน', tb.kcal, active.kcal != null ? active.kcal + (active.addBurn !== false ? tb.burnDay : 0) : null, 'kcal', 'le')}
        ${bar('โปรตีนเฉลี่ย/วัน', tb.p, active.p, 'g', 'ge')}
        ${bar('เวท/สัปดาห์', tb.span >= 7 ? tb.strengthWk : tb.strengthWk * tb.wk, tb.span >= 7 ? active.strengthWk : r1(active.strengthWk * tb.wk), 'ครั้ง', 'ge')}
        ${bar('คาร์ดิโอ/สัปดาห์', tb.span >= 7 ? tb.cardioMinWk : tb.cardioMinWk * tb.wk, tb.span >= 7 ? active.cardioMin : active.cardioMin * tb.wk, 'นาที', 'ge')}
        ${bar('น้ำเฉลี่ย/วัน', tb.water, active.water, 'มล.', 'ge')}
      </div><p class="xs muted" style="margin:0">บันทึกอาหาร ${tb.n}/${tb.span} วัน${tb.span < 7 ? ' · สัปดาห์แรก ตัวเลขเวทและคาร์ดิโอนับตามจำนวนวันที่ผ่านมา' : ''} · เขียว = ตามแผน ส้ม = ยังไม่ถึง</p></section>`;
  }
  const tone = { good: ['pg-good', '✓'], bad: ['pg-bad', '!'], watch: ['goldt', '•'], plan: ['goldt', '→'] };
  const item = x => `<div class="row" style="align-items:flex-start;flex-wrap:nowrap;gap:10px"><b class="${tone[x.tone][0]}" style="width:22px;text-align:center;font-size:16px;flex:none">${tone[x.tone][1]}</b><div><b class="small">${esc(x.title)}</b><div class="xs muted">${esc(x.txt)}</div></div></div>`;
  const stat = (label, val, sub, cls) => `<div class="stat"><span class="xs muted">${label}</span><b class="${cls || ''}" style="font-size:19px">${val}</b><span class="xs muted">${sub || '&nbsp;'}</span></div>`;
  const fr = an.fatRange; const fp = L.fatPct;
  const fpCls = fp == null || !fr ? '' : fp <= fr[1] ? 'pg-good' : 'pg-bad';
  const bmi = num(info.height) && L.weight ? L.weight / Math.pow(num(info.height) / 100, 2) : null;
  const R = an.res; const dl = (v, dir, u = 'kg') => v == null ? '—' : `<b class="${Math.abs(v) < 0.05 ? 'muted' : v * dir > 0 ? 'pg-good' : 'pg-bad'}">${sgn(v)}</b> <span class="xs">${u}</span>`;
  const resHtml = R ? `<section class="card dark"><div class="between"><b>เทียบกับครั้งก่อน</b><span class="xs" style="color:#3A3F55">${thDate(P.date)} → ${thDate(L.date)} · ${R.days} วัน</span></div>
      <div class="row" style="align-items:flex-start;flex-wrap:nowrap;gap:10px"><b class="${tone[R.tone][0]}" style="width:22px;text-align:center;font-size:18px;flex:none">${tone[R.tone][1]}</b><div><b>${esc(R.title)}</b><div class="xs" style="color:#3A3F55">${esc(R.txt)}</div></div></div>
      <div style="overflow-x:auto"><table class="pgt"><thead><tr><th></th><th>เปลี่ยน</th><th>ต่อ 4 สัปดาห์</th></tr></thead><tbody>
        <tr><td class="small">กล้ามเนื้อ SMM</td><td class="n">${dl(R.dS, 1)}</td><td class="n">${R.dS == null ? '—' : sgn(R.dS * R.k)}</td></tr>
        <tr><td class="small">มวลไขมัน</td><td class="n">${dl(R.dF, -1)}</td><td class="n">${R.dF == null ? '—' : sgn(R.dF * R.k)}</td></tr>
        <tr><td class="small">มวลไร้ไขมัน</td><td class="n">${dl(R.dM, 1)}</td><td class="n">${R.dM == null ? '—' : sgn(R.dM * R.k)}</td></tr>
        <tr><td class="small">น้ำหนัก</td><td class="n">${dl(R.dW, -1)}</td><td class="n">${R.dW == null ? '—' : sgn(R.dW * R.k)}</td></tr>
        <tr><td class="small">เปอร์เซ็นต์ไขมัน</td><td class="n">${dl(R.dFp, -1, '%')}</td><td class="n">${R.dFp == null ? '—' : sgn(R.dFp * R.k)}</td></tr>
        ${R.dV != null ? `<tr><td class="small">ไขมันช่องท้อง</td><td class="n">${dl(R.dV, -1, 'ระดับ')}</td><td class="n">—</td></tr>` : ''}
      </tbody></table></div>
      ${R.leanShare != null ? `<p class="xs" style="margin:0;color:#3A3F55">น้ำหนักที่ลดเป็นมวลไร้ไขมัน (กล้าม น้ำ) ${Math.round(R.leanShare * 100)}% ${R.leanShare > 0.25 ? '<b class="pg-bad">· สูงเกิน 25% ควรเพิ่มโปรตีนและเวท</b>' : '<b class="pg-good">· ดี ส่วนใหญ่เป็นไขมัน</b>'}</p>` : ''}</section>` : `<section class="card"><b>เทียบกับครั้งก่อน</b><p class="small muted" style="margin:0">มี InBody ครั้งเดียว ระบบวางแผนจากผลนี้และพฤติกรรม 4 สัปดาห์ก่อนวันสแกน เมื่อเพิ่มผลครั้งถัดไป จะเทียบผลและประเมินแผนให้อัตโนมัติ</p></section>`;
  const E = an.ev;
  const evHtml = E ? `<section class="card"><div class="between"><b>ผลตามแผนรอบที่แล้ว</b><span class="xs muted">แผนเริ่ม ${thDate(E.plan.start)}</span></div>
      ${E.rows.length ? `<div style="overflow-x:auto"><table class="pgt"><thead><tr><th></th><th>เริ่ม</th><th>เป้า</th><th>ได้จริง</th><th></th></tr></thead><tbody>${E.rows.map(x => `<tr><td class="small">${x.label}</td><td class="n">${r1(x.start)}</td><td class="n">${r1(x.target)}</td><td class="n"><b>${r1(x.actual)}</b></td><td class="n ${x.ok ? 'pg-good' : x.part ? 'goldt' : 'pg-bad'} xs">${x.ok ? '✓ ถึงเป้า' : x.part ? 'ไปถูกทาง' : 'ยังไม่ถึง'}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${E.adh.length ? `<b class="small">ทำตามแผนได้แค่ไหน</b><div class="list">${E.adh.map(x => `<div class="between small"><span>${x.label}</span><span><span class="muted">แผน ${n0(x.plan)}</span> · <b class="${x.ok ? 'pg-good' : 'pg-bad'}">ทำได้ ${x.label === 'บันทึกอาหาร' ? r1(x.act) : n0(x.act)} ${x.unit}</b></span></div>`).join('')}</div>` : ''}
      <p class="xs muted" style="margin:0">ถึงเป้า ${E.hit}/${E.rows.length} ข้อ · ทำตามแผน ${E.adhOk}/${E.adh.length} ข้อ ${E.hit < E.rows.length && E.adhOk < E.adh.length ? '· ผลยังไม่ถึงเป้าเพราะทำตามแผนได้ไม่ครบ ลองทำให้ครบก่อนปรับตัวเลข' : E.hit < E.rows.length ? '· ทำตามแผนครบแต่ผลยังไม่ถึง แผนใหม่ด้านล่างปรับตัวเลขให้แล้ว' : '· ทำได้ดีมาก'}</p></section>` : '';
  const g = beh.grp; const grpTxt = Object.keys(g).length ? Object.entries(g).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(' · ') : 'ยังไม่มีผลเทรนกับโค้ช';
  const mealTxt = MEALS.filter(m => beh.meal[m]).map(m => `${m} ${n0(beh.meal[m].p)} g`).join(' · ');
  const tgRow = (label, k, now, unit) => an.tg[k] == null || now == null ? '' : `<tr><td class="small">${label}</td><td class="n">${r1(now)}</td><td class="n"><b>${r1(an.tg[k])}</b></td><td class="n ${pgTone(k, an.tg[k] - now)}">${sgn(an.tg[k] - now)} <span class="xs">${unit}</span></td></tr>`;
  const staff = isStaff();
  const M = an.macro;
  const mCell = x => `<td class="n">${x}<span class="xs muted"> g</span></td>`;
  const mTbl = key => `<div style="overflow-x:auto"><table class="pgt"><thead><tr><th>แบบ (P/F/C %)</th><th>โปรตีน</th><th>ไขมัน</th><th>คาร์บ</th></tr></thead><tbody>${M.rows.map(r => `<tr><td class="small">${r.n}<div class="xs muted">${r.th} · ${r.pct}</div></td>${mCell(r[key].p)}${mCell(r[key].f)}${mCell(r[key].c)}</tr>`).join('')}</tbody></table></div>`;
  const macroHtml = M ? `<section class="card"><div class="between"><b>ตารางสัดส่วนอาหาร</b><span class="xs muted">${an.tdeeSrc === 'real' ? 'TDEE จริง' : an.tdeeSrc === 'coach' ? 'TDEE จากโค้ช' : 'TDEE ประมาณ'}</span></div>
      <p class="small" style="margin:0"><b>รักษาน้ำหนัก (Maintenance)</b> ${n0(M.maint)} kcal/วัน · ${n0(M.maint * 7)}/สัปดาห์</p>${mTbl('m')}
      <p class="small" style="margin:0"><b>ลดน้ำหนัก ติดลบ −500</b> ${n0(M.cut)} kcal/วัน · ${n0(M.cut * 7)}/สัปดาห์</p>${mTbl('d')}
      <div style="border:2px solid #E0A526;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px">
        <div class="between"><b>แนะนำ: ${FOCUS_TH[an.focus]}</b><span class="xs muted">${M.rec.pct} %</span></div>
        <div class="grid2">${stat('พลังงาน', n0(M.rec.k), `kcal/วัน · ขาด ${n0(an.deficit)}`)}${stat('โปรตีน', M.rec.p + ' g', `${n0(M.rec.p * 4)} kcal · ${r1(M.rec.p / L.weight)} g/kg`)}${stat('คาร์บ', M.rec.c + ' g', `${n0(M.rec.c * 4)} kcal`)}${stat('ไขมัน', M.rec.f + ' g', `${n0(M.rec.f * 9)} kcal`)}</div>
        <p class="xs muted" style="margin:0">ปรับตามวัน: วันเวทหรือคาร์ดิโอนาน คาร์บ ${M.rec.cTrain} g (~${n0(M.rec.kTrain)} kcal) · วันพัก คาร์บ ${M.rec.cRest} g (~${n0(M.rec.kRest)} kcal) โปรตีนและไขมันเท่าเดิม${an.addBurn ? ` · แอปนับแคลที่เผาคืนให้ เป้าในแท็บวันนี้จึงเป็น ${n0(an.kcal)} kcal + แคลที่ออกกำลังกาย` : ''}</p>
        ${M.notes.map(x => `<div class="row" style="align-items:flex-start;flex-wrap:nowrap;gap:8px"><b class="goldt" style="flex:none">•</b><span class="xs muted">${esc(x)}</span></div>`).join('')}
        <p class="xs muted" style="margin:0">ทุก 2 สัปดาห์ดูน้ำหนักเฉลี่ย: ไม่ลงเลย → ลด 100–150 kcal จากคาร์บ/ไขมัน (โปรตีนคงที่) · ลดเร็วเกิน 0.7 kg/สัปดาห์ หรือแรงยกตก → เพิ่ม 100–150 kcal จากคาร์บ</p>
      </div></section>` : '';
  setMain(`${back}<h1>วิเคราะห์ InBody · แผนเดือนถัดไป</h1>
    ${!info.sex ? `<div class="warn small">ระบุเพศและส่วนสูงก่อน ระบบจะใช้ช่วงไขมันปกติและเป้าการเพิ่มกล้ามที่ตรงขึ้น <button class="btn sm gold" style="margin-left:6px" data-act="planInfo">ระบุข้อมูล</button></div>` : ''}
    <section class="card"><div class="between"><b>ผล InBody ล่าสุด</b><span class="xs muted">${thDate(L.date, true)}</span></div>
      <div class="grid3">
        ${stat('น้ำหนัก', L.weight != null ? r1(L.weight) : '—', L.weight != null ? `kg · ${lbOf(L.weight)} lb` : '')}
        ${stat('กล้ามเนื้อ SMM', L.smm != null ? r1(L.smm) : '—', L.smm != null && L.weight ? `kg · ${r1(L.smm / L.weight * 100)}% ของน้ำหนัก` : 'kg')}
        ${stat('ไขมัน', fp != null ? r1(fp) + '%' : '—', L.fatKg != null ? `${r1(L.fatKg)} kg${fr ? ` · ปกติ ${fr[0]}–${fr[1]}%` : ''}` : '', fpCls)}
        ${stat('มวลไร้ไขมัน', L.ffm != null ? r1(L.ffm) : '—', 'kg (กล้าม กระดูก น้ำ)')}
        ${stat('BMR', an.bmr != null ? n0(an.bmr) : '—', an.bmrEst ? 'kcal · ประมาณ' : 'kcal/วัน')}
        ${stat('ไขมันช่องท้อง', L.visceral != null ? r1(L.visceral) : '—', 'ควรต่ำกว่า 10', L.visceral == null ? '' : L.visceral < 10 ? 'pg-good' : 'pg-bad')}
      </div>
      ${bmi ? `<p class="xs muted" style="margin:0">BMI ${r1(bmi)} · ส่วนสูง ${r1(num(info.height))} cm</p>` : ''}
      ${an.goalSmm || an.goalFp ? `<p class="small" style="margin:0">${an.goalSmm ? `เป้าระยะยาว SMM ${r1(an.goalSmm)} kg (อีก ${r1(Math.max(0, an.goalSmm - (L.smm || 0)))} kg)${an.monthsToGoal != null ? ` · ประมาณ <b>${an.monthsToGoal} เดือน</b> ถ้าเพิ่มได้ ${an.smmGain} kg/เดือน` : ''}` : ''}${an.goalSmm && an.goalFp ? '<br>' : ''}${an.goalFp ? `เป้าไขมัน ${r1(an.goalFp)}%${an.monthsToFp != null ? ` · ประมาณ <b>${an.monthsToFp} เดือน</b> ตามอัตรานี้` : ''}` : ''}</p>` : ''}
    </section>
    ${resHtml}
    ${evHtml}
    <section class="card"><div class="between"><b>พฤติกรรมช่วงนั้น</b><span class="xs muted">${thDate(beh.a)} – ${thDate(beh.b)} · ${beh.span} วัน</span></div>
      <div class="grid2">
        ${stat('แคลเฉลี่ย/วัน', beh.kcal != null ? n0(beh.kcal) : '—', `บันทึก ${beh.n}/${beh.span} วัน${t.kcal ? ` · เป้า ${n0(t.kcal)}` : ''}`)}
        ${stat('โปรตีนเฉลี่ย/วัน', beh.p != null ? n0(beh.p) + ' g' : '—', beh.p != null && L.weight ? `${r1(beh.p / L.weight)} g/kg · ควร ≥ ${n0(an.pLo)} g` : '', beh.p == null ? '' : beh.p >= an.pLo * 0.9 ? 'pg-good' : 'pg-bad')}
        ${stat('เวท/สัปดาห์', r1(beh.strengthWk) + ' ครั้ง', `เทรนกับโค้ช ${beh.coachN} ครั้ง`, beh.strengthWk >= 3 ? 'pg-good' : beh.strengthWk >= 2 ? '' : 'pg-bad')}
        ${stat('คาร์ดิโอ/สัปดาห์', n0(beh.cardioMinWk) + ' นาที', `${r1(beh.cardioWk)} ครั้ง · เผา ${n0(beh.burnDay * 7)} kcal/สัปดาห์`, beh.cardioMinWk >= 150 ? 'pg-good' : '')}
      </div>
      ${beh.kcal != null ? `<p class="xs muted" style="margin:0">สัดส่วนเฉลี่ย โปรตีน ${n0(beh.p)} g · คาร์บ ${n0(beh.c)} g · ไขมัน ${n0(beh.f)} g${mealTxt ? `<br>โปรตีนต่อมื้อ: ${mealTxt}` : ''}${beh.water != null ? `<br>น้ำเฉลี่ย ${n0(beh.water)} มล./วัน (บันทึก ${beh.waterN} วัน)` : ''}</p>` : ''}
      <p class="xs muted" style="margin:0">กลุ่มกล้ามที่เทรนกับโค้ช: ${grpTxt}${beh.movesRep ? ` · ท่าที่น้ำหนักขึ้น ${beh.movesUp}/${beh.movesRep}` : ''}</p>
    </section>
    <section class="card"><b>พลังงานที่ใช้ต่อวัน</b>
      <div class="grid2">${stat('จากการเปลี่ยนแปลงจริง', R?.tdeeReal != null ? n0(R.tdeeReal) : '—', R?.tdeeReal != null ? 'kcal · แม่นที่สุด' : esc(R?.tdeeWhy || 'ต้องมี InBody 2 ครั้ง'), R?.tdeeReal != null ? 'pg-good' : '')}${stat('ประมาณจาก BMR + ออกกำลัง', an.tdeeEst != null ? n0(an.tdeeEst) : '—', 'kcal')}</div>
      <p class="xs muted" style="margin:0">วิธีแรกใช้แคลที่บันทึก หักพลังงานที่ร่างกายสะสมหรือดึงออกมาใช้ (ไขมัน 1 kg ≈ 9,400 kcal · มวลไร้ไขมัน 1 kg ≈ 1,800 kcal) ยิ่งบันทึกอาหารครบ ยิ่งแม่น${an.coachTdee ? `<br>TDEE จากโค้ช ${n0(an.coachTdee)} kcal${R?.tdeeReal != null ? ' (แผนใช้ค่าจากการเปลี่ยนแปลงจริงแทน เพราะแม่นกว่า)' : ' · แผนใช้ค่านี้'}` : ''}</p></section>
    ${macroHtml}
    <section class="card" style="border:2px solid #E0A526"><div class="between"><b>แผนเดือนถัดไป</b><span class="xs muted">${active ? 'บันทึกแผนนี้แล้ว' : 'ยังไม่ได้บันทึก'}</span></div>
      <div class="grid3">${stat('พลังงาน', an.kcal ? n0(an.kcal) : '—', an.addBurn ? 'kcal + แคลที่เผา' : 'kcal/วัน')}${stat('โปรตีน', an.prot + ' g', `คาร์บ ${an.carb ?? '—'} · ไขมัน ${an.fatG ?? '—'} g`)}${stat('น้ำ', n0(an.water), 'มล./วัน')}
        ${stat('เวท', an.strengthT + ' ครั้ง', 'ต่อสัปดาห์')}${stat('คาร์ดิโอ', an.cardioT + ' นาที', 'ต่อสัปดาห์')}${stat('วัด InBody', thDate(nextScan), 'ครั้งหน้า')}</div>
      <b class="small">อาหาร</b><div style="display:flex;flex-direction:column;gap:8px">${an.food.map(item).join('')}</div>
      <b class="small">ออกกำลังกาย</b><div style="display:flex;flex-direction:column;gap:8px">${an.ex.map(item).join('')}</div>
      <b class="small">เป้า InBody ครั้งหน้า</b>
      <div style="overflow-x:auto"><table class="pgt"><thead><tr><th></th><th>ตอนนี้</th><th>เป้า</th><th>เปลี่ยน</th></tr></thead><tbody>
        ${tgRow('กล้ามเนื้อ SMM', 'smm', L.smm, 'kg')}${tgRow('มวลไขมัน', 'fatKg', L.fatKg, 'kg')}${tgRow('เปอร์เซ็นต์ไขมัน', 'fatPct', L.fatPct, '%')}${tgRow('น้ำหนัก (ประมาณ)', 'weight', L.weight, 'kg')}
      </tbody></table></div>
      <p class="xs muted" style="margin:0">อัตราที่ตั้ง: ไขมันลด ${an.fatLoss ?? '—'} kg และกล้ามเพิ่ม ${an.smmGain ?? '—'} kg ต่อ 4 สัปดาห์ ซึ่งทำได้จริงโดยไม่เสียกล้าม · วัดครั้งหน้าให้เงื่อนไขเหมือนเดิม: เครื่องเดิม ช่วงเช้า ก่อนกินอาหาร เข้าห้องน้ำแล้ว ยังไม่ออกกำลังกาย</p>
      <div class="grid2"><button class="btn gold" data-act="planSave">${active ? 'บันทึกแผนนี้ใหม่' : 'บันทึกเป็นแผนเดือนนี้'}</button><button class="btn" data-act="planCopy">คัดลอกสรุปส่งโค้ช</button></div>
      ${staff ? `<button class="btn pri block" data-act="planApply">ใช้ตัวเลขนี้เป็นเป้าอาหารของลูกค้า</button>` : '<p class="xs muted" style="margin:0">เป้าอาหารในแอปเปลี่ยนได้โดยโค้ช กด “คัดลอกสรุปส่งโค้ช” แล้วส่งให้โค้ชพิจารณา</p>'}
    </section>
    ${trackHtml}
    <section class="card"><div class="between"><b>ข้อมูลประกอบการวิเคราะห์</b><button class="btn sm" data-act="planInfo">แก้ไข</button></div>
      <p class="small muted" style="margin:0">เพศ ${SEX_TH[info.sex] || 'ยังไม่ระบุ'} · ส่วนสูง ${num(info.height) ? r1(num(info.height)) + ' cm' : '—'} · เป้า SMM ${num(info.goalSmm) ? r1(num(info.goalSmm)) + ' kg' : '—'} · เป้าไขมัน ${num(info.goalFatPct) ? r1(num(info.goalFatPct)) + '%' : '—'} · TDEE จากโค้ช ${num(info.coachTdee) ? n0(num(info.coachTdee)) + ' kcal' : '—'} · เป้าหลัก ${FOCUS_TH[an.focus]}</p>
      ${plans.length ? `<p class="xs muted" style="margin:0">ประวัติแผน: ${plans.slice(-6).map(x => `${thDate(x.start)} (${n0(x.kcal)} kcal · โปรตีน ${x.p} g)`).join(' · ')}</p>` : ''}</section>
    <p class="xs muted center">วิเคราะห์อัตโนมัติจากผล InBody อาหาร และกิจกรรมที่บันทึก ใช้ประกอบการคุยกับโค้ช ไม่ใช่คำวินิจฉัยทางการแพทย์ ถ้ามีโรคประจำตัวหรือตั้งครรภ์ ปรึกษาแพทย์ก่อนปรับแคลหรือการออกกำลังกาย</p>`);
}
async function savePlanDoc(pid, fn) {
  const cur = (await get(planRef(pid)).catch(() => null)) || {};
  const next = fn({ info: cur.info || {}, list: cur.list || [] });
  await fb.setDoc(planRef(pid), next);
}
function openPlanInfo() {
  get(planRef(S.view)).catch(() => null).then(d => {
    const i = d?.info || {};
    openSheet('ข้อมูลประกอบการวิเคราะห์', `<div><div class="xs muted" style="margin-bottom:6px">เพศ (ใช้กำหนดช่วงไขมันปกติและอัตราเพิ่มกล้าม)</div><div class="chips">${['f', 'm'].map(s => `<button class="chip" data-act="planSex" data-v="${s}" aria-pressed="${i.sex === s}">${SEX_TH[s]}</button>`).join('')}</div></div>
      <div class="grid2"><label class="f">ส่วนสูง (cm)<input class="in" id="piH" inputmode="decimal" value="${esc(i.height ?? '')}"></label>
      <label class="f">เป้ากล้ามเนื้อ SMM (kg)<input class="in" id="piS" inputmode="decimal" value="${esc(i.goalSmm ?? '')}" placeholder="เช่น 26"></label>
      <label class="f">เป้าเปอร์เซ็นต์ไขมัน (%)<input class="in" id="piF" inputmode="decimal" value="${esc(i.goalFatPct ?? '')}"></label>
      <label class="f">TDEE จากโค้ช (kcal/วัน)<input class="in" id="piT" inputmode="decimal" value="${esc(i.coachTdee ?? '')}" placeholder="เช่น 2140"></label></div>
      <div><div class="xs muted" style="margin-bottom:6px">เป้าหลัก (กำหนดว่าจะกินขาดมากน้อยแค่ไหน)</div><div class="chips">${Object.entries(FOCUS_TH).map(([k, v]) => `<button class="chip" data-act="planFocus" data-v="${k}" aria-pressed="${(i.focus || (i.goalSmm ? 'recomp' : 'cut')) === k}">${v}</button>`).join('')}</div></div>
      <button class="btn pri block" data-act="planInfoSave">บันทึก</button>`, { kind: 'planInfo', sex: i.sex || null, focus: i.focus || null });
  });
}

/* ---------- สำรองข้อมูล ---------- */
async function collectBackup(withPhotos, prog) {
  const me = S.me; const out = { app: 'The Olympic Club by PT-Palm', version: VER, exportedAt: new Date().toISOString(), exportedBy: me.name, role: me.role, people: [], sessions: [] };
  let people;
  if (me.role === 'owner') people = await list(C('people'));
  else if (me.role === 'trainer') people = [await person(me.pid, true), ...(await myMembers())].filter(Boolean);
  else people = [await person(me.pid, true)].filter(Boolean);
  out.scope = me.role === 'owner' ? 'ทั้งระบบ' : me.role === 'trainer' ? 'ตัวเองและลูกค้าที่ดูแล' : 'ข้อมูลของตัวเอง';
  let i = 0;
  for (const p of people) {
    prog?.(`กำลังอ่าน ${p.name || p.id} (${++i}/${people.length})`);
    const { authUid, ...safe } = p;
    const [days, activities, body] = await Promise.all(['days', 'activities', 'body'].map(sub => list(C('people', p.id, sub)).catch(() => [])));
    out.people.push({ ...safe, days, activities, body });
  }
  prog?.('กำลังอ่านนัดและผลการเทรน…');
  if (me.role === 'owner') {
    out.sessions = await list(C('sessions'));
    out.config = await list(C('config')).catch(() => []);
  } else {
    const seen = new Set();
    for (const p of people.filter(x => x.role === 'member')) for (const x of await sessionsFor(p.id).catch(() => [])) if (!seen.has(x.id)) { seen.add(x.id); out.sessions.push(x); }
  }
  if (withPhotos) {
    const ids = new Set(); const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (Array.isArray(o.ph)) o.ph.forEach(id => typeof id === 'string' && ids.add(id)); Object.values(o).forEach(walk); } };
    walk(out.people); walk(out.sessions);
    out.photos = []; let j = 0; const arr = [...ids];
    for (let k = 0; k < arr.length; k += 10) {
      prog?.(`กำลังอ่านรูป ${Math.min(k + 10, arr.length)}/${arr.length}`);
      const got = await Promise.all(arr.slice(k, k + 10).map(id => get(D('photos', id)).catch(() => null)));
      got.filter(Boolean).forEach(x => { out.photos.push(x); j++; });
    }
    const parts = out.photos.flatMap(x => Array.isArray(x.parts) ? x.parts : []); // ชิ้นส่วนคลิปวิดีโอ
    for (let k = 0; k < parts.length; k += 10) {
      prog?.(`กำลังอ่านคลิป ${Math.min(k + 10, parts.length)}/${parts.length} ชิ้น`);
      (await Promise.all(parts.slice(k, k + 10).map(id => get(D('photos', id)).catch(() => null)))).filter(Boolean).forEach(x => out.photos.push(x));
    }
  }
  return out;
}
function bkJson(o) { return JSON.stringify(o, (k, v) => (v && typeof v === 'object' && typeof v.toDate === 'function') ? v.toDate().toISOString() : (v && typeof v === 'object' && 'seconds' in v && 'nanoseconds' in v && Object.keys(v).length <= 3) ? new Date(v.seconds * 1000).toISOString() : v, 2); }
function bkSheets(bk) {
  const ppl = bk.people; const nameOf = Object.fromEntries(ppl.map(p => [p.id, p.name]));
  const sh = {};
  sh['รายชื่อ'] = ppl.map(p => ({ ชื่อ: p.name, บทบาท: p.role, ชื่อผู้ใช้: p.username || '', เทรนเนอร์: p.trainerName || nameOf[p.trainerPid] || '', ใช้งาน: p.active === false ? 'ปิด' : 'เปิด', 'เป้า kcal': p.targets?.kcal ?? '', 'เป้าโปรตีน g': p.targets?.p ?? '', 'เป้าคาร์บ g': p.targets?.c ?? '', 'เป้าไขมัน g': p.targets?.f ?? '' }));
  sh['น้ำหนัก+สัดส่วน'] = ppl.flatMap(p => [...p.body].sort((a, b) => (a.date + (a.t || '')).localeCompare(b.date + (b.t || ''))).map(r => {
    const o = { ชื่อ: p.name, วันที่: r.date, 'หน่วยที่กรอก': [r.lu === 'in' ? 'นิ้ว' : '', r.wu === 'lb' ? 'lb' : ''].filter(Boolean).join(' ') || 'cm/kg' };
    for (const [k, l, u] of SCAN_FIELDS) { const v = num(r[k]); o[`${l} (${u === 'w' ? 'kg' : u})`] = v ?? ''; if (u === 'w') o[`${l} (lb)`] = v != null ? lbOf(v) : ''; }
    for (const [k, l] of CIRC) { const v = num(r[k]); o[`${l} (cm)`] = v != null ? r1(v) : ''; o[`${l} (นิ้ว)`] = v != null ? inchOf(v) : ''; }
    return o; }));
  sh['อาหารรายวัน'] = ppl.flatMap(p => p.days.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id)).map(d => { const t = dayTotals(d); return { ชื่อ: p.name, วันที่: d.id, kcal: Math.round(t.k), 'โปรตีน g': r1(t.p), 'คาร์บ g': r1(t.c), 'ไขมัน g': r1(t.f), 'น้ำ มล.': d.water || 0, รายการ: mealItems(d).length, 'คอมเมนต์ลูกค้า': d.memberNote || '', 'โน้ตโค้ช': d.coachNote || '' }; }));
  sh['รายการอาหาร'] = ppl.flatMap(p => p.days.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.id)).sort((a, b) => a.id.localeCompare(b.id)).flatMap(d => mealItems(d).map(it => ({ ชื่อ: p.name, วันที่: d.id, มื้อ: it.meal, เมนู: it.n, ปริมาณ: it.qs || it.q || '', kcal: Math.round(+it.k || 0), 'โปรตีน g': r1(+it.p || 0), 'คาร์บ g': r1(+it.c || 0), 'ไขมัน g': r1(+it.f || 0) }))));
  sh['กิจกรรม'] = ppl.flatMap(p => [...p.activities].sort((a, b) => (a.date + (a.t || '')).localeCompare(b.date + (b.t || ''))).map(a => ({ ชื่อ: p.name, วันที่: a.date, ประเภท: a.type || '', กิจกรรม: a.name || '', นาที: a.min ?? '', kcal: a.kcal ?? '', ความรู้สึก: a.feelTxt || '', 'ลูกค้าเล่า': a.memo || '', อาการเจ็บ: a.painTxt || '', 'โค้ชตอบ': a.coachReply || '', บันทึกโดย: a.source === 'staff' ? 'โค้ช' : a.source === 'coach' ? 'ผลเทรนโค้ช' : 'ลูกค้า' })));
  sh['ผลเทรน'] = bk.sessions.filter(x => x.status === 'logged').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).flatMap(x => (x.moves || []).flatMap(m => (m.sets || []).map((st, i) => ({ ลูกค้า: x.memberName || nameOf[x.memberPid] || '', โค้ช: x.trainerName || '', วันที่: x.date, เวลา: x.time, ประเภท: x.type || '', ท่า: m.name, เซ็ต: i + 1, ครั้ง: st.r ?? '', 'น้ำหนักที่กรอก': st.t ?? (m.u === 'lb' ? (st.lb ?? '') : (st.kg ?? '')), kg: st.kg ?? '', lb: st.lb ?? (num(st.kg) != null ? lbOf(num(st.kg)) : ''), 'หน่วยที่กรอก': m.u || 'kg' }))));
  sh['นัดเทรน'] = bk.sessions.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(x => ({ ลูกค้า: x.memberName || nameOf[x.memberPid] || '', โค้ช: x.trainerName || '', วันที่: x.date, เวลา: x.time, สถานะ: x.status || '', นาที: x.min ?? '', kcal: x.kcal ?? '', โน้ต: x.note || '' }));
  return sh;
}
function bkDownload(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
function bkCsv(rows) { if (!rows.length) return ''; const cols = Object.keys(rows[0]); const q = v => { const t = String(v ?? ''); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }; return [cols.map(q).join(','), ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\n'); }
async function runBackup(kind) {
  const btn = document.querySelector(`[data-act="backup"][data-v="${kind}"]`); const msg = $('#bkMsg'); const old = btn?.textContent;
  const prog = t => { if (msg) msg.textContent = t; };
  if (btn) btn.disabled = true;
  try {
    const bk = await collectBackup(kind === 'json' && $('#bkPh')?.checked, prog);
    const stamp = todayStr() + '_' + nowHM().replace(':', '');
    const who = S.me.role === 'owner' ? 'all' : S.me.role === 'trainer' ? 'trainer' : 'me';
    if (kind === 'json') bkDownload(`olympic-club-backup-${who}-${stamp}.json`, new Blob([bkJson(bk)], { type: 'application/json' }));
    else {
      prog('กำลังสร้างไฟล์ Excel…'); const sheets = bkSheets(bk);
      try {
        const X = await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm');
        const wb = X.utils.book_new();
        for (const [n, rows] of Object.entries(sheets)) X.utils.book_append_sheet(wb, X.utils.json_to_sheet(rows.length ? rows : [{ ว่าง: 'ยังไม่มีข้อมูล' }]), n.slice(0, 31));
        const buf = X.write(wb, { type: 'array', bookType: 'xlsx' });
        bkDownload(`olympic-club-${who}-${stamp}.xlsx`, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      } catch (e) {
        console.error(e); // สำรอง: ถ้าโหลดตัวสร้าง Excel ไม่ได้ ให้เป็น CSV ของน้ำหนัก+สัดส่วน
        bkDownload(`olympic-club-body-${who}-${stamp}.csv`, new Blob(['﻿' + bkCsv(sheets['น้ำหนัก+สัดส่วน'])], { type: 'text/csv' }));
      }
    }
    const n = bk.people.length, nb = bk.people.reduce((a, p) => a + p.body.length, 0), nd = bk.people.reduce((a, p) => a + p.days.length, 0);
    prog(`สำรองแล้ว ${n} คน · ผลวัด ${nb} รายการ · บันทึกอาหาร ${nd} วัน · นัด/ผลเทรน ${bk.sessions.length} รายการ${bk.photos ? ` · รูป ${bk.photos.length} รูป` : ''} · ไฟล์อยู่ในโฟลเดอร์ดาวน์โหลด`);
    try { if (S.me.role === 'owner') { const at = Date.now(); await fb.setDoc(D('config', 'app'), { backupAt: at }, { merge: true }); S.config.backupAt = at; } else prefSet('lastBackup', String(Date.now())); } catch (e) { }
    toast('ดาวน์โหลดไฟล์สำรองแล้ว ✅');
  } catch (e) { console.error(e); prog('สำรองไม่สำเร็จ: ' + (e.message || e)); }
  if (btn) { btn.disabled = false; btn.textContent = old; }
}
function backupCardHtml() {
  const me = S.me; if (!me) return '';
  const scope = me.role === 'owner' ? 'ข้อมูลทั้งระบบ ทุกคน' : me.role === 'trainer' ? 'ข้อมูลของคุณและลูกค้าที่ดูแล' : 'ข้อมูลของคุณทั้งหมด';
  const last = me.role === 'owner' ? num(S.config?.backupAt) : num(prefGet('lastBackup', ''));
  const age = last ? Math.floor((Date.now() - last) / 864e5) : null;
  return `<section class="card"><div class="between"><b>สำรองข้อมูล (Backup)</b>${age != null ? `<span class="xs ${age > 30 ? 'alert' : 'muted'}">ล่าสุด ${age === 0 ? 'วันนี้' : age + ' วันก่อน'}</span>` : '<span class="xs alert">ยังไม่เคยสำรอง</span>'}</div>
    <p class="xs muted" style="margin:0">ดาวน์โหลด${scope} เก็บไว้ในเครื่องหรือ Google Drive ข้อมูลในแอปไม่ถูกลบหรือเปลี่ยน</p>
    <div class="grid2"><button class="btn pri" data-act="backup" data-v="xlsx">Excel อ่านง่าย</button><button class="btn" data-act="backup" data-v="json">ไฟล์สำรองเต็ม (JSON)</button></div>
    <label class="row small" style="min-height:40px"><input type="checkbox" id="bkPh" style="width:22px;height:22px;accent-color:#14202E"> รวมรูปหลักฐานและคลิปในไฟล์ JSON (ไฟล์ใหญ่ขึ้น)</label>
    <p class="xs muted" id="bkMsg" style="margin:0" role="status"></p></section>`;
}

/* ---------- ลูกค้า: โค้ช ---------- */
async function renderCoach(pid) {
  const [p, sess] = await Promise.all([person(pid, true), sessionsFor(pid)]);
  const t = p?.targets || {}; const now = todayStr() + nowHM();
  const upcoming = sess.filter(s => s.status === 'planned' && (s.date + s.time) >= now).slice(0, 6);
  const notes = sess.filter(s => s.status === 'logged' && s.note).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 3);
  setMain(`<h1>โค้ชของฉัน</h1>
    <section class="card dark"><div class="row"><div style="width:52px;height:52px;border-radius:26px;background:#FFFFFF;border:3px solid #1E2235;color:#1E2235;display:flex;align-items:center;justify-content:center;font-family:'Noto Serif Thai',serif;font-size:20px;font-weight:700">${esc((p?.trainerName || 'P').slice(0, 1))}</div>
      <div class="grow" style="flex:1"><b style="font-size:17px">${esc(p?.trainerName || 'ยังไม่มีโค้ช')}</b><div class="small muted">เทรนเนอร์ส่วนตัว · The Olympic Club</div></div></div></section>
    <section class="card"><div class="between"><b>เป้าหมายที่โค้ชตั้ง</b>${isStaff() ? '<button class="btn sm" data-act="editTargets">แก้เป้าหมาย</button>' : ''}</div>
      ${t.kcal ? `<div class="grid4"><div><div class="xs muted">พลังงาน</div><b>${n0(t.kcal)}</b></div><div><div class="xs muted">โปรตีน</div><b>${t.p ? n0(t.p) + ' g' : '—'}</b></div><div><div class="xs muted">คาร์บ</div><b>${t.c ? n0(t.c) + ' g' : '—'}</b></div><div><div class="xs muted">ไขมัน</div><b>${t.f ? n0(t.f) + ' g' : '—'}</b></div></div>
      ${num(t.trainC) > 0 ? `<div class="small">🏋️ วันเทรน: คาร์บ +${n0(t.trainC)} g · พลังงาน ${n0(goalOf(t, true).k)} kcal</div>` : ''}
      <div class="small muted">นับแคลที่เผาผลาญคืนให้: ${t.addBurn === false ? 'ปิด' : 'เปิด'}</div>` : '<p class="small muted" style="margin:0">โค้ชยังไม่ได้ตั้งเป้าหมาย</p>'}</section>
    <section style="display:flex;flex-direction:column;gap:8px"><h2>นัดเทรนที่จะถึง</h2>${upcoming.length ? `<div class="list">${upcoming.map(s => `<div class="li"><div class="grow"><b>${thDate(s.date, true)} · ${esc(s.time)}</b><div class="small muted">${esc(s.type)} · กับ ${esc(s.trainerName || 'โค้ช')}</div></div></div>`).join('')}</div>` : '<p class="small muted" style="margin:0">ยังไม่มีนัด</p>'}</section>
    ${notes.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2>ความเห็นล่าสุดจากโค้ช</h2>${notes.map(s => `<div class="card sand"><b class="xs" style="color:#5E440D">${thDate(s.date)} · หลังเทรน ${esc(s.type)}</b><span>${esc(s.note)}</span></div>`).join('')}</section>` : ''}
    <div class="card" style="border:1px solid var(--line);flex-direction:row;justify-content:space-between"><span class="small muted">แจ้งเตือนทาง LINE</span><b class="small muted">${S.config.lineOn ? 'เปิดอยู่' : 'ยังไม่เปิด'}</b></div>`);
}

/* ---------- เพิ่มเติม ---------- */
async function renderMore() {
  if (S.config.lineUrl && !line.info) lineInfo().then(() => { if (ui.tab === 'more') render(); });
  const me = S.me; const staff = isStaff() && !viewingClient();
  let membersHtml = '';
  if (staff) {
    const ms = await myMembers();
    membersHtml = `<section style="display:flex;flex-direction:column;gap:8px"><div class="between"><h2>บัญชีลูกค้า (${ms.length})</h2><button class="btn sm gold" data-act="newAccount" data-v="member">+ สร้างบัญชีลูกค้า</button></div>
      ${ms.length ? `<div class="list">${ms.map(m => `<div class="li"><div class="grow"><b>${esc(m.name)}</b><div class="xs muted">@${esc(m.username)} ${m.active ? '' : '· <span class="alert">ปิดบัญชี</span>'} ${m.consentAt ? '· ยินยอมแล้ว' : '· ยังไม่ยินยอม'}</div></div><button class="btn sm ghost" data-act="manage" data-id="${m.id}">จัดการ</button></div>`).join('')}</div>` : '<p class="small muted" style="margin:0">ยังไม่มีลูกค้า กด “สร้างบัญชีลูกค้า”</p>'}</section>`;
  }
  setMain(`<h1>เพิ่มเติม</h1>
    <section class="card"><b>${esc(me.name)}</b><span class="small muted">${me.role === 'owner' ? 'เจ้าของระบบ' : me.role === 'trainer' ? (isHead() ? 'หัวหน้าเทรนเนอร์ · ผู้ดูแลฝ่ายงาน' : 'เทรนเนอร์ · ผู้ดูแลฝ่ายงาน') : 'สมาชิก'}${me.person?.username ? ' · @' + esc(me.person.username) : ''}</span></section>
    ${lineCardHtml()}
    ${pwCardHtml()}
    ${membersHtml}
    ${viewingClient() ? '' : backupCardHtml()}
    <a class="btn" href="manual.html">คู่มือการใช้งาน</a>
    <button class="btn danger" data-act="logout">ออกจากระบบ</button>
    <p class="xs muted center">เวอร์ชัน ${VER}</p>`);
}

/* ---------- เทรนเนอร์ / เจ้าของ: ลูกค้า ---------- */
async function clientStats(ms, ds) {
  const out = {};
  await Promise.all(ms.map(async m => {
    const [day, acts, ss] = await Promise.all([dayDoc(m.id, ds), actsRange(m.id, ds, ds), sessionsFor(m.id).catch(() => [])]);
    const train = trainOf(day, ss, ds, acts).on;
    out[m.id] = { day, acts, tot: dayTotals(day), burn: burnOf(acts), train, goal: goalOf(m.targets, train).k };
  }));
  return out;
}
async function renderClients() {
  const ms = (await myMembers()).filter(m => m.active);
  const ds = todayStr();
  // อาการเจ็บที่ลูกค้าแจ้งใน 3 วันล่าสุด และโค้ชยังไม่ได้ตอบ
  const painP = Promise.all(ms.map(m => actsRange(m.id, addDays(ds, -3), ds).then(a => [m.id, a.filter(x => x.painTxt && !x.coachReply)]).catch(() => [m.id, []]))).then(Object.fromEntries);
  const [st, sess, pains] = await Promise.all([clientStats(ms, ds), S.me.role === 'trainer' ? list(fb.query(C('sessions'), fb.where('trainerPid', '==', S.me.pid), fb.where('date', '==', ds))) : Promise.resolve([]), painP]);
  const rows = ms.map(m => {
    const pain = (pains[m.id] || []).slice(-1)[0];
    const s = st[m.id]; const goal = s.goal; const logged = s.tot.k > 0; const over = goal && s.tot.k > goal + (m.targets?.addBurn === false ? 0 : s.burn);
    const appt = sess.filter(x => x.memberPid === m.id && x.status === 'planned').map(x => x.time).sort()[0];
    const badge = pain ? ['alert', '⚠️ แจ้งเจ็บ ' + (pain.pain?.lv ? pain.pain.lv + '/10' : '')] : appt ? ['gold', 'นัด ' + appt] : over ? ['alert', 'เกินเป้า ' + n0(s.tot.k - goal - (m.targets?.addBurn === false ? 0 : s.burn))] : !logged ? ['grey', 'ยังไม่บันทึกวันนี้'] : ['blue', 'ตามแผน'];
    return { m, s, goal, logged, over, appt, badge, pain };
  });
  const painRows = rows.filter(r => r.pain);
  const f = ui.filter;
  const shown = rows.filter(r => f === 'all' || (f === 'care' && (!r.logged || r.over || r.pain)) || (f === 'appt' && r.appt));
  setMain(`<div class="hello">${ani('bear', 60)}<div class="t"><h1>ลูกค้า${S.me.role === 'owner' ? 'ทั้งหมด' : 'ของฉัน'}</h1><span>${thDate(ds, true)} · ${ms.length} คน</span></div></div>
    <section class="grid3"><div class="stat dark"><b>${rows.filter(r => r.appt).length}</b><span>นัดเทรนวันนี้</span></div><div class="stat"><b>${rows.filter(r => !r.logged).length}</b><span>ยังไม่บันทึกอาหาร</span></div><div class="stat"><b class="alert">${rows.filter(r => r.over).length}</b><span>กินเกินเป้า</span></div></section>
    ${painRows.length ? `<section class="card" style="background:#FFE9E1"><b class="alert">⚠️ ลูกค้าแจ้งอาการเจ็บ รอโค้ชตอบ (${painRows.length})</b>
      ${painRows.map(r => `<button class="li" style="width:100%;border:none;background:transparent;text-align:left;cursor:pointer;padding:6px 0;min-height:0;flex-direction:column;align-items:stretch;gap:2px" data-act="openClientEx" data-id="${r.m.id}" data-d="${r.pain.date}"><span class="small"><b>${esc(r.m.name)}</b> · ${thDate(r.pain.date)} · ${esc(r.pain.name || '')}</span><span class="small">${esc(r.pain.painTxt)}</span>${r.pain.memo ? `<span class="xs muted">“${esc(String(r.pain.memo).slice(0, 120))}”</span>` : ''}<span class="xs goldt">แตะเพื่อดูและตอบกลับ ›</span></button>`).join('')}</section>` : ''}
    <div class="chips">${[['all', 'ทั้งหมด'], ['care', 'ต้องดูแล'], ['appt', 'นัดวันนี้']].map(([k, l]) => `<button class="chip" data-act="filter" data-v="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
    ${shown.length ? `<div class="list">${shown.map(r => `<button class="li" style="width:100%;border:none;border-bottom:1px solid var(--soft);background:#fff;text-align:left;cursor:pointer;flex-direction:column;align-items:stretch;gap:6px" data-act="openClient" data-id="${r.m.id}">
      <div class="between"><b>${esc(r.m.name)}</b><span class="tag ${r.badge[0]}">${esc(r.badge[1])}</span></div>
      <div class="bar"><i style="width:${r.goal ? Math.min(100, Math.round(r.s.tot.k / r.goal * 100)) : 0}%;background:${r.over ? '#FF7A59' : '#5BC0EB'}"></i></div>
      <span class="xs muted">กิน ${n0(r.s.tot.k)} / ${r.goal ? n0(r.goal) : '—'} kcal · เผาผลาญ ${n0(r.s.burn)}${S.me.role === 'owner' ? ' · โค้ช ' + esc(r.m.trainerName || '—') : ''}</span></button>`).join('')}</div>` : '<p class="small muted">ไม่มีลูกค้าในกลุ่มนี้</p>'}
    ${ms.length ? '' : `<button class="btn gold" data-act="newAccount" data-v="member">+ สร้างบัญชีลูกค้า</button>`}`);
}
async function openClient(pid) { await person(pid, true); S.view = pid; ui.tab = 'today'; ui.date = todayStr(); ui.exDate = todayStr(); ui.wkSel = 0; render(); }
async function openClientDay(pid, ds) { await person(pid, true); S.view = pid; ui.tab = 'today'; ui.date = ds || todayStr(); ui.exDate = ds || todayStr(); ui.wkSel = 0; window.scrollTo(0, 0); render(); }
async function openClientEx(pid, ds) { await person(pid, true); S.view = pid; ui.tab = 'exercise'; ui.date = todayStr(); ui.exDate = ds || todayStr(); ui.wkSel = 0; render(); }

/* ---------- เทรนเนอร์: ตารางงาน ---------- */
async function trainerSessions() { return (await list(fb.query(C('sessions'), fb.where('trainerPid', '==', S.me.pid)))); }
async function renderSchedule() {
  const ws = weekStart(ui.schedDate); const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const all = (await trainerSessions()).filter(s => s.status !== 'cancelled');
  const day = all.filter(s => s.date === ui.schedDate).sort((a, b) => a.time.localeCompare(b.time));
  const now = todayStr() + nowHM();
  const nextId = day.filter(s => s.status === 'planned' && (s.date + s.time) >= now)[0]?.id;
  const logged = day.filter(s => s.status === 'logged').length;
  setMain(`${weekHead('ตารางงานของฉัน', ui.schedDate, 'schedWeek', 'schedDay')}
    <nav class="week" aria-label="เลือกวัน">${days.map(d => { const c = all.filter(s => s.date === d).length; return `<button class="day" data-act="schedDay" data-v="${d}" aria-pressed="${d === ui.schedDate}" aria-label="${thDate(d, true)}"><small>${TH_D[dowOf(d)]}${dayMon(d)}</small><b>${+d.slice(8)}</b><em>${c ? c + ' นัด' : ''}</em></button>`; }).join('')}</nav>
    <section class="grid3"><div class="stat dark"><b>${day.length}</b><span>นัด${ui.schedDate === todayStr() ? 'วันนี้' : 'วันนั้น'}</span></div><div class="stat"><b>${logged}</b><span>บันทึกแล้ว</span></div><div class="stat"><b class="alert">${day.length - logged}</b><span>ยังไม่บันทึก</span></div></section>
    ${day.length ? day.map(s => { const nx = s.id === nextId; const done = s.status === 'logged';
      return `<div class="card ${nx ? 'dark' : ''}" style="flex-direction:row;align-items:center;gap:12px"><div style="width:58px"><b style="font-size:18px">${esc(s.time)}</b><br><span class="xs" style="font-weight:700;color:${nx ? '#1E2235' : done ? '#0F6B45' : '#4A5068'}">${nx ? 'ถัดไป' : done ? 'เสร็จแล้ว' : 'รอเทรน'}</span></div>
        <div style="flex:1;min-width:0"><b>${esc(s.memberName)}</b><div class="small ${nx ? 'muted' : 'muted'}">${esc(s.type)} · ${done ? 'บันทึกแล้ว' : 'รอเทรน'}${s.repeat ? ' · ทุกสัปดาห์' : ''}</div></div>
        <div style="display:flex;flex-direction:column;gap:6px">${done ? `<button class="btn sm ghost" data-act="logSession" data-id="${s.id}">แก้ผล</button>` : `<button class="btn sm ${nx ? 'gold' : 'pri'}" data-act="logSession" data-id="${s.id}">บันทึกผล</button><button class="btn sm ghost" data-act="cancelSession" data-id="${s.id}">ยกเลิกนัด</button>`}</div></div>`; }).join('') : '<p class="small muted">ไม่มีนัดในวันนี้</p>'}
    <button class="btn gold block" data-act="newSession">+ เพิ่มนัดเทรน</button>`);
}
async function openNewSession() {
  const ms = (await myMembers()).filter(m => m.active);
  if (!ms.length) return toast('สร้างบัญชีลูกค้าก่อน แล้วค่อยเพิ่มนัด');
  openSheet('เพิ่มนัดเทรน', `<label class="f">ลูกค้า<select class="in" id="nsMember">${ms.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label>
    <div class="grid2"><label class="f">วันที่<input class="in" type="date" id="nsDate" value="${ui.schedDate}"></label><label class="f">เวลา<input class="in" type="time" id="nsTime" value="18:00"></label></div>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">ประเภท <span class="muted" style="font-weight:400">(ติ๊กได้หลายอย่างในวันเดียว)</span></div><div class="chips" id="nsTypes">${SESSION_TYPES.map(t => typeChip(t, t === 'Full body', 'nsType')).join('')}</div></div>
    <label class="row small" style="min-height:44px"><input type="checkbox" id="nsRepeat" style="width:22px;height:22px;accent-color:#14202E"> ทำซ้ำทุกสัปดาห์ วันและเวลาเดิม (8 สัปดาห์)</label>
    <button class="btn pri block" data-act="saveSession">บันทึกนัด</button><p class="xs muted" style="margin:0">ลูกค้าจะเห็นนัดนี้ในแท็บออกกำลังกายและแท็บโค้ช</p>`, { kind: 'session', ms, types: ['Full body'] });
}
async function saveSession() {
  const mid = $('#nsMember').value; const m = sheet.ms.find(x => x.id === mid); const date = $('#nsDate').value; const time = $('#nsTime').value || '18:00'; const types = [...sheet.types]; const type = typeText(types); const rep = $('#nsRepeat').checked;
  if (!date) return toast('เลือกวันที่');
  const b = fb.writeBatch(db); const grp = rep ? 'g' + Date.now().toString(36) : null;
  for (let i = 0; i < (rep ? 8 : 1); i++) b.set(fb.doc(C('sessions')), { trainerPid: S.me.pid, trainerName: S.me.name, memberPid: mid, memberName: m.name, date: addDays(date, 7 * i), time, type, types: types.length ? types : ['Full body'], status: 'planned', repeat: rep, group: grp, moves: [], createdAt: fb.serverTimestamp() });
  await b.commit(); ui.schedDate = date; closeSheet(); toast(rep ? 'เพิ่มนัด 8 สัปดาห์แล้ว' : 'เพิ่มนัดแล้ว'); render();
}

/* ---------- เทรนเนอร์: บันทึกการเทรน ---------- */
async function renderLog() {
  if (!ui.log) {
    const ds = todayStr(); const all = await trainerSessions();
    const pending = all.filter(s => s.status === 'planned' && s.date <= ds).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 12);
    const ms = (await myMembers()).filter(m => m.active);
    return setMain(`<h1>บันทึกการเทรน</h1><p class="small muted" style="margin:0">เลือกนัดที่เทรนแล้ว หรือบันทึกนอกตาราง ลูกค้าเห็นผลในแอปทันที</p>
      <section style="display:flex;flex-direction:column;gap:8px"><h2>นัดที่ยังไม่บันทึกผล</h2>${pending.length ? `<div class="list">${pending.map(s => `<div class="li"><div class="grow"><b>${esc(s.memberName)}</b><div class="small muted">${thDate(s.date)} · ${esc(s.time)} · ${esc(s.type)}</div></div><button class="btn sm gold" data-act="logSession" data-id="${s.id}">บันทึกผล</button></div>`).join('')}</div>` : '<p class="small muted" style="margin:0">ไม่มีนัดค้าง</p>'}</section>
      ${ms.length ? `<section class="card"><b>บันทึกนอกตาราง</b><label class="f">ลูกค้า<select class="in" id="lgMember">${ms.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label><div class="grid2"><label class="f">วันที่<input class="in" type="date" id="lgDate" value="${ds}"></label><label class="f">เวลา<input class="in" type="time" id="lgTime" value="${nowHM()}"></label></div><button class="btn pri" data-act="logAdhoc">เริ่มบันทึก</button></section>` : ''}`);
  }
  const L = ui.log; let vol = 0, sets = 0;
  L.moves.forEach(m => m.sets.forEach(x => { vol += (+x.r || 0) * setKg(m.u, x.w); sets++; }));
  setMain(`<div class="between"><h1>บันทึกการเทรน</h1><button class="btn sm ghost" data-act="logCancel">ยกเลิก</button></div>
    <section class="card"><b>${esc(L.memberName)}</b><span class="small muted">${thDate(L.date, true)} · ${esc(L.time)}</span></section>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">ประเภทวันนี้ <span class="muted" style="font-weight:400">(ติ๊กได้หลายอย่าง เช่น Push + Pull + Legs)</span></div><div class="chips">${SESSION_TYPES.map(t => typeChip(t, L.types.includes(t), 'logType')).join('')}</div></div>
    <div class="between"><h2>ท่าที่เล่น</h2><span class="small muted">${L.moves.length} ท่า · ${sets} เซ็ต · ${n0(vol)} kg</span></div>
    ${L.moves.map((m, mi) => { const top = Math.max(0, ...m.sets.map(x => setKg(m.u, x.w))); const v = m.sets.reduce((a, x) => a + (+x.r || 0) * setKg(m.u, x.w), 0); const ou = m.u === 'lb' ? 'kg' : 'lb';
      return `<section class="card"><div class="between" style="align-items:center"><div><b>${mi + 1}. ${esc(m.name)}</b><div class="xs muted">${moveGroupOf(m.name) ? `<span class="tag" style="padding:1px 8px;margin-right:4px">${esc(moveGroupOf(m.name))}</span>` : ''}${m.sets.length} เซ็ต · หนักสุด ${wText(top, m.u)} · Volume ${n0(v)} kg</div></div><button class="iconbtn" data-act="logRmMove" data-i="${mi}" aria-label="ลบท่า ${esc(m.name)}">${svg('trash', 18)}</button></div>
        <div class="row" style="gap:6px;align-items:center"><span class="xs muted">หน่วยน้ำหนัก</span>${['kg', 'lb'].map(u => `<button class="chip" style="min-height:32px;padding:0 14px" data-act="logUnit" data-i="${mi}" data-v="${u}" aria-pressed="${(m.u || 'kg') === u}">${u === 'kg' ? 'kg กิโลกรัม' : 'lb ปอนด์'}</button>`).join('')}</div>
        <div class="sets xs muted"><span>เซ็ต</span><span>ครั้ง</span><span>น้ำหนัก (${m.u === 'lb' ? 'lb' : 'kg'})</span><span></span></div>
        ${m.sets.map((x, si) => { return `<div class="sets" style="align-items:start"><b class="small" style="line-height:44px">เซ็ต ${si + 1}</b><input inputmode="numeric" data-set="r" data-mi="${mi}" data-si="${si}" value="${esc(x.r)}" aria-label="${esc(m.name)} เซ็ต ${si + 1} ครั้ง"><div style="display:flex;flex-direction:column;gap:2px"><input type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="30" placeholder="เช่น 10/12" data-set="w" data-mi="${mi}" data-si="${si}" value="${esc(x.w)}" aria-label="${esc(m.name)} เซ็ต ${si + 1} น้ำหนัก (${m.u === 'lb' ? 'ปอนด์' : 'กิโลกรัม'}) พิมพ์ / หรือ . ได้"><span class="xs muted" data-conv="${mi}-${si}" style="padding-left:4px">${convTxt(m.u, x.w)}</span></div><button class="iconbtn" style="width:36px" data-act="logRmSet" data-mi="${mi}" data-si="${si}" aria-label="ลบเซ็ต ${si + 1}">×</button></div>`; }).join('')}
        <button class="btn sm ghost" style="border-style:dashed" data-act="logAddSet" data-i="${mi}">+ เพิ่มเซ็ต (ก๊อปค่าเซ็ตล่าสุด)</button></section>`; }).join('')}
    ${L.picking ? `<section class="card gold-edge"><div class="between"><b>เลือกท่า</b><span class="xs muted">แตะได้หลายท่า แล้วกดเพิ่มทีเดียว</span></div>
      <input class="in" id="logCustom" placeholder="ค้นหา หรือพิมพ์ชื่อท่าใหม่" value="${esc(L.q || '')}" autocomplete="off" autocapitalize="words" enterkeyhint="done">
      <div id="movePick" style="display:flex;flex-direction:column;gap:8px">${movePickHtml()}</div></section>` : ''}
    <button class="btn" data-act="logPicking">${L.picking ? 'ปิดรายการท่า' : '+ เพิ่มท่า (เลือกได้หลายท่า)'}</button>
    <div class="grid2"><label class="f">ระยะเวลา (นาที)<input class="in" id="lgMin" inputmode="numeric" value="${esc(L.min)}"></label><label class="f">เผาผลาญ kcal<input class="in" id="lgKcal" inputmode="numeric" value="${esc(L.kcal)}" placeholder="${n0(L.est)}"></label></div>
    <div><div class="small" style="font-weight:600;margin-bottom:8px">รูป / คลิปวิดีโอท่า <span class="muted" style="font-weight:400">(ไม่บังคับ · คลิปละไม่เกิน ${VID.maxSec} วินาที)</span></div><div class="thumbs" id="logThumbs">${thumbsHtml(L.ph, true)}<label class="addthumb">${svg('cam', 22)}แนบรูป<input type="file" accept="image/*" multiple hidden data-act="pickLogPhoto"></label><label class="addthumb">${svg('video', 22)}แนบคลิป<input type="file" accept="video/*" hidden data-act="pickLogVideo"></label></div></div>
    <label class="f">โน้ตถึงลูกค้า<textarea class="in" id="lgNote">${esc(L.note)}</textarea></label>
    <button class="btn gold block" data-act="logSave">บันทึกผลการเทรน</button>
    <p class="xs muted center" style="margin:0">ลูกค้าเห็นในแอปทันที ส่วน LINE จะส่งหลังบันทึก ${S.config.workoutDelayMin || 60} นาที (เมื่อเปิดใช้ LINE แล้ว)</p>`);
  fillThumbs();
}
function logForm() { const L = ui.log; if (!L) return; L.min = $('#lgMin')?.value ?? L.min; L.kcal = $('#lgKcal')?.value ?? L.kcal; L.note = $('#lgNote')?.value ?? L.note; }
async function startLog(s) {
  loadMoveLib().catch(() => {});
  const m = await person(s.memberPid); const rows = await bodyRows(s.memberPid).catch(() => []);
  const w = latestWeight(rows) || 65;
  ui.log = { sid: s.id || null, memberPid: s.memberPid, memberName: s.memberName || m?.name || '', date: s.date, time: s.time, types: typeList(s).length ? typeList(s) : ['Full body'], moves: (s.moves || []).map(x => { const u = x.u === 'lb' ? 'lb' : 'kg'; return { name: x.name, u, sets: x.sets.map(y => ({ r: y.r, w: y.t ?? (u === 'lb' ? (y.lb ?? r1((+y.kg || 0) / LB)) : y.kg) })) }; }), min: s.min ?? 60, kcal: s.kcal ?? '', note: s.note || '', ph: [...(s.ph || [])], picking: false, sel: [], filt: 'day', weight: w, est: Math.round(5 * w) };
  ui.tab = 'log'; render();
}
/* ---------- คลังท่าของเทรนเนอร์: ชื่อท่าที่พิมพ์เองถูกจำไว้ เลือกใช้ซ้ำกับลูกค้าทุกคนได้ทันที ---------- */
// เก็บที่ people/{เทรนเนอร์}/days/_moves (อยู่ในข้อมูลของตัวเองตาม Rules เดิม) + รวมชื่อท่าจากผลเทรนที่เคยบันทึก
const moveKey = x => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
const moveClean = x => String(x || '').trim().replace(/\s+/g, ' ').slice(0, 60);
const moveLibRef = () => D('people', S.me.pid || '_owner', 'days', '_moves');
async function loadMoveLib() {
  if (S.moveLib) return S.moveLib;
  let doc = null, hist = [];
  try { doc = await get(moveLibRef()); } catch (e) { console.warn('moveLib', e); }
  try { if (S.me.pid) hist = await trainerSessions(); } catch (e) { console.warn('moveHist', e); }
  const std = new Set(MOVES.map(moveKey)), hidden = new Set((doc?.hidden || []).map(moveKey));
  const all = [...(doc?.names || [])];
  hist.filter(x => x.status === 'logged').sort((a, b) => ((b.date || '') + (b.time || '')).localeCompare((a.date || '') + (a.time || ''))).forEach(x => (x.moves || []).forEach(m => all.push(m.name)));
  const seen = new Set(), names = [];
  all.forEach(n => { const k = moveKey(n); if (!k || seen.has(k) || std.has(k) || hidden.has(k)) return; seen.add(k); names.push(moveClean(n)); });
  return (S.moveLib = { names, hidden: [...hidden], groups: { ...(doc?.groups || {}) } });
}
async function saveMoveLib() {
  const names = S.moveLib.names.slice(0, 300), keep = new Set(names.map(moveKey));
  const groups = Object.fromEntries(Object.entries(S.moveLib.groups || {}).filter(([k, g]) => keep.has(k) && MOVE_GROUPS[g]));
  try { await fb.setDoc(moveLibRef(), { names, hidden: S.moveLib.hidden.slice(-300), groups, at: Date.now() }); }
  catch (e) { console.error(e); toast('จำชื่อท่าไม่สำเร็จ ลองใหม่อีกครั้ง'); }
}
// คืนชื่อที่ใช้จริง (สะกดตามคลังถ้าตรงกัน) และย้ายท่าที่พิมพ์เองขึ้นบนสุดของ "ท่าที่จำไว้"
function rememberMove(raw, save = true, group = '') {
  const name = moveClean(raw), k = moveKey(name); if (!k) return '';
  const std = MOVES.find(m => moveKey(m) === k); if (std) return std;
  const lib = S.moveLib || (S.moveLib = { names: [], hidden: [], groups: {} });
  lib.groups = lib.groups || {};
  const cur = lib.names.find(n => moveKey(n) === k) || name;
  lib.names = [cur, ...lib.names.filter(n => moveKey(n) !== k)];
  lib.hidden = lib.hidden.filter(h => h !== k);
  if (group && MOVE_GROUPS[group] && !lib.groups[k]) lib.groups[k] = group;
  if (save) saveMoveLib(); return cur;
}
// หมวดของท่า: ท่ามาตรฐานตามคลัง · ท่าที่พิมพ์เองตามหมวดที่เปิดอยู่ตอนเพิ่ม
const moveGroupOf = n => MOVE_GROUP[n] || S.moveLib?.groups?.[moveKey(n)] || '';
// หมวดที่ใช้กรองรายการท่า: 'day' = ตามประเภทที่ติ๊กวันนี้ (Full body/คาร์ดิโอ = ทุกหมวด)
function pickGroups() {
  const L = ui.log, f = L.filt || 'day';
  if (f === 'all') return MOVE_GROUP_KEYS;
  if (f !== 'day') return [f];
  const g = L.types.filter(t => MOVE_GROUPS[t]);
  return !g.length || L.types.includes('Full body') ? MOVE_GROUP_KEYS : g;
}
function movePickHtml() {
  const L = ui.log, q = moveKey(L.q), lib = S.moveLib?.names || [], sel = L.sel || (L.sel = []);
  const grp = pickGroups(), f = L.filt || 'day';
  const has = n => !q || moveKey(n).includes(q);
  const inLog = new Set(L.moves.map(m => moveKey(m.name))), isSel = n => sel.some(x => moveKey(x) === moveKey(n));
  // ค้นหาด้วยคำ = ค้นทุกหมวด · ไม่ได้ค้น = แสดงตามหมวดที่เลือก
  const inGrp = n => q || !moveGroupOf(n) || grp.includes(moveGroupOf(n));
  const mine = lib.filter(n => has(n) && inGrp(n));
  const pick = n => { const done = inLog.has(moveKey(n)), on = isSel(n);
    return done ? `<button class="chip" disabled style="opacity:.45;cursor:default" title="อยู่ในรายการแล้ว">✓ ${esc(n)}</button>` : `<button class="chip" data-act="logPick" data-v="${esc(n)}" aria-pressed="${on}">${on ? '✓ ' : ''}${esc(n)}</button>`; };
  const groupsShown = (q ? MOVE_GROUP_KEYS : grp).map(g => [g, MOVE_GROUPS[g].filter(has)]).filter(([, a]) => a.length);
  const exact = q && [...lib, ...MOVES].some(n => moveKey(n) === q);
  const any = mine.length || groupsShown.length;
  const add = q && !exact ? `<button class="btn ${any ? '' : 'pri'} block" data-act="logCustom">+ เพิ่มท่าใหม่ “${esc(moveClean(L.q))}” และจำไว้ใช้ครั้งหน้า</button>` : '';
  const dayLbl = L.types.filter(t => MOVE_GROUPS[t]).length && !L.types.includes('Full body') ? 'ตามประเภทวันนี้' : 'ตามประเภทวันนี้ (ทุกหมวด)';
  const filt = `<div class="chips" style="gap:4px">${[['day', dayLbl], ['all', 'ทุกหมวด'], ...MOVE_GROUP_KEYS.map(g => [g, g])].map(([v, t]) => `<button type="button" class="chip" style="min-height:32px;padding:0 12px;font-size:13px" data-act="logFilt" data-v="${v}" aria-pressed="${f === v}">${esc(t)}</button>`).join('')}</div>`;
  const bar = sel.length ? `<div class="card dark" style="position:sticky;bottom:calc(84px + env(safe-area-inset-bottom));z-index:5;gap:8px;padding:12px">
      <div class="small" style="color:#fff">เลือกแล้ว ${sel.length} ท่า: <span style="opacity:.8">${sel.map(esc).join(' · ')}</span></div>
      <div class="row" style="gap:8px"><button class="btn gold" style="flex:1" data-act="logAddSel">เพิ่ม ${sel.length} ท่าเข้ารายการ</button><button class="btn sm ghost" data-act="logSelClear">ล้าง</button></div></div>` : '';
  return `${filt}${any ? '' : add}
    ${lib.length ? `<div class="between" style="margin-top:4px"><b class="small">ท่าที่จำไว้ของฉัน</b><span class="xs muted">${lib.length} ท่า · กด × เพื่อลืมชื่อที่พิมพ์ผิด</span></div>
      <div class="chips">${mine.map(n => { const on = isSel(n), done = inLog.has(moveKey(n)); return `<span class="chip" ${on ? 'aria-pressed="true"' : ''} style="display:inline-flex;align-items:center;gap:2px;padding:0 4px 0 14px${done ? ';opacity:.45' : ''}"><button ${done ? 'disabled' : `data-act="logPick" data-v="${esc(n)}"`} style="all:unset;cursor:pointer;line-height:40px">${on || done ? '✓ ' : ''}${esc(n)}${moveGroupOf(n) ? ` <span class="xs" style="opacity:.6">${esc(moveGroupOf(n))}</span>` : ''}</button><button data-act="moveForget" data-v="${esc(n)}" aria-label="ลืมท่า ${esc(n)}" style="all:unset;cursor:pointer;width:28px;text-align:center;font-size:18px;color:${on ? '#C9D3DF' : '#8A94A3'}">×</button></span>`; }).join('') || '<span class="xs muted">ไม่มีท่าในหมวดนี้ หรือไม่ตรงคำค้น</span>'}</div>` : ''}
    ${groupsShown.map(([g, a]) => `<b class="small" style="margin-top:4px">${esc(g)}${TYPE_TH[g] ? ` <span class="muted" style="font-weight:400">${TYPE_TH[g]}</span>` : ''}</b><div class="chips">${a.map(pick).join('')}</div>`).join('') || (q ? '' : '<span class="xs muted">ไม่มีท่าในหมวดนี้</span>')}
    ${any ? add : ''}${bar}`;
}
function refreshMovePick() { const b = $('#movePick'); if (b) b.innerHTML = movePickHtml(); }
// แตะท่า = ติ๊ก/เอาติ๊กออก (ยังไม่เพิ่ม) · พิมพ์ท่าใหม่ = จำชื่อ + ติ๊กให้ทันที
function toggleMove(raw) {
  const L = ui.log, k = moveKey(raw); if (!k) return; L.sel = L.sel || [];
  const i = L.sel.findIndex(x => moveKey(x) === k);
  if (i >= 0) L.sel.splice(i, 1); else L.sel.push(raw);
  refreshMovePick();
}
function addCustomMove(raw) {
  const L = ui.log, f = L.filt || 'day', g = MOVE_GROUPS[f] ? f : (pickGroups().length === 1 ? pickGroups()[0] : '');
  const name = rememberMove(raw, true, g); if (!name) return;
  L.sel = L.sel || []; if (!L.sel.some(x => moveKey(x) === moveKey(name)) && !L.moves.some(m => moveKey(m.name) === moveKey(name))) L.sel.push(name);
  L.q = ''; const inp = $('#logCustom'); if (inp) inp.value = ''; refreshMovePick(); toast(`จำท่า “${name}” แล้ว · ติ๊กไว้ให้แล้ว`);
}
function addSelectedMoves() {
  logForm(); const L = ui.log; const sel = L.sel || []; if (!sel.length) return toast('แตะเลือกท่าก่อน');
  let custom = false;
  sel.forEach(raw => { const name = rememberMove(raw, false); if (!name) return; if (!MOVE_GROUP[name]) custom = true;
    if (!L.moves.some(m => moveKey(m.name) === moveKey(name))) L.moves.push({ name, u: L.unit || 'kg', sets: [{ r: 10, w: 0 }] });
    // ติ๊กประเภทวันนี้ให้ตามหมวดของท่า (ถ้าเลือก Full body ไว้ ไม่แตะ)
    const g = moveGroupOf(name); if (g && !L.types.includes('Full body') && !L.types.includes(g)) L.types.push(g); });
  if (custom) saveMoveLib();
  const n = sel.length; L.sel = []; L.picking = false; L.q = ''; render(); toast(`เพิ่ม ${n} ท่าแล้ว`);
}

async function saveLog() {
  logForm(); const L = ui.log; const min = num(L.min) || 0; const kcal = num(L.kcal) ?? Math.round(5 * L.weight * (min / 60));
  const moves = L.moves.map(m => { const u = m.u === 'lb' ? 'lb' : 'kg'; return { name: m.name, u, sets: m.sets.map(x => { const w = wMax(x.w) || 0; const t = String(x.w ?? '').trim(); const o = u === 'lb' ? { r: num(x.r) || 0, kg: r2(w * LB), lb: w } : { r: num(x.r) || 0, kg: w, lb: r1(w / LB) }; if (t && !wPlain(t)) o.t = t.slice(0, 30); return o; }) }; }).filter(m => m.sets.length);
  const ref = L.sid ? D('sessions', L.sid) : fb.doc(C('sessions'));
  const prev = L.sid ? await get(ref) : null;
  // แก้ผลก่อนถึงเวลาส่ง: ใช้เวลาส่งเดิม (ระบบส่งฉบับล่าสุด) · ส่งไปแล้ว: ไม่ส่งซ้ำ
  const keepNotify = prev && prev.status === 'logged' && prev.notifyAfter;
  const data = { trainerPid: S.me.pid, trainerName: S.me.name, memberPid: L.memberPid, memberName: L.memberName, date: L.date, time: L.time, type: typeText(L.types), types: L.types.length ? L.types : ['Full body'], status: 'logged', moves, min, kcal: Math.round(kcal), note: L.note.trim(), ph: L.ph, loggedAt: fb.serverTimestamp(), notifyAfter: keepNotify ? prev.notifyAfter : Date.now() + (S.config.workoutDelayMin || 60) * 60000, notified: keepNotify ? !!prev.notified : false };
  const b = fb.writeBatch(db);
  b.set(ref, data, { merge: true });
  b.set(D('people', L.memberPid, 'activities', 's_' + ref.id), { date: L.date, type: 'coach', name: `เทรนกับ ${S.me.name} · ${typeText(L.types)}`, min, kcal: Math.round(kcal), source: 'coach', sid: ref.id, ph: L.ph, t: Date.now(), byUid: auth.currentUser.uid }, { merge: true }); // merge: เก็บที่ลูกค้าเล่า/แจ้งอาการไว้ตอนโค้ชแก้ผล
  const who = L.memberName; await b.commit(); ui.log = null; toast(`บันทึกผลของ ${who} แล้ว · LINE ส่งถึง ${who} คนเดียว`, 3500); ui.tab = 'schedule'; render();
}

/* ---------- เทรนเนอร์: สรุปวันนี้ ---------- */
// บรรทัดที่ลูกค้าเล่า/แจ้งอาการ ต่อกิจกรรม (ตรงกับ ocRptLines_ ใน Apps Script)
function rptLines(acts) {
  const out = [];
  for (const a of acts) {
    if (a.feelTxt || a.memo) out.push(`📝 ${a.name}: ${[a.feelTxt, String(a.memo || '').replace(/\s*\n\s*/g, ' / ').slice(0, 160)].filter(Boolean).join(' · ')}`);
    if (a.painTxt) out.push(`⚠️ เจ็บ (${a.name}): ${a.painTxt}${a.coachReply ? ' · โค้ชตอบแล้ว' : ''}`);
  }
  return out;
}
function digestText(ms, st, ds) {
  const lines = [`สรุปประจำวัน · ${thDate(ds)}`, `ลูกค้าของคุณ ${ms.length} คน`, ''];
  for (const m of ms) {
    const s = st[m.id]; const goal = s.goal;
    if (!s.tot.k) lines.push(`${m.name} — ยังไม่บันทึกอาหาร`);
    else {
      const diff = goal ? s.tot.k - goal : 0;
      lines.push(`${m.name} — ${n0(s.tot.k)}${goal ? ' / ' + n0(goal) : ''} kcal${diff > 0 ? ` (+${n0(diff)})` : ''}`);
      if (s.train && num(m.targets?.trainC) > 0) lines.push(`🏋️ วันเทรน: เป้ารวมคาร์บเพิ่ม ${n0(m.targets.trainC)} g`);
      lines.push(`P ${n0(s.tot.p)} · C ${n0(s.tot.c)} · F ${n0(s.tot.f)} g`);
      lines.push(MEALS.filter(x => s.tot.byMeal[x] != null || x !== 'ว่าง').map(x => `${x} ${s.tot.byMeal[x] != null ? n0(s.tot.byMeal[x]) : 'ยังไม่บันทึก'}`).join(' · '));
    }
    lines.push(s.acts.length ? `กิจกรรม: ${s.acts.map(a => `${a.name} ${n0(a.kcal)}`).join(' · ')} = เผาผลาญ ${n0(s.burn)} kcal` : 'กิจกรรม: ยังไม่มี');
    lines.push(...rptLines(s.acts));
    if (s.day?.memberNote) lines.push(`💬 ${String(s.day.memberNote).replace(/\s*\n\s*/g, ' / ').slice(0, 200)}`);
    lines.push('');
  }
  return lines.join('\n').trim();
}
async function renderSummary() {
  const ms = (await myMembers()).filter(m => m.active); const ds = ui.sumDate; const st = await clientStats(ms, ds);
  const txt = digestText(ms, st, ds); ui.digest = txt;
  setMain(`${dateNav(ds, 'sumNav')}
    <section class="card dark"><b class="xs gold">สรุปประจำวัน · ${thDate(ds)}</b><b style="font-size:16px">ลูกค้าของคุณ ${ms.length} คน</b><span class="xs muted">${lineOn() ? `ระบบส่งสรุปเข้า LINE ของคุณ${esc(digWhen())} แก้ข้อมูลก่อนเวลานั้นได้ (เชื่อม LINE ที่แท็บเพิ่มเติม)` : `หน้านี้คือข้อความที่จะส่งเข้า LINE ตอน ${esc(S.config.digestTime || '21:00')} เมื่อเปิดใช้ LINE แล้ว`}</span></section>
    <div class="list">${ms.map(m => { const s = st[m.id]; const goal = s.goal; const diff = goal ? s.tot.k - goal : 0;
      const pics = MEALS.flatMap(x => (s.day?.meals?.[x] || []).filter(it => it.ph?.length).map(it => ({ x, it })));
      return `<div class="li" style="flex-direction:column;align-items:stretch;gap:4px"><div class="between"><button type="button" class="linkbtn" data-act="openClientDay" data-id="${m.id}" data-d="${ds}" aria-label="เปิดข้อมูลวันนี้ของ ${esc(m.name)}"><b>${esc(m.name)}</b> <span class="xs goldt">ดูทั้งวัน ›</span></button><b class="small ${!s.tot.k ? 'muted' : diff > 0 ? 'alert' : ''}">${s.tot.k ? n0(s.tot.k) + (goal ? ' / ' + n0(goal) : '') + ' kcal' + (diff > 0 ? ' (+' + n0(diff) + ')' : '') : 'ยังไม่บันทึกอาหาร'}</b></div>
        ${s.tot.k ? `<span class="small">P ${n0(s.tot.p)} · C ${n0(s.tot.c)} · F ${n0(s.tot.f)} g</span><span class="small muted">${MEALS.filter(x => s.tot.byMeal[x] != null || x !== 'ว่าง').map(x => `${x} ${s.tot.byMeal[x] != null ? n0(s.tot.byMeal[x]) : 'ยังไม่บันทึก'}`).join(' · ')}</span>` : ''}
        ${pics.length ? `<div class="sumpics" aria-label="รูปอาหารของ ${esc(m.name)}">${pics.map(({ x, it }) => `<div class="sumpic">${fThumb(it.ph, it.n)}<span class="xs muted">${x}</span></div>`).join('')}</div>` : ''}
        <span class="small blue">${s.acts.length ? 'กิจกรรม: ' + s.acts.map(a => esc(a.name) + ' ' + n0(a.kcal)).join(' · ') + ' = เผาผลาญ ' + n0(s.burn) + ' kcal' : 'กิจกรรม: ยังไม่มี'}</span>${rptLines(s.acts).map(l => `<span class="small" style="${l.startsWith('⚠️') ? 'background:#FBE9DD;color:#7A2E0B;' : 'background:var(--soft);'}border-radius:10px;padding:6px 10px">${esc(l)}</span>`).join('')}${s.day?.memberNote ? `<span class="small" style="white-space:pre-wrap;background:var(--sand);border-radius:10px;padding:6px 10px">💬 ${esc(s.day.memberNote)}</span>` : ''}</div>`; }).join('')}</div>
    <button class="btn gold block" data-act="copyDigest">คัดลอกข้อความสรุป</button><p class="xs muted center" style="margin:0">${lineOn() ? 'ส่งให้คนอื่นเพิ่มได้ด้วยการคัดลอกไปวางใน LINE' : 'ระหว่างที่ยังไม่เปิด LINE อัตโนมัติ คัดลอกไปวางใน LINE เองได้'}</p>`);
  fillThumbs();
}

/* ---------- เจ้าของ ---------- */
async function renderOverview() {
  const [tr, ms] = await Promise.all([trainers(), myMembers()]);
  const act = ms.filter(m => m.active); const st = await clientStats(act, todayStr());
  const loggedToday = act.filter(m => st[m.id].tot.k > 0).length;
  setMain(`<h1>ภาพรวมระบบ</h1><section class="grid3"><div class="stat dark"><b>${tr.filter(t => t.active).length}</b><span>เทรนเนอร์</span></div><div class="stat"><b>${act.length}</b><span>ลูกค้า</span></div><div class="stat"><b>${loggedToday}/${act.length}</b><span>บันทึกวันนี้</span></div></section>
    <section style="display:flex;flex-direction:column;gap:8px"><h2>เทรนเนอร์</h2>${tr.length ? `<div class="list">${tr.map(t => `<div class="li"><div class="grow"><b>${esc(t.name)}</b><div class="xs muted">ลูกค้า ${ms.filter(m => m.trainerPid === t.id).length} คน · ${t.active ? 'ใช้งานอยู่' : 'พักงาน'}${t.canManageTrainers ? ' · หัวหน้าเทรนเนอร์' : ''}</div></div></div>`).join('')}</div>` : '<p class="small muted" style="margin:0">ยังไม่มีเทรนเนอร์ ไปที่แท็บ “เทรนเนอร์” เพื่อสร้างบัญชี PT-Palm</p>'}</section>`);
}
function trainerTags(t, count) {
  const tags = [];
  if (t.canManageTrainers) tags.push('<span class="tag gold">หัวหน้าเทรนเนอร์</span>');
  if (!t.active) tags.push('<span class="tag alert">พักงาน</span>');
  if (!t.active && count) tags.push(`<span class="tag grey">ลูกค้าค้าง ${count} คน</span>`);
  return tags.join(' ');
}
async function teamData() {
  const [tr, ms] = await Promise.all([trainers(), list(fb.query(C('people'), fb.where('role', '==', 'member')))]);
  ms.forEach(m => S.cache.set('p:' + m.id, m)); tr.forEach(t => S.cache.set('p:' + t.id, t));
  return { tr, ms, count: id => ms.filter(m => m.trainerPid === id).length };
}
// โค้ชตัวจริงของลูกค้า (ตาม trainerPid ไม่ใช่ชื่อที่จำไว้) — ถ้าไม่ตรงบอกให้เห็นชัด เพราะโค้ชจะมองไม่เห็นลูกค้าคนนั้น
function coachTag(m, tr) {
  const t = tr.find(x => x.id === m.trainerPid);
  if (!t) return `<span class="alert">⚠️ ไม่มีโค้ชที่ดูแล (โค้ชมองไม่เห็นข้อมูล) กด จัดการ → ย้ายโค้ช</span>`;
  if (!t.active) return `โค้ช ${esc(t.name)} <span class="alert">⚠️ โค้ชคนนี้ถูกพักงาน</span>`;
  return `โค้ช ${esc(t.name)} (@${esc(t.username)})${m.trainerName && m.trainerName !== t.name ? ` <span class="alert">⚠️ ชื่อเดิม ${esc(m.trainerName)}</span>` : ''}`;
}
function teamListHtml(tr, count) {
  return tr.length ? `<div class="list">${tr.map(t => `<div class="li"><div class="grow"><b>${esc(t.name)}</b>${t.id === S.me.pid ? ' <span class="xs muted">(คุณ)</span>' : ''}<div class="xs muted">@${esc(t.username)} · ลูกค้า ${count(t.id)} คน</div><div class="row" style="gap:4px;margin-top:2px">${trainerTags(t, count(t.id))}</div></div>${(canManageTrainer(t) || S.me.role === 'owner') ? `<button class="btn sm ghost" data-act="manage" data-id="${t.id}">จัดการ</button>` : ''}</div>`).join('')}</div>` : '<p class="small muted" style="margin:0">ยังไม่มีเทรนเนอร์</p>';
}
const TEAM_RULE = '<div class="pill-note"><b>พักงาน (Hold)</b> = เทรนเนอร์เข้าแอปไม่ได้ แต่ลูกค้ายังใช้งานได้ตามปกติ · จะ <b>ลบ</b> เทรนเนอร์ได้ต่อเมื่อพักงานแล้ว และย้ายลูกค้าออกจนหมด</div>';
async function renderTeam() {
  const { tr, count } = await teamData();
  setMain(`<div class="between"><h1>ทีมเทรนเนอร์</h1><button class="btn sm gold" data-act="newAccount" data-v="trainer">+ สร้างบัญชีเทรนเนอร์</button></div>
    <p class="small muted" style="margin:0">คุณเป็นหัวหน้าเทรนเนอร์: สร้างบัญชีเทรนเนอร์ พักงาน/เปิดใช้งาน ตั้งรหัสใหม่ ย้ายลูกค้าระหว่างเทรนเนอร์ และลบเทรนเนอร์ที่ไม่มีลูกค้าแล้ว</p>
    ${TEAM_RULE}${teamListHtml(tr, count)}`);
}
async function renderTrainers() {
  const { tr, ms, count } = await teamData();
  setMain(`<div class="between"><h1>เทรนเนอร์</h1><button class="btn sm gold" data-act="newAccount" data-v="trainer">+ สร้างบัญชีเทรนเนอร์</button></div>
    <p class="small muted" style="margin:0">เทรนเนอร์ดูแลลูกค้าของตัวเอง (สร้างบัญชีลูกค้า ตั้งเป้า จัดตาราง บันทึกผลเทรน) · กด “จัดการ” เพื่อให้สิทธิ์ <b>หัวหน้าเทรนเนอร์</b> ได้ 1 คน</p>
    ${TEAM_RULE}${teamListHtml(tr, count)}
    <section style="display:flex;flex-direction:column;gap:8px"><div class="between"><h2>ลูกค้าทั้งหมด (${ms.length})</h2><button class="btn sm" data-act="newAccount" data-v="member">+ ลูกค้า</button></div>
    ${ms.length ? `<div class="list">${ms.sort((a, b) => String(a.name).localeCompare(String(b.name), 'th')).map(m => `<div class="li"><div class="grow"><b>${esc(m.name)}</b><div class="xs muted">@${esc(m.username)} · ${coachTag(m, tr)} ${m.active ? '' : '· <span class="alert">ปิดบัญชี</span>'}</div></div><button class="btn sm ghost" data-act="manage" data-id="${m.id}">จัดการ</button></div>`).join('')}</div>` : ''}</section>`);
}
/* ---------- เจ้าของ: ตรวจ/ซ่อมสิทธิ์ที่โค้ชเห็นข้อมูลลูกค้า ---------- */
// โค้ชเปิดรูปได้เมื่อ photos.pid = ลูกค้าที่ตัวเองดูแล · ถ้ารูปถูกเก็บด้วย pid อื่น (เช่น ย้ายมาจากบัญชีเก่า) โค้ชจะเห็น 🔒
async function poolRun(items, n, fn) { const q = [...items]; await Promise.all([...Array(Math.min(n, q.length))].map(async () => { while (q.length) await fn(q.shift()); })); }
async function accScan() {
  const { tr, ms } = await teamData(); const from = addDays(todayStr(), -90); const out = [];
  for (const m of ms.filter(x => x.active)) {
    const coach = tr.find(t => t.id === m.trainerPid); const r = { m, coach, issues: [], refs: [], wrong: [], missing: 0, ok: 0 };
    if (!coach) r.issues.push('ไม่มีโค้ชที่ดูแล'); else if (!coach.active) r.issues.push('โค้ชถูกพักงาน');
    if (coach && !coach.authUid) r.issues.push(`${coach.name} ยังไม่มีบัญชีล็อกอิน`);
    else if (coach) { const a = await get(D('accounts', coach.authUid)).catch(() => null); if (!a) r.issues.push(`บัญชีล็อกอินของ ${coach.name} หาย (ตั้งรหัสผ่านใหม่ให้โค้ช)`); else if (a.pid !== coach.id || a.role !== 'trainer') r.issues.push(`บัญชีล็อกอินของ ${coach.name} ชี้ไปคนอื่น (ตั้งรหัสผ่านใหม่ให้โค้ช)`); }
    const [days, acts, body] = await Promise.all([list(fb.query(C('people', m.id, 'days'), fb.where(fb.documentId(), '>=', from))).catch(() => list(C('people', m.id, 'days'))), list(C('people', m.id, 'activities')), list(C('people', m.id, 'body'))]);
    days.filter(d => d.id >= from).forEach(d => Object.entries(d.meals || {}).forEach(([meal, its]) => (its || []).forEach(it => (it.ph || []).forEach(id => r.refs.push({ col: 'days', doc: d.id, id })))));
    acts.filter(a => (a.date || '') >= from).forEach(a => (a.ph || []).forEach(id => r.refs.push({ col: 'activities', doc: a.id, id })));
    body.filter(b => (b.date || '') >= from).forEach(b => (b.ph || []).forEach(id => r.refs.push({ col: 'body', doc: b.id, id })));
    const ids = [...new Set(r.refs.map(x => x.id))]; const seen = {};
    await poolRun(ids, 6, async id => { const ph = await get(D('photos', id)).catch(() => null); seen[id] = ph; });
    ids.forEach(id => { const ph = seen[id]; if (!ph) r.missing++; else if (ph.pid === m.id) r.ok++; else r.wrong.push({ id, ph }); });
    out.push(r);
  }
  return out;
}
function accReport(rs) {
  return rs.map(r => { const bad = r.issues.length || r.wrong.length;
    return `<div class="li" style="flex-direction:column;align-items:stretch;gap:4px"><div class="between"><b>${esc(r.m.name)} <span class="xs muted">@${esc(r.m.username)}</span></b><span class="tag ${bad ? 'alert' : 'blue'}">${bad ? '⚠️ มีปัญหา' : '✅ โค้ชเห็นครบ'}</span></div>
      <span class="xs muted">โค้ช ${esc(r.coach?.name || '—')} · รูป ${r.ok + r.wrong.length + r.missing} รูป: เปิดได้ ${r.ok}${r.wrong.length ? ` · <b class="alert">ผูกผิดคน ${r.wrong.length}</b>` : ''}${r.missing ? ` · ถูกลบแล้ว ${r.missing}` : ''}</span>
      ${r.issues.map(x => `<span class="small alert">• ${esc(x)}</span>`).join('')}</div>`; }).join('');
}
async function accFix(rs) {
  let n = 0, skip = 0;
  for (const r of rs) {
    if (!r.wrong.length) continue; const map = {};
    for (const { id, ph } of r.wrong) {
      if (ph.kind === 'video' || ph.kind === 'vpart') { skip++; continue; }
      const ref = await fb.addDoc(C('photos'), { pid: r.m.id, data: ph.data, byUid: auth.currentUser.uid, at: fb.serverTimestamp(), fixedFrom: id });
      map[id] = ref.id; S.photoCache.set(ref.id, ph.data); n++;
    }
    const sw = arr => (arr || []).map(x => map[x] || x);
    const docs = [...new Set(r.refs.filter(x => map[x.id]).map(x => x.col + '/' + x.doc))];
    for (const k of docs) {
      const [col, id] = k.split('/'); const ref = D('people', r.m.id, col, id); const d = await get(ref); if (!d) continue;
      if (col === 'days') { const meals = {}; Object.entries(d.meals || {}).forEach(([m, its]) => meals[m] = (its || []).map(it => it.ph ? { ...it, ph: sw(it.ph) } : it)); await fb.updateDoc(ref, { meals }); }
      else await fb.updateDoc(ref, { ph: sw(d.ph) });
    }
  }
  return { n, skip };
}
async function renderSystem() {
  if (S.config.lineUrl && !line.info) lineInfo().then(() => { if (ui.tab === 'system') render(); });
  const c = S.config; const [ms, trs] = await Promise.all([myMembers(), trainers()]); trs.forEach(t => S.cache.set('p:' + t.id, t)); const consent = ms.filter(m => m.consentAt).length;
  setMain(`<h1>ระบบ</h1><p class="small muted" style="margin:0">เฉพาะเจ้าของระบบเท่านั้นที่เห็นหน้านี้</p>
    <section class="card"><b>🔍 ตรวจว่าโค้ชเห็นข้อมูลลูกค้าครบไหม</b><span class="small muted">เช็กบัญชีล็อกอินของโค้ช และรูปอาหาร/กิจกรรม/ร่างกาย 90 วันล่าสุดของลูกค้าทุกคน ว่าโค้ชที่ดูแลเปิดได้จริง ถ้าเจอรูปที่ผูกผิดคน กดซ่อมได้ (ไม่ลบข้อมูลเดิม)</span><button class="btn gold" data-act="accCheck">เริ่มตรวจ</button></section>
    <section class="card"><label class="f">ชื่อแอป<input class="in" id="cfName" value="${esc(c.name || 'The Olympic Club by PT-Palm')}"></label>
      <label class="row small" style="min-height:44px"><input type="checkbox" id="cfAi" ${c.aiOn !== false ? 'checked' : ''} style="width:22px;height:22px;accent-color:#14202E"> เปิดให้ AI อ่านรูป (ใบ InBody, หน้าจอนาฬิกา)</label>
      <label class="f">รุ่น AI<input class="in" id="cfModel" value="${esc(c.aiModel || 'gemini-3.5-flash')}"></label>
      <div class="grid2"><label class="f">เวลาส่งสรุปรายวัน<input class="in" type="time" id="cfTime" value="${esc(c.digestTime || '21:00')}"><span class="xs muted">ก่อน 12:00 (เช่น 05:45) = ส่งสรุปของเมื่อวาน</span></label><label class="f">หน่วงส่งผลเทรน (นาที)<input class="in" id="cfDelay" inputmode="numeric" value="${esc(c.workoutDelayMin || 60)}"></label></div>
      <button class="btn pri" data-act="saveConfig">บันทึกการตั้งค่า</button></section>
    ${lineAdminHtml(c)}
    ${whoGetsHtml(ms, trs)}
    ${lineCardHtml()}
    <section class="card"><div class="between"><span class="small muted">ความยินยอม PDPA</span><b>${consent} / ${ms.length} คน</b></div></section>`);
}

function digestLogHtml(g) {
  if (!g || !g.date) return '';
  const sent = Object.values(g.sent || {}), skip = Object.values(g.skip || {});
  return `<div class="xs muted" style="margin-top:4px">สรุปรายวัน ${esc(thDate(g.date))}${g.at ? ' · ' + esc(new Date(g.at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })) + ' น.' : ''}${sent.length ? ` · ✅ ส่งถึง ${sent.map(esc).join(', ')}` : ''}${skip.length ? ` · <span class="alert">⚠️ ${skip.map(esc).join(' · ')}</span>` : ''}</div>`;
}
function lineAdminHtml(c) {
  const i = line.info; const on = lineOn();
  const names = {}; S.cache.forEach((v, k) => { if (k.startsWith('p:') && v) names[k.slice(2)] = v.name; }); names.owner = 'เจ้าของระบบ';
  const links = i?.links ? Object.entries(i.links) : [];
  return `<section class="card"><div class="between"><b>แจ้งเตือน LINE</b><span class="tag ${on ? 'gold' : 'grey'}">${on ? 'เปิดอยู่' : c.lineUrl ? 'ปิดอยู่' : 'ยังไม่ตั้งค่า'}</span></div>
    <p class="small muted" style="margin:0">ส่งผ่าน LINE OA ด้วย Apps Script (ไม่ต้องใช้แพ็กเกจ Blaze): <b>สรุปรายวัน ${esc(digWhen())}</b> ถึงเทรนเนอร์แต่ละคน (เฉพาะลูกค้าของตัวเอง) และ <b>ผลเทรนถึงลูกค้า</b> หลังโค้ชบันทึก ${esc(c.workoutDelayMin || 60)} นาที ไม่บันทึกก็ไม่ส่ง · ทุกคนต้องกด “เชื่อม LINE” ที่แท็บเพิ่มเติมของตัวเอง 1 ครั้ง · เลือกว่าใครได้รับอะไรที่การ์ดถัดไป</p>
    <label class="f">ลิงก์ระบบ LINE (Apps Script Web App)<input class="in" id="lnUrl" value="${esc(c.lineUrl || '')}" placeholder="https://script.google.com/macros/s/…/exec" autocapitalize="none" spellcheck="false"></label>
    <label class="row small" style="min-height:44px"><input type="checkbox" id="lnOn" ${c.lineOn !== false ? 'checked' : ''} style="width:22px;height:22px;accent-color:#14202E"> เปิดการส่งอัตโนมัติ</label>
    <div class="row" style="flex-wrap:wrap"><button class="btn pri" data-act="saveLine">บันทึก</button>${c.lineUrl ? '<button class="btn" data-act="lineRefresh">ตรวจสถานะ</button><button class="btn" data-act="lineCallback">คัดลอก Callback URL</button>' : ''}</div>
    ${ui.lnCb ? `<div class="pill-note" style="word-break:break-all"><b>Callback URL</b> (วางใน LINE Developers → ช่อง LINE Login → แท็บ LINE Login → Callback URL)<br><span class="xs">${esc(ui.lnCb)}</span></div>` : ''}
    ${c.lineUrl ? (!i ? '<span class="small muted">กำลังตรวจ…</span>' : !i.ok ? `<div class="warn">${esc(i.error || 'เชื่อมต่อไม่ได้')}</div>` : `<div class="small">LINE OA ${i.hasToken ? '✅' : '❌'} · LINE Login ${i.hasLogin ? '✅' : '❌'} · ตัวตั้งเวลา ${i.ticking ? '✅ ทำงานทุก 10 นาที' : '❌ ยังไม่ได้ Run ocSetup'}${i.lastDigest ? ` · ส่งสรุปล่าสุด ${thDate(i.lastDigest)}` : ''}${digestLogHtml(i.digestLog)}</div>
      <b class="small">เชื่อม LINE แล้ว ${links.length} คน</b>${links.length ? `<div class="list">${links.map(([k, L]) => `<div class="li"><div class="grow"><b>${esc(names[k] || L.appName || k)}</b><div class="xs muted">LINE: ${esc(L.name || '')}${L.friend === false ? ' · <span class="alert">ยังไม่เพิ่มเพื่อน OA</span>' : ''}</div></div><button class="btn sm ghost" data-act="lineUnlink" data-k="${esc(k)}">ยกเลิก</button></div>`).join('')}</div>` : ''}`) : ''}
  </section>`;
}

function whoGetsHtml(ms, trs) {
  if (!S.config.lineUrl) return '';
  const i = line.info, links = i?.links || {};
  const coach = {}; trs.forEach(t => { coach[t.id] = t.name; });
  const names = { owner: 'เจ้าของระบบ' }; trs.forEach(t => { names[t.id] = t.name; }); ms.forEach(m => { names[m.id] = m.name; });
  const people = [['owner', 'เจ้าของระบบ', 'owner', 'เจ้าของ'],
    ...trs.filter(t => t.active).map(t => [t.id, t.name, 'trainer', t.canManageTrainers ? 'หัวหน้าเทรนเนอร์' : 'เทรนเนอร์']),
    ...ms.filter(m => m.active).sort((a, b) => String(a.name).localeCompare(String(b.name), 'th')).map(m => [m.id, m.name, 'member', 'ลูกค้า' + (m.trainerName || coach[m.trainerPid] ? ' · โค้ช ' + (m.trainerName || coach[m.trainerPid]) : '')])];
  const row = ([k, name, role, label]) => {
    const a = alertOf(k, role), L = links[k];
    return `<div class="card" style="gap:10px;box-shadow:none;border:1px solid var(--line)">
      <div class="between" style="align-items:flex-start;gap:8px"><div><b>${esc(name)}</b> <span class="xs muted">(${esc(label)})</span></div>
        ${!i ? '' : L ? `<span class="tag blue">LINE: ${esc(L.name || '')}</span>` : '<span class="tag grey">ยังไม่เชื่อม LINE</span>'}</div>
      ${L && L.friend === false ? '<div class="xs alert">ยังไม่เพิ่มเพื่อน LINE OA จะไม่ได้รับข้อความ</div>' : ''}
      <label class="row small" style="min-height:44px"><input type="checkbox" data-alert-on="${esc(k)}" data-role="${role}" ${a.on ? 'checked' : ''} style="width:22px;height:22px;accent-color:#14202E"> อนุญาต/รับแจ้งเตือน</label>
      ${L && L.dup && L.dup.length ? `<div class="xs alert">⚠️ LINE นี้ผูกกับบัญชีอื่นด้วย (${esc(L.dup.map(x => names[x] || links[x]?.appName || x).join(', '))}) ข้อความของทุกบัญชีจะเด้งเข้าเครื่องเดียวกัน ให้แต่ละคนเชื่อม LINE ของตัวเอง แล้วกด “ยกเลิกการเชื่อม” บัญชีที่ผูกผิด</div>` : ''}
      <div class="chips">${alertTypesFor(role).map(([t, l]) => `<button class="chip" aria-pressed="${a.on && a.types.includes(t)}" data-act="alertType" data-k="${esc(k)}" data-role="${role}" data-t="${t}" ${a.on ? '' : 'disabled style="opacity:.45"'}>${l}</button>`).join('')}</div>
      <div class="xs muted">${ALERT_HINT[role]}</div>
      ${L ? `<div class="row"><button class="btn sm" data-act="lineTestTo" data-k="${esc(k)}">ส่งทดสอบ</button><button class="btn sm ghost danger" data-act="lineUnlink" data-k="${esc(k)}">ยกเลิกการเชื่อม</button></div>` : ''}
    </div>`;
  };
  return `<section class="card"><div class="between"><b>ใครได้รับอะไร</b><span class="xs muted">กดหัวข้อเพื่อเปิด/ปิด · บันทึกทันที</span></div>
    <p class="small muted" style="margin:0">ติ๊ก <b>อนุญาต/รับแจ้งเตือน</b> แล้วเลือกหัวข้อ (ปุ่มสีเข้ม = รับ) สรุปรายวันส่ง${esc(digWhen())} ผลการเทรนส่งหลังโค้ชบันทึก ${esc(S.config.workoutDelayMin || 60)} นาที · ทุกข้อความใช้โควตา LINE OA เปิดเท่าที่จำเป็น</p>
    ${people.map(row).join('')}
    <p class="xs muted" style="margin:0">เทรนเนอร์และลูกค้าเปิดแอป → แท็บ <b>เพิ่มเติม</b> → <b>เชื่อม LINE</b> · ของคุณเองกดที่การ์ด LINE ของฉันด้านล่าง</p>
  </section>`;
}

/* ---------- บัญชีผู้ใช้ ---------- */
function genPw() { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
async function openNewAccount(role) {
  const tr = S.me.role === 'owner' && role === 'member' ? (await trainers()).filter(t => t.active) : [];
  if (role === 'member' && S.me.role === 'owner' && !tr.length) return toast('สร้างบัญชีเทรนเนอร์ก่อน แล้วค่อยสร้างลูกค้า');
  openSheet(role === 'trainer' ? 'สร้างบัญชีเทรนเนอร์' : 'สร้างบัญชีลูกค้า', `
    <label class="f">ชื่อที่แสดง<input class="in" id="naName" placeholder="${role === 'trainer' ? 'เช่น PT-Palm' : 'เช่น คุณเอ'}"></label>
    <label class="f">ชื่อผู้ใช้ (ภาษาอังกฤษ ตัวเลข . _ -)<input class="in" id="naUser" autocapitalize="none" spellcheck="false" placeholder="เช่น ${role === 'trainer' ? 'ptpalm' : 'member.a'}"></label>
    <label class="f">รหัสผ่าน<div class="row"><input class="in" id="naPw" value="${genPw()}" style="flex:1"><button class="btn sm" data-act="regenPw">สุ่มใหม่</button></div></label>
    ${role === 'member' && tr.length ? `<label class="f">โค้ชที่ดูแล<select class="in" id="naTrainer">${tr.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>` : ''}
    ${role === 'member' ? `<div class="grid2"><label class="f">เป้าพลังงาน (kcal)<input class="in" id="naKcal" inputmode="numeric"></label><label class="f">น้ำหนักตั้งต้น (kg)<input class="in" id="naW" inputmode="decimal"></label></div>` : ''}
    <button class="btn pri block" data-act="createAccount" data-v="${role}">สร้างบัญชี</button>`, { kind: 'newacc', role, tr });
}
async function createAuthUser(username, pw, suffix) {
  const a2 = secondaryAuth(); let email = `${username}${suffix ? '.' + suffix : ''}@${LOGIN_DOMAIN}`;
  try { const c = await fb.createUserWithEmailAndPassword(a2, email, pw); return { uid: c.user.uid, email }; }
  catch (e) {
    if (String(e.code).includes('email-already-in-use')) { email = `${username}.${Date.now().toString(36)}@${LOGIN_DOMAIN}`; const c = await fb.createUserWithEmailAndPassword(a2, email, pw); return { uid: c.user.uid, email }; }
    throw e;
  } finally { try { await fb.signOut(a2); } catch (e) { } }
}
async function createAccount(role) {
  const name = $('#naName').value.trim(); const username = $('#naUser').value.trim().toLowerCase(); const pw = $('#naPw').value.trim();
  if (!name) return toast('ใส่ชื่อที่แสดง');
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return toast('ชื่อผู้ใช้ใช้ a-z 0-9 . _ - ยาว 3–30 ตัว');
  if (pw.length < 6) return toast('รหัสผ่านอย่างน้อย 6 ตัว');
  if (await get(D('logins', username))) return toast('ชื่อผู้ใช้นี้มีคนใช้แล้ว');
  const btn = document.querySelector('[data-act=createAccount]'); if (btn) { btn.disabled = true; btn.textContent = 'กำลังสร้าง…'; }
  try {
    let trainerPid = null, trainerName = null;
    if (role === 'member') {
      if (S.me.role === 'trainer') { trainerPid = S.me.pid; trainerName = S.me.name; }
      else { trainerPid = $('#naTrainer').value; trainerName = sheet.tr.find(t => t.id === trainerPid)?.name || ''; }
    }
    const pref = fb.doc(C('people'));
    const pdata = { role, name, username, active: true, trainerPid, trainerName, createdAt: fb.serverTimestamp(), createdBy: S.me.role, createdByPid: S.me.pid || null };
    if (role === 'member') { const k = num($('#naKcal').value); const w = num($('#naW').value); pdata.targets = k ? { kcal: k, addBurn: true } : {}; if (w) pdata.weight = w; }
    await fb.setDoc(pref, pdata);
    const { uid, email } = await createAuthUser(username, pw);
    await fb.setDoc(D('accounts', uid), { pid: pref.id, role, username, at: fb.serverTimestamp() });
    await fb.setDoc(D('logins', username), { email, pid: pref.id, role });
    await fb.updateDoc(pref, { authUid: uid });
    if (role === 'member' && pdata.weight) await fb.addDoc(C('people', pref.id, 'body'), { date: todayStr(), weight: pdata.weight, t: Date.now(), ph: [] });
    showCredentials(name, username, pw, true);
  } catch (e) { console.error(e); toast('สร้างบัญชีไม่สำเร็จ: ' + (e.code || e.message)); if (btn) { btn.disabled = false; btn.textContent = 'สร้างบัญชี'; } }
}
function appUrl() { return location.origin + location.pathname.replace(/[^/]*$/, ''); }
function showCredentials(name, username, pw, isNew) {
  const txt = `${S.config.name || 'The Olympic Club by PT-Palm'}\nเข้าใช้ที่: ${appUrl()}\nชื่อผู้ใช้: ${username}\nรหัสผ่าน: ${pw}`;
  sheet = { ...(sheet || {}), cred: txt };
  openSheet(isNew ? 'สร้างบัญชีแล้ว' : 'ตั้งรหัสใหม่แล้ว', `<p class="small" style="margin:0">ส่งข้อความนี้ให้ <b>${esc(name)}</b> ทาง LINE รหัสผ่านจะแสดงครั้งเดียว</p>
    <textarea class="in" readonly style="min-height:120px">${esc(txt)}</textarea><button class="btn gold block" data-act="copyCred">คัดลอกข้อความ</button>`, { cred: txt });
  render();
}
async function openManage(pid) {
  const p = await person(pid, true);
  if (p.role === 'trainer') return openManageTrainer(p);
  const mine = S.me.role === 'owner' || p.trainerPid === S.me.pid;
  const all = canManageTeam() ? await trainers() : []; const tr = all.filter(t => t.active);
  openSheet('จัดการบัญชี', `<section class="card"><b>${esc(p.name)}</b><span class="small muted">@${esc(p.username)} · ลูกค้า · ${all.length ? coachTag(p, all) : 'โค้ช ' + esc(p.trainerName || '—')} · ${p.active ? 'ใช้งานอยู่' : 'ปิดบัญชี'}</span></section>
    ${mine ? `<button class="btn" data-act="openClient" data-id="${pid}">เปิดดูข้อมูลของลูกค้า</button>` : ''}
    ${tr.length ? `<label class="f">ย้ายโค้ชที่ดูแล<select class="in" id="mgTrainer">${tr.some(t => t.id === p.trainerPid) ? '' : '<option value="" selected disabled>— เลือกโค้ช —</option>'}${tr.map(t => `<option value="${t.id}" ${t.id === p.trainerPid ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label><button class="btn" data-act="moveTrainer" data-id="${pid}">บันทึกการย้าย</button>` : ''}
    ${mine ? `<button class="btn" data-act="resetPw" data-id="${pid}">ตั้งรหัสผ่านใหม่</button>
    <button class="btn ${p.active ? 'danger' : 'pri'}" data-act="toggleActive" data-id="${pid}">${p.active ? 'ปิดบัญชี (เข้าใช้ไม่ได้)' : 'เปิดบัญชีอีกครั้ง'}</button>` : ''}
    <p class="xs muted" style="margin:0">การลบข้อมูลลูกค้าถาวรทำได้เฉพาะเจ้าของระบบ</p>`, { kind: 'manage', pid });
}
async function openManageTrainer(t) {
  const pid = t.id; const owner = S.me.role === 'owner'; const can = canManageTrainer(t);
  const [ms, all] = await Promise.all([list(fb.query(C('people'), fb.where('trainerPid', '==', pid))), trainers()]);
  const dest = all.filter(x => x.active && x.id !== pid);
  const opts = dest.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
  const canDelete = can && !t.active && ms.length === 0;
  openSheet('จัดการเทรนเนอร์', `<section class="card"><div class="between"><b>${esc(t.name)}</b><span>${trainerTags(t, ms.length)}</span></div><span class="small muted">@${esc(t.username)} · ${t.active ? 'ใช้งานอยู่' : 'พักงาน (เข้าแอปไม่ได้)'} · ลูกค้า ${ms.length} คน</span></section>
    ${owner ? `<section class="card sand"><b>สิทธิ์หัวหน้าเทรนเนอร์</b><span class="small">สร้างบัญชีเทรนเนอร์ พักงาน/เปิดใช้งาน ตั้งรหัสใหม่ ย้ายลูกค้า และลบเทรนเนอร์ที่ไม่มีลูกค้าแล้ว (แก้ตั้งค่าแอปไม่ได้) ให้ได้ครั้งละ 1 คน</span>
      <button class="btn ${t.canManageTrainers ? 'danger' : 'gold'}" data-act="toggleHead" data-id="${pid}">${t.canManageTrainers ? 'ถอนสิทธิ์หัวหน้าเทรนเนอร์' : 'ให้สิทธิ์หัวหน้าเทรนเนอร์'}</button></section>` : ''}
    ${can ? `<button class="btn ${t.active ? 'danger' : 'pri'}" data-act="toggleActive" data-id="${pid}">${t.active ? 'พักงาน (Hold) — เข้าแอปไม่ได้' : 'เปิดใช้งานอีกครั้ง'}</button>
    <button class="btn" data-act="resetPw" data-id="${pid}">ตั้งรหัสผ่านใหม่</button>` : '<p class="small muted" style="margin:0">บัญชีนี้จัดการได้เฉพาะเจ้าของระบบ</p>'}
    ${ms.length ? `<section class="card"><b>ลูกค้าในความดูแล (${ms.length})</b>
      ${dest.length ? `${ms.map(m => `<div class="row"><span style="flex:1;min-width:0">${esc(m.name)}</span><select class="in" id="mv_${m.id}" style="width:auto;flex:1">${opts}</select><button class="btn sm" data-act="moveOne" data-id="${m.id}">ย้าย</button></div>`).join('')}
      <div class="hr"></div><label class="f">ย้ายทั้งหมดไปที่<select class="in" id="mvAll">${opts}</select></label><button class="btn pri" data-act="moveAll" data-id="${pid}">ย้ายลูกค้าทั้งหมด ${ms.length} คน</button>`
      : '<p class="small muted" style="margin:0">ยังไม่มีเทรนเนอร์คนอื่นที่เปิดใช้งาน สร้างหรือเปิดใช้งานเทรนเนอร์ก่อน แล้วค่อยย้ายลูกค้า</p>'}</section>` : ''}
    ${can ? `<section class="card"><b>ลบเทรนเนอร์</b><span class="small muted">${canDelete ? 'พักงานแล้ว และไม่มีลูกค้าค้าง ลบได้' : !t.active ? `ยังลบไม่ได้: ย้ายลูกค้าออกอีก ${ms.length} คน` : 'ยังลบไม่ได้: ต้องพักงานก่อน และย้ายลูกค้าออกให้หมด'}</span>
      <button class="btn danger" data-act="deleteTrainer" data-id="${pid}" ${canDelete ? '' : 'disabled'}>ลบบัญชีเทรนเนอร์</button></section>` : ''}`, { kind: 'manageTrainer', pid, ms });
}
async function moveMembers(ids, tid) {
  const tr = await person(tid, true);
  if (!tr || tr.role !== 'trainer' || !tr.active) throw new Error('เลือกเทรนเนอร์ที่เปิดใช้งานอยู่');
  for (let i = 0; i < ids.length; i += 10) { // ทีละ 10 คน ให้อยู่ในเพดานการตรวจสิทธิ์ของ Firestore
    const b = fb.writeBatch(db);
    for (const id of ids.slice(i, i + 10)) b.update(D('people', id), { trainerPid: tid, trainerName: tr.name });
    await b.commit();
  }
  ids.forEach(id => S.cache.delete('p:' + id));
  return tr;
}
async function deleteTrainer(pid) {
  const t = await person(pid, true);
  const left = await list(fb.query(C('people'), fb.where('trainerPid', '==', pid)));
  if (t.active) return toast('ต้องพักงานเทรนเนอร์ก่อน');
  if (left.length) return toast(`ยังมีลูกค้าค้างอยู่ ${left.length} คน ย้ายออกให้หมดก่อน`);
  if (!confirm(`ลบบัญชีเทรนเนอร์ ${t.name} ถาวร? ประวัติการเทรนที่บันทึกไว้ของลูกค้ายังอยู่ครบ`)) return;
  const lg = await get(D('logins', t.username));
  if (lg && lg.pid === pid) await fb.deleteDoc(D('logins', t.username));
  if (t.authUid) { try { await fb.deleteDoc(D('accounts', t.authUid)); } catch (e) { console.warn(e); } }
  await fb.deleteDoc(D('people', pid));
  S.cache.delete('p:' + pid); closeSheet(); toast('ลบเทรนเนอร์แล้ว'); render();
}
async function resetPw(pid) {
  const p = await person(pid, true); const pw = genPw();
  if (!confirm(`ตั้งรหัสผ่านใหม่ให้ ${p.name}? รหัสเดิมจะใช้ไม่ได้ทันที`)) return;
  const { uid, email } = await createAuthUser(p.username, pw, Date.now().toString(36));
  await fb.setDoc(D('accounts', uid), { pid, role: p.role, username: p.username, at: fb.serverTimestamp() });
  await fb.setDoc(D('logins', p.username), { email, pid, role: p.role });
  if (p.authUid) { try { await fb.deleteDoc(D('accounts', p.authUid)); } catch (e) { console.warn(e); } }
  await fb.updateDoc(D('people', pid), { authUid: uid });
  S.cache.delete('p:' + pid); showCredentials(p.name, p.username, pw, false);
}

/* ============ การตอบสนองปุ่ม ============ */
async function onClick(e) {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a === 'sheetBg') { if (e.target === el && !sheet?.busy) closeSheet(); return; }
  if (a === 'closeSheet' && sheet?.busy && sheet.kind === 'vid' && !confirm('กำลังย่อ/อัปโหลดคลิปอยู่ ปิดตอนนี้คลิปจะไม่ถูกแนบ ต้องการปิดไหม?')) return;
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
  e.preventDefault();
  try { await (ACTS[a] ? ACTS[a](el) : null); } catch (err) { console.error(err); toast('ทำรายการไม่สำเร็จ: ' + (err.code || err.message)); }
}
const ACTS = {
  login: doLogin, ownerLogin, logout, reload: () => render(), closeSheet,
  changePw: openChangePw, savePw, pwShow: () => { sheet.show = !sheet.show; pwRedraw(); },
  consent: async () => { await fb.updateDoc(D('people', S.me.pid), { consentAt: fb.serverTimestamp() }); S.me.person.consentAt = true; startApp(); },
  tab: el => { if (el.dataset.v === 'log' && S.me.role === 'trainer' && !viewingClient()) ui.log = ui.log; ui.tab = el.dataset.v; window.scrollTo(0, 0); render(); },
  exitClient: () => { S.view = null; ui.tab = 'clients'; render(); },
  dayNav: el => { const d = +el.dataset.d; ui.date = d === 0 ? todayStr() : addDays(ui.date, d); render(); },
  sumNav: el => { const d = +el.dataset.d; ui.sumDate = d === 0 ? todayStr() : addDays(ui.sumDate, d); render(); },
  exWeek: el => { ui.exDate = addDays(ui.exDate, +el.dataset.d); render(); },
  exDay: el => { ui.exDate = el.dataset.v; render(); },
  schedWeek: el => { ui.schedDate = addDays(ui.schedDate, +el.dataset.d); render(); },
  schedDay: el => { ui.schedDate = el.dataset.v; render(); },
  filter: el => { ui.filter = el.dataset.v; render(); },
  openClient: el => { closeSheet(); return openClient(el.dataset.id); },
  openClientDay: el => { closeSheet(); return openClientDay(el.dataset.id, el.dataset.d); },
  openClientEx: el => { closeSheet(); return openClientEx(el.dataset.id, el.dataset.d); },
  water: async el => { const v = +el.dataset.v; await mutateDay(S.view, ui.date, d => { d.water = Math.max(0, (+d.water || 0) + v); }); render(); },
  rmFood: async el => { if (!confirm('ลบรายการนี้?')) return; const m = el.dataset.m, i = +el.dataset.i; await mutateDay(S.view, ui.date, d => { (d.meals[m] || []).splice(i, 1); }); render(); },
  // แก้มื้อของรายการอาหาร (เช่น ใส่ผิดเป็นมื้อเย็น ย้ายไปมื้อกลางวัน) · ย้ายทั้งรายการ ค่าแคล/รูปเดิมอยู่ครบ
  editFood: el => {
    const m = el.dataset.m, i = +el.dataset.i, dc = ui.dayCache, it = dc?.pid === S.view && dc.ds === ui.date ? dc.day?.meals?.[m]?.[i] : null;
    if (!it) return toast('ไม่พบรายการนี้ ลองรีเฟรชหน้า');
    openSheet('จำเมนู / แก้มื้ออาหาร', '', { kind: 'editFood', from: m, i, to: m, it });
    refreshSheet(editFoodBody()); fillThumbs($('#sheetBody')); loadHist();
  },
  efPin: async el => { readPinName(); const s = sheet, n = (s.pinName ?? s.it.n).trim(); if (!n) return toast('ใส่ชื่อเมนูก่อน'); el.disabled = true;
    const ok = await setPins([{ ...pinRec(s.it, n), m: s.from }]); if (ok) toast(`จำ ${n} แล้ว ครั้งหน้ากดเพิ่มได้เลย`, 3000); if (sheet === s) { refreshSheet(editFoodBody()); fillThumbs($('#sheetBody')); } },
  efUnpin: async el => { const s = sheet, p = pinOf(s.it.n); if (!p) return; el.disabled = true; if (await setPins([], [p.n])) toast('เลิกจำแล้ว · อาหารที่บันทึกไว้ไม่หาย'); if (sheet === s) { refreshSheet(editFoodBody()); fillThumbs($('#sheetBody')); } },
  // ปุ่ม 📌 ตอนบันทึกใหม่: สลับเฉย ๆ ไม่วาดหน้าใหม่ ช่องที่พิมพ์ค้างไว้ไม่หาย
  pinNew: el => { sheet.pinNew = !sheet.pinNew; el.outerHTML = pinNewBtn(); },
  hPin: async el => { const s = sheet, h = histItems()?.[s.hpick]; if (!h) return; el.disabled = true; const n = h.n;
    const ok = await setPins(h.pin ? [] : [{ ...pinRec(histVar(h).it, n, h.ph), m: h.meal, d: h.last }], h.pin ? [n] : []);
    if (sheet !== s) return; if (ok) { toast(h.pin ? 'เลิกจำแล้ว · อาหารที่บันทึกไว้ไม่หาย' : `จำ ${n} แล้ว`, 3000); const i = histItems().findIndex(x => histKey(x.n) === histKey(n)); s.hpick = i < 0 ? null : i; s.hvar = 0; } redrawFood(); },
  // + เพิ่มเลย: ลงมื้อที่เลือกทันที ไม่ต้องเปิดหน้าปริมาณ
  hQuick: async el => { const s = sheet, h = histItems()?.[+el.dataset.i]; if (!h || s.qbusy) return; s.hvar = 0; const item = histItemOut(h, 1); if (!item) return toast('แตะรูปเพื่อใส่ปริมาณก่อน');
    s.qbusy = 1; const meal = s.meal; item.t = Date.now(); item.by = S.me.role;
    try { await mutateDay(S.view, ui.date, d => { (d.meals[meal] = d.meals[meal] || []).push(item); }); } catch (e) { console.error(e); s.qbusy = 0; return toast('บันทึกไม่สำเร็จ ลองอีกครั้ง'); }
    if (sheet === s) closeSheet(); toast(`เพิ่ม ${item.n} ${n0(item.k)} kcal ลงมื้อ${meal}แล้ว`, 3500); render(); },
  efMeal: el => { if (sheet?.kind !== 'editFood') return; readPinName(); sheet.to = el.dataset.v; refreshSheet(editFoodBody()); fillThumbs($('#sheetBody')); },
  efSave: async () => {
    const s = sheet; if (s?.kind !== 'editFood') return;
    if (s.to === s.from) return closeSheet();
    const same = x => x && x.n === s.it.n && Math.round(+x.k || 0) === Math.round(+s.it.k || 0) && (x.t || 0) === (s.it.t || 0);
    let moved = false;
    try {
      await mutateDay(S.view, ui.date, d => {
        moved = false; const L = d.meals[s.from] || []; let j = same(L[s.i]) ? s.i : L.findIndex(same);
        if (j < 0) return; const [x] = L.splice(j, 1); d.meals[s.from] = L; (d.meals[s.to] = d.meals[s.to] || []).push(x); moved = true;
      });
    } catch (err) { console.error(err); return toast('ย้ายไม่สำเร็จ ลองอีกครั้ง'); }
    closeSheet(); toast(moved ? `ย้าย ${s.it.n} ไปมื้อ${s.to}แล้ว` : 'รายการนี้ถูกแก้ไปแล้ว ลองใหม่อีกครั้ง', 3000); render();
  },
  addFood: el => { openSheet('เพิ่มอาหาร', '', { kind: 'food', meal: el.dataset.m, mode: 'db', grp: null, q: '', pick: null, qty: null, mf: {}, ph: [], imgMap: {} }); refreshSheet(foodSheetBody()); loadLabLib(); loadHist(); },
  snapFood: () => { openSheet('เพิ่มอาหาร', '', { kind: 'food', meal: mealByTime(), mode: 'plate', grp: null, q: '', pick: null, qty: null, mf: {}, ph: [], imgMap: {} }); refreshSheet(foodSheetBody()); aiWarm(); loadLabLib(); loadHist(); },
  // หมวดอาหาร: ไปหน้าแรก/หมวด/ที่เคยทาน/เครื่องมือ
  fgo: el => { if (sheet.mode === 'label') labRead(); if (sheet.mode === 'plate') plRead(); const v = el.dataset.v || '';
    Object.assign(sheet, { q: '', sub: '', pick: null, qty: null, hpick: null, hmul: 1 });
    if (v === 'hist') { sheet.mode = 'hist'; sheet.grp = null; loadHist(); }
    else if (['plate', 'label', 'manual'].includes(v)) { sheet.mode = v; sheet.grp = null; if (v === 'label') loadLabLib(); }
    else { sheet.mode = 'db'; sheet.grp = v || null; if (v === 's711') loadLabLib(); }
    fTop(); if (v === 'plate' || v === 'label') aiWarm(); },
  fBack: () => { if (sheet.mode === 'label') labRead(); if (sheet.mode === 'plate') plRead(); Object.assign(sheet, { mode: 'db', q: '', pick: null, qty: null }); fTop(); },
  fSub: el => { sheet.sub = el.dataset.v || ''; redrawFood(); },
  fUnpick: () => { sheet.pick = null; sheet.qty = null; fTop(); },
  hPick: el => { Object.assign(sheet, { mode: 'hist', hpick: +el.dataset.i, hmul: 1, hvar: 0, hq: null }); fTop(); },
  hStep: el => { sheet.hmul = Math.max(0.25, Math.min(10, Math.round(((sheet.hmul || 1) + (+el.dataset.v)) * 100) / 100)); redrawFood(); },
  hQ: el => { const cur = num($('#hQty')?.value) ?? 0; sheet.hq = String(Math.max(0, r1(cur + (+el.dataset.v)))); redrawFood(); },
  hVar: el => { sheet.hvar = +el.dataset.v || 0; sheet.hmul = 1; redrawFood(); },
  hBuild: el => { const h = (histItems() || [])[sheet.hpick], it = h && histVar(h).it; if (!it?.opt) return; const k = el.dataset.v;
    if (k === 'quick') sheet.qk = { ...QK_DEF, ...it.opt }; else if (k === 'noodle') sheet.nd = { ...ND_DEF, ...it.opt }; else return;
    Object.assign(sheet, { mode: k, hpick: null, q: '', pick: null }); fTop(); },
  hMul: el => { sheet.hmul = +el.dataset.v || 1; redrawFood(); },
  hSort: el => { sheet.hby = el.dataset.v; redrawFood(); },
  hUnpick: () => { Object.assign(sheet, { hpick: null, hq: null, hvar: 0 }); fTop(); },
  bfLoad: el => { const b = BUFFETS.find(x => x.k === el.dataset.k); if (!b) return; const st = mxState();
    st.items = b.parts.filter(x => FOOD[x.id]).map(x => ({ ...x })); st.name = 'บุฟเฟ่ต์' + b.n; st.ate = 100; st.cm = null; st.q = ''; st.fav = 0; st.from = ''; st.fromLib = 0; st.base = null; sheet.mode = 'mix'; fTop(); },
  plAi: async () => {
    plRead(); const st = plState(), imgs = sheet.aiImgs || labImgs(), hint = (st.hint || '').trim(); sheet.aiImgs = null;
    if (!imgs.length && !hint) return toast('แนบรูปจาน หรือพิมพ์ว่ากินอะไรก่อน');
    st.busy = 1; st.msg = ''; redrawFood();
    const extra = [hint ? `Note from the person who ate it (trust this over the photo): ${hint}` : '', st.items.length ? `Your previous estimate, which the person wants corrected: ${st.items.map(x => `${x.n} ${plDesc(x)} ${n0(x.k)} kcal`).join('; ')}` : ''].filter(Boolean).join('\n');
    try { plApply(await aiRead('plate', imgs, extra)); }
    catch (err) { console.error(err); st.msg = 'AI ประเมินไม่สำเร็จ (' + (err.message || err).toString().slice(0, 60) + ') · ลองอีกครั้ง หรือกด “+ เพิ่มรายการ” กรอกเอง'; st.msgWarn = 1; st.tried = 1; }
    st.busy = 0; if (sheet?.kind === 'food' && sheet.mode === 'plate') redrawFood();
  },
  plDel: el => { plRead(); plState().items.splice(+el.dataset.i, 1); redrawFood(); },
  plAdd: () => { plRead(); const st = plState(), it = { n: '', q0: '', g: null, m: 1, k: 0, p: 0, c: 0, f: 0, conf: '', note: '', e: null }; plRebase(it); st.items.push(it); redrawFood(); const r = $(`#plr_${st.items.length - 1} input`); if (r) r.focus(); },
  plMode: el => { plRead(); plState().mode = el.dataset.v; redrawFood(); },
  savePlate: () => savePlate(),
  foodMode: el => { if (sheet.mode === 'label') labRead(); if (sheet.mode === 'plate') plRead(); sheet.mode = el.dataset.v; if (sheet.mode === 'label') loadLabLib(); refreshSheet(foodSheetBody()); fillThumbs($('#sheetBody')); if (sheet.mode === 'plate' || sheet.mode === 'label') aiWarm(); },
  labAi: async () => {
    labRead(); const st = labState(), imgs = sheet.aiImgs || labImgs(); sheet.aiImgs = null; if (!imgs.length) return toast('แนบรูปฉลากก่อน');
    st.busy = 1; st.msg = ''; redrawFood();
    try { labApply(await aiRead('label', imgs)); }
    catch (err) { console.error(err); st.msg = 'AI อ่านไม่สำเร็จ (' + (err.message || err).toString().slice(0, 60) + ') · กรอกเองได้เลย'; st.msgWarn = 1; }
    st.busy = 0; if (sheet?.kind === 'food' && sheet.mode === 'label') redrawFood();
  },
  labPick: el => {
    const x = (labLib() || [])[+el.dataset.i]; if (!x) return; if (sheet.mode === 'label') labRead();
    const st = labState(); sheet.mode = 'label';
    Object.assign(st, { n: x.n, basis: x.basis || 'pack', v: { ...x.v }, ai: { ...x.v }, spp: x.spp || 1, sd: x.sd || '', est: [...(x.est || [])], kind: x.kind || '', ate: 1, msg: 'ใช้ค่าที่เคยสแกนไว้ · เลือกว่ากินไปเท่าไรแล้วกดบันทึก', msgWarn: 0, lq: '' });
    redrawFood();
  },
  labAte: el => { labRead(); sheet.lab.ate = +el.dataset.v; redrawFood(); },
  labBasis: el => { labRead(); sheet.lab.basis = el.dataset.v; redrawFood(); },
  saveLabel,
  labLibDel: async el => {
    const lib = labLib() || [], x = lib[+el.dataset.i]; if (!x || !confirm(`ลบ “${x.n}” ออกจากของที่เคยสแกน? (อาหารที่บันทึกไปแล้วไม่หาย)`)) return;
    labRead(); const list = lib.filter((_, i) => i !== +el.dataset.i); S.labLib = { pid: S.view, list }; redrawFood();
    try { await fb.setDoc(labLibRef(), { list, at: Date.now() }); toast('ลบแล้ว'); } catch (e) { console.error(e); toast('ลบไม่สำเร็จ ลองใหม่อีกครั้ง'); }
  },
  qkSet: el => { const st = qkState(); st[el.dataset.k] = qkNum(el.dataset.k, el.dataset.v); if (el.dataset.k === 'riceG' && +st.riceG && !+st.ate) st.ate = 100; redrawFood(); },
  ndSet: el => { const st = ndState(); st[el.dataset.k] = qkNum(el.dataset.k, el.dataset.v); redrawFood(); },
  ndTop: el => { const st = ndState(), k = el.dataset.v; st.tops = (st.tops || []).includes(k) ? st.tops.filter(x => x !== k) : [...(st.tops || []), k]; redrawFood(); },
  cfSet: el => { const st = cfState(), k = el.dataset.k, v = el.dataset.v; st[k] = ['size', 'sweet', 'drank', 'share', 'noDrink'].includes(k) ? +v : v; if (k === 'drink') { const d = CAFE.drinks.find(x => x.k === v); if (d) st.sweet = d.sw0; } redrawFood(); },
  cfEx: el => { const st = cfState(), k = el.dataset.v; st.extras = (st.extras || []).includes(k) ? st.extras.filter(x => x !== k) : [...(st.extras || []), k]; redrawFood(); },
  cfBk: el => { const st = cfState(), k = el.dataset.v; st.bk = { ...(st.bk || {}), [k]: ((+(st.bk || {})[k] || 0) + 1) % 4 }; redrawFood(); },
  cfBkClr: () => { cfState().bk = {}; redrawFood(); },
  cfFrom: el => { const f = FOOD[el.dataset.id]; if (!f) return; const st = cfState(); if (f.cf) { Object.assign(st, { ...f.cf, noDrink: 0 }); } else if (f.bk) { st.bk = { ...(st.bk || {}), [f.bk]: Math.max(1, +(st.bk || {})[f.bk] || 0) }; } sheet.mode = 'cafe'; redrawFood(); },
  saveCafe: () => saveCafe(),
  mpCnt: el => { mpReadInputs(); const st = mpState(), k = el.dataset.k; st.cnt = { ...(st.cnt || {}) }; st.cnt[k] = Math.max(0, Math.min(20, (+st.cnt[k] || 0) + (+el.dataset.v))); if (!st.cnt[k]) delete st.cnt[k]; redrawFood(); },
  mpSet: el => { mpReadInputs(); const st = mpState(), k = el.dataset.k; st[k] = +el.dataset.v; if (k === 'riceG') { st.fromLeft = 0; if (+st.riceG && !+st.ate) st.ate = 100; } redrawFood(); },
  mtCnt: el => { mpReadInputs(); const st = mpState(), k = el.dataset.k; st.mt = { ...(st.mt || {}) }; st.mt[k] = Math.max(0, Math.min(30, Math.round(((+st.mt[k] || 0) + MOOPING.ftStep * (+el.dataset.v)) * 100) / 100)); if (!st.mt[k]) delete st.mt[k]; redrawFood(); },
  mpLeft: () => { mpReadInputs(); const st = mpState(), l = mpLeft(); if (!l) return; if (st.fromLeft) { st.fromLeft = 0; st.riceG = 100; } else { st.fromLeft = 1; st.riceG = +l.g; st.ate = 100; st.cnt = {}; st.mt = {}; } redrawFood(); },
  mpFrom: el => { const f = FOOD[el.dataset.id]; if (!f?.mp && !f?.mt) return; const st = mpState(), q = num($('#fQty')?.value) ?? f.d;
    if (f.mt) { st.mt = { [f.mt]: Math.max(0.1, Math.round(q) / 100) }; st.cnt = {}; }
    else if (f.mp === 'rice') { st.riceG = Math.round(f.u === 'g' ? q : q * 100); st.ate = 100; st.fromLeft = 0; st.cnt = {}; }
    else { st.cnt = { [f.mp]: Math.max(1, Math.round(q)) }; }
    sheet.mode = 'mp'; redrawFood(); },
  saveMp: () => saveMp(),
  ktCnt: el => { ktRead(); const st = ktState(), k = el.dataset.k; st.cnt = { ...(st.cnt || {}) }; st.cnt[k] = Math.max(0, Math.min(30, (+st.cnt[k] || 0) + (+el.dataset.v))); if (!st.cnt[k]) delete st.cnt[k]; redrawFood(); },
  ktSet: el => { ktRead(); const st = ktState(); st[el.dataset.k] = +el.dataset.v; redrawFood(); },
  ktFrom: el => { const f = FOOD[el.dataset.id]; if (!f?.kt) return; const st = ktState(), q = num($('#fQty')?.value) ?? f.d; st.cnt = { [f.kt]: Math.max(1, Math.round(q)) }; st.ate = 100; sheet.mode = 'kt'; redrawFood(); },
  saveKt: () => saveKt(),
  bagTab: el => { if (sheet.mode === 'bag') bgRead(); const st = bgState(); st.tab = el.dataset.v; sheet.mode = 'bag'; redrawFood(); },
  bgBase: el => { bgRead(); const st = bgState(), b = BAG.bases.find(x => x.k === el.dataset.v); if (!b) return; if (st.base !== b.k && BAG.bags.some(x => x.k === +st.bagG)) st.bagG = b.d; st.base = b.k; redrawFood(); },
  bgSet: el => { bgRead(); const st = bgState(), k = el.dataset.k; st[k] = k === 'rice' ? el.dataset.v : +el.dataset.v; if (k === 'rice' && !+st.ladle) st.ladle = 2; redrawFood(); },
  bgAdd: el => { bgRead(); const st = bgState(), id = el.dataset.v, f = FOOD[id]; if (!f) return; if (st.adds[id] != null) delete st.adds[id]; else st.adds[id] = st.addQ[id] || f.d; redrawFood(); },
  bgLadle: el => { bgRead(); const st = bgState(); st.ladle = Math.max(0, Math.min(8, (+st.ladle || 0) + (+el.dataset.v))); redrawFood(); },
  bgFrom: el => { const f = FOOD[el.dataset.id]; if (!f?.bg) return; const st = bgState(); st.tab = 'curry'; st.base = f.bg; st.bagG = Math.round(num($('#fQty')?.value) ?? f.d); st.ate = 100; sheet.mode = 'bag'; redrawFood(); },
  npFrom: el => { const f = FOOD[el.dataset.id]; if (!f?.np) return; const st = bgState(); st.tab = 'np'; st.np = { ...st.np, [f.id]: Math.max(0.5, num($('#fQty')?.value) ?? 1) }; sheet.mode = 'bag'; redrawFood(); },
  npCnt: el => { const st = bgState(), k = el.dataset.k; st.np = { ...st.np }; st.np[k] = Math.max(0, Math.min(10, (+st.np[k] || 0) + (+el.dataset.v))); if (!st.np[k]) delete st.np[k]; redrawFood(); },
  npSet: el => { const st = bgState(), x = NP_SETS.find(y => y.k === el.dataset.v); if (!x) return; st.np = { ...x.cnt }; redrawFood(); },
  npClear: () => { const st = bgState(); st.np = {}; redrawFood(); },
  saveBag: () => saveBag(),
  mxAdd: el => { mxRead(); mxAdd(el.dataset.id); redrawFood(); },
  mxFromPick: el => { const f = FOOD[el.dataset.id]; if (!f) return; const q = num($('#fQty')?.value) ?? f.d; const st = mxState(); mxRead();
    const it = st.items.find(x => x.id === f.id); if (it) it.q = r1(+it.q + q); else st.items.push({ id: f.id, q: r1(q) });
    sheet.mode = 'mix'; sheet.q = ''; sheet.pick = null; redrawFood(); },
  mxStep: el => { mxRead(); const st = mxState(), it = st.items[+el.dataset.i]; if (!it) return; it.q = r1(+it.q + (+el.dataset.v)); if (!(it.q > 0)) st.items.splice(+el.dataset.i, 1); redrawFood(); },
  mxDel: el => { mxRead(); mxState().items.splice(+el.dataset.i, 1); redrawFood(); },
  mxGrp: el => { mxRead(); const st = mxState(); st.g = el.dataset.v; sheet.mxMore = 0; redrawFood(); },
  mxClr: () => { mxRead(); const st = mxState(); st.items = []; st.cm = ''; st.name = ''; st.from = ''; st.fromLib = 0; st.base = null; redrawFood(); },
  cmGrp: el => { mxRead(); sheet.cmG = el.dataset.v; sheet.cmOpen = 1; redrawFood(); },
  cmLoad: el => { const m = CLEAN_MENUS.find(x => x.k === el.dataset.k); if (!m) return; const inMix = sheet.mode === 'mix'; if (inMix) mxRead(); const st = mxState();
    if (inMix && st.items.length && st.cm !== m.k && !confirm(`ใส่วัตถุดิบเมนู “${m.n}” แทนของที่อยู่ในจานตอนนี้?`)) return;
    st.items = m.items.filter(x => FOOD[x.id]).map(x => ({ ...x })); st.name = m.n; st.ate = 100; st.cm = m.k; st.q = ''; st.from = ''; st.fromLib = 0; st.base = null; sheet.cmOpen = 0; sheet.cmSteps = 0;
    sheet.mode = 'mix'; sheet.q = ''; sheet.pick = null; redrawFood(); toast('ใส่วัตถุดิบให้แล้ว กด × เอาอันที่ไม่กินออก หรือแก้กรัมได้'); },
  mxSet: el => { mxRead(); mxState()[el.dataset.k] = +el.dataset.v; redrawFood(); },
  mxLoad: el => { const m = (mixLib() || [])[+el.dataset.i]; if (!m) return; const st = mxState(); const inMix = sheet.mode === 'mix'; if (inMix) mxRead(); st.items = (m.items || []).filter(x => FOOD[x.id]).map(x => ({ ...x })); st.name = m.n; st.ate = 100; st.cm = ''; st.q = '';
    st.from = m.n; st.fromLib = 1; st.base = st.items.map(x => ({ ...x })); st.fav = 0; Object.assign(sheet, { mode: 'mix', q: '', pick: null, cmOpen: 0 }); inMix ? redrawFood() : fTop(); toast('ใส่วัตถุดิบตามเมนูแล้ว กด + / − ปรับตามที่ทำวันนี้ได้', 3000); },
  mxReset: () => { const st = mxState(); if (!st.base) return; st.items = st.base.map(x => ({ ...x })); if (st.fromLib) st.name = st.from; redrawFood(); },
  mxSaveOnly: async () => { mxRead(); const st = mxState(), r = mixCalc(st.items, 100, FOOD); if (!r.lines.length) return toast('เพิ่มวัตถุดิบก่อน');
    const name = (st.name || '').trim().slice(0, 80) || mixAutoName(r.lines), items = r.lines.map(x => ({ id: x.id, q: x.q })), upd = st.fromLib && mxSameName(st);
    await saveMixLib(name, items); Object.assign(st, { name, from: name, fromLib: 1, base: items.map(x => ({ ...x })), fav: 0 }); redrawFood(); toast(upd ? `อัปเดตเมนู ${name} แล้ว` : `จำ ${name} เป็นเมนูของฉันแล้ว · ยังไม่ได้ลงอาหารวันนี้`, 3500); },
  hMix: () => { const h = (histItems() || [])[sheet.hpick], hv = h && histVar(h); const its = hv?.it?.opt?.items; if (!its?.length) return; sheet.mx = null; const st = mxState(), inLib = (mixLib() || []).some(m => m.n === h.n);
    st.items = its.filter(x => FOOD[x.id]).map(x => ({ ...x })); Object.assign(st, { name: h.n, ate: +h.it.opt.ate || 100, cm: '', from: h.n, fromLib: inLib ? 1 : 0, base: st.items.map(x => ({ ...x })), fav: inLib ? 0 : 1, ate: +hv.it.opt.ate || 100 });
    Object.assign(sheet, { mode: 'mix', q: '', pick: null, hpick: null, cmOpen: 0 }); fTop(); },
  mxLibEdit: () => { mxRead(); sheet.mxLibEdit = !sheet.mxLibEdit; redrawFood(); },
  mxLibDel: async el => { const lib = mixLib() || [], m = lib[+el.dataset.i]; if (!m || !confirm(`ลบเมนู “${m.n}” ออกจากเมนูของฉัน? (อาหารที่บันทึกไปแล้วไม่หาย)`)) return;
    mxRead(); const list = lib.filter((_, i) => i !== +el.dataset.i); S.mixLib = { pid: S.view, list }; redrawFood();
    try { await fb.setDoc(mixLibRef(), { list, at: Date.now() }); toast('ลบเมนูแล้ว'); } catch (e) { console.error(e); toast('ลบไม่สำเร็จ ลองใหม่อีกครั้ง'); } },
  saveMix: () => saveMix(),
  qkFrom: el => { const f = FOOD[el.dataset.id]; if (!f?.qk) return; sheet.qk = { ...qkState(), ...f.qk, size: 1, riceG: 200, rice: 'white', ate: 100, eggN: 1 }; sheet.mode = 'quick'; redrawFood(); },
  saveBuilt,
  pickFood: el => { if (sheet.mode !== 'db') sheet.mode = 'db'; sheet.pick = el.dataset.id; sheet.qty = null; fTop(); },
  saveFood,
  setTrain: async el => {
    const v = el.dataset.v;
    await mutateDay(S.view, ui.date, d => { if (v === 'auto') delete d.train; else d.train = v === 'on'; });
    toast(v === 'auto' ? 'ใช้วันเทรนตามนัดอัตโนมัติ' : v === 'on' ? 'ตั้งเป็นวันเทรนแล้ว' : 'ตั้งเป็นวันพักแล้ว'); render();
  },
  noteAdd: el => { const ta = $('#myNote'); if (!ta) return; const v = el.dataset.v; const cur = ta.value.replace(/\s+$/, ''); ta.value = !cur ? v : el.dataset.nl ? cur + '\n' + v : /:$/.test(cur) ? cur + ' ' + v : cur + ' · ' + v; ui.noteDraft = { pid: S.view, ds: ui.date, v: ta.value }; ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} },
  saveMyNote: async () => { const v = ($('#myNote')?.value || '').trim().slice(0, 500); await mutateDay(S.view, ui.date, d => { d.memberNote = v; d.memberNoteAt = Date.now(); }); ui.noteDraft = null; toast(v ? 'บันทึกคอมเมนต์แล้ว' : 'ล้างคอมเมนต์แล้ว'); render(); },
  clearMyNote: async () => { if (!confirm('ลบคอมเมนต์วันนี้?')) return; await mutateDay(S.view, ui.date, d => { d.memberNote = ''; d.memberNoteAt = null; }); ui.noteDraft = null; toast('ลบคอมเมนต์แล้ว'); render(); },
  saveCoachNote: async () => { const v = $('#coachNote').value.trim(); await mutateDay(S.view, ui.date, d => { d.coachNote = v; }); toast('บันทึกโน้ตแล้ว'); render(); },
  editTargets: async () => {
    const p = await person(S.view, true); const t = p.targets || {};
    openSheet('เป้าหมายของ ' + p.name, `<div class="grid2"><label class="f">พลังงาน (kcal)<input class="in" id="tK" inputmode="numeric" value="${esc(t.kcal ?? '')}"></label><label class="f">น้ำ (มล.)<input class="in" id="tW" inputmode="numeric" value="${esc(t.water ?? 2500)}"></label>
      <label class="f">โปรตีน (g)<input class="in" id="tP" inputmode="numeric" value="${esc(t.p ?? '')}"></label><label class="f">คาร์บ (g)<input class="in" id="tC" inputmode="numeric" value="${esc(t.c ?? '')}"></label><label class="f">ไขมัน (g)<input class="in" id="tF" inputmode="numeric" value="${esc(t.f ?? '')}"></label><label class="f">วันเทรน: คาร์บเพิ่ม (g)<input class="in" id="tX" inputmode="numeric" value="${esc(t.trainC ?? '')}" placeholder="เช่น 45"></label></div>
      <p class="xs muted" style="margin:0">วันเทรนคือวันที่มีนัดเทรน หรือวันที่โค้ชกดเลือกในแท็บวันนี้ของลูกค้า วันนั้นเป้าคาร์บและพลังงานเพิ่มให้อัตโนมัติ (คาร์บ 1 g = 4 kcal) เว้นว่างถ้าไม่ต้องการ</p>
      <label class="row small" style="min-height:44px"><input type="checkbox" id="tB" ${t.addBurn !== false ? 'checked' : ''} style="width:22px;height:22px;accent-color:#14202E"> นับแคลที่เผาผลาญคืนให้ลูกค้า</label>
      <button class="btn pri block" data-act="saveTargets">บันทึกเป้าหมาย</button>`, { kind: 'targets' });
  },
  saveTargets: async () => {
    const t = { kcal: num($('#tK').value), water: num($('#tW').value), p: num($('#tP').value), c: num($('#tC').value), f: num($('#tF').value), trainC: num($('#tX').value), addBurn: $('#tB').checked };
    Object.keys(t).forEach(k => t[k] == null && delete t[k]);
    await fb.updateDoc(D('people', S.view), { targets: t }); S.cache.delete('p:' + S.view); closeSheet(); toast('บันทึกเป้าหมายแล้ว'); render();
  },
  addAct: openAddAct,
  openRpt: el => openRpt(el.dataset.id), saveRpt, clearRpt, openReply: el => openReply(el.dataset.id), saveReply,
  replyAdd: el => { const t = $('#rReply'); if (!t) return; t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + el.dataset.v; t.focus(); },
  rptFeel: el => { if (sheet.kind === 'act') readActForm(); else readRpt(); const v = +el.dataset.v; sheet.rpt.feel = sheet.rpt.feel === v ? 0 : v; rptRefresh(); },
  rptPainOn: () => { if (sheet.kind === 'act') readActForm(); else readRpt(); sheet.rpt.painOn = !sheet.rpt.painOn; rptRefresh(); },
  rptArea: el => { if (sheet.kind === 'act') readActForm(); else readRpt(); const a = sheet.rpt.pain.areas, v = el.dataset.v; sheet.rpt.pain.areas = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; rptRefresh(); },
  rptKind: el => { if (sheet.kind === 'act') readActForm(); else readRpt(); const a = sheet.rpt.pain.kinds, v = el.dataset.v; sheet.rpt.pain.kinds = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; rptRefresh(); },
  rptSide: el => { if (sheet.kind === 'act') readActForm(); else readRpt(); sheet.rpt.pain.side = sheet.rpt.pain.side === el.dataset.v ? '' : el.dataset.v; rptRefresh(); },
  rptWhen: el => { if (sheet.kind === 'act') readActForm(); else readRpt(); sheet.rpt.pain.when = sheet.rpt.pain.when === el.dataset.v ? '' : el.dataset.v; rptRefresh(); },
  rptLv: el => { if (sheet.kind === 'act') readActForm(); else readRpt(); sheet.rpt.pain.lv = +el.dataset.v; rptRefresh(); },
  actType: el => { readActForm(); sheet.type = el.dataset.v; refreshSheet(actSheetBody()); fillThumbs($('#sheetBody')); },
  actMode: el => { readActForm(); sheet.mode = el.dataset.v; refreshSheet(actSheetBody()); fillThumbs($('#sheetBody')); },
  saveAct,
  aiWatch: async el => {
    readActForm(); el.disabled = true; el.textContent = 'AI กำลังอ่านรูป…';
    try {
      const r = await aiRead('watch', sheet.lastImg);
      if (r.activity && ACT[r.activity]) sheet.type = r.activity;
      if (num(r.minutes)) sheet.min = Math.round(num(r.minutes));
      if (num(r.kcal)) { sheet.kcal = Math.round(num(r.kcal)); sheet.mode = 'manual'; }
      sheet.aiMsg = (num(r.minutes) || num(r.kcal)) ? `AI กรอกให้แล้ว ${num(r.minutes) ? Math.round(num(r.minutes)) + ' นาที' : ''} ${num(r.kcal) ? '· ' + Math.round(num(r.kcal)) + ' kcal' : ''} ตรวจก่อนบันทึก` : 'AI อ่านตัวเลขจากรูปนี้ไม่ได้ กรอกเองได้เลย';
    } catch (err) { console.error(err); sheet.aiMsg = 'AI อ่านไม่สำเร็จ (' + (err.message || err).toString().slice(0, 60) + ')'; }
    refreshSheet(actSheetBody()); fillThumbs($('#sheetBody'));
  },
  rmAct: async el => { if (!confirm('ลบกิจกรรมนี้?')) return; await fb.deleteDoc(D('people', S.view, 'activities', el.dataset.id)); render(); },
  wkSel: el => { ui.wkSel = +el.dataset.v; render(); },
  addBody: async el => {
    const mode = el.dataset.v; let prev = null;
    if (mode === 'meas') { const rows = await bodyRows(S.view).catch(() => []); prev = {}; for (const [k] of CIRC_FORM) for (let i = rows.length - 1; i >= 0; i--) if (num(rows[i][k]) != null) { prev[k] = num(rows[i][k]); break; } }
    openSheet({ scan: 'เพิ่มผลสแกน', meas: 'วัดสัดส่วน', weight: 'บันทึกน้ำหนัก' }[mode] || 'บันทึกน้ำหนัก', '', { kind: 'body', mode, unit: prefGet('lu', 'cm'), wu: prefGet('wu', 'kg'), prev, prevHint: prev && Object.keys(prev).length > 0, v: { date: todayStr() }, ph: [], lastImg: null }); refreshSheet(bodySheetBody()); fillThumbs($('#sheetBody'));
  },
  measUnit: el => {
    readBodyForm(); const to = el.dataset.v; if (sheet.unit === to) return;
    for (const [k] of CIRC_FORM) { const v = num(sheet.v[k]); if (v != null) sheet.v[k] = String(to === 'in' ? r1(v / IN) : r1(v * IN)); }
    sheet.unit = to; prefSet('lu', to); refreshSheet(bodySheetBody()); fillThumbs($('#sheetBody'));
  },
  wUnit: el => {
    readBodyForm(); const to = el.dataset.v; if ((sheet.wu || 'kg') === to) return;
    for (const k of W_KEYS) { const v = num(sheet.v[k]); if (v != null) sheet.v[k] = String(to === 'lb' ? r1(v / LB) : r1(v * LB)); }
    sheet.wu = to; prefSet('wu', to); refreshSheet(bodySheetBody()); fillThumbs($('#sheetBody'));
  },
  aiInbody: async el => {
    readBodyForm(); el.disabled = true; el.textContent = 'AI กำลังอ่านใบผล…';
    try {
      const r = await aiRead('inbody', sheet.lastImg); const keys = [];
      if (sheet.wu === 'lb') { for (const k of W_KEYS) { const v = num(sheet.v[k]); if (v != null) sheet.v[k] = String(r1(v * LB)); } sheet.wu = 'kg'; } // ใบ InBody พิมพ์เป็น kg
      for (const [k] of BODY_FIELDS) if (num(r[k]) != null) { sheet.v[k] = num(r[k]); keys.push(k); }
      if (r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date)) sheet.v.date = r.date;
      sheet.aiKeys = keys; sheet.aiMsg = keys.length ? `AI กรอกให้แล้ว ${keys.length} ช่อง` : 'AI อ่านตัวเลขจากรูปนี้ไม่ได้ กรอกเองได้เลย';
    } catch (err) { console.error(err); sheet.aiMsg = 'AI อ่านไม่สำเร็จ (' + (err.message || err).toString().slice(0, 60) + ')'; }
    refreshSheet(bodySheetBody()); fillThumbs($('#sheetBody'));
  },
  saveBody,
  pgQuick: el => {
    const d = ui.pgDates || []; if (d.length < 2) return; const v = el.dataset.v; const B = d[d.length - 1]; let A = d[0];
    if (v === 'prev') A = d[d.length - 2];
    else if (v === '30' || v === '90') { const from = addDays(todayStr(), -(+v)); A = d.find(x => x >= from) || d[d.length - 2]; if (A === B) A = d[d.length - 2]; }
    ui.pgA = A; ui.pgB = B; render();
  },
  planInfo: () => openPlanInfo(),
  planSex: el => { sheet.sex = el.dataset.v; document.querySelectorAll('[data-act="planSex"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === sheet.sex))); },
  planFocus: el => { sheet.focus = el.dataset.v; document.querySelectorAll('[data-act="planFocus"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === sheet.focus))); },
  planInfoSave: async () => {
    const info = { sex: sheet.sex || null, height: num($('#piH').value), goalSmm: num($('#piS').value), goalFatPct: num($('#piF').value), coachTdee: num($('#piT').value), focus: sheet.focus || null };
    Object.keys(info).forEach(k => info[k] == null && delete info[k]);
    await savePlanDoc(S.view, d => ({ ...d, info })); closeSheet(); toast('บันทึกข้อมูลแล้ว'); render();
  },
  planSave: async () => {
    const c = ui.planCur; if (!c || c.pid !== S.view) return; const an = c.an;
    const plan = { start: todayStr(), base: c.L.date, nextScan: c.nextScan, by: S.me.name || '', t: Date.now(), kcal: an.kcal, addBurn: an.addBurn, total: an.total, p: an.prot, c: an.carb, f: an.fatG, water: an.water, strengthWk: an.strengthT, cardioMin: an.cardioT, target: an.tg };
    Object.keys(plan).forEach(k => plan[k] == null && delete plan[k]);
    await savePlanDoc(S.view, d => ({ ...d, list: [...d.list.filter(x => x.base !== plan.base), plan].slice(-24) }));
    toast('บันทึกแผนแล้ว ระบบจะติดตามจนถึงวันวัด InBody ครั้งหน้า', 3500); render();
  },
  planApply: async () => {
    const c = ui.planCur; if (!c || c.pid !== S.view || !isStaff()) return; const an = c.an;
    if (!an.kcal) return toast('ยังคำนวณพลังงานไม่ได้ ต้องมีค่า BMR หรือมวลไขมันในผล InBody');
    if (!confirm(`ตั้งเป้าอาหารใหม่: ${n0(an.kcal)} kcal · โปรตีน ${an.prot} g · คาร์บ ${an.carb} g · ไขมัน ${an.fatG} g · น้ำ ${n0(an.water)} มล.?`)) return;
    const p = await person(S.view, true); const t = { ...(p.targets || {}), kcal: an.kcal, p: an.prot, c: an.carb, f: an.fatG, water: an.water, addBurn: an.addBurn };
    await fb.updateDoc(D('people', S.view), { targets: t }); S.cache.delete('p:' + S.view); toast('ตั้งเป้าอาหารใหม่แล้ว'); render();
  },
  planCopy: async () => {
    const c = ui.planCur; if (!c) return; const txt = planText(c.name, c.L, c.an, c.nextScan);
    try { await navigator.clipboard.writeText(txt); toast('คัดลอกแล้ว วางในแชท LINE ส่งโค้ชได้เลย'); }
    catch (e) { openSheet('สรุปแผน', `<textarea class="in" style="min-height:320px" readonly>${esc(txt)}</textarea><p class="xs muted" style="margin:0">กดค้างที่ข้อความเพื่อคัดลอก</p>`); }
  },
  backup: el => runBackup(el.dataset.v),
  rmBody: async el => { if (!confirm('ลบรายการนี้?')) return; await fb.deleteDoc(D('people', S.view, 'body', el.dataset.id)); render(); },
  rmPhoto: el => { const i = +el.dataset.i; if (sheet?.ph && sheet.kind === 'food' && sheet.mode === 'label') { labRead(); sheet.ph.splice(i, 1); redrawFood(); } else if (sheet?.ph && sheet.kind === 'food' && sheet.mode === 'plate') { plRead(); sheet.ph.splice(i, 1); redrawFood(); } else if (sheet?.ph) { sheet.ph.splice(i, 1); $('#thumbs').outerHTML = photoPickerKeep(); fillThumbs($('#sheetBody')); } else if (ui.log) { logForm(); const [gone] = ui.log.ph.splice(i, 1); if (ui.log.newVids?.includes(gone)) { ui.log.newVids = ui.log.newVids.filter(x => x !== gone); dropVideo(gone); } render(); } },
  viewPhoto: el => openViewer((el.dataset.set || el.dataset.id).split(',').filter(Boolean), +el.dataset.i || 0),
  lbBg: () => {},
  lbClose: () => closeViewer(),
  lbNav: el => navViewer(+el.dataset.d),
  lbZoom: el => el.classList.toggle('zoom'),
  newSession: openNewSession, saveSession,
  cancelSession: async el => { if (!confirm('ยกเลิกนัดนี้?')) return; await fb.updateDoc(D('sessions', el.dataset.id), { status: 'cancelled', trainerPid: S.me.pid }); render(); },
  logSession: async el => { const s = await get(D('sessions', el.dataset.id)); await startLog(s); },
  logAdhoc: async () => { const mid = $('#lgMember').value; const m = await person(mid); await startLog({ memberPid: mid, memberName: m.name, date: $('#lgDate').value, time: $('#lgTime').value || nowHM(), type: 'Full body' }); },
  logCancel: () => { if (confirm('ยกเลิกการบันทึกนี้?')) { (ui.log?.newVids || []).forEach(dropVideo); ui.log = null; render(); } },
  vidGo: () => vidGo(),
  vidUseNow: () => { const v = $('#vidPrev'), inp = $('#vidStart'); if (!v || !inp || !sheet) return; const mx = Math.max(0, Math.floor((sheet.dur || 0) - VID.maxSec)); inp.value = Math.min(mx, Math.floor(v.currentTime || 0)); toast(`เริ่มที่วินาทีที่ ${inp.value}`, 1500); },
  logType: el => { logForm(); const L = ui.log, t = el.dataset.v; L.types = L.types.includes(t) ? L.types.filter(x => x !== t) : [...L.types, t]; render(); },
  nsType: el => { const t = el.dataset.v; sheet.types = sheet.types.includes(t) ? sheet.types.filter(x => x !== t) : [...sheet.types, t]; const b = $('#nsTypes'); if (b) b.innerHTML = SESSION_TYPES.map(x => typeChip(x, sheet.types.includes(x), 'nsType')).join(''); },
  logPicking: async () => { logForm(); ui.log.picking = !ui.log.picking; ui.log.q = ''; if (ui.log.picking) { ui.log.filt = 'day'; await loadMoveLib(); } render(); if (ui.log?.picking) $('#logCustom')?.focus(); },
  logFilt: el => { ui.log.filt = el.dataset.v; refreshMovePick(); },
  logAddSel: () => addSelectedMoves(),
  logSelClear: () => { ui.log.sel = []; refreshMovePick(); },
  logUnit: el => { logForm(); const m = ui.log.moves[+el.dataset.i]; const to = el.dataset.v; if ((m.u || 'kg') === to) return; m.sets.forEach(x => { if (wPlain(x.w)) { const w = num(x.w); if (w) x.w = r1(to === 'lb' ? w / LB : w * LB); } else if (wNums(x.w).length) x.w = wConv(x.w, to === 'lb'); }); m.u = to; ui.log.unit = to; render(); },
  logPick: el => toggleMove(el.dataset.v),
  logCustom: () => addCustomMove($('#logCustom')?.value || ui.log.q),
  moveForget: el => {
    const k = moveKey(el.dataset.v); if (!S.moveLib || !confirm(`ลืมชื่อท่า “${el.dataset.v}”? (ผลเทรนเก่าที่ใช้ชื่อนี้ยังอยู่ครบ)`)) return;
    S.moveLib.names = S.moveLib.names.filter(n => moveKey(n) !== k); if (!S.moveLib.hidden.includes(k)) S.moveLib.hidden.push(k);
    if (ui.log?.sel) ui.log.sel = ui.log.sel.filter(x => moveKey(x) !== k);
    saveMoveLib(); refreshMovePick();
  },
  logAddSet: el => { logForm(); const m = ui.log.moves[+el.dataset.i]; const l = m.sets[m.sets.length - 1] || { r: 10, w: 0 }; m.sets.push({ ...l }); render(); },
  logRmSet: el => { logForm(); ui.log.moves[+el.dataset.mi].sets.splice(+el.dataset.si, 1); render(); },
  logRmMove: el => { logForm(); if (confirm('ลบท่านี้?')) { ui.log.moves.splice(+el.dataset.i, 1); render(); } },
  logSave: saveLog,
  copyDigest: async () => { try { await navigator.clipboard.writeText(ui.digest || ''); toast('คัดลอกแล้ว ไปวางใน LINE ได้เลย'); } catch (e) { toast('คัดลอกไม่ได้ ลองกดค้างที่ข้อความแทน'); } },
  newAccount: el => openNewAccount(el.dataset.v),
  regenPw: () => { $('#naPw').value = genPw(); },
  createAccount: el => createAccount(el.dataset.v),
  copyCred: async () => { try { await navigator.clipboard.writeText(sheet.cred); toast('คัดลอกแล้ว'); } catch (e) { toast('คัดลอกไม่ได้ กดค้างที่ข้อความแทน'); } },
  manage: el => openManage(el.dataset.id),
  resetPw: el => resetPw(el.dataset.id),
  toggleActive: async el => { const p = await person(el.dataset.id, true); const tr = p.role === 'trainer'; if (!confirm(p.active ? (tr ? `พักงาน ${p.name}? เข้าแอปไม่ได้จนกว่าจะเปิดอีกครั้ง ลูกค้าของ ${p.name} ยังใช้งานได้ตามปกติ` : `ปิดบัญชี ${p.name}? เข้าใช้งานไม่ได้จนกว่าจะเปิดอีกครั้ง`) : `เปิดใช้งาน ${p.name} อีกครั้ง?`)) return; await fb.updateDoc(D('people', el.dataset.id), { active: !p.active }); S.cache.delete('p:' + el.dataset.id); closeSheet(); toast('บันทึกแล้ว'); render(); },
  moveTrainer: async el => { if (!$('#mgTrainer').value) return toast('เลือกโค้ชก่อน'); const tr = await moveMembers([el.dataset.id], $('#mgTrainer').value); closeSheet(); toast('ย้ายไปดูแลโดย ' + tr.name + ' แล้ว'); render(); },
  moveOne: async el => { const tr = await moveMembers([el.dataset.id], $('#mv_' + el.dataset.id).value); toast('ย้ายไป ' + tr.name + ' แล้ว'); await openManageTrainer(await person(sheet.pid, true)); render(); },
  moveAll: async el => { const ids = sheet.ms.map(m => m.id); const tid = $('#mvAll').value; if (!confirm(`ย้ายลูกค้าทั้งหมด ${ids.length} คน ไปอยู่กับ ${S.cache.get('p:' + tid)?.name || 'เทรนเนอร์ที่เลือก'}?`)) return; const tr = await moveMembers(ids, tid); toast(`ย้าย ${ids.length} คนไป ${tr.name} แล้ว`); await openManageTrainer(await person(el.dataset.id, true)); render(); },
  deleteTrainer: el => deleteTrainer(el.dataset.id),
  toggleHead: async el => {
    const t = await person(el.dataset.id, true); const on = !t.canManageTrainers;
    if (!confirm(on ? `ให้ ${t.name} เป็นหัวหน้าเทรนเนอร์? (ถ้ามีคนอื่นมีสิทธิ์อยู่ จะถูกถอนออก)` : `ถอนสิทธิ์หัวหน้าเทรนเนอร์ของ ${t.name}?`)) return;
    const b = fb.writeBatch(db);
    if (on) (await trainers()).filter(x => x.canManageTrainers && x.id !== t.id).forEach(x => b.update(D('people', x.id), { canManageTrainers: false }));
    b.update(D('people', t.id), { canManageTrainers: on });
    await b.commit(); S.cache.clear(); closeSheet(); toast(on ? t.name + ' เป็นหัวหน้าเทรนเนอร์แล้ว' : 'ถอนสิทธิ์แล้ว'); render();
  },
  lineLink: () => lineLink(),
  lineTest: async () => { const r = await relay('test'); toast(r.ok ? 'ส่งแล้ว เปิด LINE ดูได้เลย' : (r.error || 'ส่งไม่สำเร็จ')); },
  lineDigestTest: async () => { toast('กำลังส่ง…', 8000); const r = await relay('digestTest'); toast(r.ok ? `ส่งสรุป ${r.n} คนเข้า LINE แล้ว` : (r.error || 'ส่งไม่สำเร็จ')); },
  lineUnlink: async el => { if (!confirm('ยกเลิกการเชื่อม LINE? จะไม่ได้รับแจ้งเตือนอีก')) return; const r = await relay('unlink', el.dataset.k ? { k: el.dataset.k } : {}); toast(r.ok ? 'ยกเลิกแล้ว' : (r.error || 'ไม่สำเร็จ')); await refreshLineCard(); },
  // ที่อยู่ที่ LINE ต้องส่งกลับมา (redirect_uri) ต้องตรงกับ Callback URL ในช่อง LINE Login ทุกตัวอักษร ไม่งั้นขึ้น 400 Invalid redirect_uri
  lineCallback: async () => {
    try { const r = await relay('start', { back: location.origin + location.pathname }); if (!r.ok) return toast(r.error || 'อ่านไม่ได้');
      ui.lnCb = new URL(r.url).searchParams.get('redirect_uri') || ''; render();
      try { await navigator.clipboard.writeText(ui.lnCb); toast('คัดลอก Callback URL แล้ว', 4000); } catch (e) { toast('กดค้างที่ลิงก์ใต้ปุ่มเพื่อคัดลอก'); }
    } catch (e) { console.error(e); toast('ติดต่อระบบ LINE ไม่ได้'); }
  },
  accCheck: async () => {
    openSheet('ตรวจสิทธิ์โค้ช', '<p class="small muted">กำลังตรวจทุกคน อาจใช้เวลาสักครู่…</p>', { kind: 'acc' });
    try { const rs = await accScan(); if (sheet?.kind !== 'acc') return; sheet.rs = rs; const w = rs.reduce((a, r) => a + r.wrong.length, 0);
      refreshSheet(`<div class="list">${accReport(rs)}</div>${w ? `<button class="btn gold block" data-act="accFix">ซ่อมรูปที่ผูกผิดคน ${w} รูป</button><p class="xs muted" style="margin:0">ระบบคัดลอกรูปให้เป็นของลูกค้าคนนั้น แล้วเปลี่ยนรายการให้ชี้รูปใหม่ รูปเดิมไม่ถูกลบ</p>` : ''}<p class="xs muted" style="margin:0">ปัญหาเรื่องบัญชีล็อกอินของโค้ช แก้ด้วยแท็บเทรนเนอร์ → จัดการ → ตั้งรหัสผ่านใหม่ แล้วส่งรหัสใหม่ให้โค้ช</p>`);
    } catch (e) { console.error(e); refreshSheet(`<div class="warn">ตรวจไม่สำเร็จ: ${esc(e.code || e.message || e)}</div>`); }
  },
  accFix: async el => {
    if (!sheet?.rs) return; el.disabled = true; el.textContent = 'กำลังซ่อม…';
    try { const { n, skip } = await accFix(sheet.rs); toast(`ซ่อมแล้ว ${n} รูป${skip ? ` (ข้ามคลิป ${skip})` : ''}`, 4000); await ACTS.accCheck(); }
    catch (e) { console.error(e); toast('ซ่อมไม่สำเร็จ: ' + (e.code || e.message)); el.disabled = false; el.textContent = 'ลองซ่อมอีกครั้ง'; }
  },
  lineRefresh: async () => { await refreshLineCard(); toast('ตรวจแล้ว'); },
  alertType: async el => {
    if (S.me.role !== 'owner') return;
    const k = el.dataset.k, t = el.dataset.t, a = alertOf(k, el.dataset.role);
    const types = a.types.includes(t) ? a.types.filter(x => x !== t) : [...a.types, t];
    await saveAlert(k, { on: true, types }); el.setAttribute('aria-pressed', String(types.includes(t))); toast('บันทึกแล้ว', 1200);
  },
  lineTestTo: async el => { const r = await relay('test', { k: el.dataset.k }); toast(r.ok ? 'ส่งแล้ว' : (r.error || 'ส่งไม่สำเร็จ')); },
  saveLine: async () => {
    const c = { lineUrl: $('#lnUrl').value.trim(), lineOn: $('#lnOn').checked };
    if (c.lineUrl && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.lineUrl)) return toast('ลิงก์ต้องเป็น https://script.google.com/macros/s/…/exec');
    await fb.setDoc(D('config', 'app'), c, { merge: true }); Object.assign(S.config, c); line.info = null; toast('บันทึกแล้ว'); await refreshLineCard();
  },
  saveConfig: async () => {
    const c = { name: $('#cfName').value.trim() || 'The Olympic Club by PT-Palm', aiOn: $('#cfAi').checked, aiModel: $('#cfModel').value.trim() || 'gemini-3.5-flash', digestTime: $('#cfTime').value || '21:00', workoutDelayMin: num($('#cfDelay').value) || 60 };
    await fb.setDoc(D('config', 'app'), c, { merge: true }); Object.assign(S.config, c); toast('บันทึกการตั้งค่าแล้ว');
  }
};
function photoPickerKeep() { return `<div class="thumbs" id="thumbs">${thumbsHtml(sheet?.ph, true)}<label class="addthumb">${svg('cam', 22)}แนบรูป<input type="file" accept="image/*" multiple hidden data-act="pickPhoto"></label></div>`; }
async function onChange(e) {
  const el = e.target;
  if (el.dataset?.alertOn && S.me.role === 'owner') {
    const k = el.dataset.alertOn, a = alertOf(k, el.dataset.role);
    try { await saveAlert(k, { on: el.checked, types: a.types }); toast(el.checked ? 'เปิดรับแจ้งเตือนแล้ว' : 'ปิดแจ้งเตือนแล้ว', 1500); render(); } catch (err) { console.error(err); toast('บันทึกไม่สำเร็จ'); el.checked = !el.checked; }
    return;
  }
  if (el.id === 'fMeal' && sheet) { sheet.meal = el.value; return; }
  if (el.dataset?.act === 'pickPhoto' && el.files?.length && sheet?.kind === 'food' && (sheet.mode === 'plate' || sheet.mode === 'label')) {
    const pid = S.view, files = [...el.files], mode = sheet.mode, sh = sheet; el.value = '';
    mode === 'plate' ? plRead() : labRead();
    const ds = []; for (const f of files) { try { ds.push(await compress(f)); } catch (err) { console.error(err); } }
    if (!ds.length) return toast('เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น');
    if (sheet !== sh) return;
    sh.pendImgs = [...(sh.pendImgs || []), ...ds]; if (sheet.mode === mode) redrawFood();
    const prev = sh.phSaving;
    sh.phSaving = (async () => { await prev; for (const d of ds) { try { const id = await savePhoto(pid, d); sh.ph.push(id); (sh.imgMap = sh.imgMap || {})[id] = d; } catch (err) { console.error(err); toast('เก็บรูปไม่สำเร็จ ลองแนบใหม่'); } sh.pendImgs = (sh.pendImgs || []).filter(x => x !== d); } })();
    await sh.phSaving;
    if (sheet === sh && sheet.mode === mode) { mode === 'plate' ? plRead() : labRead(); redrawFood(); }
    return;
  }
  if (el.dataset?.act === 'pickPhoto' && el.files?.length) {
    const pid = S.view; const files = [...el.files]; toast('กำลังแนบรูป…', 8000);
    for (const f of files) { try { const d = await compress(f); const id = await savePhoto(pid, d); sheet.ph.push(id); sheet.lastImg = d; if (sheet.kind === 'food') (sheet.imgMap = sheet.imgMap || {})[id] = d; } catch (err) { console.error(err); toast('แนบรูปไม่สำเร็จ'); } }
    toast('แนบรูปแล้ว');
    if (sheet.kind === 'food' && sheet.mode === 'plate') { plRead(); redrawFood(); if (S.config.aiOn !== false && labImgs().length) await ACTS.plAi(); return; }
    if (sheet.kind === 'food' && sheet.mode === 'label') { labRead(); redrawFood(); if (S.config.aiOn !== false && labImgs().length) await ACTS.labAi(); return; }
    if (sheet.kind === 'act') { readActForm(); refreshSheet(actSheetBody()); }
    else if (sheet.kind === 'body') { readBodyForm(); refreshSheet(bodySheetBody()); }
    else if (sheet.kind === 'food') { $('#thumbs').outerHTML = photoPickerKeep(); }
    fillThumbs($('#sheetBody')); return;
  }
  if (el.dataset?.act === 'pickLogVideo' && el.files?.length) {
    logForm(); const f = el.files[0]; el.value = ''; await openVidSheet(f); return;
  }
  if (el.dataset?.act === 'pickLogPhoto' && el.files?.length) {
    logForm(); toast('กำลังแนบรูป…', 8000);
    for (const f of [...el.files]) { try { const d = await compress(f); ui.log.ph.push(await savePhoto(ui.log.memberPid, d)); } catch (err) { console.error(err); toast('แนบรูปไม่สำเร็จ'); } }
    toast('แนบรูปแล้ว'); render(); return;
  }
  if (el.dataset?.act === 'wkMove') { ui.wkMove = el.value; render(); return; }
  if (el.dataset?.act === 'pgA' || el.dataset?.act === 'pgB') { ui[el.dataset.act] = el.value; render(); return; }
  if (el.dataset?.act === 'pgK') { ui.pgK = el.value; render(); return; }
  if (el.dataset?.set && ui.log) { const m = ui.log.moves[+el.dataset.mi]; m.sets[+el.dataset.si][el.dataset.set] = el.value;
    if (el.dataset.set === 'w') convHint(el, m);
    return; }
  if ((el.id === 'mpRiceG' || el.id === 'mpAte' || el.dataset?.mtk != null) && sheet) { mpReadInputs(); redrawFood(); return; }
  if ((el.id === 'bgG' || el.id === 'bgAte' || el.dataset?.bgq != null) && sheet?.bg) { bgRead(); redrawFood(); return; }
  if (el.dataset?.mxg != null && sheet?.mx) { mxRead(); redrawFood(); return; }
  if (el.id === 'hQty' && sheet) { sheet.hq = el.value; const pos = el.selectionStart; redrawFood(); const n = $('#hQty'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { } } return; }
  if (el.id === 'fQty' && sheet) { sheet.qty = el.value; refreshSheet(foodSheetBody()); fillThumbs($('#sheetBody')); return; }
  if ((el.id === 'aMin') && sheet?.kind === 'act' && sheet.mode === 'auto') { readActForm(); refreshSheet(actSheetBody()); fillThumbs($('#sheetBody')); }
}
function onInput(e) {
  const el = e.target;
  if (el.dataset?.bf && sheet?.kind === 'body') { sheet.v[el.dataset.bf] = el.value; const sp = document.querySelector(`[data-bconv="${el.dataset.bf}"]`); if (sp) sp.innerHTML = bodyConv(sheet, el.dataset.bf, el.value) || '&nbsp;'; return; }
  if (el.id === 'myNote') { ui.noteDraft = { pid: S.view, ds: ui.date, v: el.value }; return; }
  if (el.id === 'logCustom' && ui.log) { ui.log.q = el.value; refreshMovePick(); return; }
  if (el.id === 'mxSearch' && sheet) { mxRead(); mxState().q = el.value; const pos = el.selectionStart; redrawFood(); const n = $('#mxSearch'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { } return; }
  if (el.id === 'mxName' && sheet?.mx) { sheet.mx.name = el.value; return; }
  if (el.dataset?.lab && sheet?.lab) { labLive(el); return; }
  if (el.dataset?.pl != null && sheet?.pl) { plInput(el); return; }
  if (el.id === 'plHint' && sheet?.pl) { const was = !(sheet.pl.hint || '').trim(); sheet.pl.hint = el.value; const b = document.querySelector('[data-act="plAi"]'); if (b && was !== !el.value.trim() && !sheet.pl.busy) { b.disabled = !labImgs().length && !el.value.trim(); } return; }
  if (el.id === 'labLq' && sheet?.lab) { labRead(); const pos = el.selectionStart; redrawFood(); const n = $('#labLq'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { } } return; }
  if (el.id === 'fSearch' && sheet) { sheet.q = el.value; sheet.pick = null; const pos = el.selectionStart; refreshSheet(foodSheetBody()); fillThumbs($('#sheetBody')); const n = $('#fSearch'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { } }
  if (el.dataset?.set && ui.log) { const m = ui.log.moves[+el.dataset.mi]; m.sets[+el.dataset.si][el.dataset.set] = el.value; if (el.dataset.set === 'w') convHint(el, m); }
}
function onKey(e) {
  if (document.getElementById('viewer')) { if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowLeft') navViewer(-1); else if (e.key === 'ArrowRight') navViewer(1); return; }
  if (e.key === 'Enter' && (e.target.id === 'lgPass' || e.target.id === 'lgUser')) doLogin();
  if (e.key === 'Enter' && e.target.id === 'logCustom' && ui.log && !e.isComposing) { e.preventDefault(); const q = moveKey(e.target.value); if (!q) return; const hit = [...(S.moveLib?.names || []), ...MOVES].find(n => moveKey(n) === q); if (hit) { if (!ui.log.moves.some(m => moveKey(m.name) === q) && !(ui.log.sel || []).some(x => moveKey(x) === q)) ui.log.sel = [...(ui.log.sel || []), hit]; ui.log.q = ''; e.target.value = ''; refreshMovePick(); } else addCustomMove(e.target.value); }
  if (e.key === 'Enter' && ['cpOld', 'cpNew', 'cpNew2'].includes(e.target.id)) { e.preventDefault(); if (e.target.id === 'cpNew2') savePw(); else $(e.target.id === 'cpOld' ? '#cpNew' : '#cpNew2')?.focus(); } if (e.key === 'Escape' && sheet) closeSheet(); }

export const __test = { vid: { VID, vidRecord, saveVideo, videoUrl, recMime, vidProbe, openVidSheet, vidGo, dropVideo, markVid, openViewer }, S, ui, dayTotals, foodCalc, labApply, labPack, labState, ACTS, onClick, setSheet: x => { sheet = x; }, getSheet: () => sheet, foodSheetBody, digestText, addDays, weekStart, thDate, lineChart, render, ACTS, onInput, onChange, setFb: (f, d, a) => { fb = f; db = d; auth = a; } };
if (typeof window !== 'undefined' && !window.__NO_BOOT__) {
  document.addEventListener('click', onClick); document.addEventListener('change', onChange); document.addEventListener('input', onInput); document.addEventListener('keydown', onKey);
  boot();
  // แจ้งเมื่อมีเวอร์ชันใหม่ (หน้าเก่าที่เปิดค้างไว้ หรือเบราว์เซอร์จำไฟล์เก่า)
  const MYV = (import.meta.url.match(/[?&]v=([\w-]+)/) || [])[1];
  const checkUpdate = async () => {
    if (!MYV || document.getElementById('updBar')) return;
    try {
      const h = await (await fetch('index.html?_=' + Date.now(), { cache: 'no-store' })).text();
      const v = (h.match(/app\.js\?v=([\w-]+)/) || [])[1];
      if (v && v !== MYV) {
        const b = document.createElement('button'); b.id = 'updBar'; b.type = 'button';
        b.textContent = 'มีเวอร์ชันใหม่ · แตะเพื่ออัปเดต';
        b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top));z-index:9999;border:3px solid #1E2235;border-radius:16px;padding:12px 20px;background:#FFC93C;color:#1E2235;font:inherit;font-weight:700;box-shadow:4px 4px 0 #1E2235;cursor:pointer';
        b.onclick = () => { if (ui.log && !confirm('ยังมีผลเทรนที่กรอกค้างอยู่ อัปเดตตอนนี้ข้อมูลที่ยังไม่บันทึกจะหาย ต้องการอัปเดตเลยไหม?')) return; const q = new URLSearchParams(location.search); q.set('u', v); location.replace(location.pathname + '?' + q + location.hash); };
        document.body.appendChild(b);
      }
    } catch { /* ออฟไลน์ ข้ามไป */ }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
  setInterval(checkUpdate, 5 * 60000); setTimeout(checkUpdate, 15000);
}
