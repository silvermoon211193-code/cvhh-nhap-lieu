(function(){var V='2.56.1';function goCu(ids){ids.forEach(function(i){var e=document.getElementById(i);if(e){e.style.display='none';e.remove();}});}if(location.hostname.indexOf('qlvr.vimawa')>=0){if(window.__cvhhQlvr&&window.__cvhhVQ!==V){goCu(['qv-panel','qv-btn']);window.__cvhhQlvr=false;}if(!window.__cvhhQlvr){
(function () {
'use strict';
const CVHH_PUB = {"kty":"EC","x":"LnWgP6Gkwn2fn6nBmKf6TyegNZtITJhjzvIBkVtfX7k","y":"roDB0LzPozoTwnnY6oTbcjnegX4XxU_DFv-zyWqFuMc","crv":"P-256"};
const LS_MA = 'cvhh_ma_cap_quyen';
const b64uBytes = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const homNay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
async function kiemMa(ma) {
try {
const [p, sg] = String(ma || '').trim().split('.');
if (!p || !sg) return { ok: false, err: 'Chưa có mã cấp quyền' };
const key = await crypto.subtle.importKey('jwk', CVHH_PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
const dung = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64uBytes(sg), new TextEncoder().encode(p));
if (!dung) return { ok: false, err: 'Mã không hợp lệ' };
const o = JSON.parse(new TextDecoder().decode(b64uBytes(p)));
if (o.e && o.e < homNay()) return Object.assign({ ok: false, err: 'Mã đã hết hạn từ ' + o.e.split('-').reverse().join('/') }, o);
return Object.assign({ ok: true }, o);
} catch (e) { return { ok: false, err: 'Mã không hợp lệ' }; }
}
const layMa = () => { try { return localStorage.getItem(LS_MA) || ''; } catch (e) { return ''; } };
const luuMa = (m) => { try { localStorage.setItem(LS_MA, String(m).trim()); } catch (e) { } };
const PHIEU_PHUT = 30;
async function quyenQLVR(d) {
if (!d || !d.ma || !d.t) return { ok: false, err: 'Chưa có phiếu từ CSDL Tàu' };
const r = await kiemMa(d.ma);
if (!r.ok) return r;
if (!r.h) return { ok: false, err: 'Mã cũ chưa có mật khẩu' };
if (d.u && String(d.u).toUpperCase() !== String(r.u).toUpperCase()) return { ok: false, err: 'Phiếu không khớp tài khoản' };
const tuoi = Date.now() - d.t;
if (tuoi < -5 * 60000 || tuoi > PHIEU_PHUT * 60000) return { ok: false, err: 'Phiếu từ CSDL Tàu đã quá ' + PHIEU_PHUT + ' phút' };
if (!(d.ph > Date.now())) return { ok: false, err: 'Phiên đăng nhập CSDL Tàu đã hết hoặc đã Thoát' };
return r;
}
try { localStorage.removeItem('cvhh_ma_cap_quyen'); } catch (e) { }
if (window.__cvhhQlvr) return;
window.__cvhhQlvr = true;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
const C = (n) => document.querySelector('.vuejx_comp___' + n);
const shown = (e) => !!(e && e.offsetParent !== null);
const mark = (e, c) => { if (e) { e.style.outline = '3px solid ' + c; e.style.outlineOffset = '1px'; } };
const crewCount = (side) => { const c = C('CapPhep' + side + '___DanhSachThuyenVien'); return c ? c.querySelectorAll('tbody tr').length : 0; };
const searchBox = () => [...document.querySelectorAll('input')].find((i) => i.placeholder && i.placeholder.indexOf('Tìm kiếm theo từ kho') === 0 && i.offsetParent !== null);
let note = () => {};
function fireText(inp, v) {
inp.focus(); setter.call(inp, v);
inp.dispatchEvent(new Event('input', { bubbles: true }));
inp.dispatchEvent(new Event('change', { bubbles: true }));
}
function enter(inp) { ['keydown', 'keypress', 'keyup'].forEach((t) => inp.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }))); }
function curText(comp) {
const lab = ((comp.querySelector('label') || {}).innerText || '').trim();
let t = (comp.innerText || '').trim();
if (lab && t.indexOf(lab) === 0) t = t.slice(lab.length);
t = t.replace(/^\s*\*\s*/, '').trim();
if (!t) { const i = [...comp.querySelectorAll('input')].find((x) => x.offsetParent !== null && x.type !== 'hidden'); t = (i && i.value) || ''; }
const ph = [...comp.querySelectorAll('input')].map((x) => x.placeholder).filter(Boolean);
return ph.indexOf(t) >= 0 ? '' : t.trim();
}
function ddBelongs(comp, strict) {
const s = searchBox(); if (!s) return false;
if (!strict && window.__cvhhLastClick && comp.contains(window.__cvhhLastClick)) return true;
const box = (comp.querySelector('.n-input') || comp).getBoundingClientRect(), r = s.getBoundingClientRect();
return Math.abs(r.left - box.left) < 60 && (Math.abs(r.top - box.bottom) < 90 || Math.abs(box.top - r.bottom) < 400);
}
function closeDD() { document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); document.body.click(); }
const khop = (prefix) => (typeof prefix === 'function' ? prefix : (t) => norm(t).indexOf(norm(prefix)) === 0);
const dungHet = (want) => (t) => norm(t).replace(/\s/g, '') === norm(want).replace(/\s/g, '');
async function selectIn(comp, query, prefix) {
const ok = khop(prefix);
const sb = searchBox(); sb.focus(); fireText(sb, query); enter(sb);
const dsMuc = () => [...document.querySelectorAll('.dropdown_content_container .options_wrap .item')].filter(shown);
let items = [], it = null;
for (let i = 0; i < 18; i++) {
await sleep(100); items = dsMuc(); it = items.find((x) => ok(x.textContent));
if (it && i >= 2) break;
}
if (!it && items.length === 1 && typeof prefix !== 'function') it = items[0];
if (!it) { closeDD(); mark(comp, '#e53935'); return 'CẦN CHỌN TAY (' + items.length + ' kết quả)'; }
const t = it.textContent.trim(); (it.querySelector('.grow') || it).click();
for (let i = 0; i < 10 && !ok(curText(comp)); i++) await sleep(90);
mark(comp, '#f5c400'); return 'đã chọn: ' + t.slice(0, 40);
}
const pending = [];
document.addEventListener('mousedown', (e) => { if (e.isTrusted) window.__cvhhLastClick = e.target; }, true);
function updNote() {
const p = pending.filter((x) => !x.done);
note(p.length ? '👉 Bấm 1 lần vào ô viền đỏ: ' + p.map((x) => '"' + x.label + '"').join(', ') + ' – script tự chọn ' + p.map((x) => x.query).join(', ') + '.' : '');
}
async function pick(compName, label, query, prefix, after, force) {
const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
if (!force && khop(prefix)(curText(comp))) { comp.style.outline = ''; return 'đã đúng sẵn'; }
const inp = comp.querySelector('input');
inp.blur(); await sleep(60); inp.focus(); inp.click();
for (let i = 0; i < 7 && !searchBox(); i++) await sleep(100);
if (searchBox()) { if (ddBelongs(comp, true)) { const r = await selectIn(comp, query, prefix); if (after) await after(); return r; } closeDD(); await sleep(300); }
mark(comp, '#e53935');
const job = { label, query, done: false };
pending.push(job); updNote();
(async () => {
for (let i = 0; i < 1500 && !job.done; i++) {
await sleep(400);
const cc = C(compName);
if (!cc) continue;
if (cc.style.outline.indexOf('3px') < 0) mark(cc, '#e53935');
if (!force && khop(prefix)(curText(cc))) { job.done = true; mark(cc, '#f5c400'); break; }
if (searchBox() && ddBelongs(cc, false)) {
await selectIn(cc, query, prefix); window.__cvhhLastClick = null;
await sleep(300);
const c2 = C(compName);
if (c2 && khop(prefix)(curText(c2))) { job.done = true; c2.style.outline = ''; mark(c2, '#f5c400'); if (after) await after(); break; }
closeDD();
}
}
updNote();
})();
return 'chờ bạn bấm 1 lần vào ô (viền đỏ) – script tự chọn ' + query;
}
async function clearSel(compName) {
const comp = C(compName); if (!shown(comp)) return 'ẩn';
const x = comp.querySelector('.n-base-clear'); if (x && curText(comp)) { x.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); x.click(); await sleep(400); }
return curText(comp) ? 'CHƯA XOÁ ĐƯỢC' : 'để trống';
}
async function textKhongEnter(compName, v) {
const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
const i = comp.querySelector('input,textarea'); if (!i || i.disabled) return 'ô khoá';
fireText(i, v); await sleep(200); mark(comp, '#f5c400'); return 'đã điền ' + v;
}
async function text(compName, v) {
const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
const i = comp.querySelector('input,textarea'); if (!i || i.disabled) return 'ô khoá';
fireText(i, v); enter(i); await sleep(120); i.blur(); await sleep(150); mark(comp, '#f5c400'); return v === '' ? 'để trống' : 'đã điền ' + v;
}
async function dateText(compName, v) {
const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
for (let k = 0; k < 3; k++) {
await text(compName, v);
await sleep(150);
const ok = [...document.querySelectorAll('button')].find((b) => /^(confirm|xác nhận|ok|đồng ý)$/i.test(b.textContent.trim()) && b.offsetParent !== null && b.closest('.n-date-panel, [class*="date-panel"], [class*="picker"]'));
if (ok) ok.click(); else document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
const i = comp.querySelector('input');
for (let j = 0; j < 10 && !(i && i.value.trim() === v); j++) await sleep(100);
if (i && i.value.trim() === v) { mark(comp, '#f5c400'); return 'đã điền ' + v; }
}
mark(comp, '#e53935');
const i = comp.querySelector('input');
return '⚠️ CHƯA NHẬN (đang hiện ' + ((i && i.value) || 'trống') + ') – điền tay ' + v;
}
async function setSwitch(idx, on) {
const labs = [...C('LuaChonMienVaoRoi').querySelectorAll('label.wrap___switch_color')];
const sideComp = idx === 0 ? C('CapPhepVao___VaoCang') : C('CapPhepRoi___TuCang');
if (shown(sideComp) !== on) { labs[idx].click(); for (let i = 0; i < 12 && shown(sideComp) !== on; i++) await sleep(100); await sleep(150); }
return (shown(idx === 0 ? C('CapPhepVao___VaoCang') : C('CapPhepRoi___TuCang')) === on) ? (on ? 'bật' : 'tắt') : 'LỖI';
}
const tg = (s) => { const m = (s || '').match(/(\d{2}):(\d{2})\s+(\d{2}\/\d{2}\/\d{4})/); return m ? m[3] + ' ' + m[1] + ':' + m[2] : ''; };
const num = (s) => (s || '').replace(/\./g, '').replace(',', '.').trim();
function vueComp(compName) {
const target = C(compName), r = document.getElementById('app_root_view');
if (!target || !r || !r._vnode) return null;
let res = null;
const walk = (vn) => {
if (!vn || typeof vn !== 'object' || res) return;
if (vn.component) {
const ci = vn.component, el = ci.subTree && ci.subTree.el;
if (el && el.nodeType === 1 && target.contains(el) && ci.props && 'item' in ci.props && ci.vnode.props && typeof ci.vnode.props['onUpdate:modelValue'] === 'function') { res = ci; return; }
walk(ci.subTree); return;
}
if (vn.suspense) walk(vn.suspense.activeBranch);
if (Array.isArray(vn.children)) vn.children.forEach(walk);
};
try { walk(r._vnode); } catch (e) { }
return res;
}
const laBenThan = (x) => /b[ếe]n\s*c[ảa]ng\s*than|c[ầa]u\s*\d{2}[.,]?\d{3}\s*dwt|c[ầa]u\s*(?:c[ảa]ng\s*)?than\s*c[ẩa]m\s*ph[ảa]/i.test(String(x || ''));
const sepCang = (v) => (norm(String(v || '')).indexOf('ben cang than') === 0 ? '' : '-');
const cangQ = (d) => (laBenThan(d && d.khu) || laBenThan(d && d.viTri) ? 'Bến cảng than Cẩm Phả' : String((d && d.viTri) || '').trim());
const LS_CANG = 'cvhh_cang_qlvr';
const COT_CANG = ['MaDinhDanh', 'TenGoi', 'type', 'CoQuanQuanLy.MaDinhDanh', 'CoQuanQuanLy.TenGoi', 'CoQuanQuanLy.CoQuanQuanLy.MaDinhDanh', 'CoQuanQuanLy.CoQuanQuanLy.TenGoi', 'BenCang'];
async function timCang(viTri) {
const vt = String(viTri || '').trim(), key = norm(vt).replace(/\s/g, '');
if (!vt) return null;
let cache = {}; try { cache = JSON.parse(localStorage.getItem(LS_CANG) || '{}'); } catch (e) { }
if (cache[key] && cache[key].MaDinhDanh) return cache[key];
const vx = window.vuejx; if (!vx || typeof vx.search !== 'function') return null;
let ds = [];
const sp = sepCang(vt);
for (const tienTo of [...new Set([vt + sp, vt.toUpperCase() + sp])]) {
try {
const r = await vx.search('T_CangBenThuyNoiDia', COT_CANG.map((c) => c + '.raw'), null, [{ bool: { must: { exists: { field: 'MaDinhDanh' } } } }, { prefix: { 'TenGoi.keyword': tienTo } }], [...COT_CANG, 'TrangThaiDuLieu'], [{ 'MaMuc.keyword': 'asc' }], null, 40, null, 40, 40, undefined);
ds = ((r && r.dataResults) || []).map((x) => { const o = Object.assign({}, x._source, { _id: x._id }); delete o.TrangThaiDuLieu; return o; })
.filter((o) => o.MaDinhDanh && norm(o.TenGoi).replace(/\s/g, '').indexOf(key + sp) === 0);
} catch (e) { ds = []; }
if (ds.length) break;
}
const qn = ds.filter((o) => /quảng ninh|cẩm phả/i.test(((o.CoQuanQuanLy && o.CoQuanQuanLy.TenGoi) || '') + ' ' + ((o.CoQuanQuanLy && o.CoQuanQuanLy.CoQuanQuanLy && o.CoQuanQuanLy.CoQuanQuanLy.TenGoi) || '')));
const chon = qn.length === 1 ? qn[0] : ds.length === 1 ? ds[0] : null;
if (chon) { cache[key] = chon; try { localStorage.setItem(LS_CANG, JSON.stringify(cache)); } catch (e) { } }
return chon;
}
function dataFormRef(ci) { let p = ci; for (let i = 0; i < 20 && p; i++) { const ex = p.exposed; if (ex && ex.dataForm && ex.dataForm.value) return ex.dataForm; p = p.parent; } return null; }
function formGT(compName) {
const ci = vueComp(compName), df = ci && dataFormRef(ci); if (!df) return undefined;
const m = compName.split('___'); const g = df.value[m[0]]; const o = g && g[m[1]];
return (o && o.TenGoi) || '';
}
function ghiFormGT(compName, o) {
const ci = vueComp(compName), df = ci && dataFormRef(ci); if (!df) return false;
const m = compName.split('___'); try { if (!df.value[m[0]]) df.value[m[0]] = {}; df.value[m[0]][m[1]] = JSON.parse(JSON.stringify(o)); return true; } catch (e) { return false; }
}
function xoaFormGT(compName, rong) {
const ci = vueComp(compName), df = ci && dataFormRef(ci); if (!df) return false;
const m = compName.split('___'); try { if (!df.value[m[0]]) return false; df.value[m[0]][m[1]] = rong; return true; } catch (e) { return false; }
}
const formDaXoa = (compName) => { const ci = vueComp(compName), df = ci && dataFormRef(ci); if (!df) return undefined; const m = compName.split('___'), g = df.value[m[0]], v = g && g[m[1]]; return rongMV(v); };
async function datCang(compName, label, viTri) {
const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
const sp = sepCang(viTri), kd = norm(viTri).replace(/\s/g, '') + sp;
const dung = (t) => norm(t).replace(/\s/g, '').indexOf(kd) === 0;
const formDung = () => { const g = formGT(compName); return g === undefined ? true : dung(g); };
let o = null, ghi = '';
if (!(dung(curText(comp)) && formDung())) {
o = await timCang(viTri); const ci = vueComp(compName);
if (o && ci) {
try {
const v = () => JSON.parse(JSON.stringify(o));
ci.vnode.props['onUpdate:modelValue'](v());
if (typeof ci.vnode.props.onChange === 'function') { try { ci.vnode.props.onChange(v()); } catch (e) { } }
} catch (e) { }
for (let i = 0; i < 10 && !dung(curText(C(compName))); i++) await sleep(80);
if (!formDung()) { ghiFormGT(compName, o); await sleep(200); ghi = ' (đã ghi vào dữ liệu lưu)'; }
}
}
let tc = '';
try {
const c2 = C(compName), inp = c2 && c2.querySelector('input');
if (inp) {
inp.blur(); await sleep(60); inp.focus(); inp.click();
for (let i = 0; i < 7 && !searchBox(); i++) await sleep(100);
if (searchBox() && ddBelongs(c2, true)) tc = await selectIn(c2, viTri, viTri + sp);
else { closeDD(); await sleep(200); tc = 'không mở được danh sách'; }
}
} catch (e) { tc = 'lỗi ' + e.message; }
if (!formDung()) { if (!o) o = await timCang(viTri); if (o) { ghiFormGT(compName, o); ghi = ' (đã ghi vào dữ liệu lưu)'; } }
if (dung(curText(C(compName))) && /^đã chọn/.test(tc)) { mark(C(compName), '#f5c400'); return 'đã chọn qua danh sách: ' + viTri + ghi; }
if (!dung(curText(C(compName)))) return pick(compName, label, viTri, viTri + sp);
return (await pick(compName, label, viTri, viTri + sp, null, true)) + ghi;
}
const DM_CACHE = {};
async function dmTim(ci, khopFn) {
const it = (ci && ci.props && ci.props.item) || {}, col = it.collection; if (!col || !/^C_/.test(col)) return null;
const vx = window.vuejx; if (!vx || typeof vx.search !== 'function') return null;
if (!DM_CACHE[col]) {
try {
const r = await vx.search(col, ['TenMuc.raw', 'MaMuc.raw'], null, Array.isArray(it.condition) ? JSON.parse(JSON.stringify(it.condition)) : [], [], [{ 'MaMuc.keyword': 'asc' }], null, 40, null, 40, 40, undefined);
DM_CACHE[col] = ((r && r.dataResults) || []).map((x) => { const o = Object.assign({}, x._source); ['TrangThaiDuLieu', 'createdAt', 'site', 'modifiedAt'].forEach((k) => delete o[k]); o._id = o.id || x._id; if (!o.id) o.id = x._id; return o; }).filter((o) => o.TenMuc);
} catch (e) { return null; }
}
const ds = DM_CACHE[col].filter((o) => khopFn(o.TenMuc));
return ds.length === 1 ? ds[0] : null;
}
async function datDM(compName, label, muon, query) {
const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
const k = typeof muon === 'function' ? muon : dungHet(muon);
if (k(curText(comp))) { comp.style.outline = ''; mark(comp, '#f5c400'); return 'đã đúng sẵn'; }
const ci = vueComp(compName), o = ci ? await dmTim(ci, k) : null;
if (o) {
try {
const v = () => { const x = JSON.parse(JSON.stringify(o)); return ci.props.item && ci.props.item.multiple ? [x] : x; };
ci.vnode.props['onUpdate:modelValue'](v());
if (typeof ci.vnode.props.onChange === 'function') { try { ci.vnode.props.onChange(v()); } catch (e) { } }
} catch (e) { }
for (let i = 0; i < 10 && !k(curText(C(compName))); i++) await sleep(80);
if (k(curText(C(compName)))) { mark(C(compName), '#f5c400'); return 'đã chọn: ' + o.TenMuc; }
}
return pick(compName, label, query || (typeof muon === 'string' ? muon : ''), k);
}
const rongMV = (v) => !v || (Array.isArray(v) ? !v.length : typeof v === 'object' ? !Object.keys(v).length : !String(v).trim());
async function xoaDM(compName) {
const comp = C(compName); if (!shown(comp)) return 'ẩn';
const ci = vueComp(compName);
if (ci) {
if (rongMV(ci.props.modelValue)) return 'để trống';
try { ci.vnode.props['onUpdate:modelValue'](ci.props.item && ci.props.item.multiple ? [] : {}); } catch (e) { }
for (let i = 0; i < 8 && !rongMV((vueComp(compName) || ci).props.modelValue); i++) await sleep(70);
if (rongMV((vueComp(compName) || ci).props.modelValue)) return 'để trống';
}
return clearSel(compName);
}
const CO_CHUNG_Q = ['doanhnghieptunhan', 'trachnhiemhuuhan', 'motthanhvien', 'congty', 'cophan', 'tnhh', 'mtv', 'cty', 'vantaithuy', 'vantaibien', 'vantai', 'vtt', 'thuongmai', 'dichvu', 'xaydung', 'dautu', 'phattrien', 'sanxuat', 'kinhdoanh', 'hoptacxa', 'htx', 'dntn', 'xuatnhapkhau', 'tm', 'dv', 'vt'];
function coLoiQ(x) { let t = norm(x || '').replace(/[^a-z0-9]/g, ''); for (let l = 0; l < 3; l++) for (const w of CO_CHUNG_Q) if (t.startsWith(w)) t = t.slice(w.length); for (const w of CO_CHUNG_Q) if (w.length >= 5) t = t.split(w).join(''); return t; }
function coKhopQ(a, b) {
const x = coLoiQ(a), y = coLoiQ(b); if (!x || !y) return null;
if (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)))) return true;
let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
return i / Math.min(x.length, y.length) >= 0.75 && i >= 5;
}
window.cvhhCoKhopQ = coKhopQ;
const giaTriO = (compName) => { const c = C(compName); if (!c) return null; const i = c.querySelector('input:not([type=hidden]),textarea'); return ((i && i.value) || curText(c) || '').trim(); };
function kiemTraTau(d) {
const W = [], dk = (x) => norm(x).replace(/[^a-z0-9]/g, '');
const ds = [
['PhuongTienThuyNoiDia___GiayDangKyPhuongTien___SoDangKy', 'Số ĐKHC', d.soDK, (a, b) => dk(a) === dk(b)],
['PhuongTienThuyNoiDia___TenPhuongTien', 'Tên phương tiện', d.tenPT, (a, b) => dk(a) === dk(b)],
['PhuongTienThuyNoiDia___ChuPhuongTien___TenGoi', 'Chủ phương tiện', d.chuPT, (a, b) => coKhopQ(a, b) !== false],
];
for (const [ten, nhan, csdl, khop] of ds) {
const c = C(ten), q = giaTriO(ten);
if (!c || q == null) continue;
if (!csdl) { W.push('• ' + nhan + ': CSDL Tàu không có để đối chiếu (qlvr: ' + (q || 'trống') + ')'); continue; }
if (!q) { mark(c, '#e53935'); W.push('⚠️ ' + nhan + ': qlvr đang TRỐNG – CSDL Tàu ghi "' + csdl + '"'); continue; }
if (khop(q, csdl)) { mark(c, '#43a047'); W.push('✓ ' + nhan + ': khớp CSDL (' + q + ')'); }
else { mark(c, '#e53935'); W.push('⚠️ ' + nhan + ': qlvr "' + q + '" ≠ CSDL Tàu "' + csdl + '" – KIỂM TRA, sửa theo CSDL nếu đúng'); }
}
return W;
}
window.cvhhKiemTraTauQ = kiemTraTau;
function congDungQ(cd, loai) {
for (const s of [cd, loai]) {
const t = norm(s); if (!t) continue;
if (/khi hoa long/.test(t)) return 'Tàu khí hóa lỏng';
if (/hoa chat/.test(t) && !/dau/.test(t)) return 'Tàu hóa chất';
if (/\bdau\b/.test(t) && !/dau khi/.test(t)) return 'Tàu dầu';
if (/^(container|cho container|cho cong te no)$/.test(t)) return 'Tàu container';
if (/doan lai chuyen dung/.test(t)) return 'Tàu khác';
if (/(sa lan|doan lai)/.test(t) && /hang/.test(t)) return 'Tàu hàng khô';
if (/sa lan|doan lai/.test(t)) return null;
if (/^tau day$|keo day/.test(t)) return 'Tàu đẩy';
if (/^cho khach$|cho nguoi$|cao toc cho (nguoi|khach)|cong nhan|du thuyen cho khach/.test(t)) return 'Tàu khách';
if (/cho nuoc/.test(t)) return 'Tàu chở nước';
if (/hang kho|hang roi|tong hop|tren boong|cua day|xa day|cement|chip carrier|cau va cho hang/.test(t)) return 'Tàu hàng khô';
if (/can cau|tau hut|nao vet|cong trinh|dat cau|chuyen dung|danh ca|nghien cuu|quan su|huan luyen|lash|roll-on|heavy lift|^tau khac$/.test(t)) return 'Tàu khác';
}
return null;
}
function phanCapQ(c) {
const t = norm(c).replace(/[\s-]/g, '');
return t === 'vrsi' ? 'VR-SI' : t === 'vrsii' ? 'VR-SII' : t === 'vrsiii' ? 'VR - SIII' : null;
}
const doTay = (compName, L, ten, giaTri, goiY) => { const c = C(compName); if (c) mark(c, '#e53935'); L.push('⚠️ ' + ten + ': CSDL ghi "' + (giaTri || 'trống') + '" – CHỌN TAY' + (goiY ? ' (' + goiY + ')' : '')); };
async function fillTauMoi(d, L, run) {
L.push('🆕 Form trống – tàu mới: điền thông tin phương tiện từ CSDL Tàu.');
await run('Số đăng ký', () => textKhongEnter('PhuongTienThuyNoiDia___GiayDangKyPhuongTien___SoDangKy', (d.soDK || '').trim().toUpperCase()));
await sleep(1000);
if (d.tenPT) await run('Tên phương tiện', () => text('PhuongTienThuyNoiDia___TenPhuongTien', d.tenPT.trim().toUpperCase()));
else doTay('PhuongTienThuyNoiDia___TenPhuongTien', L, 'Tên phương tiện', '');
if (d.chuPT) await run('Chủ phương tiện', () => text('PhuongTienThuyNoiDia___ChuPhuongTien___TenGoi', d.chuPT.trim()));
const pc = phanCapQ(d.cap);
if (pc) await run('Phân cấp', () => datDM('PhuongTienThuyNoiDia___PhanCapPhuongTien', 'Phân cấp phương tiện', dungHet(pc), pc.replace(/\s/g, '')));
else doTay('PhuongTienThuyNoiDia___PhanCapPhuongTien', L, 'Phân cấp', d.cap, 'qlvr chỉ có VR-SI / VR-SII / VR - SIII');
const cdq = congDungQ(d.congDung, d.loaiPT);
if (cdq) await run('Công dụng (' + (d.congDung || d.loaiPT) + ')', () => datDM('PhuongTienThuyNoiDia___CongDungPhuongTien', 'Công dụng phương tiện', dungHet(cdq), cdq));
else doTay('PhuongTienThuyNoiDia___CongDungPhuongTien', L, 'Công dụng', d.congDung || d.loaiPT, 'không có loại tương ứng chắc chắn – KHÔNG tự chọn "Sà lan"');
return { cdq, pc };
}
async function kiemLaiTauMoi(kq, L) {
await sleep(1200);
const ds = [['PhuongTienThuyNoiDia___CongDungPhuongTien', 'Công dụng phương tiện', kq.cdq], ['PhuongTienThuyNoiDia___PhanCapPhuongTien', 'Phân cấp phương tiện', kq.pc]];
for (const [ten, nhan, muon] of ds) {
const c = C(ten); if (!c) continue;
const dang = curText(c);
if (!dang || norm(dang) === norm(nhan)) continue;
if (muon && !dungHet(muon)(dang)) { L.push('⚠️ ' + nhan + ' bị trang tự đổi thành "' + (dang || 'trống') + '" – chọn lại ' + muon + ': ' + await datDM(ten, nhan, dungHet(muon), muon.replace(/\s/g, ''))); }
else if (!muon && /sà lan/i.test(dang)) { mark(c, '#e53935'); L.push('⚠️ ' + nhan + ' đang là "Sà lan" do trang tự điền – KIỂM TRA, chọn tay đúng công dụng'); }
}
}
async function thuyenTruong(d, L, run, vao, roi) {
for (const [side, on] of [['Vao', vao], ['Roi', roi]]) {
if (!on) continue;
const tt = C('CapPhep' + side + '___ThuyenTruong'), tv = C('CapPhep' + side + '___SoThuyenVien');
const ten = side === 'Vao' ? 'vào' : 'rời';
if (d.thuyenTruong && tt && !curText(tt)) await run('Thuyền trưởng (' + ten + ')', () => text('CapPhep' + side + '___ThuyenTruong', d.thuyenTruong.trim().toUpperCase()));
if (d.soTV && tv && !curText(tv)) await run('Số thuyền viên (' + ten + ')', () => text('CapPhep' + side + '___SoThuyenVien', String(d.soTV).trim()));
}
}
async function fill(d, L) {
const run = async (n, f) => { try { L.push(n + ': ' + (await f())); } catch (e) { L.push(n + ': LỖI ' + e.message); } };
const dkComp = C('PhuongTienThuyNoiDia___GiayDangKyPhuongTien___SoDangKy');
const formDK = (dkComp && dkComp.querySelector('input') && dkComp.querySelector('input').value) || '';
const tauMoi = !formDK.trim();
if (!tauMoi) {
const fa = norm(formDK).replace(/[^a-z0-9]/g, ''), fb = norm(d.soDK).replace(/[^a-z0-9]/g, '');
if (fa !== fb) {
mark(dkComp, '#e53935');
const bienThe = Math.min(fa.length, fb.length) >= 4 && (fa.endsWith(fb) || fb.endsWith(fa));
if (!bienThe) L.push('⚠️ Số đăng ký trên form (' + formDK + ') KHÁC tàu từ CSDL (' + d.soDK + ') – ô viền ĐỎ. Vẫn điền; nếu sai tàu thì sửa/xoá tay hoặc Sao chép đúng tàu rồi bấm lại.');
else L.push('⚠️ Số ĐKHC trên qlvr "' + formDK + '" ≠ CSDL "' + d.soDK + '" (ô viền ĐỎ) – đối chiếu, sửa theo CSDL nếu cần. Vẫn tiếp tục điền.');
}
}
let vao = /vào/i.test(d.loai || ''), roi = /rời/i.test(d.loai || '');
const gocTV = { Vao: !!giaTriO('CapPhepVao___ThuyenTruong'), Roi: !!giaTriO('CapPhepRoi___ThuyenTruong') };
if (!vao && !roi) {
if (d.tgVao || !d.tgRoi) vao = true; else roi = true;
L.push('⚠️ Loại chuyến "' + d.loai + '" chưa hỗ trợ riêng – tạm điền như chuyến ' + (vao ? 'VÀO' : 'RỜI') + ', KIỂM TRA và sửa tay các ô sai.');
}
{
const ch = C('ChuHoSo'), cht = ch ? String(curText(ch) || '').trim() : '';
if (ch && !dungHet('Cảng vụ Hàng hải Quảng Ninh')(cht)) { mark(ch, '#e53935'); L.push('⚠️ Chủ hồ sơ là "' + (cht || 'trống') + '" ≠ Cảng vụ Hàng hải Quảng Ninh (ô viền ĐỎ) – đối chiếu, sửa nếu sai.'); }
else if (ch) L.push('Chủ hồ sơ: đúng Cảng vụ Hàng hải Quảng Ninh');
}
const kqMoi = tauMoi ? await fillTauMoi(d, L, run) : null;
await setSwitch(0, true); await setSwitch(1, true); await sleep(400);
for (const side of ['Vao', 'Roi']) {
if ((side === 'Vao' && !vao) || (side === 'Roi' && !roi)) continue;
if (crewCount(side) > 0) continue;
const other = side === 'Vao' ? 'Roi' : 'Vao';
if (crewCount(other) === 0) { L.push(tauMoi ? '👉 Tàu mới: danh sách thuyền viên thêm bằng Tra cứu / Thêm mới.' : '⚠️ Cả hai bên chưa có thuyền viên – thêm bằng Tra cứu / Thêm mới.'); break; }
const vaoBox = C('CapPhepVao___VaoCang').getBoundingClientRect();
const b = [...document.querySelectorAll('button')].filter((x) => x.textContent.trim() === 'Sử dụng dữ liệu' && shown(x))
.find((x) => (other === 'Vao') === (x.getBoundingClientRect().left < vaoBox.right));
if (!b) { L.push('⚠️ Không thấy nút "Sử dụng dữ liệu" bên ' + (other === 'Vao' ? 'Vào' : 'Rời')); continue; }
const before = crewCount(other);
b.click();
for (let i = 0; i < 20 && crewCount(side) === 0; i++) await sleep(250);
await sleep(400);
const after = crewCount(other);
L.push('Thuyền viên bên ' + (side === 'Vao' ? 'Vào' : 'Rời') + ': ' + crewCount(side) + ' người (chép từ bên ' + (other === 'Vao' ? 'Vào' : 'Rời') + ')' +
(after < before ? '  ⚠️ BÊN ' + (other === 'Vao' ? 'VÀO' : 'RỜI') + ' BỊ MẤT THUYỀN VIÊN – KHÔNG LƯU, Sao chép lại!' : ''));
}
await run('Miễn vào', () => setSwitch(0, vao));
await run('Miễn rời', () => setSwitch(1, roi));
await run('Mục đích', () => datDM('MucDichVao', 'Mục đích', dungHet('Xếp dỡ hàng hóa'), 'Xếp dỡ'));
if (tauMoi) await thuyenTruong(d, L, run, vao, roi);
if (kqMoi) await kiemLaiTauMoi(kqMoi, L);
const viTri = cangQ(d);
if (viTri !== (d.viTri || '').trim() && viTri) L.push('ℹ️ Vị trí "' + (d.viTri || d.khu) + '" thuộc Bến cảng than Cẩm Phả → qlvr chọn "' + viTri + '" (không chia cầu 65.000/70.000DWT).');
if (viTri) {
const coGT = (n) => { const ci = vueComp(n), mv = ci && ci.props && ci.props.modelValue; return !!(mv && (mv.TenGoi || mv.MaDinhDanh)); };
const rongVao = !coGT('CapPhepVao___VaoCang'), coRoiSan = coGT('CapPhepRoi___TuCang');
const roiTruoc = roi && ((gocTV.Roi && !gocTV.Vao) || (!gocTV.Roi && !gocTV.Vao && coRoiSan && rongVao));
const buoc = { v: () => vao && run('Vào cảng, bến', () => datCang('CapPhepVao___VaoCang', 'Vào cảng, bến', viTri)), r: () => roi && run('Rời cảng', () => datCang('CapPhepRoi___TuCang', 'Rời cảng', viTri)) };
const thuTu = roiTruoc ? ['r', 'v'] : ['v', 'r'];
if (roiTruoc) L.push('ℹ️ Chuyến sao chép là RỜI → sửa điểm neo bên Rời trước, rồi mới sang Vào.');
for (const k of thuTu) { await buoc[k](); await sleep(250); }
const dungO = (n) => { const kd = norm(viTri).replace(/\s/g, '') + sepCang(viTri), f = (t) => norm(t || '').replace(/\s/g, '').indexOf(kd) >= 0, g = formGT(n); return f(curText(C(n))) && (g === undefined || f(g)); };
for (let lan = 0; lan < 2; lan++) {
const sai = [vao && !dungO('CapPhepVao___VaoCang') ? 'v' : '', roi && !dungO('CapPhepRoi___TuCang') ? 'r' : ''].filter(Boolean);
if (!sai.length) break;
for (const k of sai) { await buoc[k](); await sleep(300); }
}
if (vao && !dungO('CapPhepVao___VaoCang')) L.push('⚠️ Vào cảng chưa đúng ' + viTri + ' – chọn tay.');
if (roi && !dungO('CapPhepRoi___TuCang')) L.push('⚠️ Rời cảng chưa đúng ' + viTri + ' – chọn tay.');
} else L.push('⚠️ Không có vị trí từ CSDL – chọn cảng tay.');
if (vao) {
if (d.tgVao) await run('Thời gian vào (theo CSDL)', () => dateText('CapPhepVao___ThoiGianVaoCangTu', tg(d.tgVao)));
if (d.soTan) {
await run('Đối tượng vận chuyển', () => datDM('CapPhepVao___LoaiHang', 'Đối tượng vận chuyển', dungHet('Chở hàng khô'), 'Chở hàng khô'));
await sleep(300); { const r = await datDM('CapPhepVao___DonVi', 'Đơn vị', dungHet('Tấn'), 'Tấn'); if (!/đã đúng sẵn|đã chọn/.test(r)) L.push('Đơn vị: ' + r); }
const dv = C('CapPhepVao___DonVi');
if (dv && norm(curText(dv)).indexOf('tan') === 0) L.push('Đơn vị: Tấn');
await run('Số lượng', () => text('CapPhepVao___SoLuongHang', num(d.soTan)));
if (d.tenHang) await run('Thông tin hàng hóa', () => text('CapPhepVao___ThongTinHangHoa', d.tenHang.toUpperCase()));
} else {
await run('Đối tượng vận chuyển', () => xoaDM('CapPhepVao___LoaiHang'));
await run('Đơn vị', () => xoaDM('CapPhepVao___DonVi'));
await run('Số lượng', () => text('CapPhepVao___SoLuongHang', ''));
await run('Thông tin hàng hóa', () => text('CapPhepVao___ThongTinHangHoa', ''));
}
}
if (roi && d.tgRoi) await run('Thời gian rời (theo CSDL)', () => dateText('CapPhepRoi___ThoiGianVaoCangDen', tg(d.tgRoi)));
if (roi && !vao && d.soTan) {
await run('Đối tượng vận chuyển (Rời)', () => datDM('CapPhepRoi___LoaiHang', 'Đối tượng vận chuyển (Rời)', dungHet('Chở hàng khô'), 'Chở hàng khô'));
await sleep(300); { const r = await datDM('CapPhepRoi___DonVi', 'Đơn vị (Rời)', dungHet('Tấn'), 'Tấn'); if (!/đã đúng sẵn|đã chọn/.test(r)) L.push('Đơn vị (Rời): ' + r); }
await run('Số lượng (Rời)', () => text('CapPhepRoi___SoLuongHang', num(d.soTan)));
if (d.tenHang) await run('Thông tin hàng hóa (Rời)', () => text('CapPhepRoi___ThongTinHangHoa', d.tenHang.toUpperCase()));
}
if (roi && !(d.soTan && !vao)) {
const xs = [];
xs.push('Đối tượng vận chuyển: ' + await xoaDM('CapPhepRoi___LoaiHang'));
await sleep(200); xs.push('Đơn vị: ' + await xoaDM('CapPhepRoi___DonVi'));
xs.push('Số lượng: ' + await text('CapPhepRoi___SoLuongHang', ''));
xs.push('Thông tin hàng hóa: ' + await text('CapPhepRoi___ThongTinHangHoa', ''));
for (const [n, rong] of [['CapPhepRoi___LoaiHang', {}], ['CapPhepRoi___DonVi', {}], ['CapPhepRoi___SoLuongHang', ''], ['CapPhepRoi___ThongTinHangHoa', '']]) xoaFormGT(n, rong);
await sleep(250);
const con = ['CapPhepRoi___LoaiHang', 'CapPhepRoi___DonVi', 'CapPhepRoi___SoLuongHang', 'CapPhepRoi___ThongTinHangHoa'].filter((n) => formDaXoa(n) === false);
xs.push(con.length ? '⚠️ dữ liệu lưu còn: ' + con.map((n) => n.split('___')[1]).join(', ') : 'dữ liệu lưu: đã xoá');
L.push('Bên RỜI không hàng → xoá dữ liệu hàng chép từ chuyến cũ (' + xs.join(' · ') + ')');
}
for (let k = 0; k < 2; k++) {
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
closeDD(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); await sleep(300);
}
const KT = kiemTraTau(d);
L.unshift('— KIỂM TRA THÔNG TIN PHƯƠNG TIỆN (so với CSDL Tàu) —', ...KT, '');
updNote();
L.push('', pending.some((x) => !x.done) ? '👉 Còn ô viền đỏ: bấm 1 lần vào ô đó, script tự chọn. Sau đó kiểm tra rồi bấm LƯU.' : 'Kiểm tra lại (nhất là danh sách thuyền viên) rồi tự bấm LƯU.');
}
const css = `#qv-btn{position:fixed;right:20px;bottom:20px;z-index:99999;background:#0b3d91;color:#fff;border:0;border-radius:10px;padding:10px 16px;font:600 13px 'Segoe UI',Arial,sans-serif;box-shadow:0 6px 18px rgba(11,61,145,.35);cursor:pointer}
#qv-btn:hover{background:#09306f}
#qv-panel{position:fixed;right:20px;bottom:72px;z-index:99999;width:460px;max-height:calc(100vh - 96px);overflow:auto;background:#fff;border:1px solid #d5dbe3;border-radius:12px;box-shadow:0 18px 48px rgba(15,23,42,.28);font:13px 'Segoe UI',Arial,sans-serif;color:#1f2937;display:none}
#qv-panel .hd{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:linear-gradient(90deg,#0b3d91,#1565c0);color:#fff;position:sticky;top:0}
#qv-panel .hd .t{font-weight:700;font-size:14px}#qv-panel .hd .s{font-size:11px;opacity:.85}#qv-panel .hd .x{cursor:pointer;font-size:18px;opacity:.85}
#qv-panel .b{padding:12px 14px}#qv-panel .sec{font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.6px;margin:10px 0 6px}
#qv-panel textarea{width:100%;height:46px;box-sizing:border-box;font:11.5px Consolas,monospace;border:1px solid #cbd5e1;border-radius:8px;padding:6px;color:#475569}
#qv-panel button{margin:6px 6px 0 0;padding:7px 12px;border:0;border-radius:8px;background:#1565c0;color:#fff;cursor:pointer;font:600 12.5px 'Segoe UI',Arial}
#qv-panel button:hover{filter:brightness(.92)}
#qv-sum{margin-top:8px;font-size:12.5px;white-space:pre-wrap;background:#f8fafc;border:1px solid #e2e8f0;padding:8px 10px;border-radius:8px;line-height:1.5}
#qv-log{margin-top:8px;font:12px Consolas,monospace;white-space:pre-wrap;background:#0f172a;color:#e2e8f0;padding:8px 10px;border-radius:8px;max-height:240px;overflow:auto}
#qv-note{margin-top:8px;font-weight:600;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:0 8px}
#qv-note:empty{display:none}#qv-note:not(:empty){padding:6px 8px}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const btn = document.createElement('button'); btn.id = 'qv-btn'; btn.textContent = '🚢 Điền từ CSDL'; btn.style.display = 'none'; document.body.appendChild(btn);
const panel = document.createElement('div'); panel.id = 'qv-panel';
panel.innerHTML = `<div class="hd"><div><div class="t">🚢 CVHH Nhập liệu</div><div class="s">qlvr · Khai báo miễn giảm TTHC · v2.56.1</div></div><span class="x" id="qv-x" title="Đóng">✕</span></div><div class="b">
<div class="sec">Dữ liệu chuyến từ CSDL Tàu</div>
<textarea id="qv-txt" placeholder="Tự lấy sau khi bấm 📤 Chép sang qlvr trên csdltau"></textarea>
<div><button id="qv-paste" style="background:#fff;color:#334155;border:1px solid #cbd5e1">Dán lại</button><button id="qv-go" style="background:#2e7d32">Điền vào form</button></div>
<div id="qv-note"></div><div id="qv-sum"></div><div id="qv-log" style="display:none"></div></div>`;
document.body.appendChild(panel);
['keydown', 'keyup', 'keypress'].forEach((ev) => panel.addEventListener(ev, (e) => e.stopPropagation()));
note = (t) => { panel.querySelector('#qv-note').textContent = t; };
let data = null;
function readTxt() {
const t = panel.querySelector('#qv-txt').value.trim(); const i = t.indexOf('CVHH-QLVR:');
if (i < 0) { data = null; panel.querySelector('#qv-sum').textContent = 'Chưa có dữ liệu hợp lệ. Trên csdltau bấm "📤 Chép sang qlvr" trước.'; return; }
try { data = JSON.parse(t.slice(i + 10)); } catch (e) { data = null; panel.querySelector('#qv-sum').textContent = 'Dữ liệu bị lỗi, hãy chép lại.'; return; }
panel.querySelector('#qv-sum').textContent = 'Tàu: ' + data.soDK + ' ' + (data.tenPT || '') + '\nLoại: ' + data.loai + '\nVị trí: ' + (data.viTri || '(trống)') + ' – ' + (data.khu || '') +
'\nVào: ' + (data.tgVao || '-') + '   Rời: ' + (data.tgRoi || '-') + '\nHàng: ' + (data.soTan ? (data.tenHang || '') + ' ' + data.soTan + ' tấn' : 'Không hàng');
}
async function doPaste() {
let c = '';
try { c = await navigator.clipboard.readText(); } catch (e) {}
if (!c || c.indexOf('CVHH-QLVR:') < 0) { try { c = localStorage.getItem('cvhh_qlvr_data') || c; } catch (e) {} }
if (c) panel.querySelector('#qv-txt').value = c;
readTxt();
if (data) { try { localStorage.setItem('cvhh_qlvr_data', 'CVHH-QLVR:' + JSON.stringify(data)); } catch (e) {} }
}
panel.querySelector('#qv-x').onclick = () => { panel.style.display = 'none'; };
panel.querySelector('#qv-paste').onclick = doPaste;
panel.querySelector('#qv-txt').addEventListener('input', readTxt);
panel.querySelector('#qv-txt').addEventListener('paste', () => setTimeout(readTxt, 50));
panel.querySelector('#qv-go').onclick = async () => {
if (!data) readTxt(); if (!data) return;
const qq = await quyenQLVR(data); if (!qq.ok) { const lg0 = panel.querySelector('#qv-log'); lg0.style.display = 'block'; lg0.textContent = '🔒 ' + qq.err + '. Quay lại CSDL Tàu, đăng nhập rồi bấm "Chép sang qlvr" để mở lại qlvr.'; return; }
const L = []; const lg = panel.querySelector('#qv-log'); lg.style.display = 'block'; lg.textContent = 'Đang điền…';
await fill(data, L); ghiDaDien(data, qq.u); updNote(); lg.textContent = L.join('\n');
};
let running = false;
async function autoRun() {
panel.style.display = 'block';
await doPaste();
if (!data || running) return;
const qq = await quyenQLVR(data); if (!qq.ok) { const lg0 = panel.querySelector('#qv-log'); lg0.style.display = 'block'; lg0.textContent = '🔒 ' + qq.err + '. Quay lại CSDL Tàu, đăng nhập rồi bấm "Chép sang qlvr" để mở lại qlvr.'; return; }
running = true;
const L = []; const lg = panel.querySelector('#qv-log'); lg.style.display = 'block'; lg.textContent = 'Đang điền…';
try { await fill(data, L); ghiDaDien(data, qq.u); } finally { running = false; }
updNote(); lg.textContent = L.join('\n');
}
btn.onclick = autoRun;
window.cvhhQlvrSearch = async function () {
let c = ''; try { c = await navigator.clipboard.readText(); } catch (e) {}
const i = c.indexOf('CVHH-QLVR:');
if (i < 0) { alert('Chưa có dữ liệu từ CSDL Tàu. Trên csdltau bấm "📤 Chép sang qlvr" trước.'); return; }
let d; try { d = JSON.parse(c.slice(i + 10)); } catch (e) { alert('Dữ liệu bị lỗi, hãy chép lại.'); return; }
{ const qq = await quyenQLVR(d); if (!qq.ok) { alert('🔒 ' + qq.err + '.\nQuay lại CSDL Tàu, đăng nhập rồi bấm "Chép sang qlvr" để mở lại qlvr.'); return; } }
try { localStorage.setItem('cvhh_qlvr_data', c.slice(i)); } catch (e) {}
const kw = new URLSearchParams(location.search).get('keywords') || '';
if (norm(kw) !== norm(d.soDK)) { location.href = '/group/lich_su_mien_giam_tthc?keywords=' + encodeURIComponent(d.soDK) + '&_pagging=first&_rows=15&_page=1'; return; }
await sleep(1200);
const dkN = norm(d.soDK).replace(/[\s-]/g, '');
const coChuyen = [...document.querySelectorAll('tbody tr')].some((tr) => norm(tr.innerText).replace(/[\s-]/g, '').indexOf(dkN) >= 0);
if (!coChuyen) {
if (confirm('Tàu ' + d.soDK + ' CHƯA CÓ chuyến nào trên qlvr (tàu mới).\nMở trang Khai báo miễn giảm TTHC để điền mới từ CSDL Tàu?\n\nSang trang đó, bấm nút 🚢 CVHH Nhập liệu một lần nữa.')) location.href = '/group/khai_bao_mien_giam_tthc';
return;
}
const vt = norm(cangQ(d) + sepCang(cangQ(d)));
let n = 0, first = null;
[...document.querySelectorAll('tbody tr')].forEach((tr) => {
tr.style.background = '';
if (vt.length > 1 && norm(tr.innerText).indexOf(vt) >= 0) { tr.style.background = '#c8e6c9'; n++; if (!first) first = tr; }
});
if (first) first.scrollIntoView({ block: 'center' });
alert(n ? 'Có ' + n + ' chuyến cũ cùng vị trí ' + d.viTri + ' (tô xanh). Sao chép một chuyến tô xanh – nên chọn chuyến VÀO CẢNG có hàng – thì không phải chọn lại cảng.\nSau khi Sao chép, ở tab mới bấm nút 🚢.'
: 'Không có chuyến cũ nào cùng vị trí ' + d.viTri + ' trên trang này. Sao chép chuyến gần nhất (nên chọn VÀO CẢNG có hàng); khi script tô đỏ ô Vào cảng thì bấm 1 lần vào ô đó.');
};
const CSDL_ORIGIN = 'https://csdltau.cangvuhanghaiquangninh.gov.vn', LS_TKQ = 'cvhh_tk_qlvr';
const TK_URL_MAC = 'https://script.google.com/macros/s/AKfycbwESPbdfTbJvRTNQK4YCw5hAa4Noj8wGYk3dPzopK8xl53LpbUqx15hNF8J9hgkww4V/exec', LS_OUT = 'cvhh_tk_gui';
const tkUrl = () => (/^https:\/\/script\.google\.com\//.test(TK_URL_MAC) ? TK_URL_MAC : '');
const docLS = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
let dangGui = false;
async function xaHang() {
const u = tkUrl(); if (!u || dangGui) return;
const q = docLS(LS_OUT); if (!q.length) return;
dangGui = true;
try {
await fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ v: 1, recs: q.slice(0, 300) }) });
const da = q.slice(0, 300); try { localStorage.setItem(LS_OUT, JSON.stringify(docLS(LS_OUT).filter((x) => !da.some((y) => y.k === x.k && y.t2 === x.t2)))); } catch (e) { }
} catch (e) { } finally { dangGui = false; }
}
function guiSheet(r) {
const k = 'QLVR|' + String(r.soDK || '').toUpperCase().replace(/[\s.\-]/g, '') + '|' + r.id;
const q = docLS(LS_OUT).filter((x) => x.k !== k); q.push(Object.assign({ op: 'ghi', k, t2: Date.now(), tab: 'qlvr' }, r));
try { localStorage.setItem(LS_OUT, JSON.stringify(q.slice(-500))); } catch (e) { }
xaHang();
}
setTimeout(xaHang, 4000); setInterval(xaHang, 90000);
const tkqDoc = () => { try { return JSON.parse(localStorage.getItem(LS_TKQ) || '[]'); } catch (e) { return []; } };
function guiTKQ() {
const ds = tkqDoc().filter((x) => Date.now() - x.t < 120 * 864e5); if (!ds.length) return;
try { if (window.opener && !window.opener.closed) window.opener.postMessage({ cvhhTKQ: ds }, CSDL_ORIGIN); } catch (e) { }
}
window.addEventListener('storage', (e) => { if (e.key === LS_TKQ) guiTKQ(); });
setTimeout(guiTKQ, 1500);
let DA_DIEN = null;
const ghiDaDien = (d, u) => { DA_DIEN = { soDK: d.soDK || '', tenPT: d.tenPT || '', u: u || d.u || '', capMan: d.capMan || '', soTan: d.soTan || '', tenHang: d.tenHang || '', tgVao: d.tgVao || '', tgRoi: d.tgRoi || '' }; };
let CHO_LUU = null;
function ghiLuot() {
if (!CHO_LUU) return; const rec = CHO_LUU; CHO_LUU = null; DA_DIEN = null;
const l = docLS(LS_TKQ); if (l.some((x) => x.id === rec.id)) return; l.push(rec);
try { localStorage.setItem(LS_TKQ, JSON.stringify(l.filter((x) => Date.now() - x.t < 120 * 864e5))); } catch (er) { }
guiSheet(rec); guiTKQ();
}
function hookMsg() {
const m = globalThis.message;
if (!m || typeof m.success !== 'function' || m.success.__cvhh) return;
const goc = m.success; const moi = function () { try { if (CHO_LUU && Date.now() - CHO_LUU.t < 30000) ghiLuot(); } catch (e) { } return goc.apply(this, arguments); };
moi.__cvhh = true; m.success = moi;
}
hookMsg(); setInterval(hookMsg, 2000);
document.addEventListener('click', (e) => {
if (!e.isTrusted || !DA_DIEN) return;
const b = e.target && e.target.closest && e.target.closest('button'); if (!b || panel.contains(b)) return;
if (b.textContent.trim() !== 'Lưu') return;
const vao = shown(C('CapPhepVao___VaoCang')), roi = shown(C('CapPhepRoi___TuCang'));
const ht = vao && roi ? 'Vào/rời cảng cùng lúc' : vao ? 'Vào cảng' : roi ? 'Rời cảng' : '';
const truoc = new Set([...document.querySelectorAll('.n-message, .n-notification, [class*="message"], [role="alert"]')]);
const tenF = ((C('PhuongTienThuyNoiDia___TenPhuongTien') || document).querySelector('input') || {}).value || '';
const dkF = ((C('PhuongTienThuyNoiDia___GiayDangKyPhuongTien___SoDangKy') || document).querySelector('input') || {}).value || '';
const rec = { id: 'Q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), he: 'QLVR', soDK: dkF || DA_DIEN.soDK, tenPT: tenF || DA_DIEN.tenPT, ht, t: Date.now(), u: DA_DIEN.u,
capMan: DA_DIEN.capMan, soTan: roi && !vao ? DA_DIEN.soTan : (vao ? DA_DIEN.soTan : ''), tenHang: DA_DIEN.tenHang, tgVao: vao ? DA_DIEN.tgVao : '', tgRoi: roi ? DA_DIEN.tgRoi : '' };
CHO_LUU = rec;
const t0 = Date.now();
const iv = setInterval(() => {
if (!CHO_LUU || CHO_LUU !== rec) { clearInterval(iv); return; }
const moi = [...document.querySelectorAll('.n-message, .n-notification, [class*="message"], [role="alert"]')].filter((m) => !truoc.has(m) && shown(m));
if (moi.some((m) => /thành công/i.test(m.textContent))) { clearInterval(iv); ghiLuot(); }
else if (moi.some((m) => /lỗi|thất bại|không thành công|bắt buộc|kiểm tra lại/i.test(m.textContent)) || Date.now() - t0 > 30000) { clearInterval(iv); if (CHO_LUU === rec) CHO_LUU = null; }
}, 300);
}, true);
window.cvhhQlvrAuto = autoRun;
setInterval(() => { btn.style.display = C('LuaChonMienVaoRoi') ? 'block' : 'none'; }, 1500);
window.cvhhQlvrFill = fill;
})();
window.__cvhhVQ=V;}if(document.querySelector('.vuejx_comp___LuaChonMienVaoRoi')){window.cvhhQlvrAuto();}else if(location.pathname.indexOf('lich_su_mien_giam')>=0){window.cvhhQlvrSearch();}else{alert('Mở trang Lịch sử miễn giảm TTHC (để tìm tàu) hoặc form Sao chép (để điền) rồi bấm lại.');}return;}if(window.__cvhhDanDuLieu&&window.__cvhhV!==V){goCu(['cvhh-panel','cvhh-btn']);window.__cvhhDanDuLieu=false;}if(window.__cvhhDanDuLieu){var b=document.getElementById('cvhh-btn');if(b&&b.style.display!=='none'){b.click();}else{alert('Hãy mở form Phương tiện thủy nội địa trước rồi bấm lại.');}return;}
(function () {
'use strict';
if (/vitritau/i.test(location.pathname) || location.hostname.indexOf('kht1.') >= 0) {
const ships = []; let khuVuc = '', khu = '';
document.querySelectorAll('tr').forEach((tr) => {
const c = [...tr.cells];
if (c.length === 1 || (c.length && c[0].colSpan >= 5)) { khu = c[0].innerText.trim(); return; }
if (c.length >= 6) {
const ten = c[0].innerText.trim(), vt = c[5].innerText.trim();
if (ten && !/^tên tàu/i.test(ten)) ships.push({ ten, khu, vt, neo: (c[6] ? c[6].innerText.trim() : ''), roi: (c[7] ? c[7].innerText.trim() : '') });
}
});
if (!ships.length) { alert('Không đọc được bảng vị trí tàu trên trang này.'); return; }
const pack = { t: Date.now(), ships };
let sent = false;
try { if (window.opener) { window.opener.postMessage({ cvhhVT: pack }, '*'); sent = true; } } catch (e) { }
try { navigator.clipboard.writeText('CVHH-VT:' + JSON.stringify(pack)); } catch (e) { }
const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999;background:#0b3d91;color:#fff;padding:12px 18px;border-radius:10px;font:600 14px Segoe UI,Arial;box-shadow:0 8px 24px rgba(0,0,0,.3)';
bar.textContent = '🚢 Đã đọc vị trí ' + ships.length + ' tàu' + (sent ? ' và gửi về CSDL Tàu – tab này tự đóng.' : '. Quay lại CSDL Tàu bấm ⑤ lại.');
document.body.appendChild(bar);
if (sent) setTimeout(() => window.close(), 1500);
return;
}
if (window.__cvhhDanDuLieu) return;
window.__cvhhDanDuLieu = true;
const CVHH_PUB = {"kty":"EC","x":"LnWgP6Gkwn2fn6nBmKf6TyegNZtITJhjzvIBkVtfX7k","y":"roDB0LzPozoTwnnY6oTbcjnegX4XxU_DFv-zyWqFuMc","crv":"P-256"};
const LS_MA = 'cvhh_ma_cap_quyen';
const b64uBytes = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const homNay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
async function kiemMa(ma) {
try {
const [p, sg] = String(ma || '').trim().split('.');
if (!p || !sg) return { ok: false, err: 'Chưa có mã cấp quyền' };
const key = await crypto.subtle.importKey('jwk', CVHH_PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
const dung = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64uBytes(sg), new TextEncoder().encode(p));
if (!dung) return { ok: false, err: 'Mã không hợp lệ' };
const o = JSON.parse(new TextDecoder().decode(b64uBytes(p)));
if (o.e && o.e < homNay()) return Object.assign({ ok: false, err: 'Mã đã hết hạn từ ' + o.e.split('-').reverse().join('/') }, o);
return Object.assign({ ok: true }, o);
} catch (e) { return { ok: false, err: 'Mã không hợp lệ' }; }
}
async function bamMatKhau(mk, muoiB64) {
const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(mk)), 'PBKDF2', false, ['deriveBits']);
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64uBytes(muoiB64), iterations: 100000, hash: 'SHA-256' }, k, 256);
return btoa(String.fromCharCode(...new Uint8Array(bits))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const layMa = () => { try { return localStorage.getItem(LS_MA) || ''; } catch (e) { return ''; } };
const luuMa = (m) => { try { localStorage.setItem(LS_MA, String(m).trim()); } catch (e) { } };
function taiKhoanCSDL() {
try {
let raw = localStorage.getItem('CVHH_JWT') || '';
try { const j = JSON.parse(raw); raw = typeof j === 'string' ? j : (j.token || j.access_token || j.accessToken || ''); } catch (e) { }
const p = String(raw).split('.')[1]; if (!p) return '';
const o = JSON.parse(new TextDecoder().decode(b64uBytes(p)));
return String(o.unique_name || o.name || o.sub || '').trim();
} catch (e) { return ''; }
}
const LS_PHIEN = 'cvhh_phien';
const PHIEN_GIO = 12;
const layPhien = () => { try { return JSON.parse(localStorage.getItem(LS_PHIEN) || 'null'); } catch (e) { return null; } };
const xoaPhien = () => { try { localStorage.removeItem(LS_PHIEN); } catch (e) { } QUYEN = null; };
let QUYEN = null, QUYEN_T = 0;
async function quyenCSDL(moi) {
if (!moi && QUYEN && QUYEN.ok && Date.now() - QUYEN_T < 2 * 60000) return QUYEN;
const tk = taiKhoanCSDL();
let r = await kiemMa(layMa());
r.tk = tk; r.coMa = !!layMa() && r.ok;
if (r.ok && !r.h) r = Object.assign({}, r, { ok: false, coMa: false, err: 'Mã cũ chưa có mật khẩu – xin người quản lý cấp mã mới' });
if (r.ok && tk && String(r.u || '').toUpperCase() !== tk.toUpperCase()) r = Object.assign({}, r, { ok: false, coMa: false, err: 'Mã trên máy này của tài khoản ' + r.u + ', csdltau đang đăng nhập ' + tk + ' – nhập mã kích hoạt của ' + tk });
if (r.ok) {
const ph = layPhien();
if (!ph || String(ph.u).toUpperCase() !== String(r.u).toUpperCase() || !(ph.het > Date.now())) r = Object.assign({}, r, { ok: false, err: ph && ph.het <= Date.now() ? 'Phiên đăng nhập đã hết hạn – đăng nhập lại' : '' });
}
QUYEN = r; QUYEN_T = Date.now();
return r;
}
async function dangNhap(tkNhap, mk, maMoi) {
const tk = taiKhoanCSDL();
const ma = (maMoi || layMa()).replace(/\s+/g, '');
const r = await kiemMa(ma);
if (!r.ok) return { ok: false, err: maMoi ? r.err : 'Chưa có mã kích hoạt trên máy này' };
if (!r.h || !r.s) return { ok: false, err: 'Mã cũ chưa có mật khẩu – xin người quản lý cấp mã mới' };
if (String(tkNhap || '').trim().toUpperCase() !== String(r.u).toUpperCase()) return { ok: false, err: 'Sai tài khoản hoặc mật khẩu' };
if (tk && tk.toUpperCase() !== String(r.u).toUpperCase()) return { ok: false, err: 'csdltau đang đăng nhập ' + tk + ', không phải ' + r.u };
if (await bamMatKhau(mk, r.s) !== r.h) return { ok: false, err: 'Sai tài khoản hoặc mật khẩu' };
if (maMoi) luuMa(ma);
try { localStorage.setItem(LS_PHIEN, JSON.stringify({ u: r.u, het: Date.now() + PHIEN_GIO * 3600000 })); } catch (e) { }
QUYEN = null;
return quyenCSDL(true);
}
const API = { hdr: {}, maKV: null };
(function hookApi() {
const oo = XMLHttpRequest.prototype.open, osh = XMLHttpRequest.prototype.setRequestHeader, os = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open = function (m, u) { this.__cvU = String(u || ''); this.__cvH = {}; return oo.apply(this, arguments); };
XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (this.__cvH) this.__cvH[k] = v; return osh.apply(this, arguments); };
XMLHttpRequest.prototype.send = function (b) {
if (/DoRequest/i.test(this.__cvU || '') && !this.__cvMine) {
API.hdr = Object.assign({}, this.__cvH); API.url = this.__cvU;
try { const j = JSON.parse(b); if (j && j.ThamSo && j.ThamSo.MaKV) API.maKV = j.ThamSo.MaKV; } catch (e) { }
}
return os.apply(this, arguments);
};
const of = window.fetch;
if (of) window.fetch = function (u, o) {
try {
const url = String((u && u.url) || u || '');
if (/DoRequest/i.test(url) && !(o && o.__cvMine)) {
const h = (o && o.headers) || {}; API.hdr = h instanceof Headers ? Object.fromEntries(h.entries()) : Object.assign({}, h); API.url = url;
const j = JSON.parse((o && o.body) || 'null'); if (j && j.ThamSo && j.ThamSo.MaKV) API.maKV = j.ThamSo.MaKV;
}
} catch (e) { }
return of.apply(this, arguments);
};
})();
function apiCall(fn, thamSo) {
return new Promise((res, rej) => {
const x = new XMLHttpRequest(); x.__cvMine = true;
x.open('POST', API.url || '/api/Data/DoRequest');
const h = Object.assign({ 'Content-Type': 'application/json' }, API.hdr);
Object.keys(h).forEach((k) => { try { x.setRequestHeader(k, h[k]); } catch (e) { } });
x.onload = () => { try { res(JSON.parse(x.responseText)); } catch (e) { rej(new Error('API trả về không đọc được (' + x.status + ')')); } };
x.onerror = () => rej(new Error('Không gọi được API'));
x.send(JSON.stringify({ Function: fn, ThamSo: thamSo }));
});
}
async function viTriTauMe(ten) {
const k = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
const r = await apiCall('Proc_TT_Chuyen_Filter_CapMan', { MaKV: API.maKV || 4, TieuChi: ten });
let list = (r && r.TT_Chuyen) || [];
let hit = list.filter((c) => k(c.TenTau) === k(ten));
if (!hit.length) hit = list.filter((c) => k(c.TenTau).startsWith(k(ten)));
let gan = '';
if (!hit.length) {
const tu = String(ten).split(/\s+/).filter((w) => w.length >= 3).sort((a, b) => b.length - a.length)[0];
if (tu && k(tu) !== k(ten)) { const r2 = await apiCall('Proc_TT_Chuyen_Filter_CapMan', { MaKV: API.maKV || 4, TieuChi: tu }); list = (r2 && r2.TT_Chuyen) || []; }
const xs = list.map((c) => ({ c, r: tuongDong(c.TenTau, ten) })).sort((a, b) => b.r - a.r);
if (xs.length && xs[0].r >= 0.8 && !(xs[1] && xs[1].r > xs[0].r - 0.05)) { hit = [xs[0].c]; gan = ' (gần giống "' + ten + '" – KIỂM TRA)'; }
}
if (hit.length !== 1) return { err: hit.length ? 'có ' + hit.length + ' tàu biển trùng tên "' + ten + '"' : 'không thấy tàu biển "' + ten + '" đang ở cảng (CSDL)' };
const d = await apiCall('Proc_TT_TauBien_GetHangTrenTau', { MaChuyen: hit[0].MaChuyen });
const c = ((d && d.TT_Chuyen) || [])[0] || {};
const khu = c.MaCang_Den_Ten || c.MaCang_Ten, vt = c.MaVT_Den_Ten || c.MaVT_Ten;
if (!khu || !vt) return { err: 'CSDL chưa có vị trí của tàu "' + hit[0].TenTau + '"' };
return { ten: hit[0].TenTau + gan, khu, vt, src: 'CSDL', tenDung: hit[0].TenTau };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
.replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const YEAR = new Date().getFullYear();
const LS_DAILY = 'cvhh_daily_macdinh';
const PREFIX = 'HD|HP|QN|NĐ|ND|NB|TB|HY|HN|HNa|BN|BG|TH|HB|PT|VP|SG|ĐN|HT|NA|QB|LS|CB|YB|TN|BD|VL|KG|AG|HG|BL|ST|ĐT|LA|TG|BTr|BR';
function fixNumber(s) {
if (!s) return '';
s = s.trim().replace(/[.,]$/, '');
if (/^\d+\.\d{1,3}$/.test(s) && !s.includes(',')) {
const dec = s.split('.')[1];
if (dec.length <= 2) s = s.replace('.', ',');
}
return s;
}
const cap = (s) => (s || '').trim().replace(/\s+/g, ' ')
.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
function gioMacDinh() {
const n = new Date(), x = new Date(n.getTime() + 75 * 60000);
let H = x.getHours(), M = x.getMinutes();
if (x.getDate() !== n.getDate()) { H = 23; M = 59; }
const p2 = (v) => String(v).padStart(2, '0');
return p2(H) + ':' + p2(M) + ' ' + p2(n.getDate()) + '/' + p2(n.getMonth() + 1) + '/' + n.getFullYear();
}
function cong9h(tg) {
const m = (tg || '').match(/^(\d{2}):(\d{2}) (\d{2})\/(\d{2})\/(\d{4})$/);
if (!m) return tg;
const d = new Date(+m[5], +m[4] - 1, +m[3], +m[1], +m[2]);
d.setHours(d.getHours() + 9);
const p2 = (v) => String(v).padStart(2, '0');
return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ' ' + p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
}
function gioRutLuong() {
const x = new Date(Date.now() + 70 * 60000), p2 = (v) => String(v).padStart(2, '0');
return p2(x.getHours()) + ':' + p2(x.getMinutes()) + ' ' + p2(x.getDate()) + '/' + p2(x.getMonth() + 1) + '/' + x.getFullYear();
}
const TAU_KW = (() => {
const T = '[tT]', AU = '[àầaÀẦA][uU]', BIEN = '[bB][iI][eểEỂ][nN]', ME = '[mM][ẹeẸE]', CAP = '[cC][ậaẬA][pP]', MAN = '[mM][ạaẠA][nN]';
return '(?:' + T + AU + '\\s*' + BIEN + '|' + T + AU + '\\s*' + ME + '|' + CAP + '\\s*' + MAN + '(?:\\s*' + T + AU + '(?:\\s*' + BIEN + ')?)?|' + MAN + '\\s*' + T + AU + '(?:\\s*' + BIEN + ')?|' +
CAP + '(?:\\s*' + T + AU + '(?:\\s*' + BIEN + ')?)?|' + T + AU + '|[mM]\\s*\\/?\\s*[vV]|[tT]\\s*\\/?\\s*[bB])';
})();
const LA_SO_DK = /^\p{Lu}{1,3}[\s\-.]*\d{3,5}\b/u;
const KHONG_PHAI_TAU = /^(CTY|CÔNG TY|TNHH|CP|MTV|TTTP|TP|TT|HT|DWT|GRT|NRT|SL|TV)$/u;
function dsTauMe(t) {
const out = [];
const re = new RegExp('(?<![\\p{L}\\p{N}])' + TAU_KW + '\\s*[:\\-]?\\s*([\\p{Lu}][\\p{Lu}0-9 .\\-]*[\\p{Lu}0-9])(?![\\p{Ll}])', 'gu');
for (const x of t.matchAll(re)) {
let ten = tenTau(x[1]);
if (/\s\d[\d.,]*$/.test(ten) && /^\s*t[ấa]n/i.test(t.slice(x.index + x[0].length))) ten = ten.replace(/\s+\d[\d.,]*$/, '');
ten = ten.replace(/\s+\p{Lu}{1,3}[\s\-.]*\d{3,5}\b.*$/u, '').replace(/[\s.\-]+$/, '');
if (ten.length < 3 || LA_SO_DK.test(ten) || KHONG_PHAI_TAU.test(ten) || !/\p{Lu}{2}/u.test(ten)) continue;
out.push({ ten, i: x.index });
}
let pos = 0;
for (const line of t.split('\n')) {
const l = line.trim();
if (/^[A-Z][A-Z0-9 .\-]{1,40}[A-Z0-9]$/.test(l) && /[A-Z]{3}/.test(l) && !LA_SO_DK.test(l) && !KHONG_PHAI_TAU.test(l) && !out.some((o) => o.ten === l)) out.push({ ten: l, i: t.indexOf(line, pos) });
pos += line.length + 1;
}
const thay = new Set();
return out.sort((a, b) => a.i - b.i).filter((o) => { const k = norm(o.ten).replace(/\W/g, ''); if (thay.has(k)) return false; thay.add(k); return true; });
}
function tenTau(raw) {
const STOP = /^(SANG|RA|V[ỀE]|Đ[ẾE]N|DEN|QUA|T[ỪU]|H[ÀA]NG|CH[ỞO]|L[ẤA]Y)$/;
const out = [];
for (const w of (raw || '').trim().split(/\s+/)) { if (w !== w.toUpperCase() || STOP.test(w)) break; out.push(w); }
return out.join(' ');
}
function boDau(str) {
return [...str].map((ch) => {
let b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
if (b === 'đ') b = 'd'; else if (b === 'Đ') b = 'D';
return b.length === 1 ? b : ch;
}).join('');
}
const B0 = '(?<![a-z0-9])', B1 = '(?![a-z0-9])';
const SUA = [
['tau\\s*bi[ea]n|tau\\s*bie|tau\\s*bin', 'tàu biển'],
['[tT](?:au|AU)(?=\\s+[A-Z0-9]{2})', 'tàu', true],
['[tT][bB](?=\\s*[:\\-]?\\s*[A-Z]{2})', 'tàu biển', true],
['(?:sa|xa)\\s*lan|s\\s*\\/\\s*l', 'sà lan'],
['thuyen\\s*truong|thuyen\\s*trg|th\\.?\\s*truong', 'thuyền trưởng'],
['thuyen\\s*vien', 'thuyền viên'],
['cong\\s*t[yi]|c\\s*\\.\\s*t[yi]', 'công ty'],
['dieu\\s*dong|dieu\\s*do', 'điều động'],
['di\\s*chuyen', 'di chuyển'],
['chuyen(?=\\s+(?:tu|sang|ra|di|qua|ve|neo|vi\\s*tri)' + B1 + ')', 'chuyển'],
['rut\\s*luong|rut\\s*lg', 'rút lượng'],
['cap\\s*man', 'cập mạn'],
['xuat\\s*ben', 'xuất bến'],
['khu\\s*neo', 'khu neo'],
['xi\\s*mang', 'xi măng'],
['hon\\s*net', 'Hòn Nét'],
['con\\s*ong', 'Con Ong'],
['khong\\s*hang|ko\\s*hang|k\\s*hang', 'không hàng'],
['tt\\s*cho', 'ttchở'],
['cho(?=\\s*[:=]?\\s*\\d)', 'chở'],
['(?<=(?:^|\\n|[.;]\\s*)\\s*)hang(?=\\s+\\p{L})', 'hàng'],
['hang(?=\\s+(?:than|clinke?r?|clanh?ke|clinh?ke|xi|da|cat|quang|soi|tro|thach|khong|roi|ri|bao|sat|thep|go|dam|apatit|phan|lua|gao|ngo)' + B1 + ')', 'hàng'],
['(?<=(?:xin|da|duoc|se|va|de)\\s+)roi', 'rời'],
['roi(?=[ \\t]+(?:ve|di|sang|den|cang|ben|luc|ngay|vao[ \\t]+luc|\\d)' + B1 + ')', 'rời'],
['xin\\s+di', 'xin đi'],
['den(?=[ \\t]+(?:tu|luc|ngay|va|vao|cang|\\d)' + B1 + '|[ \\t]*$|[ \\t]*[.,;\\n])', 'đến'],
['(?<=(?:den|toi|vao|tau|di|chay|dong|chuyen)[ \\t]+)tu', 'từ'],
['^[ \\t]*tu(?=[ \\t]+\\p{Ll})', 'từ'],
['(?<=^[ \\t]*)tu(?=[ \\t]+\\p{L})', 'từ', true],
['tu(?=[ \\t]+[^\\n]{2,40}?[ \\t]+(?:den|vao|ve|toi|sang|ra)' + B1 + ')', 'từ'],
['(?<=(?:lay|chay|di|roi|xin)\\s+)ve', 'về'],
['nguoi', 'người'],
['gio(?=\\s*\\d)', 'giờ'],
].map(([re, to, cs]) => [new RegExp(B0 + '(?:' + re + ')' + B1, cs ? 'gmu' : 'gimu'), to]);
function chuanHoa(txt) {
let t = txt;
for (const [re, to] of SUA) {
const f = boDau(t);
const src = re.flags.includes('i') ? f.toLowerCase() : f;
let out = '', last = 0, m; re.lastIndex = 0;
while ((m = re.exec(src))) {
if (!m[0].length) { re.lastIndex++; continue; }
const goc = t.slice(m.index, m.index + m[0].length);
const thay = /^\p{Lu}/u.test(goc) && to === to.toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to;
out += t.slice(last, m.index) + thay; last = m.index + m[0].length;
}
t = out + t.slice(last);
}
return t;
}
function chuanHang(h) {
const f = boDau(h || '').toLowerCase().replace(/\s+/g, ' ').trim();
if (/^c[ơo]?\s*l[ai]n?h?\s*k[eơ]r?$|^clin|^clan|^cl[ie]n?ke/.test(f)) return 'CLINKER';
if (/^than/.test(f)) return 'THAN';
if (/^xi ?mang/.test(f)) return 'XI MĂNG';
return (h || '').trim();
}
function timTan(t) {
const re = /(?<![\d.,])(\d[\d.,]*)\s*t[ấa]n(?![a-zà-ỹ])/giu; let m;
while ((m = re.exec(t))) {
const truoc = boDau(t.slice(Math.max(0, m.index - 18), m.index)).toLowerCase();
if (/(tttp|ttp|tp|tt|trong\s*tai|dwt|tai\s*trong)\s*[:=]?\s*$/.test(truoc)) continue;
return m[1];
}
return '';
}
function timCauThan(t) {
const DEN = '(?:xin\\s+)?(?:v[àa]o|đến|tới|sang|ra|v[ềe]|c[ậa]p|lên|đi\\s+v[ềe]|đi\\s+v[àa]o|đi\\s+sang)';
const SO = '(?:[.,]?000|\\s*ngh[ìi]n|\\s*ng[àa]n|\\s*k)?(?:\\s*dwt)?';
let m = new RegExp('(?:^|[\\s,.;])' + DEN + '\\s+(?:c[ầa]u|b[ếe]n|c[ảa]ng)(?:\\s+c[ảa]ng)?\\s+than(?:\\s+c[ẩa]m\\s*ph[ảa])?(?:\\s+(?:c[ầa]u\\s+)?(\\d{2,3})' + SO + ')?(?![\\p{L}\\d])', 'iu').exec(t);
if (!m) m = new RegExp('(?:^|[\\s,.;])' + DEN + '\\s+c[ầa]u\\s*(?:c[ảa]ng\\s*)?(65|70|75)' + SO + '(?![\\p{L}\\d])', 'iu').exec(t);
if (!m) return null;
const so = m[1] ? parseInt(m[1], 10) : 0;
const o = { khu: 'Bến cảng than Cẩm Phả', vt: so === 65 ? 'Cầu 65.000DWT' : (so === 70 || so === 75) ? 'Cầu 70.000DWT' : '', canh: '' };
if (so === 75) o.canh = 'tin ghi cầu 75 nghìn – danh mục chỉ có Cầu 65.000DWT và Cầu 70.000DWT, đã chọn Cầu 70.000DWT, KIỂM TRA';
else if (!so) o.canh = 'tin không nêu cầu 65 nghìn hay 70 nghìn – chọn Vị trí đến bằng tay';
return o;
}
const chuanKM = (s) => { const m = /(?<![\p{L}\d])k\.?\s?m\s*0*(\d{1,2})(?![\d])/iu.exec(s || ''); return m ? (m[1] === '6' ? 'KM6 Cẩm Phả' : 'KM' + m[1]) : s; };
function tauSauSang(t) {
const m = /(?:^|[\s,.;])(?:sang|qua|l[êe]n|ra|c[ậa]p(?:\s*m[ạa]n)?|l[ấa]y\s+h[àa]ng\s+(?:t[ạa]i|ở))\s+(?:t[àầa]u|tb|t\.b)(?:\s+bi[eể]n)?\s+([\p{L}0-9][\p{L}0-9 .\-]{1,30}?)(?=\s+(?:l[ấa]y|h[àa]ng|xin|để|đang|cho|nh[ée]|ạ|nha)(?![\p{L}])|\s*[.,;\n]|\s*$)/iu.exec(t);
if (!m) return '';
const ten = boDau(m[1]).toUpperCase().replace(/[\s.\-]+$/, '');
return ten.length >= 3 && !LA_SO_DK.test(ten) && !KHONG_PHAI_TAU.test(ten) ? ten : '';
}
function parse(txt, mode) {
const t = chuanHoa((txt || '').normalize('NFC').replace(/\r/g, '').replace(/\u00a0/g, ' ').replace(/[ \t]{2,}/g, ' '));
const lines = t.split('\n').map((s) => s.trim()).filter(Boolean);
const segs = t.split(/\n|[ \t]+[.;|][ \t]+|[ \t]+\.(?=[ \t]*$)/m).map((s) => s.replace(/^[\s.\-•*]+|[\s.]+$/g, '').trim()).filter(Boolean);
const r = {};
let m;
m = t.match(new RegExp('(?:^|[^A-Za-zĐđ])(' + PREFIX + ')[\\s\\-\\.]*(\\d{3,5})(?!\\d)', 'i'));
if (m) {
let p = m[1].toUpperCase();
if (p === 'ND') p = 'NĐ';
if (p === 'HNA') p = 'HNa';
r.soDK = p + '-' + m[2];
}
m = t.match(/(?:\d{0,2}\s*(?:s[àa]\s*lan|x[àa]\s*lan|sl|xl|phao)|đo[àa]n\s*lai|k[èe]m)\s*[:\-]?\s*((?:(?:[A-ZĐ]{1,3})[ \t]*[-.]?[ \t]*)?\d{3,5}(?:(?:[ \t]*(?:[\/,;&+\-–~]|và|đến|tới)[ \t]*|[ \t]+)(?:(?:[A-ZĐ]{1,3})[ \t]*[-.]?[ \t]*)?\d{3,5}(?![.,]\d))*)/i);
if (m && r.soDK) {
const pre0 = r.soDK.split('-')[0];
const mr = m[1].replace(/(\d{3,5})[ \t]*(?:-|–|~|đến|tới)[ \t]*(\d{3,5})/gi, (x, a, b) => { a = +a; b = +b; return (b > a && b - a <= 30) ? Array.from({ length: b - a + 1 }, (_, i) => a + i).join(',') : x; });
const ds = [...mr.matchAll(/(?:([A-ZĐ]{1,3})\s*[-.]?\s*)?(\d{3,5})/gi)].map((x) => (x[1] ? x[1].toUpperCase() : pre0) + '-' + x[2]).filter((x) => x !== r.soDK);
if (ds.length) r.doanLai = ds.join(', ');
}
const coLine = segs.find((l) => /^(c[ôo]ng\s*ty|c\.\s*ty|cty|dntn|htx|doanh nghi[eệ]p)/i.test(l));
if (coLine) r.chuPT = coLine.replace(/\s{2,}/g, ' ').toUpperCase();
m = t.match(/(?:thuy[eề]n\s*tr[uư][oở]ng\s*[:\-]?|t\.\s*tr[uư][oở]ng\s*[:\-]?|(?:^|[\s,;])TT\s*[:\-])\s*([^\n0-9,;]+)/i);
if (m && m[1].trim().split(/\s+/).length >= 2) r.thuyenTruong = m[1].trim().toUpperCase();
else {
const c = lines.find((l) => {
const w = l.split(/\s+/);
return !/\d/.test(l) && l === l.toUpperCase() && /\p{Lu}/u.test(l) && w.length >= 2 && w.length <= 5 &&
!/^(C[ÔO]NG\s*TY|C\.\s*TY|CTY|DNTN|HTX|DOANH)/.test(l) && !/(HÀNG|TÀU|TẦU|CẢNG|SÀ LAN|XÀ LAN)/.test(l);
});
if (c) r.thuyenTruong = c;
else {
const c2 = segs.map((l) => l.replace(/^\d{1,2}[ \t]+/, '')).find((l) => {
const w = l.split(/\s+/);
return /^[\p{L} ]+$/u.test(l) && w.length >= 2 && w.length <= 5 && w.every((x) => x.length <= 8) &&
!/^(c[ôo]ng\s*ty|cty|dntn|htx|doanh|t[àầa]u|h[àa]ng|đ[ếe]n|t[ừu]|r[ờo]i|v[àa]o|kh[ôo]ng|xin|s[àa]\s*lan|x[àa]\s*lan|phao|c[ậa]p)/iu.test(l);
});
if (c2) r.thuyenTruong = c2.toUpperCase();
}
}
m = t.match(/(?<![\d,.])0(?:[\s.]?\d){9}(?!\d)/);
if (m) r.phone = m[0].replace(/\D/g, '');
m = t.match(/(\d{1,2})\s*(?:tv(?![a-z])|thuy[eề]n vi[eê]n|người)/i);
if (m) r.soTV = m[1];
m = t.match(/(?<![\p{L}])(?:tttp|tp|tt)\s*[:=]?\s*(\d[\d.,]*)/iu);
if (m) r.tttp = fixNumber(m[1]);
m = t.match(/(?:tt\s*ch[ởo]|s[ốo]\s*t[ấa]n|kh[ốo]i\s*l[ưu][ợo]ng|(?:^|\s)ch[ởo])\s*[:=]?\s*([\d][\d.,]*)/i);
if (m) r.soTan = fixNumber(m[1]);
if (!r.soTan) { const tn = timTan(t); if (tn) r.soTan = fixNumber(tn); }
if (!r.soTan) { const ht = t.match(/(?<![\p{L}\d])ht\s*[:=]?\s*(\d[\d.,]*)(?![\d.,]*\s*(?:h\b|giờ|\/))/iu); if (ht) { r.soTan = fixNumber(ht[1]); if (!r.tenHang) r.tenHang = 'THAN'; } }
if (/(kh[ôo]ng|ko|k)\s*h[àa]ng/i.test(t) || /r[ỗo]ng/i.test(t)) r.coHang = 'Không';
m = t.match(/h[àa]ng\s+([^\n,;]+?)(?=\s+(?:tàu|tầu|tb|từ|của|cho|cập|mạn|ttchở|chở)(?:\s|$)|\s*[,;\n]|$)/i);
if (m && !/^(kh[ôo]ng|ko|r[ỗo]ng)/i.test(m[1])) { r.tenHang = m[1].trim(); r.coHang = 'Có hàng'; }
if (!r.coHang && r.soTan) r.coHang = 'Có hàng';
const km = t.match(/(t[àầa]u\s*bi[eể]n|c[ậa]p\s*m[ạa]n|m[ạa]n\s*t[àầa]u)\s*[:\-]?\s*/i);
if (km) {
const rest = t.slice(km.index + km[0].length);
const n = rest.match(/^[\p{Lu}0-9][\p{Lu}0-9 .\-]*[\p{Lu}0-9]/u);
if (n) {
let ten = n[0].trim();
if (/\s\d[\d.,]*$/.test(ten) && /^\s*(t[ấa]n|tấn|T\b)/i.test(rest.slice(n[0].length))) ten = ten.replace(/\s+\d[\d.,]*$/, '');
r.capMan = ten;
}
}
if (!r.capMan) {
for (const l of segs) {
const mm = l.match(/^t[àầa]u\s+(?:bi[eể]n\s+)?[:\-]?\s*(.+)$/iu);
if (mm && /^[\p{Lu}0-9][\p{Lu}0-9 .\-]*[\p{Lu}0-9]$/u.test(mm[1].trim()) && !LA_SO_DK.test(mm[1].trim())) { r.capMan = mm[1].trim(); break; }
}
}
if (!r.capMan) { const ds = dsTauMe(t); if (ds.length) r.capMan = ds[0].ten; }
if (r.capMan) r.capMan = r.capMan.replace(/\s+\p{Lu}{1,3}[\s\-.]*\d{3,5}\b.*$/u, '').trim();
if (r.capMan && (LA_SO_DK.test(r.capMan) || KHONG_PHAI_TAU.test(r.capMan))) delete r.capMan;
const W = (re) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + re + ')(?![\\p{L}\\p{N}])', 'iu');
const reRoi = W('rời|xin đi|ra cảng|xuất bến|xin về|xin chạy về|xin đi về|xin ra|xin chạy|chạy về'), mRoi = reRoi.exec(t);
const veTron = !mRoi && W('về').test(t) && !W('từ|đến|vào|tới|cập cảng').test(t);
const roi = !!mRoi || veTron;
const tuRaM = (!mRoi && !W('đến|vào|tới|cập cảng').test(t)) ? t.match(/(?:^|[\s.,;])t[ừu]\s+((?:c[ầa]u|b[ếe]n|c[ảa]ng)\s*[^\n.,;]*?)\s+ra(?:\s+neo)?\s*[.;]?\s*(?:\n|$)/imu) : null;
const tuRa = tuRaM && !/c[ẩa]m\s*ph[ảa]|con\s*ong|h[òo]n\s|HN\s*\d|CO\s*\d|c[ặậa]p\s*ti[êe]n|khu\s*neo|xi\s*m[ăa]ng|than\b/i.test(tuRaM[1]) ? tuRaM : null;
const vao = !!tuRa || W('đến|vào|cập cảng|tới').test(mRoi ? t.slice(0, mRoi.index) : t) || (!mRoi && /(?<![\p{L}])t[ừu]\s+\S[^\n]*?\s+v[ềe](?![\p{L}])/iu.test(t));
if (/(điều động|di chuyển|chuyển neo|chuyển vị trí)/i.test(t)) r.loai = 'Điều động';
else if (vao && roi) r.loai = 'Vào + Rời';
else if (roi) r.loai = 'Rời';
else if (vao) r.loai = 'Vào';
m = t.match(/t[ừu]\s+(.+?)\s+(?:đến|vào|về|tới|sang)/i);
if (m) r.tu = cap(m[1]);
if (!r.tu) { m = t.match(/(?:đến|tới|vào|v[ềe])\s+t[ừu]\s+([^\n.,;]+)/i); if (m) r.tu = cap(m[1].trim()); }
if (!r.tu && tuRa) r.tu = cap(tuRa[1].trim());
m = t.match(/(?<![\p{L}\p{N}])(?:rời|xin đi)[^\n]*?\s(?:về|đi về|đến|sang|vào|ra)\s+([^\n,.;]+)/iu) ||
t.match(/(?<![\p{L}\p{N}])(?:rời|xin đi)\s+(?:về\s+|đến\s+|đi\s+|sang\s+)?([^\n,.;]+)/iu);
if (m && !/^(kh[ôo]ng|ko|k)\s*h[àa]ng|^t[àầa]u\s|^\p{Lu}{1,3}[\s\-.]*\d{3,5}/iu.test(m[1].trim())) r.ve = cap(m[1]);
if (!r.ve && (r.loai === 'Rời' || r.loai === 'Vào + Rời')) {
m = t.match(/(?<![\p{L}\p{N}])(?:xin\s+)?(?:chạy\s+|đi\s+)?về\s+(?!kh[ôo]ng\s*h[àa]ng)([^\n,.;]+)/iu);
if (m && !/^t[àầa]u\s|^\p{Lu}{1,3}[\s\-.]*\d{3,5}/iu.test(m[1].trim())) r.ve = cap(m[1]);
}
if (r.ve) r.ve = chuanKM(r.ve);
if (r.tu) r.tu = chuanKM(r.tu);
if (r.tu || r.ve) r.ghiChu = [r.tu ? 'Từ ' + r.tu : '', r.ve ? 'rời về ' + r.ve : ''].filter(Boolean).join(', ');
if (r.soTan) { r.coHang = 'Có hàng'; r.mucDich = 'Dỡ hàng'; }
else { r.coHang = 'Không'; r.mucDich = 'Xếp hàng'; delete r.tenHang; }
m = t.match(/(?<![\d,.])(\d{1,2})\s*(?:h|giờ|g|:)\s*(\d{2})?(?![\d,.])/i);
let hh = null, mi = '00';
if (m && +m[1] <= 23) { hh = m[1].padStart(2, '0'); if (m[2]) mi = m[2]; }
let dd = null;
for (const d of t.matchAll(/(?<![\d,.])(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?(?!\d)/g)) {
if (+d[1] >= 1 && +d[1] <= 31 && +d[2] >= 1 && +d[2] <= 12) {
let y = d[3] ? (d[3].length === 2 ? '20' + d[3] : d[3]) : String(YEAR);
dd = d[1].padStart(2, '0') + '/' + d[2].padStart(2, '0') + '/' + y; break;
}
}
r.thoiGian = gioMacDinh();
if (mode !== 'dd' && mode !== 'vao' && mode !== 'vr' && /r[úu]t\s*(?:l[ưu][ợo]ng|r[ờo]i|ra|v[ềe])/i.test(t)) {
r.rutLuong = 'Có';
r.loai = 'Rời';
const khongHang = /(kh[ôo]ng|ko|k)\s*h[àa]ng|(?<![\p{L}])r[ỗo]ng(?![\p{L}])/iu.test(t);
m = t.match(/(?:lấy\s+về|chạy\s+về|đi\s+về|về|đi|vào|sang|ra)\s+(?!kh[ôo]ng\s*h[àa]ng)([^\n,.;]+)/i);
if (m && !/^t[àầa]u\s/i.test(m[1])) { r.ve = cap(m[1]); delete r.tu; }
delete r.soTan;
m = khongHang ? null : t.match(/h[àa]ng\s+([^\n,;]+?)(?=\s+(?:tàu|tầu|tb|từ|của|cho|cập|mạn|lấy|về)(?:\s|$)|\s*[,;\n]|$)/i);
if (m && !/^(kh[ôo]ng|ko|r[ỗo]ng)/i.test(m[1])) r.tenHang = m[1].trim().toUpperCase(); else delete r.tenHang;
if (khongHang) r.khongHang = 'Có';
delete r.capMan;
delete r.mucDich; delete r.coHang; delete r.ghiChu;
r.thoiGian = gioRutLuong();
}
const VT_CP = '(?:khu\\s*neo|con\\s*ong|h[òo]n\\s*(?:n[ée]t|[óo]t)|phao|HN\\s*\\d|CO\\s*\\d|c[ặậa]p\\s*ti[êe]n|xi\\s*m[ăa]ng\\s*c[ẩa]m\\s*ph[ảa]|xm\\s*c[ẩa]m\\s*ph[ảa]|c[ầa]u\\s*(?:xm|xi\\s*m[ăa]ng|than)\\s*c[ẩa]m\\s*ph[ảa]|c[ảa]ng\\s*than\\s*c[ẩa]m\\s*ph[ảa]|c[ầa]u\\s*\\d{1,3}[.,]?\\d{0,3}\\s*dwt)';
const VT_CHUNG = '(?:c[ầa]u|b[ếe]n|c[ảa]ng\\s*than|than|xi\\s*m[ăa]ng|xm)';
const VT_CP_CHAT = '(?:(?:khu\\s*neo\\s+)?(?:con\\s*ong|(?<![\\p{L}])ong|h[òo]n\\s*(?:n[ée]t|[óo]t))|HN\\s*\\d|CO\\s*\\d|c[ặậa]p\\s*ti[êe]n|c[ầa]u\\s*(?:xm|xi\\s*m[ăa]ng|than)\\s*c[ẩa]m\\s*ph[ảa]|c[ảa]ng\\s*than\\s*c[ẩa]m\\s*ph[ảa]|xi\\s*m[ăa]ng\\s*c[ẩa]m\\s*ph[ảa])';
const tuTrong2 = new RegExp('(?:^|\\s)t[ừu]\\s+' + VT_CP_CHAT + '(?![\\p{L}])', 'iu').test(t) && (dsTauMe(t).length > 0 || /\d\s*sl|s[àa]\s*lan|x[àa]\s*lan/i.test(t));
const tuTrong = tuTrong2 || new RegExp('(?:^|\\s)t[ừu]\\s+' + VT_CP + '[^\\n]*?\\s(?:ra|sang|v[ềe]|đến|qua|c[ậa]p)\\s', 'i').test(t) ||
(!tuRa && new RegExp('(?:^|\\s)t[ừu]\\s+' + VT_CHUNG + '[^\\n]*?\\s(?:ra|sang|qua|c[ậa]p)\\s', 'i').test(t));
const denM = /(?:^|\s)t[ừu]\s/i.test(t) ? null : new RegExp('(?:^|[\\s,.])(?:xin\\s+)?(?:v[ềe]|ra|sang|đi\\s+v[ềe])\\s+(?:khu\\s*neo\\s+|c[ầa]u\\s+|b[ếe]n\\s+)?(' + VT_CP_CHAT + ')(?![\\p{L}\\d])', 'iu').exec(t);
const thanM = /(?:^|\s)t[ừu]\s/i.test(t) ? null : timCauThan(t);
const denTrong = (!!denM || !!thanM) && !/ph[ảa]i\s+r[ờo]i|r[ờo]i\s+c[ảa]ng/i.test(t);
const sangTau = /(?:^|[\s,.;])(?:xin\s+|đi\s+)?(?:chuy[eể]n\s+)?(?:sang|qua|l[êe]n)\s+(?:t[àầa]u|tb|t\.b)(?:\s+bi[eể]n)?\s+(?!m[ẹe](?![\p{L}]))\p{L}/iu.test(t) || /(?:^|[\s,.;])(?:xin|chuy[eể]n)\s+c[ậa]p(?:\s*m[ạa]n)?\s+(?:t[àầa]u|tb|t\.b)(?:\s+bi[eể]n)?\s+(?!m[ẹe](?![\p{L}]))\p{L}/iu.test(t) || /(?:^|[\s,.;])(?:xin\s+|chuy[eể]n\s+)ra\s+(?:t[àầa]u|tb)(?:\s+bi[eể]n)?\s+\p{L}/iu.test(t) || /l[ấa]y\s+h[àa]ng\s+(?:t[ạa]i\s+|ở\s+)?(?:t[àầa]u|tb)(?:\s+bi[eể]n)?\s+\p{L}/iu.test(t);
if (mode === 'dd' || (!['moi', 'vao', 'roi', 'vr'].includes(mode) && (!r.rutLuong || thanM) && (denTrong || tuTrong || sangTau || /(chuy[eể]n\s+(t[ừu]|sang|ra|đi|qua|v[ềe]|neo|v[ịi]\s*tr[íi])|đi[eề]u\s*đ[ộo]ng|di\s*chuy[eể]n|shift(?:ing)?|ra\s+(ngo[àa]i\s+)?n[ée]t)/i.test(t)))) {
r.dieuDong = 'Có';
r.loai = 'Điều động';
if (thanM) delete r.rutLuong;
const tb = dsTauMe(t);
const tuM = t.match(/(?:(?:chuy[eể]n|đi[eề]u\s*đ[ộo]ng)\s+)?t[ừu]\s+/i);
const cu = tuM ? tb.find((x) => x.i >= tuM.index && x.i <= tuM.index + tuM[0].length + 2) : null;
if (cu) r.capManCu = cu.ten.toUpperCase();
else { m = t.match(/(?:(?:chuy[eể]n|đi[eề]u\s*đ[ộo]ng)\s+)?t[ừu]\s+([^\n]+?)(?=\s+(?:sang|ra|v[ềe]|đến|qua)\s|$)/i); if (m) r.tuViTri = m[1].trim(); }
const moi = tb.filter((x) => x !== cu && (!cu || norm(x.ten).replace(/\W/g, '') !== norm(cu.ten).replace(/\W/g, '')));
if (moi.length) r.capMan = moi[0].ten.toUpperCase(); else delete r.capMan;
if (!r.capMan && !cu && !denTrong) { const x = tauSauSang(t); if (x) r.capMan = x; }
{ const tn = timTan(t); if (tn) r.soTan = fixNumber(tn); }
m = t.match(/h[àa]ng\s+([^\n,;]+?)(?=\s+(?:tàu|tầu|tb|từ|của|cho|cập|mạn|chuyển)(?:\s|$)|\s*[,;\n]|$)/i);
if (m && !/^(kh[ôo]ng|ko|r[ỗo]ng)/i.test(m[1])) r.tenHang = m[1].trim().toUpperCase();
delete r.tu; delete r.ve; delete r.ghiChu; delete r.mucDich; delete r.coHang;
r.thoiGian = gioRutLuong();
if (thanM && !cu && !r.tuViTri) {
r.denViTri = thanM.khu; if (thanM.vt) r.denVT = thanM.vt; if (thanM.canh) r.canhBao = thanM.canh;
if (tb.length) r.capManCu = tb[0].ten.toUpperCase().replace(/[\s\-–.]+$/, '');
delete r.capMan; r.mucDichDD = r.soTan ? 'Dỡ hàng' : 'Xếp hàng';
const ht = t.match(/(?<![\p{L}\d])ht\s*[:=]?\s*(\d[\d.,]*)(?![\d.,]*\s*(?:h\b|giờ))/iu);
if (ht && !r.soTan) { r.soTan = fixNumber(ht[1]); r.tenHang = 'THAN'; r.mucDichDD = 'Dỡ hàng'; }
} else if (denTrong && denM && !cu && !r.tuViTri) {
r.denViTri = denM[1].replace(/[\s.,;:]+$/, '').replace(/^c[ặậa]p\s*ti[êe]n$/i, 'Cặp Tiên').replace(/^(?:con\s*)?ong$/i, 'Con Ong');
if (tb.length) r.capManCu = tb[0].ten.toUpperCase().replace(/[\s\-–.]+$/, '');
delete r.capMan; r.mucDichDD = 'Chờ kế hoạch';
const ht = t.match(/(?<![\p{L}\d])ht\s*[:=]?\s*(\d[\d.,]*)(?![\d.,]*\s*(?:h\b|giờ))/iu);
if (ht && !r.soTan) { r.soTan = fixNumber(ht[1]); r.tenHang = 'THAN'; }
}
}
if (r.tuViTri) r.tuViTri = r.tuViTri.replace(/[\s.,;:]+$/, '').replace(/^c[ặậa]p\s*ti[êe]n$/i, 'Cặp Tiên').replace(/^(?:con\s*)?ong$/i, 'Con Ong');
if (r.tenHang) r.tenHang = chuanHang(r.tenHang);
if (r.loai === 'Rời' || mode === 'roi') delete r.mucDich;
if (mode === 'vao') { r.loai = 'Vào'; delete r.ve; }
else if (mode === 'vr') r.loai = 'Vào + Rời';
else if (mode === 'roi') r.loai = 'Rời';
r.daiLy = localStorage.getItem(LS_DAILY) || '';
return r;
}
function kieuTin(txt) {
const r = parse(txt);
if (r.dieuDong) return 'dd';
if (r.rutLuong || r.loai === 'Rời') return 'roi';
if (r.loai === 'Vào + Rời') return 'vr';
return 'vao';
}
function nguyenDoan(txt, vt) {
const t = norm(txt || '');
const theoTin = /(?:vao|ra|sang|ve|den|toi|shifting|shift|chuyen|di chuyen|cap)\s+(?:khu\s*neo\s+|kn\s+)?(?:con\s*ong|ong(?![a-z])|cap\s*tien)/.test(t) ||
/(?:vao|ra|sang|ve|den|toi)\s+(?:khu\s*neo\s+)?co\s*\d/.test(t) || /(?:shifting|shift)\b[^\n]*(?:con\s*ong|cap\s*tien)/.test(t);
const v = norm(vt && !vt.err ? (vt.khu || '') + ' ' + (vt.vt || '') : '');
const theoViTri = /con\s*ong|cap\s*tien/.test(v) || /(?:^|\s)co\s*\d/.test(v);
return { co: theoTin || theoViTri, theoTin, theoViTri };
}
let rootCache = null;
function root() {
if (rootCache && rootCache.isConnected && rootCache.offsetParent !== null) return rootCache;
rootCache = null;
const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
acceptNode: (n) => (n.nodeValue.indexOf('Tên phương tiện(*)') >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
});
const n = w.nextNode();
if (!n) return null;
let el = n.parentElement;
while (el && el !== document.body) {
const t = el.textContent;
if (t.indexOf('Chọn phương tiện') >= 0 && t.indexOf('Ghi chú') >= 0) break;
el = el.parentElement;
}
if (!el || el === document.body || el.offsetParent === null) return null;
rootCache = el;
return el;
}
const isRS = (e) => e && e.id && e.id.startsWith('react-select');
function rsContainer(e) {
let c = e;
for (let k = 0; k < 8 && c; k++) { c = c.parentElement; if (c && /-container/.test(c.className)) return c; }
return e.parentElement;
}
function boxEl(e) { return isRS(e) ? rsContainer(e) : (e.closest('.MuiInputBase-root') || e); }
const rect = (e) => boxEl(e).getBoundingClientRect();
const cy = (r) => r.top + r.height / 2;
function labels(rt) {
const out = [];
const w = document.createTreeWalker(rt, NodeFilter.SHOW_TEXT);
let n;
while ((n = w.nextNode())) {
const t = n.textContent.trim();
if (!t || t.length > 45) continue;
const p = n.parentElement;
if (p.closest('input,button,textarea,[class*="singleValue"],[class*="placeholder"],[class*="ValueContainer"],[class*="valueContainer"],[class*="menu"],#cvhh-panel')) continue;
if (p.closest('[id*="live-region"],[class*="a11yText"],[class*="A11yText"],[aria-live]')) continue;
const r = p.getBoundingClientRect();
if (r.width < 3 || r.height < 3) continue;
out.push({ t, r, el: p });
}
return out;
}
function findLabel(rt, start, which = 'first') {
const L = labels(rt).filter((l) => l.t.startsWith(start));
return which === 'last' ? L[L.length - 1] : L[0];
}
function rowInputs(rt, lab) {
if (!lab) return [];
const ly = cy(lab.r);
const next = labels(rt).filter((l) => Math.abs(cy(l.r) - ly) < 14 && l.r.left > lab.r.right + 2)
.sort((a, b) => a.r.left - b.r.left)[0];
return [...rt.querySelectorAll('input,textarea')]
.filter((e) => e.offsetParent !== null && e.type !== 'hidden' && !e.closest('#cvhh-panel'))
.map((e) => ({ e, b: rect(e) }))
.filter((o) => Math.abs(cy(o.b) - ly) < 14 && o.b.left >= lab.r.right - 4 && (!next || o.b.left < next.r.left))
.sort((a, b) => a.b.left - b.b.left).map((o) => o.e);
}
function field(rt, start, kind, which = 'first', nearLab = null) {
let lab;
if (nearLab) {
lab = labels(rt).filter((l) => l.t.startsWith(start)).sort((a, b) => Math.abs(cy(a.r) - cy(nearLab.r)) - Math.abs(cy(b.r) - cy(nearLab.r)))[0];
} else lab = findLabel(rt, start, which);
const ins = rowInputs(rt, lab);
if (kind === 'select') return ins.find(isRS);
if (kind === 'checkbox') return ins.find((e) => e.type === 'checkbox');
return ins.find((e) => !isRS(e) && (e.type === 'text' || e.tagName === 'TEXTAREA'));
}
const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
const tsetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
function setVal(e, v) {
(e.tagName === 'TEXTAREA' ? tsetter : setter).call(e, v);
e.dispatchEvent(new Event('input', { bubbles: true }));
}
const DAU = [];
function tabHienTai() {
const rt = root(); if (!rt) return '';
const t = tabButtons(rt).find((b) => /contained/.test(b.className));
return (t ? t.textContent.trim() : '') + '|' + luotId(rt);
}
function dau(el, st) {
if (!el) return;
const tab = tabHienTai();
for (let i = DAU.length - 1; i >= 0; i--) if (DAU[i].el === el && DAU[i].tab === tab && Object.keys(st).some((k) => k in DAU[i].st)) DAU.splice(i, 1);
DAU.push({ el, st, tab });
Object.assign(el.style, st.style || {}); if ('ph' in st && 'placeholder' in el) el.placeholder = st.ph;
}
function veDau() {
if (!DAU.length) return;
const cur = tabHienTai();
const xoa = new Set(), ve = [];
DAU.forEach((d) => { if (!d.el.isConnected) return; if (d.tab === cur) ve.push(d); else xoa.add(d.el); });
xoa.forEach((el) => { el.style.outline = ''; el.style.outlineOffset = ''; el.style.background = ''; if ('placeholder' in el && el.dataset.cvhhPh !== undefined) el.placeholder = el.dataset.cvhhPh; });
ve.forEach((d) => { Object.assign(d.el.style, d.st.style || {}); if ('ph' in d.st && 'placeholder' in d.el) d.el.placeholder = d.st.ph; });
}
setInterval(veDau, 250);
function mark(e, color) { if (e) dau(boxEl(e), { style: { outline: '3px solid ' + color, outlineOffset: '-1px' } }); }
function clearMarks(rt) {
DAU.splice(0).forEach((d) => { d.el.style.outline = ''; d.el.style.background = ''; if ('placeholder' in d.el && d.el.dataset.cvhhPh !== undefined) d.el.placeholder = d.el.dataset.cvhhPh; });
rt.querySelectorAll('*').forEach((x) => { if (x.style && x.style.outline && x.style.outline.includes('3px')) x.style.outline = ''; });
}
async function setText(e, v) {
if (!e) return 'không thấy ô';
e.focus(); setVal(e, v);
e.dispatchEvent(new Event('change', { bubbles: true }));
await sleep(60);
mark(e, '#f5c400');
return 'đã điền';
}
function tuongDong(a, b) {
a = norm(a).replace(/[^a-z0-9]/g, ''); b = norm(b).replace(/[^a-z0-9]/g, '');
if (!a || !b) return 0;
let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
for (let i = 1; i <= a.length; i++) {
const cur = [i];
for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
prev = cur;
}
return 1 - prev[b.length] / Math.max(a.length, b.length);
}
function chonGanDung(opts, query, nguong) {
if (String(query).replace(/\s/g, '').length < 5) return null;
const xs = opts.map((o) => ({ o, r: tuongDong(o.textContent, query) })).sort((x, y) => y.r - x.r);
if (!xs.length || xs[0].r < (nguong || 0.8)) return null;
if (xs[1] && xs[1].r > xs[0].r - 0.05) return null;
return xs[0].o;
}
async function setSelect(e, query, { allowDup = true, onlyIfEmpty = false, khongKiem = false } = {}) {
if (!e) return 'không thấy ô';
const cont = rsContainer(e);
const cur = (cont.querySelector('[class*="singleValue"]') || {}).textContent || '';
if (onlyIfEmpty && cur.trim() && !/^(chưa xác định|--|select)/i.test(cur.trim())) return 'giữ nguyên (đã có: ' + cur.trim() + ')';
if (norm(cur) === norm(query)) { mark(e, '#f5c400'); return 'đã đúng sẵn'; }
const pre = e.id.replace(/-input$/, '') + '-option-';
const q = norm(query), qHoa = String(query).trim().toUpperCase();
const giaTri = () => ((rsContainer(e).querySelector('[class*="singleValue"]') || {}).textContent || '').trim();
let opts = [], tenChon = '', ganDung = false;
const tuGo = String(query).split(/\s+/).filter((w) => w.length >= 3).sort((a, b) => b.length - a.length);
for (let lan = 0; lan < 3; lan++) {
e.focus(); setVal(e, lan === 0 || tuGo.length < 2 ? query : (tuGo[lan - 1] || query));
let sig = '', yen = 0;
for (let i = 0; i < 60 && yen < 3; i++) {
await sleep(80);
opts = [...document.querySelectorAll('[id^="' + pre + '"]')];
const s2 = opts.map((o) => o.id + o.textContent).join('|');
if (opts.length && s2 === sig) yen++; else { yen = 0; sig = s2; }
}
const exact = opts.filter((o) => norm(o.textContent) === q);
const dungDau = exact.filter((o) => o.textContent.trim().toUpperCase() === qHoa);
let pick = null;
if (dungDau.length) pick = dungDau[0];
else if (exact.length === 1 || (exact.length > 1 && allowDup)) pick = exact[0];
else if (!exact.length) {
const inc = opts.filter((o) => norm(o.textContent).includes(q));
const starts = inc.filter((o) => norm(o.textContent).startsWith(q)).sort((a, b) => a.textContent.length - b.textContent.length);
if (inc.length === 1) pick = inc[0];
else if (starts.length) pick = starts[0];
else if (!inc.length && opts.length === 1 && tuongDong(opts[0].textContent, query) >= 0.6) pick = opts[0];
if (!pick) { const g = chonGanDung(opts, query); if (g) { pick = g; ganDung = true; } }
}
if (!pick) { if (tuGo.length >= 2 && lan < 2 && tuGo[lan]) continue; break; }
tenChon = pick.textContent.trim();
const menuMo = () => !!document.querySelector('[id^="' + pre + '"]');
pick.click(); await sleep(300);
if (menuMo() && norm(giaTri()) !== norm(tenChon)) {
const p2 = document.getElementById(pick.id);
if (p2) { ['mouseover', 'mousemove', 'mousedown', 'mouseup', 'click'].forEach((t) => p2.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, button: 0 }))); await sleep(300); }
}
const ghiGan = ganDung ? ' ⚠️ gần giống (tin ghi "' + query + '") – KIỂM TRA' : '';
if (norm(giaTri()) === norm(tenChon)) { mark(e, ganDung ? '#ff9800' : '#f5c400'); return 'đã chọn: ' + tenChon + ghiGan; }
if (!menuMo()) {
if (khongKiem) { mark(e, ganDung ? '#ff9800' : '#f5c400'); return 'đã chọn: ' + tenChon + ghiGan; }
const gt = await waitFor(() => giaTri() || null, 700, 70);
if (gt && norm(gt) === norm(tenChon)) { mark(e, ganDung ? '#ff9800' : '#f5c400'); return 'đã chọn: ' + tenChon + ghiGan; }
if (gt) { mark(e, '#e53935'); return '⚠️ đã chọn "' + tenChon + '" nhưng ô đang hiện "' + gt + '" – KIỂM TRA'; }
}
await sleep(300);
}
mark(e, '#e53935');
if (tenChon) return '⚠️ CHƯA NHẬN "' + tenChon + '" – CHỌN TAY';
return opts.length ? 'CẦN CHỌN TAY (' + opts.length + ' kết quả)' : 'không có trong danh mục';
}
async function setCheck(e, on) {
if (!e) return 'không thấy ô';
if (e.checked !== on) { e.click(); await sleep(200); }
return on ? 'đã tích' : 'đã bỏ tích';
}
async function setRadio(rt, text) {
const lab = [...rt.querySelectorAll('label')].find((l) => l.textContent.trim() === text);
const inp = lab && lab.querySelector('input[type=radio]');
if (!inp) return 'không thấy ô';
if (!inp.checked) { inp.click(); await sleep(300); }
dau(lab, { style: { outline: '3px solid #f5c400' } });
return 'đã chọn';
}
async function addHangXepDo(rt, loaiDong, tenHang, soTan) {
const lab = findLabel(rt, 'Hàng hóa xếp/dỡ');
if (!lab) return 'không thấy mục Hàng hóa xếp/dỡ';
const ly = cy(lab.r);
const plus = [...rt.querySelectorAll('button,svg,[role=button]')].filter((e) => {
const r = e.getBoundingClientRect(); return r.width && Math.abs(cy(r) - ly) < 14 && r.left > lab.r.right - 2 && !e.closest('#cvhh-panel');
}).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0];
if (!plus) return 'không thấy nút +';
const before = [...rt.querySelectorAll('button')].filter((b) => /^hàng (xếp|dỡ)$/i.test(b.textContent.trim())).length;
(plus.closest('button') || plus).dispatchEvent(new MouseEvent('click', { bubbles: true }));
await sleep(500);
const rows = [...rt.querySelectorAll('button')].filter((b) => /^hàng (xếp|dỡ)$/i.test(b.textContent.trim()));
if (rows.length <= before) return 'bấm + nhưng không thấy dòng mới';
const b = rows[rows.length - 1];
if (!new RegExp(loaiDong, 'i').test(b.textContent)) { b.click(); await sleep(300); }
dau(b, { style: { outline: '3px solid #f5c400' } });
const by = cy(b.getBoundingClientRect());
const rowIns = [...rt.querySelectorAll('input')].filter((e) => e.offsetParent !== null && !e.closest('#cvhh-panel')).map((e) => ({ e, r: rect(e) }))
.filter((o) => Math.abs(cy(o.r) - by) < 16).sort((x, y) => x.r.left - y.r.left).map((o) => o.e);
const sel = rowIns.find(isRS);
const tanLab = labels(rt).filter((l) => l.t === 'Tấn:' && Math.abs(cy(l.r) - by) < 16)[0];
const tanInp = tanLab ? rowIns.find((e) => !isRS(e) && rect(e).left > tanLab.r.right - 4) : null;
const out = ['dòng ' + b.textContent.trim().toUpperCase()];
if (tenHang) out.push('tên hàng ' + (await setSelect(sel, tenHang)));
if (soTan) out.push('tấn ' + (await setText(tanInp, soTan)));
return out.join('; ');
}
const coKey = (s) => (s || '').replace(/^(c[ôo]ng\s*ty|c\.\s*ty|cty|dntn|htx)\s*/i, '')
.replace(/^(tnhh\s*(mtv|một thành viên)?|cổ phần|cp|tm|dv|vt|vận tải|thương mại|\s)+/ig, '').trim() || s;
const FIELDS = [
['soDK', 'Số ĐKHC (tìm tàu)'],
['thuyenTruong', 'Thuyền trưởng'],
['phone', 'Phone TT'],
['soTV', 'Số TV'],
['chuPT', 'Chủ PT / Khai thác (chỉ điền nếu trống)'],
['daiLy', 'Đại lý (lưu làm mặc định)'],
['loai', 'Loại chuyến (Vào / Rời / Vào + Rời / Điều động)'],
['mucDich', 'Mục đích'],
['capMan', 'Cập mạn (điều động: tàu MỚI)'],
['coHang', 'Có hàng? (Có hàng → thêm dòng HÀNG DỠ)'],
['tenHang', 'Tên hàng'],
['soTan', 'Số tấn (rút lượng: GÕ TAY theo biên bản)'],
['rutLuong', 'Rút lượng rời (Có = dùng ③④)'],
['dieuDong', 'Điều động sang tàu khác (Có = dùng ③⑤)'],
['capManCu', 'Chuyển từ tàu (chỉ để đối chiếu)'],
['tuViTri', 'Chuyển từ (cầu / khu neo – đối chiếu)'],
['doanLai', 'Đoàn lai đầy đủ (phao/sà lan đi kèm) – kiểm tra khi nhập mới'],
['phaoDi', 'Đoàn đẩy: phao đi lượt này (vd HP-6318, HP-6319) – để trống = tự chia'],
['tu', 'Đến từ cảng'],
['ve', 'Cảng đến tiếp theo'],
['thoiGian', 'Thời gian (HH:mm DD/MM/YYYY)'],
['ghiChu', 'Ghi chú'],
];
const OFF_BY_DEFAULT = ['ghiChu'];
const css = `
#cvhh-btn{position:fixed;right:20px;bottom:20px;z-index:99999;background:#0f2a4d;color:#fff;border:0;border-radius:8px;padding:9px 14px;font:600 13px 'Segoe UI',Arial,sans-serif;box-shadow:0 4px 14px rgba(15,42,77,.35);cursor:pointer}
#cvhh-btn:hover{background:#143a6b}
#cvhh-panel{position:fixed;right:16px;bottom:64px;z-index:99999;width:400px;max-height:calc(100vh - 84px);display:flex;flex-direction:column;background:#fff;border:1px solid #dfe3ea;border-radius:10px;box-shadow:0 16px 40px rgba(15,23,42,.22);font:13px 'Segoe UI',Arial,sans-serif;color:#1e293b;overflow:hidden}
#cvhh-panel *{box-sizing:border-box}
#cvhh-panel .hd{display:flex;align-items:center;gap:8px;padding:9px 12px;background:#0f2a4d;color:#fff}
#cvhh-panel .hd .t{font-weight:600;font-size:13.5px;flex:1}#cvhh-panel .hd .v{font-size:11px;opacity:.6}
#cvhh-panel .hd .x{cursor:pointer;font-size:16px;opacity:.7;padding:0 2px}#cvhh-panel .hd .x:hover{opacity:1}
#cvhh-panel .bd{padding:10px 12px;overflow:auto}
#cvhh-panel .seg{display:flex;background:#eef1f5;border-radius:7px;padding:3px;margin-bottom:8px}
#cvhh-panel .seg button{flex:1;border:0;background:transparent;padding:6px 0;border-radius:5px;font:600 12.5px 'Segoe UI',Arial;color:#64748b;cursor:pointer}
#cvhh-panel .seg4 button{font-size:11.5px;padding:6px 2px}
#cvhh-panel .seg button.on{background:#fff;color:#0f2a4d;box-shadow:0 1px 3px rgba(0,0,0,.12)}
#cvhh-panel textarea{width:100%;height:84px;font:12.5px 'Segoe UI',Arial;border:1px solid #d6dbe3;border-radius:7px;padding:7px 9px;resize:vertical;outline:none;color:#1e293b}
#cvhh-panel textarea:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
#cvhh-panel .mini{display:flex;justify-content:space-between;align-items:center;margin-top:5px;font-size:11.5px;color:#94a3b8}
#cvhh-panel .lk{background:none;border:0;color:#2563eb;cursor:pointer;font:12px 'Segoe UI',Arial;padding:0}
#cvhh-panel .lk:hover{text-decoration:underline}
#cvhh-panel .sum{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin-top:10px;padding:9px 10px;background:#f8fafc;border:1px solid #eef1f5;border-radius:7px}
#cvhh-panel .sum div{min-width:0}#cvhh-panel .sum b{display:block;font-size:10.5px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:.3px}
#cvhh-panel .sum span{display:block;font-size:12.5px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cvhh-panel .tag{display:inline-block;margin-top:8px;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;background:#e0ecff;color:#1d4ed8}
#cvhh-panel .tag.dd{background:#dff7f3;color:#0f766e}#cvhh-panel .tag.rl{background:#fff1e0;color:#b45309}
#cvhh-panel .act{display:flex;flex-direction:column;gap:6px;margin-top:10px}
#cvhh-panel .act .hint{font-size:11.5px;color:#64748b}
#cvhh-panel .act .r{display:flex;gap:6px;flex-wrap:wrap}
#cvhh-panel button.a{flex:1;min-width:120px;padding:8px 10px;border:1px solid #d6dbe3;border-radius:7px;background:#fff;color:#1e293b;cursor:pointer;font:600 12.5px 'Segoe UI',Arial;text-align:center}
#cvhh-panel button.a:hover{background:#f1f5f9}
#cvhh-panel button.a.pri{background:#2563eb;border-color:#2563eb;color:#fff}#cvhh-panel button.a.pri:hover{background:#1d4ed8}
#cvhh-panel button.a:disabled{opacity:.55;cursor:wait}
#cvhh-log{margin-top:10px;border:1px solid #e5e9f0;border-left:3px solid #2563eb;border-radius:6px;padding:7px 9px;font:12px 'Segoe UI',Arial;line-height:1.5;display:none;max-height:200px;overflow:auto;background:#fbfcfe}
#cvhh-log div{white-space:pre-wrap}#cvhh-log .w{color:#b45309;font-weight:600}#cvhh-log .ok{color:#15803d}#cvhh-log .s{color:#64748b}
#cvhh-panel details{margin-top:10px;border-top:1px solid #eef1f5;padding-top:8px}
#cvhh-panel summary{cursor:pointer;font-size:12px;color:#475569;font-weight:600;outline:none}
#cvhh-panel table{width:100%;border-collapse:collapse;margin-top:6px}
#cvhh-panel td{padding:3px 4px;vertical-align:middle;border-bottom:1px solid #f3f5f8}
#cvhh-panel td.l{width:150px;color:#64748b;font-size:11.5px}
#cvhh-panel td input[type=text]{width:100%;padding:4px 6px;border:1px solid #d6dbe3;border-radius:5px;font:12px 'Segoe UI',Arial}
#cvhh-panel td input[type=text]:focus{border-color:#2563eb;outline:none}
#cvhh-tttp{font-size:11.5px;color:#64748b;margin-top:6px}
#cvhh-lock{padding:14px 14px 12px}
#cvhh-lock .lk-t{font-weight:700;font-size:14px;color:#0f2a4d;margin-bottom:6px}
#cvhh-lock .lk-s{font-size:12px;color:#64748b;margin:6px 0}
#cvhh-lock .lk-m{font-size:12px;color:#b45309;font-weight:600;margin:4px 0 8px}
#cvhh-lock .lk-acc{font-size:12.5px;margin:8px 0;padding:8px 10px;background:#f1f5f9;border-radius:6px}
#cvhh-lock textarea{height:58px;font:11.5px Consolas,monospace}
#cvhh-lock label{display:block;font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:.3px;margin:8px 0 3px}
#cvhh-lock input{width:100%;padding:8px 10px;border:1px solid #d6dbe3;border-radius:7px;font:14px 'Segoe UI',Arial;outline:none}
#cvhh-lock input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
#cvhh-panel .hd .out{cursor:pointer;font-size:11.5px;border:1px solid rgba(255,255,255,.35);border-radius:5px;padding:2px 8px;opacity:.85}
#cvhh-panel .hd .out:hover{opacity:1;background:rgba(255,255,255,.1)}
#cvhh-lock button.a{width:100%;margin-top:8px}
#cvhh-panel #cvhh-tk{margin-top:10px;padding:9px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc}
#cvhh-panel .tk-h{font-weight:700;font-size:12.5px;margin-bottom:6px;color:#0b3d91}
#cvhh-panel #cvhh-tk input[type=date]{font:12px 'Segoe UI',Arial;padding:5px 6px;border:1px solid #cbd5e1;border-radius:6px;margin-right:6px}
#cvhh-panel table.tkb{width:100%;border-collapse:collapse;margin-top:6px;font-size:11.5px}
#cvhh-panel table.tkb th,#cvhh-panel table.tkb td{border:1px solid #e2e8f0;padding:3px 5px;text-align:left;vertical-align:top}
#cvhh-panel table.tkb th{background:#eef2f7}
#cvhh-panel .ft{padding:6px 12px;border-top:1px solid #eef1f5;font-size:10.5px;color:#94a3b8;background:#fafbfc}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const btn = document.createElement('button');
btn.id = 'cvhh-btn'; btn.textContent = '🚢 CVHH Nhập liệu'; btn.style.display = 'none';
document.body.appendChild(btn);
let panel = null, MODE = 'moi', KIEU = 'vao', DATA = null, BUSY = false;
const KIEU_DS = [['vao', 'Tàu vào', 'Dán tin nhắn TÀU VÀO'], ['roi', 'Tàu rời', 'Dán tin nhắn TÀU RỜI / rút lượng / rút rời'], ['vr', 'Vào + Rời', 'Dán tin nhắn VÀO VÀ RỜI cùng lúc'], ['dd', 'Điều động', 'Dán tin nhắn LỆNH ĐIỀU ĐỘNG / chuyển tàu / shifting']];
const TEN_KIEU = { vao: 'Tàu vào', roi: 'Tàu rời', vr: 'Vào + Rời', dd: 'Điều động' };
const TA = (k) => panel.querySelector('#cvhh-t-' + k);
function buildPanel() {
panel = document.createElement('div');
panel.id = 'cvhh-panel';
panel.innerHTML = `<div class="hd"><span class="t">CVHH Nhập liệu</span><span class="v">v2.56.1</span><span class="out" id="cvhh-thoat" title="Thoát tài khoản" style="display:none">Thoát</span><span class="x" id="cvhh-close" title="Đóng">✕</span></div>
<div id="cvhh-lock" style="display:none">
<div class="lk-t">🔒 Đăng nhập CVHH Nhập liệu</div>
<div class="lk-m" id="cvhh-lock-msg"></div>
<form id="cvhh-lock-f" autocomplete="off">
<label>Tài khoản</label><input id="cvhh-lock-u" autocomplete="off" spellcheck="false">
<label>Mật khẩu</label><input id="cvhh-lock-p" type="password" autocomplete="new-password">
<div id="cvhh-lock-maw"><label>Mã kích hoạt (chỉ nhập lần đầu trên máy này)</label><textarea id="cvhh-lock-ma" placeholder="Dán mã kích hoạt người quản lý gửi…"></textarea></div>
<button class="a pri" id="cvhh-lock-ok" type="submit">Đăng nhập</button>
</form>
<div class="lk-s" id="cvhh-lock-acc"></div>
<div class="lk-s"><button class="lk" id="cvhh-lock-doima" type="button">Nhập mã kích hoạt khác</button></div>
</div>
<div class="bd">
<div class="seg seg4">${KIEU_DS.map(([k, t]) => `<button data-m="${k}"${k === 'vao' ? ' class="on"' : ''}>${t}</button>`).join('')}</div>
${KIEU_DS.map(([k, , ph]) => `<textarea id="cvhh-t-${k}" class="tin" placeholder="${ph}"${k === 'vao' ? '' : ' style="display:none"'}></textarea>`).join('')}
<div class="mini"><span id="cvhh-mh">Tự nhận dạng khi dán hoặc sửa</span><span><button class="lk" id="cvhh-parse">Tách lại</button> · <button class="lk" id="cvhh-new">Làm tàu khác</button></span></div>
<div id="cvhh-res" style="display:none">
<div id="cvhh-tagw"></div>
<div class="sum" id="cvhh-sum"></div>
<div class="act" id="cvhh-act"></div>
<div id="cvhh-log"></div>
<details id="cvhh-det"><summary>Sửa dữ liệu đã tách</summary><div id="cvhh-tttp"></div><table id="cvhh-tbl"></table></details>
</div>
<div id="cvhh-tk" style="display:none">
<div class="tk-h">📊 Thống kê nhập liệu</div>
<div class="r"><input type="date" id="cvhh-tk-ngay"><button class="a pri" id="cvhh-tk-xuat">Xuất file Excel</button></div>
<div id="cvhh-tk-ds"></div>
<div class="hint" id="cvhh-tk-ghichu"></div>
<div id="cvhh-tkm" style="display:none">
<div class="tk-h" style="margin-top:10px">📅 Tổng tháng theo tài khoản (chỉ quản lý)</div>
<div class="r"><input type="month" id="cvhh-tk-thang"><button class="a pri" id="cvhh-tkm-xuat">Xuất Excel tháng</button></div>
<div class="r"><button class="a" id="cvhh-tkm-tai">☁️ Tải số liệu mọi tài khoản (Google Sheet)</button></div>
<div class="r"><label class="lk" style="cursor:pointer">📥 Gộp file thống kê từ máy khác<input type="file" id="cvhh-tkm-gop" accept=".xlsx" multiple style="display:none"></label> · <button class="lk" id="cvhh-tkm-cd">⚙️ Cài đặt Google Sheet</button></div>
<div id="cvhh-tkm-cdb" style="display:none" class="r"><input id="cvhh-tkm-url" placeholder="Địa chỉ Web App (https://script.google.com/macros/s/…/exec)" style="width:100%;margin:3px 0"><input id="cvhh-tkm-ma" type="password" placeholder="Mã xem Sheet" style="width:100%;margin:3px 0"><button class="a" id="cvhh-tkm-luu">Lưu cài đặt</button></div>
<div id="cvhh-tkm-ds"></div>
</div>
</div>
</div>
<div class="ft"><button class="lk" id="cvhh-tkb" style="float:right;font-size:11px">📊 Thống kê</button><span id="cvhh-ql"></span>Không tự bấm LƯU · vàng = đã điền · đỏ = cần xử lý · tím = tự điền</div>`;
host().appendChild(panel);
['keydown', 'keyup', 'keypress'].forEach((ev) => panel.addEventListener(ev, (e) => e.stopPropagation()));
panel.querySelector('#cvhh-close').onclick = () => { panel.style.display = 'none'; };
panel.querySelector('#cvhh-tkb').onclick = async () => {
const q = await quyenCSDL(); if (!q.ok) { hienKhoa(q); return; }
const box = panel.querySelector('#cvhh-tk'), mo = box.style.display === 'none';
box.style.display = mo ? 'block' : 'none';
if (mo) {
const n = box.querySelector('#cvhh-tk-ngay'); if (!n.value) n.value = ngayISO(new Date()); tkVe();
const km = panel.querySelector('#cvhh-tkm'); km.style.display = laChuQuan() ? 'block' : 'none';
if (laChuQuan()) {
const th = km.querySelector('#cvhh-tk-thang'); if (!th.value) th.value = ngayISO(new Date()).slice(0, 7); tkVeThang();
const thg = [...new Set([th.value, (n.value || '').slice(0, 7)])].filter(Boolean);
(async () => { for (const ym of thg) await tkTaiSheet(ym); tkVe(); tkVeThang(); })();
}
panel.querySelector('#cvhh-tk-ghichu').textContent = laChuQuan() ? 'Tài khoản quản lý: xem số liệu MỌI tài khoản (Google Sheet), file xuất ra sửa được.' : 'Số liệu của máy này · file xuất ra ở chế độ chỉ xem (không sửa được).';
}
};
panel.querySelector('#cvhh-tk-ngay').onchange = () => tkVe();
panel.querySelector('#cvhh-tk-thang').onchange = async () => { tkVeThang(); if (laChuQuan()) { await tkTaiSheet(panel.querySelector('#cvhh-tk-thang').value); tkVeThang(); } };
panel.querySelector('#cvhh-tkm-tai').onclick = async () => {
const q = await quyenCSDL(); if (!q.ok) { hienKhoa(q); return; }
if (!laChuQuan()) return;
const ym = panel.querySelector('#cvhh-tk-thang').value, iso = panel.querySelector('#cvhh-tk-ngay').value || ngayISO(new Date());
const L = []; for (const m of [...new Set([ym, iso.slice(0, 7)])].filter(Boolean)) { const r = await tkTaiSheet(m); L.push('Tháng ' + m.split('-').reverse().join('/') + ': ' + (r.err ? '⚠️ ' + r.err : r.n + ' lượt')); }
log(['☁️ Tải số liệu Google Sheet:', ...L]); tkVe(); tkVeThang();
};
panel.querySelector('#cvhh-tkm-cd').onclick = () => {
const bx = panel.querySelector('#cvhh-tkm-cdb'); bx.style.display = bx.style.display === 'none' ? 'block' : 'none';
try { panel.querySelector('#cvhh-tkm-url').value = localStorage.getItem(LS_TKURL) || tkUrl(); } catch (e) { }
};
panel.querySelector('#cvhh-tkm-luu').onclick = async () => {
if (!laChuQuan()) return;
const u = panel.querySelector('#cvhh-tkm-url').value.trim(), m = panel.querySelector('#cvhh-tkm-ma').value.trim();
if (u && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) return log(['⚠️ Địa chỉ Web App không đúng dạng https://script.google.com/macros/s/…/exec']);
try { if (u) localStorage.setItem(LS_TKURL, u); if (m) localStorage.setItem(LS_TKMA, m); } catch (e) { }
panel.querySelector('#cvhh-tkm-ma').value = '';
const r = await tkTaiSheet(panel.querySelector('#cvhh-tk-thang').value || ngayISO(new Date()).slice(0, 7));
log([r.err ? '⚠️ Google Sheet: ' + r.err : '✓ Đã kết nối Google Sheet: ' + r.n + ' lượt trong tháng.']); xaHang(); tkVeThang(); tkVe();
};
panel.querySelector('#cvhh-tkm-xuat').onclick = async () => {
const q = await quyenCSDL(); if (!q.ok) { hienKhoa(q); return; }
if (!laChuQuan()) return log(['🔒 Chỉ tài khoản quản lý xem được tổng tháng.']);
const ym = panel.querySelector('#cvhh-tk-thang').value; if (!ym) return;
const r0 = await tkTaiSheet(ym); if (r0.err) log(['⚠️ Google Sheet: ' + r0.err + ' – file chỉ gồm số liệu máy này và file đã gộp.']);
const n = tkXuatThang(ym); log(['📅 Đã xuất thống kê tháng ' + ym.split('-').reverse().join('/') + ': ' + n + ' lượt.']);
};
panel.querySelector('#cvhh-tkm-gop').onchange = async (e) => {
const q = await quyenCSDL(); if (!q.ok) { hienKhoa(q); return; }
if (!laChuQuan()) return;
const L = []; for (const f of e.target.files) { try { L.push(f.name + ': thêm ' + (await tkGopFile(f)) + ' lượt'); } catch (er) { L.push(f.name + ': ⚠️ không đọc được (' + er.message + ')'); } }
e.target.value = ''; log(['📥 Gộp file thống kê:', ...L]); tkVeThang();
};
panel.querySelector('#cvhh-tk-xuat').onclick = async () => {
const q = await quyenCSDL(); if (!q.ok) { hienKhoa(q); return; }
const iso = panel.querySelector('#cvhh-tk-ngay').value || ngayISO(new Date());
let ghi = ''; if (laChuQuan()) { const r = await tkTaiSheet(iso.slice(0, 7)); ghi = r.err ? ' (⚠️ Google Sheet: ' + r.err + ' – chỉ có số liệu máy này)' : ' (gồm mọi tài khoản từ Google Sheet)'; }
const n = tkXuat(iso) ; if (ghi) return log(['📊 Đã xuất file thống kê ngày ' + iso.split('-').reverse().join('/') + ': ' + n + ' lượt' + ghi + '.']); log(['📊 Đã xuất file thống kê ngày ' + iso.split('-').reverse().join('/') + ': ' + n + ' lượt.']);
};
panel.querySelector('#cvhh-lock-f').onsubmit = async (ev) => {
ev.preventDefault();
const b = panel.querySelector('#cvhh-lock-ok'); b.disabled = true; b.textContent = 'Đang kiểm tra…';
const q = await dangNhap(panel.querySelector('#cvhh-lock-u').value, panel.querySelector('#cvhh-lock-p').value, panel.querySelector('#cvhh-lock-ma').value.trim());
b.disabled = false; b.textContent = 'Đăng nhập';
panel.querySelector('#cvhh-lock-p').value = '';
if (q.ok) { panel.querySelector('#cvhh-lock-ma').value = ''; hienQuyen(q); }
else hienKhoa(Object.assign({}, q, { tk: taiKhoanCSDL(), coMa: (await kiemMa(layMa())).ok }));
};
panel.querySelector('#cvhh-lock-doima').onclick = () => { panel.querySelector('#cvhh-lock-maw').style.display = 'block'; panel.querySelector('#cvhh-lock-ma').focus(); };
panel.querySelector('#cvhh-thoat').onclick = () => {
xoaPhien();
const rt = root(); if (rt) clearMarks(rt);
KIEU_DS.forEach(([k]) => { TA(k).value = ''; }); tinGhi();
panel.querySelector('#cvhh-tbl').innerHTML = ''; panel.querySelector('#cvhh-res').style.display = 'none'; DATA = null;
hienKhoa({ tk: taiKhoanCSDL(), coMa: !!layMa(), err: 'Đã thoát.' });
};
panel.querySelectorAll('.seg button').forEach((b) => b.onclick = () => {
const moi = b.dataset.m, cu = curTA();
if (moi !== KIEU && cu.value.trim() && !TA(moi).value.trim()) { TA(moi).value = cu.value; cu.value = ''; }
setMode(moi); tinGhi(); const ta = curTA(); if (ta.value.trim()) doParse(moi); else { panel.querySelector('#cvhh-res').style.display = 'none'; DATA = null; refreshActions(); } ta.focus();
});
panel.querySelector('#cvhh-parse').onclick = () => doParse(KIEU);
panel.querySelector('#cvhh-new').onclick = () => {
KIEU_DS.forEach(([k]) => { TA(k).value = ''; }); tinGhi();
panel.querySelector('#cvhh-tbl').innerHTML = ''; DATA = null;
panel.querySelector('#cvhh-res').style.display = 'none';
const lg = panel.querySelector('#cvhh-log'); lg.innerHTML = ''; lg.style.display = 'none';
const rt = root(); if (rt) clearMarks(rt);
setMode('vao'); curTA().focus();
};
KIEU_DS.forEach(([m]) => {
const ta = TA(m); let hen = 0;
ta.addEventListener('paste', (e) => {
const c = (e.clipboardData && e.clipboardData.getData('text')) || '', trong = !ta.value.trim() || (ta.selectionStart === 0 && ta.selectionEnd === ta.value.length);
setTimeout(() => {
let k = m;
if (trong && ta.value.trim()) { k = kieuTin(ta.value); if (k !== m) { if (!TA(k).value.trim()) { TA(k).value = ta.value; ta.value = ''; } else k = m; } }
doParse(k); tinGhi(c || TA(k).value);
}, 30);
});
ta.addEventListener('input', () => { clearTimeout(hen); tinGhi(); hen = setTimeout(() => { if (ta.value.trim()) doParse(m); }, 600); });
});
}
const curTA = () => TA(KIEU);
const LS_TIN = 'cvhh_tin';
function tinDoc() { try { const x = JSON.parse(localStorage.getItem(LS_TIN) || '{}'); return Date.now() - (x.t || 0) < 12 * 3600e3 ? x : { clip: x.clip || '' }; } catch (e) { return {}; } }
function tinGhi(clip) {
if (!panel) return; const cu = tinDoc();
const o = { kieu: KIEU, clip: clip != null ? clip : (cu.clip || ''), t: Date.now() }; KIEU_DS.forEach(([k]) => { o[k] = TA(k).value; });
try { localStorage.setItem(LS_TIN, JSON.stringify(o)); } catch (e) { }
}
function hienKhoa(q) {
panel.querySelector('#cvhh-lock').style.display = 'block';
panel.querySelector('.bd').style.display = 'none';
panel.querySelector('#cvhh-thoat').style.display = 'none';
panel.querySelector('#cvhh-lock-msg').textContent = q.err || '';
panel.querySelector('#cvhh-lock-maw').style.display = q.coMa ? 'none' : 'block';
const u = panel.querySelector('#cvhh-lock-u'); if (!u.value && q.tk) u.value = q.tk;
panel.querySelector('#cvhh-lock-acc').textContent = 'csdltau đang đăng nhập: ' + (q.tk || '(chưa đăng nhập)');
panel.querySelector('#cvhh-ql').textContent = '';
setTimeout(() => (u.value ? panel.querySelector('#cvhh-lock-p') : u).focus(), 50);
}
function hienQuyen(q) {
panel.querySelector('#cvhh-lock').style.display = 'none';
panel.querySelector('.bd').style.display = 'block';
panel.querySelector('#cvhh-thoat').style.display = 'inline-block';
panel.querySelector('#cvhh-ql').textContent = '🔓 ' + (q.n || q.u) + (q.e ? ' · hạn ' + q.e.split('-').reverse().join('/') : '') + ' · ';
refreshActions();
}
function setMode(m) {
if (m === 'moi') m = KIEU === 'dd' ? 'vao' : KIEU;
KIEU = TEN_KIEU[m] ? m : 'vao';
MODE = KIEU === 'dd' ? 'dd' : 'moi';
panel.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.m === KIEU));
KIEU_DS.forEach(([k]) => { TA(k).style.display = k === KIEU ? 'block' : 'none'; });
}
function host() {
const rt = root();
return (rt && rt.closest('.MuiDialog-container')) || document.body;
}
btn.onclick = async () => {
if (!panel) buildPanel();
const h = host();
if (panel.parentElement !== h) h.appendChild(panel);
panel.style.display = 'flex';
const q = await quyenCSDL();
if (!q.ok) { hienKhoa(q); return; }
hienQuyen(q);
const tin = tinDoc();
if (KIEU_DS.every(([k]) => !TA(k).value.trim())) {
if (tin.moi && !tin.vao && !tin.roi && !tin.vr) tin[kieuTin(tin.moi)] = tin.moi;
if (tin.mode === 'dd' && !tin.kieu) tin.kieu = 'dd';
KIEU_DS.forEach(([k]) => { TA(k).value = tin[k] || ''; });
const m = TEN_KIEU[tin.kieu] ? tin.kieu : (KIEU_DS.find(([k]) => (tin[k] || '').trim()) || ['vao'])[0];
setMode(m); if (curTA().value.trim()) doParse(m);
}
try {
const c = await navigator.clipboard.readText();
if (c && c.trim() && !/^CVHH-/.test(c) && c.trim() !== (tin.clip || '').trim() && c.trim() !== (curTA().value || '').trim()) {
const k = kieuTin(c);
KIEU_DS.forEach(([x]) => { TA(x).value = ''; }); TA(k).value = c; doParse(k);
tinGhi(c);
}
} catch (e) { /* người dùng tự Ctrl+V */ }
curTA().focus();
};
const SUM = [['soDK', 'Số ĐKHC'], ['loai', 'Loại'], ['capMan', 'Cập mạn'], ['thuyenTruong', 'Thuyền trưởng'], ['tu', 'Từ'], ['ve', 'Về'], ['tenHang', 'Hàng'], ['soTan', 'Số tấn'], ['doanLai', 'Đoàn lai'], ['capManCu', 'Chuyển từ'], ['tuViTri', 'Chuyển từ']];
function doParse(mode) {
if (!QUYEN || !QUYEN.ok) return;
setMode(mode);
const d = parse(curTA().value, KIEU);
const kt = kieuTin(curTA().value);
const tbl = panel.querySelector('#cvhh-tbl');
tbl.innerHTML = FIELDS.map(([k, lab]) => `<tr><td><input type="checkbox" data-on="${k}" ${d[k] && !OFF_BY_DEFAULT.includes(k) ? 'checked' : ''}></td>
<td class="l">${lab}</td><td><input type="text" data-k="${k}" value="${(d[k] || '').replace(/"/g, '&quot;')}"></td></tr>`).join('');
tbl.querySelectorAll('input[data-k]').forEach((i) => i.addEventListener('input', () => {
tbl.querySelector(`[data-on="${i.dataset.k}"]`).checked = !!i.value.trim(); renderSum();
}));
panel.querySelector('#cvhh-tttp').textContent = d.tttp ? 'TTTP trong tin nhắn: ' + d.tttp + ' – đối chiếu Trọng tải trên form' : '';
panel.querySelector('#cvhh-res').style.display = 'block';
panel.querySelector('#cvhh-mh').textContent = (d.soDK ? 'Đã tách ' + d.soDK + ' · ' + TEN_KIEU[KIEU] : 'Không thấy Số ĐKHC – kiểm tra tin nhắn') +
(kt !== KIEU ? ' · ⚠️ tin nhắn giống "' + TEN_KIEU[kt] + '" – bấm ô đó nếu đúng' : '');
const lg = panel.querySelector('#cvhh-log'); lg.innerHTML = ''; lg.style.display = 'none';
renderSum(); refreshActions();
}
function renderSum() {
const d = getData(); DATA = d;
const tag = d.dieuDong ? '<span class="tag dd">Lệnh điều động</span>' : d.rutLuong ? '<span class="tag rl">Rút lượng rời</span>' : '<span class="tag">' + (d.loai || 'Tàu mới') + '</span>';
panel.querySelector('#cvhh-tagw').innerHTML = tag;
const seen = new Set();
panel.querySelector('#cvhh-sum').innerHTML = SUM.filter(([k, lab]) => d[k] && !seen.has(lab) && seen.add(lab))
.map(([k, lab]) => `<div><b>${lab}</b><span title="${String(d[k]).replace(/"/g, '&quot;')}">${String(d[k]).replace(/</g, '&lt;')}</span></div>`).join('') || '<div><span>—</span></div>';
}
const TK = 'cvhh_thongke', TKP = 'cvhh_tk_cho', TK_GIU = 120 * 864e5, TK_CHO = 6 * 3600e3;
const tkDoc = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
const tkGhi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const dkChuan = (x) => String(x || '').toUpperCase().replace(/[\s.\-]/g, '');
const idThat = (x) => !!x && !/^ID:\s*0?\s*$/.test(x);
const TK_URL_MAC = 'https://script.google.com/macros/s/AKfycbwESPbdfTbJvRTNQK4YCw5hAa4Noj8wGYk3dPzopK8xl53LpbUqx15hNF8J9hgkww4V/exec';
const LS_TKURL = 'cvhh_tk_url', LS_TKMA = 'cvhh_tk_ma_xem', LS_OUT = 'cvhh_tk_gui', LS_SHEET = 'cvhh_tk_sheet';
const tkUrl = () => { let u = ''; try { u = localStorage.getItem(LS_TKURL) || ''; } catch (e) { } if (!u && /^https:\/\/script\.google\.com\//.test(TK_URL_MAC)) u = TK_URL_MAC; return u; };
const khoaTK = (r) => heCua(r) + '|' + dkChuan(r.soDK) + '|' + String(r.id || '').replace(/^ID:\s*/, '');
function guiSheet(ds) {
let q = tkDoc(LS_OUT);
ds.forEach((r) => { q = q.filter((x) => !(x.k === r.k && x.op === r.op)); q.push(Object.assign({ t2: Date.now() }, r)); });
tkGhi(LS_OUT, q.slice(-800)); xaHang();
}
let dangGui = false;
async function xaHang() {
const u = tkUrl(); if (!u || dangGui) return;
const q = tkDoc(LS_OUT); if (!q.length) return;
dangGui = true;
try {
await fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ v: 1, recs: q.slice(0, 300) }) });
const da = q.slice(0, 300); tkGhi(LS_OUT, tkDoc(LS_OUT).filter((x) => !da.some((y) => y.k === x.k && y.op === x.op && y.t2 === x.t2)));
} catch (e) { } finally { dangGui = false; }
}
setTimeout(xaHang, 4000); setInterval(xaHang, 90000);
const recGui = (r) => ({ op: 'ghi', k: khoaTK(r), he: heCua(r), soDK: r.soDK, tenPT: r.tenPT, ht: r.ht, t: r.t, u: r.u, tab: r.tab, id: String(r.id || '').replace(/^ID:\s*/, ''), capMan: r.capMan || '', soTan: r.soTan || '', tenHang: r.tenHang || '', tgVao: r.tgVao || '', tgRoi: r.tgRoi || '' });
function tkChiTiet(rt) {
const o = { capMan: '', soTan: '', tenHang: '', tgVao: '', tgRoi: '' }; if (!rt) return o;
try {
const ck = field(rt, 'Cập mạn', 'checkbox', 'last');
o.capMan = (!ck || ck.checked) ? (gv(rt, 'Cập mạn', 'select', 'last') || '') : '';
o.tgVao = gv(rt, 'Thời gian vào', 'text'); o.tgRoi = gv(rt, 'Thời gian rời', 'text');
const tan = [], ten = [];
[...rt.querySelectorAll('button')].filter((x) => /^hàng (xếp|dỡ)$/i.test(x.textContent.trim())).forEach((hb) => {
const by = cy(hb.getBoundingClientRect());
const ins = [...rt.querySelectorAll('input')].filter((e) => e.offsetParent !== null && !e.closest('#cvhh-panel') && Math.abs(cy(rect(e)) - by) < 16);
const tn = selText(ins.find(isRS)); if (tn) ten.push(tn);
const tl = labels(rt).find((l) => l.t === 'Tấn:' && Math.abs(cy(l.r) - by) < 16);
const ti = tl && ins.find((e) => !isRS(e) && rect(e).left > tl.r.right - 4); if (ti && ti.value.trim()) tan.push(ti.value.trim());
});
if (!tan.length) { const st = gv(rt, 'Số tấn', 'text'); if (st) tan.push(st); }
if (!ten.length) { const th = gv(rt, '+Tên hàng', 'select'); if (th && !/^-/.test(th)) ten.push(th); }
o.soTan = tan.join(' + '); o.tenHang = [...new Set(ten)].join(', ');
} catch (e) { }
return o;
}
function tkCho(soDK) {
const dk = dkChuan(soDK); if (!dk) return;
const l = tkDoc(TKP).filter((x) => Date.now() - x.t < TK_CHO && x.dk !== dk); l.push({ dk, t: Date.now() }); tkGhi(TKP, l);
}
const tkDangCho = (soDK) => tkDoc(TKP).some((x) => x.dk === dkChuan(soDK) && Date.now() - x.t < TK_CHO);
function hinhThuc(loai, tab) {
const t = (loai || '') + ' ' + (tab || '');
if (/vào\s*\+\s*rời/i.test(loai || '')) return 'Vào/rời cảng cùng lúc';
if (/điều động/i.test(t)) return 'Điều động';
if (/^\s*vào/i.test(loai || '')) return 'Vào cảng';
if (/rời/i.test(t)) return 'Rời cảng';
if (/vào/i.test(t)) return 'Vào cảng';
return loai || tab || '';
}
function tkForm() {
const rt = root(); if (!rt) return null;
const rl = [...rt.querySelectorAll('label')].find((l) => l.querySelector('input[type=radio]:checked'));
const tb = tabButtons(rt).find((b) => /contained/.test(b.className));
return { soDK: gv(rt, 'Số ĐKHC', 'text'), tenPT: gv(rt, 'Tên phương tiện', 'text'), loai: rl ? rl.textContent.trim() : '', tab: tb ? tb.textContent.trim() : '', id: luotId(rt) };
}
async function tkSauLuu(f0) {
const id = await waitFor(() => { const i = luotId(root()); return idThat(i) ? i : null; }, 12000, 300);
if (!id) return;
await sleep(400);
const f = tkForm() || f0, ph = layPhien(), l = tkDoc(TK), ct = tkChiTiet(root());
let rec = l.find((x) => x.id === id && dkChuan(x.soDK) === dkChuan(f.soDK));
if (rec) { rec.xoa = false; rec.ht = hinhThuc(f.loai, f.tab); Object.assign(rec, ct); }
else { rec = Object.assign({ id, soDK: f.soDK, tenPT: f.tenPT, ht: hinhThuc(f.loai, f.tab), tab: f.tab, t: Date.now(), u: ph ? ph.u : '' }, ct); l.push(rec); }
tkGhi(TK, l.filter((x) => Date.now() - x.t < TK_GIU));
guiSheet([recGui(rec)]);
}
async function tkSauXoa(f) {
const mat = await waitFor(() => { const rt = root(); if (!rt) return true; return !tabButtons(rt).some((b) => b.textContent.trim() === f.tab) || (luotId(rt) !== f.id && tabButtons(rt).some((b) => b.textContent.trim() === f.tab && /contained/.test(b.className))); }, 20000, 400);
if (!mat) return;
const l = tkDoc(TK); let doi = false;
l.forEach((x) => { if (x.id === f.id && dkChuan(x.soDK) === dkChuan(f.soDK)) { x.xoa = true; doi = true; } });
if (doi) { tkGhi(TK, l); guiSheet([{ op: 'xoa', k: khoaTK({ soDK: f.soDK, id: f.id }) }]); }
}
document.addEventListener('click', (e) => {
if (!e.isTrusted) return;
const b = e.target && e.target.closest && e.target.closest('button'); if (!b) return;
const rt = root(); if (!rt || !rt.contains(b)) return;
const t = b.textContent.trim().toUpperCase();
if (t === 'LƯU') { const f = tkForm(); if (f && tkDangCho(f.soDK)) tkSauLuu(f); }
else if (t === 'XÓA' || t === 'XOÁ') { const f = tkForm(); if (f && idThat(f.id)) tkSauXoa(f); }
}, true);
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
files.forEach((f) => {
const nm = enc.encode(f.name), dt = enc.encode(f.text), c = crc32(dt);
const lh = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(dt.length), ...u32(dt.length), ...u16(nm.length), ...u16(0)];
parts.push(new Uint8Array(lh), nm, dt);
cen.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(dt.length), ...u32(dt.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
off += lh.length + nm.length + dt.length;
});
const csz = cen.reduce((a, x) => a + x.length, 0);
const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(csz), ...u32(off), ...u16(0)]);
const all = [...parts, ...cen, end], out = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let p = 0;
all.forEach((x) => { out.set(x, p); p += x.length; });
return out;
}
function taoXlsx(rows, widths, tenSheet, khoa) {
const x = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const sd = rows.map((r, ri) => '<row r="' + (ri + 1) + '">' + r.map((c, ci) => { const ref = col(ci) + (ri + 1); return typeof c.v === 'number' ? '<c r="' + ref + '" s="' + (c.s || 0) + '"><v>' + c.v + '</v></c>' : '<c r="' + ref + '" s="' + (c.s || 0) + '" t="inlineStr"><is><t xml:space="preserve">' + x(c.v) + '</t></is></c>'; }).join('') + '</row>').join('');
const cols = '<cols>' + widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>';
const merge = rows[0] && rows[0].length === 1 ? '<mergeCells count="1"><mergeCell ref="A1:' + col(widths.length - 1) + '1"/></mergeCells>' : '';
const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
return zipStore([
{ name: '[Content_Types].xml', text: H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
{ name: '_rels/.rels', text: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
{ name: 'xl/workbook.xml', text: H + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + (khoa ? KHOA_BOOK : '') + '<sheets><sheet name="' + x(tenSheet) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
{ name: 'xl/_rels/workbook.xml.rels', text: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
{ name: 'xl/styles.xml', text: H + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE6F1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
{ name: 'xl/worksheets/sheet1.xml', text: H + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + cols + '<sheetData>' + sd + '</sheetData>' + (khoa ? KHOA_SHEET : '') + merge + '</worksheet>' },
]);
}
const KHOA_HASH = 'algorithmName="SHA-512" hashValue="ffj/qBvxWCSjGNjqI2kRkh5eTt4If/UwOp6GOIuQ0XMxzJpciiD9xLXIi2IkbA7hLRkl18zAk9NKybpcoXqWGw==" saltValue="pOO0IGsdgj5jLUcVkhSs3w==" spinCount="100000"';
const KHOA_SHEET = '<sheetProtection ' + KHOA_HASH + ' sheet="1" objects="1" scenarios="1" formatCells="1" formatColumns="1" formatRows="1" insertColumns="1" insertRows="1" deleteColumns="1" deleteRows="1" sort="1" autoFilter="1"/>';
const KHOA_BOOK = '<workbookProtection workbookAlgorithmName="SHA-512" workbookHashValue="ffj/qBvxWCSjGNjqI2kRkh5eTt4If/UwOp6GOIuQ0XMxzJpciiD9xLXIi2IkbA7hLRkl18zAk9NKybpcoXqWGw==" workbookSaltValue="pOO0IGsdgj5jLUcVkhSs3w==" workbookSpinCount="100000" lockStructure="1"/>';
const CHU_QUAN = 'DATNGUYEN';
const laChuQuan = () => !!(QUYEN && QUYEN.ok && String(QUYEN.u || '').toUpperCase() === CHU_QUAN);
const ngayVN = (d) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
const gioVN = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const ngayISO = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const heCua = (x) => (x && x.he === 'QLVR' ? 'QLVR' : 'CSDL');
function tkTrongNgay(iso) { return tkTatCa().filter((x) => ngayISO(new Date(x.t)) === iso).sort((a, b) => a.t - b.t); }
const HT_THU_TU = ['Vào/rời cảng cùng lúc', 'Vào cảng', 'Rời cảng', 'Điều động'];
const HT_QLVR = ['Vào/rời cảng cùng lúc', 'Vào cảng', 'Rời cảng'];
const COT_DS = ['STT', 'Tên phương tiện', 'Số ĐKHC', 'Hệ thống', 'Hình thức nhập liệu', 'Thời gian nhập liệu', 'Người sử dụng', 'Tàu cập mạn', 'Lượng hàng (tấn)', 'Tên hàng', 'Thời gian vào', 'Thời gian rời', 'Lượt', 'ID lượt'];
const dongDS = (r, i) => { const t = new Date(r.t); return [{ v: i + 1, s: 3 }, { v: r.tenPT, s: 3 }, { v: r.soDK, s: 3 }, { v: heCua(r), s: 3 }, { v: r.ht, s: 3 }, { v: gioVN(t) + ' ' + ngayVN(t), s: 3 }, { v: r.u, s: 3 }, { v: r.capMan || '', s: 3 }, { v: r.soTan || '', s: 3 }, { v: r.tenHang || '', s: 3 }, { v: r.tgVao || '', s: 3 }, { v: r.tgRoi || '', s: 3 }, { v: r.tab, s: 3 }, { v: String(r.id).replace(/^ID:\s*/, ''), s: 3 }]; };
function taiXlsx(rows, ten, sheet, khoa) {
const blob = new Blob([taoXlsx(rows, [6, 26, 13, 9, 22, 18, 15, 20, 13, 18, 18, 18, 20, 12], sheet, khoa)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten;
document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function tkXuat(iso) {
const ds = tkTrongNgay(iso), d0 = new Date(iso + 'T00:00:00');
const rows = [[{ v: 'THỐNG KÊ PHƯƠNG TIỆN NHẬP LIỆU BẰNG CVHH NHẬP LIỆU – NGÀY ' + ngayVN(d0), s: 1 }], [], COT_DS.map((v) => ({ v, s: 2 }))];
ds.forEach((r, i) => rows.push(dongDS(r, i)));
rows.push([]);
rows.push([{ v: '' }, { v: 'Tổng hợp', s: 2 }, { v: 'CSDL Tàu', s: 2 }, { v: 'QLVR', s: 2 }]);
HT_THU_TU.forEach((h) => rows.push([{ v: '' }, { v: h, s: 3 }, { v: ds.filter((r) => r.ht === h && heCua(r) === 'CSDL').length, s: 3 }, { v: HT_QLVR.includes(h) ? ds.filter((r) => r.ht === h && heCua(r) === 'QLVR').length : '–', s: 3 }]));
rows.push([{ v: '' }, { v: 'Cộng', s: 2 }, { v: ds.filter((r) => heCua(r) === 'CSDL').length, s: 2 }, { v: ds.filter((r) => heCua(r) === 'QLVR').length, s: 2 }]);
rows.push([]);
rows.push([{ v: 'Chỉ tính các lượt do ứng dụng điền và đã bấm LƯU (CSDL Tàu) / Lưu thành công (QLVR); không tính lượt chưa lưu (thử nghiệm) hoặc đã xoá trên CSDL Tàu. ' + (laChuQuan() ? 'Gồm mọi tài khoản (Google Sheet + máy này). ' : '') + 'Xuất lúc ' + gioVN(new Date()) + ' ' + ngayVN(new Date()) + ' bởi ' + ((QUYEN && QUYEN.u) || '') + '.' + (laChuQuan() ? '' : ' File chỉ xem, không sửa được.') }]);
taiXlsx(rows, 'ThongKe_CVHH_' + String((QUYEN && QUYEN.u) || 'MAY').toUpperCase() + '_' + iso + '.xlsx', 'Thong ke ' + iso, !laChuQuan());
return ds.length;
}
window.addEventListener('message', (ev) => {
if (ev.origin !== 'https://qlvr.vimawa.gov.vn' || !ev.data || !Array.isArray(ev.data.cvhhTKQ)) return;
const l = tkDoc(TK); let them = 0;
ev.data.cvhhTKQ.slice(0, 500).forEach((r) => {
if (!r || !r.id || typeof r.id !== 'string' || l.some((x) => x.id === r.id)) return;
const S = (x, n) => String(x || '').slice(0, n);
l.push({ id: r.id.slice(0, 40), he: 'QLVR', soDK: S(r.soDK, 20), tenPT: S(r.tenPT, 80), ht: HT_QLVR.includes(r.ht) ? r.ht : 'Vào cảng', tab: 'qlvr', t: +r.t || Date.now(), u: S(r.u, 40), capMan: S(r.capMan, 60), soTan: S(r.soTan, 30), tenHang: S(r.tenHang, 80), tgVao: S(r.tgVao, 20), tgRoi: S(r.tgRoi, 20) });
them++;
});
if (them) { tkGhi(TK, l.filter((x) => Date.now() - x.t < TK_GIU)); if (panel && panel.querySelector('#cvhh-tk').style.display !== 'none') tkVe(); }
});
const TKG = 'cvhh_thongke_gop';
function tkTatCa() {
const m = new Map();
tkDoc(TKG).concat(tkDoc(TK).filter((x) => !x.xoa)).forEach((x) => m.set(khoaTK(x), x));
if (laChuQuan()) {
const sh = tkSheetDoc(), choGui = new Set(tkDoc(LS_OUT).filter((x) => x.op === 'ghi').map((x) => x.k));
Object.keys(sh).forEach((ym) => { for (const [k, x] of m) if (thangCua(x.t) === ym && !choGui.has(k)) m.delete(k); (sh[ym].ds || []).forEach((x) => m.set(khoaTK(x), x)); });
}
return [...m.values()];
}
const tkSheetDoc = () => { try { return JSON.parse(localStorage.getItem(LS_SHEET) || '{}'); } catch (e) { return {}; } };
async function tkTaiSheet(ym) {
if (!laChuQuan()) return { err: 'chỉ tài khoản quản lý' };
const u = tkUrl(); let ma = ''; try { ma = localStorage.getItem(LS_TKMA) || ''; } catch (e) { }
if (!u) return { err: 'chưa có địa chỉ Google Sheet' };
if (!ma) return { err: 'chưa nhập Mã xem Sheet' };
try {
const r = await fetch(u + (u.indexOf('?') < 0 ? '?' : '&') + 'k=' + encodeURIComponent(ma) + '&thang=' + encodeURIComponent(ym), { cache: 'no-store' });
const j = await r.json(); if (!j.ok) return { err: j.err || 'Sheet trả lỗi' };
const S = (x, n) => String(x == null ? '' : x).slice(0, n);
const ds = (j.ds || []).map((x) => ({ id: (x.he === 'QLVR' ? '' : 'ID:') + S(x.id, 40), he: x.he === 'QLVR' ? 'QLVR' : 'CSDL', soDK: S(x.soDK, 20), tenPT: S(x.tenPT, 80), ht: S(x.ht, 40), t: +x.t || 0, u: S(x.u, 40), tab: S(x.tab, 40), capMan: S(x.capMan, 60), soTan: S(x.soTan, 30), tenHang: S(x.tenHang, 80), tgVao: S(x.tgVao, 20), tgRoi: S(x.tgRoi, 20), sheet: 1 })).filter((x) => x.t);
const sh = tkSheetDoc(); sh[ym] = { luc: Date.now(), ds }; Object.keys(sh).sort().slice(0, -14).forEach((k) => delete sh[k]);
try { localStorage.setItem(LS_SHEET, JSON.stringify(sh)); } catch (e) { }
return { n: ds.length };
} catch (e) { return { err: 'không kết nối được Google Sheet (' + e.message + ')' }; }
}
const thangCua = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
function tkThang(ym) {
const ds = tkTatCa().filter((x) => thangCua(x.t) === ym).sort((a, b) => a.t - b.t);
const theoTK = {};
ds.forEach((x) => { const u = String(x.u || '(không rõ)').toUpperCase(); const o = theoTK[u] || (theoTK[u] = { u, tong: 0, CSDL: { tong: 0 }, QLVR: { tong: 0 } }); const h = o[heCua(x)]; h[x.ht] = (h[x.ht] || 0) + 1; h.tong++; o.tong++; });
return { ds, bang: Object.values(theoTK).sort((a, b) => b.tong - a.tong) };
}
function tkXuatThang(ym) {
if (!laChuQuan()) return 0;
const { ds, bang } = tkThang(ym), [y, m] = ym.split('-');
const rows = [[{ v: 'THỐNG KÊ NHẬP LIỆU BẰNG CVHH NHẬP LIỆU – THÁNG ' + m + '/' + y, s: 1 }], []];
for (const he of ['CSDL', 'QLVR']) {
const cot = he === 'CSDL' ? HT_THU_TU : HT_QLVR;
rows.push([{ v: he === 'CSDL' ? 'A. CSDL TÀU' : 'B. QLVR (KHAI BÁO MIỄN GIẢM TTHC)', s: 2 }]);
rows.push(['STT', 'Tài khoản', ...cot, 'Tổng'].map((v) => ({ v, s: 2 })));
bang.filter((o) => o[he].tong).forEach((o, i) => rows.push([{ v: i + 1, s: 3 }, { v: o.u, s: 3 }, ...cot.map((h) => ({ v: o[he][h] || 0, s: 3 })), { v: o[he].tong, s: 3 }]));
const dh = ds.filter((r) => heCua(r) === he);
rows.push([{ v: '', s: 2 }, { v: 'Cộng', s: 2 }, ...cot.map((h) => ({ v: dh.filter((r) => r.ht === h).length, s: 2 })), { v: dh.length, s: 2 }]);
rows.push([]);
}
rows.push([{ v: 'CHI TIẾT', s: 1 }]);
rows.push(COT_DS.map((v) => ({ v, s: 2 })));
ds.forEach((r, i) => rows.push(dongDS(r, i)));
rows.push([], [{ v: 'Gồm dữ liệu máy này và các file đã gộp. Không tính lượt chưa lưu hoặc đã xoá. Xuất lúc ' + gioVN(new Date()) + ' ' + ngayVN(new Date()) + '.' }]);
taiXlsx(rows, 'ThongKe_CVHH_Thang_' + y + '-' + m + '.xlsx', 'Thang ' + m + '-' + y, false);
return ds.length;
}
async function docZip(buf) {
const u = new Uint8Array(buf), dv = new DataView(buf), out = {};
let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
if (e < 0) throw new Error('không phải file Excel');
const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
for (let i = 0; i < n; i++) {
const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
const st = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = u.subarray(st, st + csz);
out[name] = { meth, raw }; p += 46 + nl + xl + cl;
}
const txt = async (name) => { const f = out[name]; if (!f) return ''; if (f.meth === 0) return new TextDecoder().decode(f.raw); const ds = new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(ds).text(); };
return txt;
}
async function tkGopFile(file) {
const txt = await docZip(await file.arrayBuffer());
const dp = new DOMParser(), ss = [];
const sst = await txt('xl/sharedStrings.xml');
if (sst) dp.parseFromString(sst, 'application/xml').querySelectorAll('si').forEach((si) => ss.push([...si.querySelectorAll('t')].map((t) => t.textContent).join('')));
const ws = dp.parseFromString(await txt('xl/worksheets/sheet1.xml'), 'application/xml');
const val = (c) => { const t = c.getAttribute('t'); if (t === 'inlineStr') return [...c.querySelectorAll('t')].map((x) => x.textContent).join(''); const v = c.querySelector('v'); if (!v) return ''; return t === 's' ? (ss[+v.textContent] || '') : v.textContent; };
const colIdx = (r) => { const m = /^[A-Z]+/.exec(r || ''); let n = 0; for (const ch of (m ? m[0] : 'A')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const rows = [...ws.querySelectorAll('sheetData row')].map((r) => { const a = []; r.querySelectorAll('c').forEach((c) => { a[colIdx(c.getAttribute('r'))] = val(c).trim(); }); return a; });
const gop = tkDoc(TKG); let them = 0, cot = null;
for (const r of rows) {
if (r[0] === 'STT' && r.includes('Số ĐKHC') && r.includes('Thời gian nhập liệu')) { cot = {}; r.forEach((v, i) => { if (v) cot[v] = i; }); continue; }
if (!cot) continue;
const g = (ten) => (cot[ten] != null ? r[cot[ten]] || '' : '');
if (!g('Số ĐKHC') || !/^\d+$/.test(r[0] || '')) { cot = null; continue; }
const m = /(\d{1,2}):(\d{2})\s+(\d{2})\/(\d{2})\/(\d{4})/.exec(g('Thời gian nhập liệu')); if (!m) continue;
const t = new Date(+m[5], +m[4] - 1, +m[3], +m[1], +m[2]).getTime();
const he = /qlvr/i.test(g('Hệ thống')) ? 'QLVR' : 'CSDL', idg = g('ID lượt');
const rec = { id: (he === 'QLVR' ? '' : 'ID:') + idg, he, soDK: g('Số ĐKHC'), tenPT: g('Tên phương tiện'), ht: g('Hình thức nhập liệu'), t, u: g('Người sử dụng'), tab: g('Lượt'), capMan: g('Tàu cập mạn'), soTan: g('Lượng hàng (tấn)'), tenHang: g('Tên hàng'), tgVao: g('Thời gian vào'), tgRoi: g('Thời gian rời'), gop: file.name };
const key = he + '|' + dkChuan(rec.soDK) + '|' + idg;
if (!gop.some((x) => heCua(x) + '|' + dkChuan(x.soDK) + '|' + String(x.id).replace(/^ID:\s*/, '') === key)) { gop.push(rec); them++; }
}
tkGhi(TKG, gop.filter((x) => Date.now() - x.t < 400 * 864e5));
return them;
}
function tkVeThang() {
const box = panel && panel.querySelector('#cvhh-tkm'); if (!box) return;
const ym = box.querySelector('#cvhh-tk-thang').value; if (!ym) return;
const { ds, bang } = tkThang(ym);
const esc = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const shm = tkSheetDoc()[ym];
box.querySelector('#cvhh-tkm-ds').innerHTML = '<div class="hint">' + ds.length + ' lượt trong tháng · ' + bang.length + ' tài khoản · ' + (shm ? '☁️ Google Sheet: ' + shm.ds.length + ' lượt (tải lúc ' + gioVN(new Date(shm.luc)) + ')' : 'chưa tải Google Sheet') + (tkDoc(TKG).length ? ' · đã gộp ' + tkDoc(TKG).length + ' lượt từ file' : '') + '</div>' +
(bang.length ? '<table class="tkb"><tr><th rowspan="2">Tài khoản</th><th colspan="5">CSDL Tàu</th><th colspan="4">QLVR</th></tr><tr><th>V+R</th><th>Vào</th><th>Rời</th><th>ĐĐ</th><th>Σ</th><th>V+R</th><th>Vào</th><th>Rời</th><th>Σ</th></tr>' +
bang.map((o) => '<tr><td>' + esc(o.u) + '</td>' + HT_THU_TU.map((h) => '<td>' + (o.CSDL[h] || 0) + '</td>').join('') + '<td><b>' + o.CSDL.tong + '</b></td>' + HT_QLVR.map((h) => '<td>' + (o.QLVR[h] || 0) + '</td>').join('') + '<td><b>' + o.QLVR.tong + '</b></td></tr>').join('') + '</table>' : '');
}
function tkVe() {
const box = panel && panel.querySelector('#cvhh-tk'); if (!box) return;
const iso = box.querySelector('#cvhh-tk-ngay').value || ngayISO(new Date());
const ds = tkTrongNgay(iso);
const dc = ds.filter((r) => heCua(r) === 'CSDL'), dq = ds.filter((r) => heCua(r) === 'QLVR');
const dem = 'CSDL ' + dc.length + ' (' + HT_THU_TU.map((h) => h + ': ' + dc.filter((r) => r.ht === h).length).join(', ') + ') · QLVR ' + dq.length + ' (' + HT_QLVR.map((h) => h + ': ' + dq.filter((r) => r.ht === h).length).join(', ') + ')';
const esc = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
box.querySelector('#cvhh-tk-ds').innerHTML = '<div class="hint">' + ds.length + ' lượt đã lưu · ' + dem + '</div>' +
(ds.length ? '<table class="tkb"><tr><th>Giờ</th><th>Phương tiện</th><th>Hệ</th><th>Hình thức</th><th>Cập mạn · hàng</th><th>Người</th></tr>' + ds.map((r) => '<tr><td>' + gioVN(new Date(r.t)) + '</td><td>' + esc(r.soDK) + ' ' + esc(r.tenPT) + '</td><td>' + heCua(r) + '</td><td>' + esc(r.ht) + '</td><td>' + esc([r.capMan, r.soTan ? r.soTan + ' t' : ''].filter(Boolean).join(' · ')) + '</td><td>' + esc(r.u) + '</td></tr>').join('') + '</table>' : '');
}
function refreshActions() {
if (!panel || panel.style.display === 'none' || BUSY) return;
const box = panel.querySelector('#cvhh-act'); if (!box) return;
const d = DATA || {}; const rt = root(); const list = !rt && !!listFilter();
const B = (id, txt, pri) => `<button class="a${pri ? ' pri' : ''}" data-act="${id}">${txt}</button>`;
let hint = '', rows = [];
if (MODE === 'dd' || d.dieuDong) {
if (list) { hint = 'Bước 1 · Mở bản ghi tàu đang làm hàng'; rows = [[B('open', 'Tìm & mở tàu ' + (d.soDK || ''), 1)]]; }
else if (rt) { hint = 'Bước 2 · Tạo lượt điều động mới và điền'; rows = [[B('dd', 'Tạo điều động & điền', 1)]]; if (laDoanDay(rt) && !nguyenDoan(TA('dd').value).theoTin) rows.push([B('doan', 'Tách điều động đoàn (tàu đẩy + 2 sà lan)')]); }
} else if (d.rutLuong || (KIEU === 'roi' && (list || (rt && /^ID:\s*[1-9]/.test(luotId(rt) || ''))))) {
if (list) { hint = 'Bước 1 · Mở bản ghi tàu · nhớ sửa Số tấn theo biên bản'; rows = [[B('open', 'Tìm & mở tàu ' + (d.soDK || ''), 1)]]; }
else if (rt) { hint = 'Bước 2 · Tạo lượt rời theo vị trí cuối'; rows = [[B('rl', 'Tạo lượt rời & điền', 1)], [B('export', 'Chép sang qlvr')]]; }
} else {
if (list) { hint = 'Bấm THÊM để mở form mới · hoặc mở bản ghi đã có'; rows = [[B('open', 'Mở bản ghi ' + (d.soDK || ''))]]; }
else if (rt) {
const coTau = !!gv(rt, 'Số ĐKHC', 'text');
hint = coTau ? 'Điền form theo tin nhắn, kiểm tra rồi LƯU' : 'Chọn tàu trước, sau đó điền form';
rows = [[B('find', '① Chọn tàu', !coTau), B('fill', '② Điền vào form', coTau)], [B('export', 'Chép sang qlvr')]];
if (laDoanDay(rt)) rows[1].push(B('doan', 'Tách điều động đoàn'));
}
}
if (rt) rows.push([`<button class="lk" data-act="clear">Xoá đánh dấu trên form</button>`]);
const html = (hint ? `<div class="hint">${hint}</div>` : '') + rows.map((r) => `<div class="r">${r.join('')}</div>`).join('');
if (box.__h === html) return;
box.__h = html; box.innerHTML = html;
box.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => chay(b.dataset.act));
}
const ACTS = { open: () => doFindRL(), find: () => doFind(), fill: () => doFill(), export: () => doExport(), rl: () => doRutLuong(), dd: () => doDieuDong(), doan: () => doTachDoan(), clear: () => { const rt = root(); if (rt) clearMarks(rt); } };
async function chay(k) {
if (BUSY) return;
const q = await quyenCSDL();
if (!q.ok) { hienKhoa(q); return; }
BUSY = true;
const bs = panel.querySelectorAll('#cvhh-act button'); bs.forEach((b) => b.disabled = true);
log(['Đang chạy…']);
try { await ACTS[k](); } catch (e) { log(['⚠️ Lỗi: ' + e.message]); }
if (/^(fill|rl|dd|doan)$/.test(k)) { try { const rt = root(); tkCho((rt && gv(rt, 'Số ĐKHC', 'text')) || (DATA || {}).soDK); } catch (e) { } }
BUSY = false; panel.querySelector('#cvhh-act').__h = ''; refreshActions();
}
function getData() {
const o = {};
panel.querySelectorAll('#cvhh-tbl input[data-k]').forEach((i) => {
if (panel.querySelector(`[data-on="${i.dataset.k}"]`).checked && i.value.trim()) o[i.dataset.k] = i.value.trim();
});
return o;
}
function log(lines) {
const l = panel.querySelector('#cvhh-log'); l.style.display = 'block';
l.innerHTML = lines.map((t) => { t = String(t); const c = /⚠|LỖI|CHƯA|không thấy|KIỂM TRA|CẦN/i.test(t) ? 'w' : /✓|đã chọn|đã điền|đã đúng/.test(t) ? 'ok' : /^\s|→/.test(t) ? 's' : ''; return `<div class="${c}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;') || '&nbsp;'}</div>`; }).join('');
l.scrollTop = 0;
}
function soVN(x) {
let s = String(x || '').replace(/\s/g, ''); if (!/\d/.test(s)) return NaN;
if (s.includes('.') && s.includes(',')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
else if (s.includes(',')) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
return parseFloat(s);
}
const CO_CHUNG = ['doanhnghieptunhan', 'trachnhiemhuuhan', 'motthanhvien', 'congty', 'cophan', 'tnhh', 'mtv', 'cty', 'vantaithuy', 'vantaibien', 'vantai', 'vtt', 'thuongmai', 'dichvu', 'xaydung', 'dautu', 'phattrien', 'sanxuat', 'kinhdoanh', 'hoptacxa', 'htx', 'dntn', 'xuatnhapkhau', 'tm', 'dv', 'vt'];
function coLoi(x) {
let t = norm(x || '').replace(/[^a-z0-9]/g, '');
for (let lap = 0; lap < 3; lap++) for (const w of CO_CHUNG) { if (t.startsWith(w)) t = t.slice(w.length); }
for (const w of CO_CHUNG) if (w.length >= 5) t = t.split(w).join('');
return t;
}
function coKhop(a, b) {
const x = coLoi(a), y = coLoi(b); if (!x || !y || /^chuaxacdinh/.test(norm(b).replace(/[^a-z0-9]/g, ''))) return null;
if (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)))) return true;
let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
return i / Math.min(x.length, y.length) >= 0.75 && i >= 5;
}
function taiKhop(tttp, ds) {
const a = soVN(tttp); const b = ds.map(soVN).filter((v) => v > 0); if (!(a > 0) || !b.length) return null;
return b.some((v) => Math.abs(v - a) <= Math.max(1, v * 0.002));
}
function doiChieuCSDL(rt, d) {
const L = []; if (!rt) return L;
const dkF = gv(rt, 'Số ĐKHC', 'text'), chuF = gv(rt, '+Chủ phương tiện', 'select');
const taiF = { 'Trọng tải': gv(rt, 'Trọng tải:', 'text'), S1: gv(rt, 'Trọng tải S1', 'text'), S2: gv(rt, 'Trọng tải S2', 'text'), SB: gv(rt, 'Trọng tải SB', 'text') };
if (!dkF) return L;
['Số ĐKHC|text', '+Chủ phương tiện|select', 'Trọng tải:|text'].forEach((x) => {
const [lab, kind] = x.split('|'), e = field(rt, lab, kind); if (!e) return; const el = boxEl(e);
for (let i = DAU.length - 1; i >= 0; i--) if (DAU[i].el === el) DAU.splice(i, 1);
el.style.outline = '';
});
let lech = 0;
const k = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
if (d.soDK && k(d.soDK) !== k(dkF)) { lech++; mark(field(rt, 'Số ĐKHC', 'text'), '#e53935'); L.push('⚠️ SỐ ĐKHC: tin nhắn ' + d.soDK + ' ≠ CSDL ' + dkF + ' – KIỂM TRA'); }
if (d.chuPT) {
const c = coKhop(d.chuPT, chuF);
if (c === false) { lech++; mark(field(rt, '+Chủ phương tiện', 'select'), '#e53935'); L.push('⚠️ CHỦ PHƯƠNG TIỆN: tin nhắn "' + d.chuPT + '" ≠ CSDL "' + chuF + '" – KIỂM TRA (giữ theo CSDL)'); }
else if (c === null) L.push('Chủ PT: CSDL ' + (chuF ? '"' + chuF + '"' : 'trống') + ' – không đối chiếu được, tin nhắn ghi "' + d.chuPT + '"');
else L.push('✓ Chủ PT khớp CSDL: ' + chuF);
}
if (d.tttp) {
const t = taiKhop(d.tttp, Object.values(taiF));
const cs = Object.entries(taiF).filter(([, v]) => v).map(([n, v]) => n + ' ' + v).join(', ');
if (t === false) { lech++; mark(field(rt, 'Trọng tải:', 'text'), '#e53935'); L.push('⚠️ TRỌNG TẢI: tin nhắn TTTP ' + d.tttp + ' ≠ CSDL (' + cs + ') – KIỂM TRA'); }
else if (t === null) L.push('TTTP: CSDL chưa có trọng tải – tin nhắn ghi ' + d.tttp);
else L.push('✓ TTTP ' + d.tttp + ' khớp CSDL');
}
if (lech) { mark(field(rt, 'Số ĐKHC', 'text'), '#e53935'); L.unshift('⛔ TIN NHẮN LỆCH ' + lech + ' THÔNG TIN SO VỚI CSDL (ô viền đỏ) – có thể đại lý nhắn sai Số ĐKHC. Kiểm tra trước khi LƯU.'); }
else if (d.soDK) L.unshift('✓ Đối chiếu CSDL: Số ĐKHC' + (d.chuPT ? ', Chủ PT' : '') + (d.tttp ? ', TTTP' : '') + ' khớp');
return L;
}
async function doFind() {
const rt = root();
if (!rt && listFilter()) return doFindRL();
if (!rt) return log(['Chưa mở form Phương tiện thủy nội địa.']);
const d = getData(); if (!d.soDK) return log(['Chưa có Số ĐKHC.']);
const e = field(rt, 'Chọn phương tiện', 'select');
let r = await setSelect(e, d.soDK, { allowDup: false, khongKiem: true });
if (r.startsWith('CẦN')) {
const pre = e.id.replace(/-input$/, '') + '-option-';
const opts = [...document.querySelectorAll('[id^="' + pre + '"]')];
if (opts.length > 1 && opts.every((o) => norm(o.textContent) === norm(opts[0].textContent))) {
opts[0].click(); mark(e, '#f5c400');
const okDK = await waitFor(() => { const r2 = root(); return r2 && norm(gv(r2, 'Số ĐKHC', 'text')).replace(/[^a-z0-9]/g, '') === norm(d.soDK).replace(/[^a-z0-9]/g, ''); }, 3500, 80);
r = okDK ? 'đã chọn: ' + opts[0].textContent.trim() + ' (khớp Số ĐKHC ' + d.soDK + ')' : 'CẦN CHỌN TAY – Số ĐKHC trên form không khớp ' + d.soDK;
}
}
const L = ['Chọn phương tiện "' + d.soDK + '": ' + r];
if (r.startsWith('CẦN')) return log(L.concat(['→ Có nhiều tàu trùng số. Bấm chọn đúng tàu trong danh sách đang mở, đợi form tải xong rồi bấm ②.']));
await waitFor(() => { const r2 = root(); return r2 && norm(gv(r2, 'Số ĐKHC', 'text')).replace(/[^a-z0-9]/g, '') === norm(d.soDK).replace(/[^a-z0-9]/g, ''); }, 3000, 80);
await sleep(500);
try { L.push(...doiChieuCSDL(root(), d)); } catch (err) { L.push('Đối chiếu CSDL: lỗi ' + err.message); }
try { L.push(...await kiemTraDoanMoi(d)); } catch (err) { L.push('Kiểm tra đoàn lai: lỗi ' + err.message); }
log(L.concat(['→ Bấm ② để điền tiếp.']));
}
async function doFill() {
const rt = root(); if (!rt) return log(['Chưa mở form Phương tiện thủy nội địa.']);
const d = getData(); const L = [];
const run = async (name, fn) => { try { L.push(name + ': ' + (await fn())); } catch (err) { L.push(name + ': LỖI ' + err.message); } };
if (d.daiLy) localStorage.setItem(LS_DAILY, d.daiLy);
const DC = doiChieuCSDL(rt, d);
const doanTruoc = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
if (doanTruoc.length >= 2 && !dsTin(d).length) nhoDoan(d.soDK || gv(rt, 'Số ĐKHC', 'text'), doanTruoc);
if (d.capMan) { await run('Cập mạn (ô trên cùng)', () => setSelect(field(rt, 'Cập mạn', 'select', 'first'), d.capMan, { khongKiem: true })); await sleep(800); }
const ttLab = findLabel(rt, 'T. trưởng');
if (d.thuyenTruong) await run('Thuyền trưởng', () => setText(field(rt, 'T. trưởng', 'text'), d.thuyenTruong));
if (d.phone) await run('Phone', () => setText(field(rt, 'Phone', 'text', 'first', ttLab), d.phone));
if (d.soTV) await run('Số TV', () => setText(field(rt, 'Số TV', 'text'), d.soTV));
if (d.chuPT && !gv(rt, '+Chủ phương tiện', 'select')) await run('Chủ PT (CSDL trống – theo tin nhắn, kiểm tra)', () => setSelect(field(rt, '+Chủ phương tiện', 'select'), coKey(d.chuPT), { onlyIfEmpty: true }));
if (d.daiLy) await run('Đại lý', () => setSelect(field(rt, '+Đại lý', 'select'), d.daiLy));
if (d.loai) await run('Loại chuyến', () => setRadio(rt, d.loai));
await sleep(300);
if (d.mucDich) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), d.mucDich));
if (d.soTan && d.coHang !== 'Không') await run('Hàng hóa xếp/dỡ', () => addHangXepDo(rt, 'dỡ', d.tenHang, d.soTan));
if (d.tu) await run('Đến từ cảng', () => setSelect(field(rt, '+Đến từ cảng', 'select'), d.tu));
if (d.ve) await run('Cảng đến tiếp theo', () => setSelect(field(rt, '+Cảng đến tiếp theo', 'select'), d.ve));
if (d.thoiGian) d.thoiGian = gioMacDinh();
if (d.thoiGian) {
if (d.loai === 'Vào + Rời') {
const tgRoi = cong9h(d.thoiGian);
await run('Thời gian vào', () => setText(field(rt, 'Thời gian vào', 'text'), d.thoiGian));
await run('Thời gian rời (+9 tiếng)', () => setText(field(rt, 'Thời gian rời', 'text'), tgRoi));
} else {
const lb = d.loai === 'Vào' ? 'Thời gian vào' : 'Thời gian rời';
await run(lb, () => setText(field(rt, lb, 'text') || field(rt, 'Thời gian', 'text'), d.thoiGian));
}
}
if (d.thoiGian) {
const ngay = d.thoiGian.split(' ')[1];
if (ngay) await run('Ngày cấp phép', () => setText(field(rt, 'Ngày cấp phép', 'text'), ngay));
}
if (d.ghiChu) await run('Ghi chú', () => setText(field(rt, 'Ghi chú:', 'text'), d.ghiChu));
{
const dk = d.soDK || gv(root(), 'Số ĐKHC', 'text');
try { const x = await kiemTraDoanMoi(Object.assign({}, d, { soDK: dk }), doanTruoc); if (x.length) L.push('', ...x); } catch (e) { L.push('Đoàn lai: lỗi ' + e.message); }
}
document.activeElement && document.activeElement.blur && document.activeElement.blur();
L.push('', 'Còn lại tự điền: Số giấy phép… rồi bấm LƯU.');
log((DC.length ? DC.concat(['']) : []).concat(L));
}
function listFilter() {
const lab = [...document.querySelectorAll('label, div, span, p')].find((e) => e.childElementCount === 0 && /^Số ĐKHC\/Tên phương tiện/.test(e.textContent.trim()));
if (!lab) return null;
const lr = lab.getBoundingClientRect();
return [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null && !i.closest('#cvhh-panel'))
.map((i) => ({ i, r: i.getBoundingClientRect() })).filter((o) => Math.abs(o.r.top + o.r.height / 2 - (lr.top + lr.height / 2)) < 14 && o.r.left > lr.right - 4)
.sort((a, b) => a.r.left - b.r.left).map((o) => o.i)[0] || null;
}
async function doFindRL() {
const d = getData(); if (!d.soDK) return log(['Chưa có Số ĐKHC.']);
if (root()) return log(['Form đang mở. Nếu đúng tàu ' + d.soDK + ' thì bấm ④; nếu không, THOÁT form rồi bấm ③.']);
const f = listFilter(); if (!f) return log(['Không thấy ô "Số ĐKHC/Tên phương tiện" – mở màn hình danh sách Phương tiện thủy nội địa (Chưa kết thúc).']);
const btnTK = [...document.querySelectorAll('button')].find((b) => /tìm kiếm/i.test(b.textContent) && b.offsetParent !== null && !b.closest('#cvhh-panel'));
const gridRows = () => [...document.querySelectorAll('.InovuaReactDataGrid__row')].filter((r) => r.offsetParent !== null && !r.closest('#cvhh-panel'));
const sig = () => gridRows().map((r) => r.textContent).join('|') + (/Không có bản ghi/i.test(document.body.innerText) ? '#rong' : '');
async function timTheo(kw) {
const truoc = sig();
f.focus(); setVal(f, kw); f.dispatchEvent(new Event('change', { bubbles: true }));
if (btnTK) btnTK.click();
await sleep(350);
await waitFor(() => sig() !== truoc || (!gridRows().length && /Không có bản ghi/i.test(document.body.innerText) && sig().indexOf('#rong') >= 0), 3500, 100);
await sleep(250);
return gridRows();
}
const dkCuaDong = (r) => { const c = [...r.querySelectorAll('.InovuaReactDataGrid__cell')].map((x) => x.textContent.trim()).find((t) => /^[A-Za-zĐđ]{1,3}[\s-]?\d{3,5}$/.test(t)); return c || ''; };
const khoa = (x) => norm(x).replace(/[^a-z0-9]/g, '');
const key = khoa(d.soDK);
const dongKhop = (rs) => rs.filter((r) => khoa(r.textContent).indexOf(key) >= 0);
let rows = dongKhop(await timTheo(d.soDK));
if (!rows.length) { await sleep(1200); rows = dongKhop(await timTheo(d.soDK)); }
let ghiChuKhop = '';
if (!rows.length) {
const so = (String(d.soDK).match(/\d{3,}/g) || []).pop();
if (so) {
const cands = (await timTheo(so)).map((r) => ({ r, dk: dkCuaDong(r) })).filter((c) => c.dk && khoa(c.dk).replace(/^[a-z]+/, '') === so);
const dung = cands.filter((c) => khoa(c.dk) === key);
if (dung.length === 1) { rows = [dung[0].r]; ghiChuKhop = 'Tìm theo "' + d.soDK + '" không ra, nhưng tìm theo số ' + so + ' thì thấy ' + dung[0].dk + ' – đã mở dòng này.'; }
else if (cands.length) return log(['Không có ' + d.soDK + ' nhưng CSDL có ' + cands.length + ' tàu số ' + so + ': ' + cands.map((c) => c.dk + ' – ' + (c.r.textContent.replace(c.dk, '').slice(0, 60))).join(' | ') + '.', 'Nhấp đúp đúng dòng rồi bấm ④ (hoặc sửa số ĐKHC trong tin nhắn cho đúng CSDL).']);
}
}
if (rows.length !== 1) {
if (!rows.length) {
const kvTen = { 4: 'Cẩm Phả – Cửa Đối' };
const tim = [];
for (let kv = 1; kv <= 9; kv++) {
for (const kt of [false, true]) {
try {
const rs = await apiCall('Proc_TT_TauSong_Search', { PageIndex: 1, PageSize: 25, Ascending: true, SortBy: 0, MaKV: kv, LoaiTau: 3, KetThuc: kt, DoanLai: null, TenTau: d.soDK, TenCang: '', TuNgay: null, DenNgay: null, viewMode: 'search', TinhTong: false });
((rs && rs.DataList) || []).filter((x) => khoa(x.HoHieu || '') === key).forEach((x) => tim.push({ kv, kt, id: x.MaChuyen, ten: x.TenTau }));
} catch (e) { /* bỏ qua khu vực lỗi */ }
}
}
if (tim.length) {
const mo = tim.filter((x) => !x.kt), dong = tim.filter((x) => x.kt);
return log(['⚠️ CSDL CÓ tàu ' + d.soDK + ' nhưng lưới không hiển thị trong bộ lọc hiện tại:'].concat(
mo.map((x) => '• ' + x.ten + ' (ID ' + x.id + ') – CHƯA kết thúc – khu vực mã ' + x.kv + (kvTen[x.kv] ? ' (' + kvTen[x.kv] + ')' : '')),
(mo.length ? [] : [...new Set(dong.map((x) => x.kv))].map((kv) => '• ' + dong.filter((x) => x.kv === kv).length + ' bản ghi ĐÃ KẾT THÚC ở khu vực mã ' + kv + ' (không có bản ghi nào đang mở – cần thêm lượt mới)')),
['→ Chọn đúng "Khu vực" / "Chưa kết thúc" trên màn hình rồi bấm ③ lại; hoặc bấm TÌM KIẾM tay.']));
}
}
if (!rows.length) {
const rd = [...document.querySelectorAll('input[type=radio]')].find((r) => /kết thúc/i.test((r.closest('label') || r.parentElement || {}).textContent || '') && !/chưa/i.test((r.closest('label') || r.parentElement || {}).textContent || ''));
const rdChua = [...document.querySelectorAll('input[type=radio]')].find((r) => /chưa kết thúc/i.test((r.closest('label') || r.parentElement || {}).textContent || ''));
let ket = '';
if (rd && rdChua) {
rd.click(); await sleep(300);
const so = (String(d.soDK).match(/\d{3,}/g) || []).pop() || d.soDK;
const kr = (await timTheo(so)).map((r) => dkCuaDong(r)).filter(Boolean);
rdChua.click(); await sleep(300); await timTheo(d.soDK);
if (kr.length) ket = ' Có ' + kr.length + ' bản ghi ĐÃ KẾT THÚC số ' + so + ' (' + [...new Set(kr)].join(', ') + ') – tàu có thể đã kết thúc lượt trước; hãy thêm lượt mới hoặc bỏ chọn "Chưa kết thúc".';
}
return log(['Tìm thấy 0 dòng có ' + d.soDK + ' (đã thử cả theo số).' + ket, 'Kiểm tra lại số ĐKHC / khu vực / "Chưa kết thúc".']);
}
return log(['Tìm thấy ' + rows.length + ' dòng có ' + d.soDK + '. Nhấp đúp đúng dòng đang làm hàng rồi bấm ④.']);
}
const cell = rows[0].querySelector('.InovuaReactDataGrid__cell__content, [role=cell], [role=gridcell], td') || rows[0];
const cr = cell.getBoundingClientRect();
const mo = { bubbles: true, cancelable: true, view: window, clientX: cr.left + 5, clientY: cr.top + 5 };
['mousedown', 'mouseup', 'click', 'mousedown', 'mouseup', 'click'].forEach((t, i) => cell.dispatchEvent(new MouseEvent(t, { ...mo, detail: i < 3 ? 1 : 2 })));
cell.dispatchEvent(new MouseEvent('dblclick', { ...mo, detail: 2 }));
for (let i = 0; i < 12 && !root(); i++) await sleep(300);
if (!root()) {
const sua = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'SỬA' && !b.disabled && b.offsetParent !== null);
if (sua) sua.click();
for (let i = 0; i < 15 && !root(); i++) await sleep(300);
}
if (!root()) return log(['Không tự mở được – nhấp đúp vào dòng ' + d.soDK + ' rồi bấm ④.']);
const h = host(); if (panel.parentElement !== h) h.appendChild(panel);
const L0 = [].concat(typeof ghiChuKhop === 'string' && ghiChuKhop ? ['⚠️ ' + ghiChuKhop] : [], ['Đã mở ' + d.soDK + '. Bấm ' + (d.dieuDong ? '⑤ Tạo điều động & điền.' : '④ Tạo lượt rời & điền.')]);
log(L0.concat(['(đang kiểm tra vị trí tàu mẹ…)']));
try { const w = await kiemTraTauMe(root()); log(L0.concat(w)); } catch (e) { log(L0); }
}
async function waitFor(fn, ms = 3000, step = 80) {
const t0 = Date.now();
while (Date.now() - t0 < ms) { try { const v = fn(); if (v) return v; } catch (e) { } await sleep(step); }
return null;
}
function luotId(rt) {
if (!rt) return '';
const ins = [...rt.querySelectorAll('input')].filter((i) => i.offsetParent !== null && /^ID:/.test(i.value || ''));
ins.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
return ins[0] ? ins[0].value : '';
}
async function clickTab(b) {
if (!b) return;
if (/contained/.test(b.className)) return;
const id0 = luotId(root());
b.click();
await waitFor(() => !b.isConnected || /contained/.test(b.className), 1500, 50);
await waitFor(() => luotId(root()) !== id0, 1200, 50);
await sleep(120);
}
async function chonMenu(re) {
const mi = await waitFor(() => [...document.querySelectorAll('[role=menuitem], li')].find((x) => x.offsetParent !== null && re.test(x.textContent.trim())), 1500, 50);
return mi || null;
}
async function bamTaoTab(mi) {
const n = tabButtons(root()).length;
mi.click();
await waitFor(() => root() && tabButtons(root()).length > n, 3500, 80);
await sleep(200);
}
function toTay(e, ghi) {
if (!e) return;
if (e.dataset.cvhhPh === undefined) e.dataset.cvhhPh = e.placeholder || '';
dau(boxEl(e), { style: { outline: '3px solid #8e24aa', outlineOffset: '-1px' } });
dau(e, { style: { background: '#fff8c5' }, ph: ghi || e.placeholder });
}
async function dienGioDD(rt) {
const e = field(rt, 'Thời gian rời', 'text'); if (!e) return 'không thấy ô';
await setText(e, fmtTG(new Date()));
dau(boxEl(e), { style: { outline: '3px solid #ef6c00', outlineOffset: '-1px' } });
dau(e, { style: { background: '#ffe0b2' } });
return 'giờ hiện tại (ô cam – sửa nếu có thay đổi)';
}
function tabButtons(rt) {
return [...rt.querySelectorAll('button')].filter((b) => b.offsetParent !== null && /^(cấp phép (vào|rời|vào rời)|điều động lần|lần khác)/i.test(b.textContent.trim()))
.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
}
async function tabCuoi(rt) {
const tabs = tabButtons(rt), last = tabs[tabs.length - 1];
if (!last) return null;
await clickTab(last); rt = root();
const laDD = !!findLabel(rt, 'Đến cầu');
return {
ten: last.textContent.trim(),
khu: laDD ? gv(rt, 'Đến cầu', 'select') : (gv(rt, 'Vào cầu', 'select') || gv(rt, 'Rời cầu', 'select')),
viTri: laDD ? gv(rt, 'Vị trí đến', 'select') : gv(rt, 'Vị trí', 'select'),
capMan: gv(rt, 'Cập mạn', 'select', 'last') || gv(rt, 'Cập mạn', 'select', 'first'),
};
}
const kk = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
async function kiemTraTauMe(rt) {
if (!rt) return [];
try {
const tbs = tabButtons(rt);
if (tbs[0]) { await clickTab(tbs[0]); const r0 = root(); nhoDoan(gv(r0, 'Số ĐKHC', 'text'), doanChips(r0).map((c) => soPhao(c.textContent)).filter(Boolean)); rt = r0; }
} catch (e) { }
const t = await tabCuoi(rt);
if (!t || !t.capMan) return ['Vị trí cuối: ' + (t ? t.khu + ' / ' + t.viTri : '?') + ' (không cập mạn)'];
const v = await viTriTauMe(t.capMan);
if (v.err) return ['Tàu mẹ ' + t.capMan + ': ' + v.err];
if (kk(v.vt) === kk(t.viTri)) return ['✓ Tàu mẹ ' + v.ten + ' vẫn ở ' + v.khu + ' / ' + v.vt + ' (khớp bản ghi)'];
return ['⚠️ TÀU MẸ ĐÃ ĐỔI VỊ TRÍ: bản ghi (' + t.ten + ') ghi ' + t.khu + ' / ' + t.viTri + ', CSDL hiện tại ' + v.ten + ' ở ' + v.khu + ' / ' + v.vt + '.',
'   → Có thể cần ĐIỀU ĐỘNG theo tàu mẹ trước khi làm tiếp.'];
}
const gv = (rt, lab, kind, which) => { const e = field(rt, lab, kind, which); return !e ? '' : isRS(e) ? selText(e) : (e.value || '').trim(); };
async function doRutLuong() {
let rt = root(); if (!rt) return log(['Chưa mở bản ghi tàu. Bấm ③ trước.']);
const d = getData(); const L = [];
const run = async (n, f) => { try { L.push(n + ': ' + (await f())); } catch (e) { L.push(n + ': LỖI ' + e.message); } };
const dkForm = gv(rt, 'Số ĐKHC', 'text');
if (d.soDK && norm(dkForm).replace(/[^a-z0-9]/g, '') !== norm(d.soDK).replace(/[^a-z0-9]/g, '')) return log(['⛔ Form đang mở là ' + dkForm + ', không phải ' + d.soDK + '.']);
try { L.push(...doiChieuCSDL(rt, d)); } catch (e) { }
let tabs = tabButtons(rt);
if (tabs.some((b) => /^cấp phép rời$/i.test(b.textContent.trim()))) return log(['⚠️ Tàu này ĐÃ CÓ "CẤP PHÉP RỜI". Kiểm tra lại, script không tạo thêm.']);
await clickTab(tabs[0]); rt = root();
const doanVao = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
const tvVao = gv(rt, 'Số TV', 'text');
if (doanVao.length >= 2) nhoDoan(dkForm, doanVao);
tabs = tabButtons(root());
const last = tabs[tabs.length - 1];
if (!last) return log(['Không thấy các tab cấp phép của bản ghi.']);
await clickTab(last); rt = root();
const laDD = !!findLabel(rt, 'Đến cầu');
const khu = laDD ? gv(rt, 'Đến cầu', 'select') : (gv(rt, 'Vào cầu', 'select') || gv(rt, 'Rời cầu', 'select'));
const viTri = laDD ? gv(rt, 'Vị trí đến', 'select') : gv(rt, 'Vị trí', 'select');
const capMan = gv(rt, 'Cập mạn', 'select', 'last') || gv(rt, 'Cập mạn', 'select', 'first');
L.push('Vị trí cuối (' + last.textContent.trim() + '): ' + (khu || '?') + ' / ' + (viTri || '?') + ' | cập mạn: ' + (capMan || '(không)'));
let khuR = khu, viTriR = viTri;
if (capMan) {
try {
const v = await viTriTauMe(capMan); rt = root();
if (v.err) L.push('Tàu mẹ: ' + v.err);
else if (kk(v.vt) !== kk(viTri)) { khuR = v.khu; viTriR = v.vt; L.push('⚠️ TÀU MẸ ĐÃ ĐỔI VỊ TRÍ → dùng vị trí hiện tại ' + v.khu + ' / ' + v.vt + ' (bản ghi ghi ' + khu + ' / ' + viTri + '). KIỂM TRA LẠI.'); }
else L.push('✓ Tàu mẹ ' + v.ten + ' vẫn ở ' + v.khu + ' / ' + v.vt);
} catch (e) { L.push('Không kiểm tra được vị trí tàu mẹ (' + e.message + ')'); }
}
const moiR = await taoLuotDDTu(last.textContent.trim(), /lượt rời/i);
if (typeof moiR === 'string') return log(L.concat(['⚠️ ' + moiR + ' – bấm tay + → Lượt rời rồi bấm ④ lại.']));
rt = root();
L.push('Tạo tab: ' + moiR.textContent.trim() + ' ✓');
await run('Loại chuyến', () => setRadio(rt, 'Rời')); await sleep(500); rt = root();
if (khuR) await run('Rời cầu/Khu neo', () => setSelect(field(rt, 'Rời cầu', 'select'), khuR));
await sleep(400);
if (viTriR) await run('Vị trí', () => setSelect(field(rt, 'Vị trí', 'select'), viTriR));
if (d.ve) await run('Cảng đến tiếp theo', () => setSelect(field(rt, '+Cảng đến tiếp theo', 'select'), d.ve));
if (capMan) {
await run('Tích Cập mạn', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), true));
await run('Cập mạn', () => setSelect(field(rt, 'Cập mạn', 'select', 'last'), capMan));
}
const tgr = gioRutLuong();
await run('Thời gian rời (+1h10)', () => setText(field(rt, 'Thời gian rời', 'text'), tgr));
await run('Ngày cấp phép', () => setText(field(rt, 'Ngày cấp phép', 'text'), tgr.split(' ')[1]));
if (doanChips(rt).length >= 1) { const gcR = field(rt, 'Ghi chú GP rời', 'text'); if (gcR && gcR.value) await run('Ghi chú GP rời (đoàn: bỏ)', () => setText(gcR, '')); }
const khongHang = !!d.khongHang || (!d.tenHang && !d.soTan && /(kh[ôo]ng|ko)\s*h[àa]ng|r[ỗo]ng/i.test(curTA().value || ''));
const rowBtn = [...rt.querySelectorAll('button')].filter((b) => /^hàng (xếp|dỡ)$/i.test(b.textContent.trim()))[0];
if (khongHang) {
const hp = field(rt, 'Hàng trên phương tiện', 'select');
if (hp && !/không hàng/i.test(gv(rt, 'Hàng trên phương tiện', 'select'))) await run('Hàng trên phương tiện', () => setSelect(hp, 'Không hàng'));
if (rowBtn) { mark(rowBtn, '#e53935'); L.push('⚠️ RỜI KHÔNG HÀNG: lượt mới còn dòng "' + rowBtn.textContent.trim() + '" chép từ lượt trước (viền đỏ) – XOÁ dòng đó trước khi LƯU.'); }
else L.push('Hàng: rời không hàng ✓ (không khai hàng xếp)');
} else if (rowBtn) {
if (!/xếp/i.test(rowBtn.textContent)) { rowBtn.click(); await sleep(300); }
const by = cy(rowBtn.getBoundingClientRect());
const ins = [...rt.querySelectorAll('input')].filter((e) => e.offsetParent !== null && !e.closest('#cvhh-panel') && Math.abs(cy(rect(e)) - by) < 16);
if (d.tenHang) await run('Tên hàng', () => setSelect(ins.find(isRS), d.tenHang));
const tl = labels(rt).find((l) => l.t === 'Tấn:' && Math.abs(cy(l.r) - by) < 16);
const ti = tl && ins.find((e) => !isRS(e) && rect(e).left > tl.r.right - 4);
if (d.soTan) await run('Tấn', () => setText(ti, d.soTan)); else { if (ti) mark(ti, '#e53935'); L.push('Tấn: ⚠️ NHẬP TAY theo biên bản (ô viền đỏ)'); }
} else {
await run('Hàng hóa xếp/dỡ', () => addHangXepDo(rt, 'xếp', d.tenHang, d.soTan));
if (!d.soTan) L.push('Tấn: ⚠️ NHẬP TAY theo biên bản');
}
if (doanVao.length >= 2) {
rt = root();
for (const so of doanVao) if (!doanChips(root()).some((c) => soPhao(c.textContent) === so)) L.push('Đoàn lai: ' + await themPhao(root(), so));
rt = root();
const con = doanChips(rt).map((c) => soPhao(c.textContent));
L.push('Đoàn lai lượt rời: ' + con.join(', ') + (doanVao.every((x) => con.includes(x)) ? ' ✓ đủ ' + doanVao.length : ' ⚠️ THIẾU – thêm tay'));
if (tvVao && gv(rt, 'Số TV', 'text') !== tvVao) await run('Số TV (như lượt vào)', () => setText(field(rt, 'Số TV', 'text'), tvVao));
}
L.push('', 'Kiểm tra lại (Tấn theo biên bản!) rồi bấm LƯU. Sau đó bấm Chép sang qlvr.');
log(L);
}
const VT_URL = 'https://kht1.cangvuhanghaiquangninh.gov.vn/vitritau.aspx';
const LS_VT = 'cvhh_vitritau';
window.addEventListener('message', (ev) => {
if (ev.data && ev.data.cvhhVT && /cangvuhanghaiquangninh\.gov\.vn$/.test(new URL(ev.origin).hostname)) {
try { localStorage.setItem(LS_VT, JSON.stringify(ev.data.cvhhVT)); } catch (e) { }
}
});
function vtCache() {
try { const o = JSON.parse(localStorage.getItem(LS_VT) || 'null'); if (o && Date.now() - o.t < 20 * 60000) return o; } catch (e) { }
return null;
}
async function layViTri(ten) {
try { const v = await viTriTauMe(ten); if (!v.err) return v; if (/trùng tên/.test(v.err)) return v; } catch (e) { /* dùng trang Vị trí tàu */ }
return layViTriKht1(ten);
}
async function layViTriKht1(ten) {
const k = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
let o = vtCache();
let w = null;
if (!o) w = window.open(VT_URL, 'cvhh_vitritau');
if (!o) {
try { const c = await navigator.clipboard.readText(); if (c && c.startsWith('CVHH-VT:')) { const x = JSON.parse(c.slice(8)); if (Date.now() - x.t < 20 * 60000) { o = x; localStorage.setItem(LS_VT, JSON.stringify(x)); } } } catch (e) { }
}
if (!o) {
log(w ? ['Đang lấy vị trí tàu ' + ten + '…', '→ Trên tab "Vị trí tàu tại cảng" vừa mở, bấm nút 🚢 CVHH Nhập liệu (thanh dấu trang).', '  Script sẽ tự điền tiếp khi nhận được vị trí (chờ tối đa 3 phút).']
: ['⚠️ Trình duyệt chặn mở tab. Tự mở: ' + VT_URL, '→ Bấm nút 🚢 CVHH Nhập liệu trên trang đó, rồi quay lại đây bấm ⑤ lại.']);
if (!w) return { err: 'Chưa có vị trí tàu – làm theo hướng dẫn rồi bấm ⑤ lại.', stop: true };
for (let i = 0; i < 180 && !(o = vtCache()); i++) await sleep(1000);
if (!o) return { err: 'Không nhận được vị trí tàu (quá 3 phút). Bấm ⑤ lại.' };
}
const q = k(ten);
let hit = o.ships.filter((s) => k(s.ten) === q);
if (!hit.length) hit = o.ships.filter((s) => k(s.ten).startsWith(q) || q.startsWith(k(s.ten)));
if (!hit.length) { const xs = o.ships.map((s2) => ({ s2, r: tuongDong(s2.ten, ten) })).sort((a, b) => b.r - a.r); if (xs.length && xs[0].r >= 0.8 && !(xs[1] && xs[1].r > xs[0].r - 0.05)) hit = [xs[0].s2]; }
if (hit.length !== 1) return { err: (hit.length ? 'Có ' + hit.length + ' tàu trùng tên "' + ten + '"' : 'Không thấy tàu "' + ten + '" trên trang Vị trí tàu') + ' – chọn Đến cầu / Vị trí đến bằng tay.' };
return hit[0];
}
const p2 = (v) => String(v).padStart(2, '0');
const fmtTG = (x) => p2(x.getHours()) + ':' + p2(x.getMinutes()) + ' ' + p2(x.getDate()) + '/' + p2(x.getMonth() + 1) + '/' + x.getFullYear();
const tanVN = (v) => { const [a, b] = String(v).replace(/\./g, '').split(','); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
function doanChips(rt) {
const lab = labels(rt).find((l) => /^Đoàn lai\s*:?$/.test(l.t)); if (!lab) return [];
const ly = cy(lab.r);
return [...rt.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.closest('#cvhh-panel') && Math.abs(cy(b.getBoundingClientRect()) - ly) < 16 && /[A-ZĐ]{1,3}-?\d{3,5}/.test(b.textContent))
.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
}
const soPhao = (t) => ((t || '').match(/([A-ZĐ]{1,3})-?(\d{3,5})/) || []).slice(1).join('-');
function chiaCap(list) {
const s = [...list].sort((a, b) => (+(a.split('-')[1] || 0)) - (+(b.split('-')[1] || 0)));
const out = []; for (let i = 0; i < s.length; i += 2) out.push(s.slice(i, i + 2)); return out;
}
const tvLuot = (tong, i) => { const p = Math.max(0, tong - 3); return 3 + (i === 0 ? Math.ceil(p / 2) : Math.floor(p / 2)); };
async function xoaPhao(rt, chip) {
const ten = chip.textContent.trim();
const dlgTND = () => [...document.querySelectorAll('.MuiDialog-container')].find((x) => /Phương tiện thủy nội địa TNĐ/i.test(x.innerText || ''));
chip.click();
let dl = null; for (let i = 0; i < 15 && !(dl = dlgTND()); i++) await sleep(200);
if (!dl) return 'không mở được cửa sổ phao – XOÁ TAY ' + ten;
await sleep(400);
const xo = [...dl.querySelectorAll('button')].find((b) => /^x[óo]a$/i.test(b.textContent.trim()));
if (!xo) { const th = [...dl.querySelectorAll('button')].find((b) => /^thoát$/i.test(b.textContent.trim())); if (th) th.click(); return 'không thấy nút XÓA – xoá tay ' + ten; }
const truoc = new Set(document.querySelectorAll('button'));
xo.click(); await waitFor(() => !dlgTND() || [...document.querySelectorAll('button')].some((b) => !truoc.has(b) && b.offsetParent !== null), 1500, 60);
const ok = [...document.querySelectorAll('button')].find((b) => !truoc.has(b) && b.offsetParent !== null && /^(đồng ý|có|ok|xác nhận|yes)$/i.test(b.textContent.trim()));
if (ok) { ok.click(); }
await waitFor(() => !dlgTND(), 2000, 60);
if (dlgTND()) { const th = [...dlgTND().querySelectorAll('button')].find((b) => /^thoát$/i.test(b.textContent.trim())); if (th) th.click(); await sleep(400); }
const con = doanChips(root()).some((c) => c.textContent.trim() === ten);
return con ? 'CHƯA XOÁ ĐƯỢC – xoá tay ' + ten : 'đã bỏ ' + ten + ' khỏi lượt này';
}
const LS_DOAN = 'cvhh_doan_lai';
function nhoDoan(soDK, ds, ghiDe) {
if (!soDK || !ds || (!ghiDe && ds.length < 2) || !ds.length) return;
try { const o = JSON.parse(localStorage.getItem(LS_DOAN) || '{}'); const cu = o[soDK] || []; if (ghiDe || ds.length >= cu.length) { o[soDK] = ds; localStorage.setItem(LS_DOAN, JSON.stringify(o)); } } catch (e) { }
}
const dsTin = (d) => (d && d.doanLai ? [...new Set(d.doanLai.toUpperCase().split(/[,;\s]+/).map(soPhao).filter(Boolean))] : []);
function doanDich(d, co, dk, nhoThu) {
const tin = dsTin(d);
if (tin.length) return { ds: tin, nguon: 'theo tin nhắn' };
const nho = nhoThu || doanDaNho(dk);
if (co.length && nho.length > co.length && co.every((x) => nho.includes(x))) return { ds: nho, nguon: 'đủ đoàn chuyến trước (form chỉ chép ' + co.length + ')' };
if (co.length) return { ds: co, nguon: 'giữ nguyên như chuyến cũ' };
return { ds: nho, nguon: 'đoàn chuyến trước' };
}
async function datDoan(dich, L) {
for (let lap = 0; lap < 10; lap++) {
const thua = doanChips(root()).find((c) => { const so = soPhao(c.textContent); return so && !dich.includes(so); });
if (!thua) break;
const r = await xoaPhao(root(), thua); L.push('  bỏ ' + soPhao(thua.textContent) + ': ' + r);
if (!/^đã bỏ/.test(r)) { mark(thua, '#e53935'); break; }
await sleep(250);
}
for (const so of dich) if (!doanChips(root()).some((c) => soPhao(c.textContent) === so)) { L.push('  ' + await themPhao(root(), so)); await sleep(300); }
const sau = doanChips(root()).map((c) => soPhao(c.textContent)).filter(Boolean);
const dung = sau.length === dich.length && dich.every((x) => sau.includes(x));
L.push(dung ? 'Đoàn lai: ✓ đúng ' + sau.length + ' (' + sau.join(', ') + ')' : '⚠️ Đoàn lai trên form: ' + (sau.join(', ') || 'trống') + ' – cần đúng ' + dich.join(', ') + '. Sửa tay.');
return dung;
}
function doanDaNho(soDK) { try { return (JSON.parse(localStorage.getItem(LS_DOAN) || '{}')[soDK]) || []; } catch (e) { return []; } }
async function themPhao(rt, so) {
const lab = labels(rt).find((l) => /^Đoàn lai\s*:?$/.test(l.t)); if (!lab) return 'không thấy dòng Đoàn lai';
const ly = cy(lab.r);
const plus = [...rt.querySelectorAll('button, svg, [role=button]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.width < 40 && Math.abs(cy(r) - ly) < 16 && r.left > lab.r.right && !/\d/.test(e.textContent || ''); })
.sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left)[0];
if (!plus) return 'không thấy nút + của Đoàn lai';
(plus.closest('button') || plus).click();
const mi = await chonMenu(/PT thủy nội địa/i);
if (!mi) return 'không thấy mục "PT thủy nội địa"';
mi.click();
const dlgTND = () => [...document.querySelectorAll('.MuiDialog-container')].find((x) => /Phương tiện thủy nội địa TNĐ/i.test(x.innerText || ''));
let dl = null; for (let i = 0; i < 15 && !(dl = dlgTND()); i++) await sleep(200);
if (!dl) return 'không mở được cửa sổ thêm phao';
await sleep(400);
const lb = labels(dl).find((l) => /^Chọn tàu/.test(l.t));
const inp = lb && [...dl.querySelectorAll('input')].find((e) => isRS(e) && Math.abs(cy(rect(e)) - cy(lb.r)) < 16);
const thoat = () => { const th = [...dl.querySelectorAll('button')].find((b) => /^thoát$/i.test(b.textContent.trim())); if (th) th.click(); };
if (!inp) { thoat(); return 'không thấy ô Chọn tàu'; }
const r = await setSelect(inp, so, { khongKiem: true });
const sdk = await waitFor(() => [...dl.querySelectorAll('input')].find((e) => !isRS(e) && /\d{3,5}/.test(e.value || '') && norm(e.value).replace(/[^a-z0-9]/g, '') === norm(so).replace(/[^a-z0-9]/g, '')), 2500, 80);
if (!sdk) { thoat(); await sleep(300); return 'không chọn được ' + so + ' (' + r + ')'; }
const ok = [...dl.querySelectorAll('button')].find((b) => /^ok$/i.test(b.textContent.trim()));
if (!ok) { thoat(); return 'không thấy nút OK'; }
const nTruoc = doanChips(root()).length;
ok.click(); await waitFor(() => doanChips(root()).length > nTruoc, 2000, 60);
return doanChips(root()).some((c) => soPhao(c.textContent) === so) ? 'đã thêm ' + so : 'chưa thêm được ' + so;
}
async function kiemTraDoanMoi(d, coTruoc) {
const rt = root(); if (!rt) return [];
const L = [];
const dk = d.soDK || gv(rt, 'Số ĐKHC', 'text');
const co = coTruoc || doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
const { ds, nguon } = doanDich(d, co, dk);
if (!ds.length) return co.length ? ['Đoàn lai: ' + co.join(', ')] : [];
if (dsTin(d).length) nhoDoan(dk, ds, true);
const hien = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
if (hien.length === ds.length && ds.every((x) => hien.includes(x))) { L.push('Đoàn lai: ✓ đúng ' + ds.length + ' (' + ds.join(', ') + ') – ' + nguon); return L; }
L.push('Đoàn lai ' + nguon + ': ' + ds.join(', ') + ' (form đang có: ' + (hien.join(', ') || 'trống') + ')');
await datDoan(ds, L);
return L;
}
const mdTheoHang = (hang, soTan) => { if (soTan) return 'Dỡ hàng'; if (hang == null || !String(hang).trim()) return ''; return /không/i.test(hang) ? 'Xếp hàng' : 'Dỡ hàng'; };
window.cvhhMdTheoHang = mdTheoHang;
const chonLenhCuoi = (dd, cap) => { const c = dd.filter((x) => cap.every((y) => x.chips.includes(y))); return c[c.length - 1] || null; };
window.cvhhChonLenhCuoi = chonLenhCuoi;
async function doDieuDongDoan(d, vtP) {
let rt = root(); const L = [];
const k = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
const dk = gv(rt, 'Số ĐKHC', 'text');
let tabs = tabButtons(rt);
if (tabs.some((b) => /^cấp phép rời$/i.test(b.textContent.trim()))) return log(['⚠️ Tàu đã có CẤP PHÉP RỜI – không điều động nữa.']);
await clickTab(tabs[0]); rt = root();
const ds = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
nhoDoan(dk, ds);
const vao = { khu: gv(rt, 'Vào cầu', 'select') || gv(rt, 'Rời cầu', 'select'), vt: gv(rt, 'Vị trí', 'select'), cap: gv(rt, 'Cập mạn', 'select', 'last'), md: gv(rt, 'Mục đích', 'select'), tv: gv(rt, 'Số TV', 'text'), hang: gv(rt, 'Hàng trên phương tiện', 'select') };
const tong = parseInt(vao.tv, 10) || 0;
const caps = chiaCap(ds);
L.push('Đoàn ' + dk + ': ' + caps.length + ' lệnh (' + caps.map((c) => c.join('+')).join(' | ') + ') → tàu mẹ mới ' + (d.capMan || '?'));
if (tong) L.push('Số TV cả đoàn ' + tong + ' → mỗi lệnh: ' + caps.map((c, i) => tvChia(tong, caps.length, i)).join(' / ') + ' (tàu đẩy 3 + chia đều thuyền viên sà lan)');
const dd = [];
for (const ten of await dsLenhDD()) {
const t = await moLenh(ten);
if (!t) { L.push('⚠️ Không mở được ' + ten + ' để đọc – bỏ qua'); continue; }
const r2 = root();
dd.push({ ten: ten, id: luotId(r2), chips: doanChips(r2).map((c) => soPhao(c.textContent)), den: gv(r2, 'Đến cầu', 'select'), vtDen: gv(r2, 'Vị trí đến', 'select'), cap: gv(r2, 'Cập mạn', 'select', 'last'), md: gv(r2, 'Mục đích', 'select'), tv: gv(r2, 'Số TV', 'text'), hang: gv(r2, 'Hàng trên phương tiện', 'select') });
}
if (dd.some((x) => x.id === 'ID:0')) return log(L.concat(['⚠️ Đang có lệnh điều động CHƯA LƯU (' + dd.filter((x) => x.id === 'ID:0').map((x) => x.ten).join(', ') + '). LƯU hoặc HỦY rồi bấm lại.']));
const vt = await vtP;
if (vt.stop) return;
if (vt.err) L.push('⚠️ Vị trí tàu mẹ mới: ' + vt.err);
else L.push('Vị trí hiện tại ' + vt.ten + ': ' + vt.khu + ' / ' + vt.vt);
const daTao = [];
for (let i = 0; i < caps.length; i++) {
const cap = caps[i];
const src = chonLenhCuoi(dd, cap);
const capHienTai = src ? src.cap : vao.cap;
if (d.capMan && k(capHienTai) === k(d.capMan)) { L.push('• ' + cap.join('+') + ': đã cập mạn ' + d.capMan + (src ? ' (' + src.ten + ')' : '') + ' → bỏ qua, không tạo trùng'); continue; }
if (d.capManCu && capHienTai && k(capHienTai) !== k(d.capManCu)) L.push('⚠️ ' + cap.join('+') + ': tin nhắn ghi chuyển từ ' + d.capManCu + ' nhưng đang cập mạn ' + capHienTai + ' – KIỂM TRA');
const khuR = src ? src.den : vao.khu, vtR = src ? src.vtDen : vao.vt;
const moi = await taoLuotDDTu(src ? src.ten : null);
if (typeof moi === 'string') { L.push('⚠️ ' + cap.join('+') + ': ' + moi); break; }
rt = root();
const ten = moi.textContent.trim(), R = [];
const run = async (n, f) => { try { const r = await f(); if (/CẦN|không|LỖI/i.test(r)) R.push(n + ': ' + r); } catch (e) { R.push(n + ': LỖI ' + e.message); } };
await run('Loại', () => setRadio(rt, 'Điều động')); rt = root();
if (luotId(rt) !== 'ID:0') { L.push('⚠️ ' + ten + ': tab đã đổi – dừng để tránh điền nhầm'); break; }
if (khuR) await run('Rời cầu', () => setSelect(field(rt, 'Rời cầu', 'select'), khuR));
if (vtR) await run('Vị trí', () => setSelect(field(rt, 'Vị trí (', 'select') || field(rt, 'Vị trí', 'select'), vtR));
rt = root();
if (!vt.err) {
await run('Đến cầu', () => setSelect(field(rt, 'Đến cầu', 'select'), vt.khu)); rt = root();
await run('Vị trí đến', () => setSelect(field(rt, 'Vị trí đến', 'select'), vt.vt));
} else { mark(field(rt, 'Đến cầu', 'select'), '#e53935'); mark(field(rt, 'Vị trí đến', 'select'), '#e53935'); }
const mdH = d.capMan ? mdTheoHang(src ? src.hang : vao.hang, d.soTan) : '';
const md = (vt.den && d.mucDichDD) || mdH || (src && src.md) || vao.md;
if (md && norm(gv(rt, 'Mục đích', 'select')) !== norm(md)) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), md));
if (vt.den) { await run('Bỏ tích Cập mạn (không cập mạn tàu nào)', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), false)); rt = root(); }
else if (d.capMan) {
await run('Cập mạn (tích)', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), true)); rt = root();
await run('Cập mạn', () => setSelect(field(rt, 'Cập mạn', 'select', 'last'), d.capMan));
}
for (let n = 0; n < 10; n++) {
const bo = doanChips(root()).find((c) => !cap.includes(soPhao(c.textContent)));
if (!bo) break;
const r = await xoaPhao(root(), bo); if (!/^đã bỏ/.test(r)) { R.push('Đoàn lai: ' + r); mark(bo, '#e53935'); break; }
}
for (const so of cap) if (!doanChips(root()).some((c) => soPhao(c.textContent) === so)) { const r = await themPhao(root(), so); if (!/^đã thêm/.test(r)) R.push('Đoàn lai: ' + r); }
rt = root();
const tvMoi = tong ? String(tvChia(tong, caps.length, i)) : ((src && src.tv) || '');
if (tvMoi && gv(rt, 'Số TV', 'text') !== tvMoi) await run('Số TV', () => setText(field(rt, 'Số TV', 'text'), tvMoi));
await run('Thời gian rời', () => dienGioDD(rt)); rt = root();
for (const [lab, ghi] of [['Số lệnh', 'Số lệnh ĐĐ'], ['Ngày cấp phép', 'hh:mm DD/MM/YYYY'], ['Ghi chú GP rời', 'Ghi chú GP rời']]) {
const e = field(rt, lab, 'text');
if (e) { if (e.value) await setText(e, ''); toTay(e, ghi); }
}
const con = doanChips(rt).map((c) => soPhao(c.textContent));
const ok = cap.every((x) => con.includes(x)) && con.length === cap.length;
L.push((ok ? '✓ ' : '⚠️ ') + ten + ' (chép từ ' + (src ? src.ten : 'CẤP PHÉP VÀO') + '): ' + con.join(' + ') + ' · ' + (khuR || '?') + '/' + (vtR || '?') + ' → ' + (vt.err ? '(chọn tay)' : vt.vt) + (tvMoi ? ' · ' + tvMoi + ' TV' : '') + (md ? ' · ' + md + (mdH ? ' (lệnh cuối ' + ((src ? src.hang : vao.hang) || '?') + ')' : '') : ''));
R.forEach((x) => L.push('   ' + x));
daTao.push(moi);
}
if (daTao.length) {
await clickTab(daTao[0]);
L.push('', '✍ Ở MỖI lệnh vừa tạo: điền Thời gian rời · Số lệnh ĐĐ · Ngày cấp phép · Ghi chú GP rời (ô tím) rồi LƯU.');
}
document.activeElement && document.activeElement.blur && document.activeElement.blur();
log(L);
}
async function doDieuDong() {
let rt = root(); if (!rt) return log(['Chưa mở bản ghi tàu. Bấm ③ trước.']);
const d = getData(); const L = [];
const run = async (n, f) => { try { L.push(n + ': ' + (await f())); } catch (e) { L.push(n + ': LỖI ' + e.message); } };
const dkForm = gv(rt, 'Số ĐKHC', 'text');
if (d.soDK && norm(dkForm).replace(/[^a-z0-9]/g, '') !== norm(d.soDK).replace(/[^a-z0-9]/g, '')) return log(['⛔ Form đang mở là ' + dkForm + ', không phải ' + d.soDK + '.']);
try { L.push(...doiChieuCSDL(rt, d)); } catch (e) { }
const denTP = d.denViTri || '';
let vtP = denTP ? Promise.resolve({ ten: denTP, khu: denTP, vt: d.denVT || '', src: 'tin nhắn', den: true }) : (d.capMan ? layViTri(d.capMan) : null);
if (d.canhBao) L.push('⚠️ ' + d.canhBao);
let NGUYEN = false, dsVao = [], tongVao = 0;
{
const t0 = tabButtons(rt)[0];
let laDoan = doanChips(rt).length >= 2 || /đẩy/i.test(gv(rt, 'Loại phương tiện', 'select') || '');
if (!laDoan && t0) { await clickTab(t0); laDoan = doanChips(root()).length >= 2; rt = root(); }
if (laDoan) {
const vt0 = await (vtP || Promise.resolve({ err: 'tin nhắn không có tàu biển mới' }));
if (vt0.stop) return;
const ng = nguyenDoan(TA('dd').value || curTA().value, vt0);
if (!ng.co) return doDieuDongDoan(d, Promise.resolve(vt0));
NGUYEN = true;
vtP = Promise.resolve(ng.theoTin && !ng.theoViTri
? { err: 'Tin nhắn ghi vào Con Ong / Cặp Tiên nhưng vị trí tàu mẹ hiện tại ' + (vt0.err ? 'chưa lấy được' : 'là ' + vt0.khu + ' / ' + vt0.vt) + ' – chọn Đến cầu / Vị trí đến bằng tay' }
: vt0);
rt = root();
}
}
let tabs = tabButtons(rt);
if (tabs.some((b) => /^cấp phép rời$/i.test(b.textContent.trim()))) return log(['⚠️ Tàu này ĐÃ CÓ "CẤP PHÉP RỜI" – không điều động được nữa. Kiểm tra lại.']);
const last = tabs[tabs.length - 1];
if (!last) return log(['Không thấy các tab cấp phép của bản ghi.']);
await clickTab(last); rt = root();
const laDD = !!findLabel(rt, 'Đến cầu');
const khu = laDD ? gv(rt, 'Đến cầu', 'select') : (gv(rt, 'Vào cầu', 'select') || gv(rt, 'Rời cầu', 'select'));
const viTri = laDD ? gv(rt, 'Vị trí đến', 'select') : gv(rt, 'Vị trí', 'select');
const capCu = gv(rt, 'Cập mạn', 'select', 'last');
const hangCuoi = gv(rt, 'Hàng trên phương tiện', 'select');
let mucDich = gv(rt, 'Mục đích', 'select');
L.push('Tab cuối (' + last.textContent.trim() + '): ' + (khu || '?') + ' / ' + (viTri || '?') + ' | cập mạn: ' + (capCu || '(không)') + ' | ' + (mucDich || ''));
const k = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
const chipsCuoi = doanChips(rt).map((c) => soPhao(c.textContent));
let doan = null;
{
await clickTab(tabs[0]); rt = root();
const ds = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
nhoDoan(dkForm, ds);
const tong = parseInt(gv(rt, 'Số TV', 'text'), 10) || 0;
dsVao = ds; tongVao = tong;
if (NGUYEN) L.push('ĐOÀN ĐI NGUYÊN ĐOÀN (Con Ong / Cặp Tiên): 1 lệnh gồm tàu đẩy + ' + ds.length + ' sà lan (' + ds.join(', ') + ')' + (tong ? ' · Số TV ' + tong : ''));
if (ds.length >= 2 && !NGUYEN) {
const caps = chiaCap(ds);
let idx = 0, luot = 0;
const jCuoi = laDD && chipsCuoi.length ? caps.findIndex((c) => c.length === chipsCuoi.length && c.every((x) => chipsCuoi.includes(x))) : -1;
if (jCuoi >= 0) { idx = (jCuoi + 1) % caps.length; luot = 1; }
if (d.phaoDi) { const want = d.phaoDi.toUpperCase().split(/[,;\s]+/).filter(Boolean).map(soPhao); const j = caps.findIndex((c) => c.every((x) => want.includes(x))); if (j >= 0) idx = j; }
doan = { ds, caps, idx, giu: caps[idx], tong, tv: tvChia(tong, caps.length, idx) };
L.push('ĐOÀN ĐẨY: ' + ds.join(', ') + ' (cả đoàn ' + tong + ' TV) → cặp: ' + caps.map((c) => c.join('+')).join(' | '));
L.push('   Lượt này đi: ' + doan.giu.join(' + ') + ' · Số TV ' + doan.tv + (d.phaoDi ? ' (theo ô "Phao đi lượt này")' : ' (tự chia – sửa ô "Phao đi lượt này" nếu cần)'));
}
await clickTab(last); rt = root();
}
if (d.capManCu && capCu && k(d.capManCu) !== k(capCu)) L.push('⚠️ Tin nhắn ghi chuyển từ ' + d.capManCu + ' nhưng tab cuối cập mạn ' + capCu + ' – KIỂM TRA LẠI.');
if (!d.capMan && !denTP && (doan || NGUYEN) && capCu) { d.capMan = capCu; L.push('Tàu mẹ (theo tab cuối): ' + capCu); }
if (!vtP) vtP = d.capMan ? layViTri(d.capMan) : Promise.resolve({ err: 'tin nhắn không có tàu biển mới – chọn Đến cầu / Vị trí đến bằng tay' });
const vt = await vtP;
if (vt.stop) return;
rt = root(); if (!rt) return log(['Form đã đóng – mở lại tàu (③) rồi bấm ⑤.']);
if (vt.err) L.push('⚠️ ' + vt.err);
else if (vt.den) L.push('Đích điều động (theo tin): ' + vt.khu + ' · không cập mạn tàu nào · Mục đích Chờ kế hoạch');
else L.push('Vị trí hiện tại tàu mẹ ' + vt.ten + ' (' + (vt.src || 'trang Vị trí tàu') + '): ' + vt.khu + ' / ' + vt.vt);
let vCu = null;
if (d.capManCu && denTP) { try { vCu = await layViTri(d.capManCu); rt = root(); } catch (e) { vCu = { err: e.message }; } if (vCu && vCu.err) { L.push('Vị trí ' + d.capManCu + ': ' + vCu.err + ' (dùng vị trí tab cuối)'); vCu = null; } }
const nguon = NGUYEN && chipsCuoi.length < dsVao.length ? tabs[0] : last;
const tabMoi = await taoLuotDDTu(nguon.textContent.trim(), /^điều động$/i);
if (typeof tabMoi === 'string') return log(L.concat(['⚠️ ' + tabMoi + ' – bấm tay + → Điều động rồi bấm lại.']));
rt = root();
L.push('Tạo tab: ' + tabMoi.textContent.trim() + ' ✓');
await run('Loại chuyến', () => setRadio(rt, 'Điều động')); await sleep(500); rt = root();
let khuR = khu, viTriR = viTri;
if (vCu && vCu.vt) { if (k(vCu.vt) !== k(viTri)) { khuR = vCu.khu; viTriR = vCu.vt; L.push('⚠️ ' + d.capManCu + ' hiện ở ' + vCu.khu + ' / ' + vCu.vt + ' (tab cuối ghi ' + (khu || '?') + ' / ' + (viTri || '?') + ') → Rời cầu theo vị trí hiện tại. KIỂM TRA.'); } else L.push('✓ ' + d.capManCu + ' vẫn ở ' + vCu.khu + ' / ' + vCu.vt + ' → Rời cầu/Vị trí'); }
if (khuR) await run('Rời cầu/Khu neo', () => setSelect(field(rt, 'Rời cầu', 'select'), khuR));
await sleep(400);
if (viTriR) await run('Vị trí (rời)', () => setSelect(field(rt, 'Vị trí (', 'select') || field(rt, 'Vị trí', 'select'), viTriR));
await sleep(300);
if (!vt.err) {
await run('Đến cầu/Khu neo', () => setSelect(field(rt, 'Đến cầu', 'select'), vt.khu)); await sleep(500); rt = root();
if (vt.vt) await run('Vị trí đến', () => setSelect(field(rt, 'Vị trí đến', 'select'), vt.vt));
else { const vd = field(rt, 'Vị trí đến', 'select'); if (vd && !gv(rt, 'Vị trí đến', 'select')) { mark(vd, '#e53935'); L.push('Vị trí đến: ⚠️ chọn tay nếu ' + vt.khu + ' có vị trí cụ thể'); } }
if (denTP && norm(gv(rt, 'Đến cầu', 'select')) .indexOf(norm(denTP).replace(/\s+/g, ' ')) < 0) { mark(field(rt, 'Đến cầu', 'select'), '#e53935'); L.push('Đến cầu: ⚠️ chưa chọn được "' + denTP + '" – chọn tay (ô viền đỏ)'); }
} else { mark(field(rt, 'Đến cầu', 'select'), '#e53935'); mark(field(rt, 'Vị trí đến', 'select'), '#e53935'); }
if (denTP) { await run('Bỏ tích Cập mạn (không cập mạn tàu nào)', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), false)); rt = root(); mucDich = d.mucDichDD || 'Chờ kế hoạch'; }
if (d.capMan) await run('Tích Cập mạn', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), true));
if (d.capMan && k(gv(rt, 'Cập mạn', 'select', 'last')) !== k(d.capMan)) await run('Cập mạn (dưới)', () => setSelect(field(rt, 'Cập mạn', 'select', 'last'), d.capMan));
if (d.capMan && !vt.err) { const m2 = mdTheoHang(hangCuoi, d.soTan); if (m2) { mucDich = m2; L.push('Mục đích: lệnh cuối ' + (hangCuoi || '?') + (d.soTan ? ', tin nêu ' + d.soTan + ' tấn' : '') + ' → ' + m2); } }
if (mucDich && norm(gv(rt, 'Mục đích', 'select')) !== norm(mucDich)) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), mucDich));
const tg = new Date(Date.now() + 70 * 60000);
const tgr = fmtTG(tg), ncp = fmtTG(new Date(tg.getTime() - 3 * 60000));
await run('Thời gian rời (giờ hiện tại)', () => dienGioDD(rt));
for (const [lab, ghi] of [['Ngày cấp phép', 'hh:mm DD/MM/YYYY'], ['Số lệnh', '⚠ NHẬP SỐ LỆNH ĐĐ']]) {
const e = field(rt, lab, 'text'); if (e) { if (e.value) await setText(e, ''); toTay(e, ghi); }
}
L.push('Thời gian rời: giờ HIỆN TẠI (ô cam, sửa nếu cần) · Ngày cấp phép · Số lệnh ĐĐ: ⚠️ ĐỂ TRỐNG – NHẬP TAY (ô tô tím/vàng)');
if (doan) {
for (let lap = 0; lap < 8; lap++) {
rt = root();
const bo = doanChips(rt).find((c) => !doan.giu.includes(soPhao(c.textContent)));
if (!bo) break;
const r = await xoaPhao(rt, bo); L.push('Đoàn lai: ' + r);
if (!/^đã bỏ/.test(r)) { mark(bo, '#e53935'); break; }
}
rt = root();
const con = doanChips(rt).map((c) => soPhao(c.textContent));
L.push('Đoàn lai còn: ' + (con.join(', ') || '(trống)') + (doan.giu.every((x) => con.includes(x)) && con.length === doan.giu.length ? ' ✓' : ' ⚠️ KIỂM TRA'));
if (doan.tong > 3) await run('Số TV (' + doan.tong + ' cả đoàn → lượt này)', () => setText(field(rt, 'Số TV', 'text'), String(doan.tv)));
else L.push('Số TV: ⚠️ không đọc được số TV cả đoàn – điền tay');
const gc = field(rt, 'Ghi chú GP rời', 'text');
if (gc && !d.soTan) { await run('Ghi chú GP rời', () => setText(gc, '??H?? RA NEO GẦN ' + (vt.vt || viTri || ''))); mark(gc, '#e53935'); L.push('Ghi chú GP rời: ⚠️ thay ??H?? bằng GIỜ ra neo (vd 14H00 RA NEO GẦN HN1-7)'); }
}
if (NGUYEN) {
rt = root();
for (const so of dsVao) if (!doanChips(root()).some((c) => soPhao(c.textContent) === so)) L.push('Đoàn lai: ' + await themPhao(root(), so));
rt = root();
const con = doanChips(rt).map((c) => soPhao(c.textContent));
L.push('Đoàn lai: ' + con.join(', ') + (dsVao.every((x) => con.includes(x)) ? ' ✓ đủ ' + dsVao.length + ' sà lan' : ' ⚠️ THIẾU – thêm tay'));
if (tongVao) await run('Số TV (cả đoàn)', () => setText(field(rt, 'Số TV', 'text'), String(tongVao)));
}
let tenChon = d.tenHang || '';
const rowBtn = [...rt.querySelectorAll('button')].filter((b) => /^hàng (xếp|dỡ)$/i.test(b.textContent.trim()))[0];
if (rowBtn) {
if (!/dỡ/i.test(rowBtn.textContent)) { rowBtn.click(); await sleep(300); }
const by = cy(rowBtn.getBoundingClientRect());
const ins = [...rt.querySelectorAll('input')].filter((e) => e.offsetParent !== null && !e.closest('#cvhh-panel') && Math.abs(cy(rect(e)) - by) < 16);
if (d.tenHang) await run('Tên hàng', () => setSelect(ins.find(isRS), d.tenHang));
tenChon = selText(ins.find(isRS)) || tenChon;
const tl = labels(rt).find((l) => l.t === 'Tấn:' && Math.abs(cy(l.r) - by) < 16);
const ti = tl && ins.find((e) => !isRS(e) && rect(e).left > tl.r.right - 4);
if (d.soTan) await run('Tấn', () => setText(ti, d.soTan));
} else if (d.soTan) {
await run('Hàng hóa xếp/dỡ', () => addHangXepDo(rt, 'dỡ', d.tenHang, d.soTan));
const rb = [...rt.querySelectorAll('button')].filter((b) => /^hàng (xếp|dỡ)$/i.test(b.textContent.trim()))[0];
if (rb) { const by = cy(rb.getBoundingClientRect()); const s2 = [...rt.querySelectorAll('input')].filter((e) => e.offsetParent !== null && isRS(e) && Math.abs(cy(rect(e)) - by) < 16)[0]; tenChon = selText(s2) || tenChon; }
}
if (d.soTan) await run('Ghi chú GP rời', () => setText(field(rt, 'Ghi chú GP rời', 'text'), ('PHƯƠNG TIỆN CHỞ ' + tanVN(d.soTan) + ' TẤN ' + tenChon).trim().toUpperCase()));
document.activeElement && document.activeElement.blur && document.activeElement.blur();
L.push('', 'Nhập SỐ LỆNH ĐĐ, kiểm tra lại rồi bấm LƯU. (Điều động: không khai qlvr)');
log(L);
}
function laDoanDay(rt) {
if (!rt) return false;
return doanChips(rt).length >= 2 || /đẩy/i.test(gv(rt, 'Loại phương tiện', 'select') || '');
}
const tvChia = (tong, k, i) => { const p = Math.max(0, tong - 3); return 3 + Math.floor(p / k) + (i < p % k ? 1 : 0); };
function timPlusTab(rt) {
const t = tabButtons(rt), last = t[t.length - 1]; if (!last) return null;
const lr = last.getBoundingClientRect();
const idIn = [...rt.querySelectorAll('input')].find((i) => /^ID:/.test(i.value || '') && Math.abs(cy(i.getBoundingClientRect()) - cy(lr)) < 18);
const bound = idIn ? idIn.getBoundingClientRect().left : lr.right + 60;
const c = [...rt.querySelectorAll('button, [role=button], svg')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.width < 40 && Math.abs(cy(r) - cy(lr)) < 18 && r.left >= lr.right - 2 && r.right <= bound + 2; })[0];
return c ? (c.closest('button') || c) : null;
}
const tabDangMo = (rt) => tabButtons(rt).find((b) => /contained/.test(b.className));
const tenTab = (b) => b.textContent.trim();
const soLan = (t) => { const m = String(t).match(/(\d+)\s*$/); return m ? +m[1] : 0; };
const itemsMenuLenh = () => [...document.querySelectorAll('[role=menuitem]')].filter((x) => x.offsetParent !== null && /^điều động lần\s*\d+$/i.test(x.textContent.trim()));
const coMenuMo = () => document.querySelectorAll('.MuiMenu-root').length > 0;
async function dongMenuLenh() {
for (let k = 0; k < 3 && coMenuMo(); k++) {
document.querySelectorAll('.MuiMenu-root .MuiBackdrop-root').forEach((b) => b.click());
if (await waitFor(() => !coMenuMo(), 900, 50)) break;
document.querySelectorAll('.MuiMenu-root ul, .MuiMenu-root [role=menu]').forEach((u) => u.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, which: 27, bubbles: true })));
await waitFor(() => !coMenuMo(), 700, 50);
}
}
async function moMenuLenh() {
const rt = root(); if (!rt) return false;
const t = tabButtons(rt); if (t.length < 3) return false;
const nut = t[1]; if (/^cấp phép/i.test(tenTab(nut))) return false;
if (coMenuMo()) await dongMenuLenh();
nut.click();
return !!(await waitFor(() => itemsMenuLenh().length > 0, 1200, 50));
}
async function dsLenhDD() {
if (coMenuMo()) await dongMenuLenh();
const rt = root(); if (!rt) return [];
const ten = new Set(tabButtons(rt).map(tenTab).filter((x) => /^điều động lần/i.test(x)));
if (await moMenuLenh()) { itemsMenuLenh().forEach((x) => ten.add(x.textContent.trim())); await dongMenuLenh(); }
return [...ten].sort((a, b) => soLan(a) - soLan(b));
}
const dangChon = (ten) => { const r = root(); return !!(r && tabButtons(r).find((b) => tenTab(b) === ten && /contained/.test(b.className))); };
async function moLenh(ten) {
let rt = root(); if (!rt) return null;
if (coMenuMo()) await dongMenuLenh();
if (!/^điều động lần/i.test(ten)) { const b = tabButtons(rt).find((x) => tenTab(x) === ten); if (!b) return null; await clickTab(b); return tabButtons(root()).find((x) => tenTab(x) === ten) || b; }
if (dangChon(ten)) return tabButtons(root()).find((x) => tenTab(x) === ten);
const id0 = luotId(rt);
const vis = tabButtons(rt).find((b) => tenTab(b) === ten);
if (vis) {
vis.click();
await waitFor(() => dangChon(ten) || itemsMenuLenh().length > 0, 900, 50);
} else if (!(await moMenuLenh())) return null;
if (itemsMenuLenh().length) {
const it = itemsMenuLenh().find((x) => x.textContent.trim() === ten);
if (!it) { await dongMenuLenh(); return null; }
it.click();
}
if (!await waitFor(() => dangChon(ten), 2500, 60)) return null;
await waitFor(() => luotId(root()) !== id0, 1500, 50);
await sleep(200);
return tabButtons(root()).find((x) => tenTab(x) === ten) || null;
}
async function taoLuotDDTuVao() { return taoLuotDDTu(null); }
async function taoLuotDDTu(tenNguon, menuRe) {
menuRe = menuRe || /^điều động$/i;
const laRoi = /rời/i.test(String(menuRe));
let rt = root();
const nguon = tenNguon ? await moLenh(tenNguon) : tabButtons(rt)[0];
if (!nguon) return 'không thấy / không mở được tab ' + (tenNguon || 'CẤP PHÉP VÀO');
if (!tenNguon) await clickTab(nguon);
rt = root();
if (!dangChon(tenTab(nguon))) return 'không mở được tab ' + tenTab(nguon);
if (luotId(rt) === 'ID:0') return 'tab ' + nguon.textContent.trim() + ' chưa LƯU';
const plus = timPlusTab(rt); if (!plus) return 'không thấy nút "+"';
const n = tabButtons(rt).length, truoc = tabButtons(rt).map((b) => b.textContent.trim());
const coMoi = () => { const r = root(); if (!r) return false; const t = tabButtons(r); return t.length > n || t.some((b) => !truoc.includes(b.textContent.trim())) || (luotId(r) === 'ID:0' && t.length >= n); };
if (coMenuMo()) await dongMenuLenh();
plus.click();
const mi = await chonMenu(menuRe);
if (!mi) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })); return 'nút "+" không mở menu ' + (laRoi ? 'Lượt rời' : 'Điều động'); }
mi.click();
if (!await waitFor(coMoi, 7000, 80)) return 'không thấy tab mới (đã bấm + → ' + (laRoi ? 'Lượt rời' : 'Điều động') + ', chờ 7s)';
await sleep(250);
const tm = tabButtons(root()), tabMoi = tm.filter((b) => !truoc.includes(b.textContent.trim()));
const moi = laRoi ? (tm.find((b) => /^cấp phép rời$/i.test(b.textContent.trim())) || tm.slice(-1)[0]) : (tabMoi.slice(-1)[0] || tm.slice(-1)[0]);
for (let k = 0; k < 3; k++) {
moi.click();
await waitFor(() => /contained/.test(moi.className) && luotId(root()) === 'ID:0', 1500, 60);
if (/contained/.test(moi.className) && luotId(root()) === 'ID:0') break;
}
if (!(/contained/.test(moi.className) && luotId(root()) === 'ID:0')) return 'không mở được tab mới (ID:0) – dừng để tránh điền nhầm';
await sleep(150);
return moi;
}
async function doTachDoan() {
let rt = root(); if (!rt) return log(['⚠️ Mở bản ghi tàu đẩy (đã LƯU lượt vào) trước.']);
const L = [];
const dk = gv(rt, 'Số ĐKHC', 'text');
if (KIEU === 'dd' && nguyenDoan(TA('dd').value).theoTin) return log(['⛔ Tin nhắn ghi đoàn vào Con Ong / Cặp Tiên → đi NGUYÊN ĐOÀN, chỉ làm 1 lệnh.', 'Bấm "Tạo điều động & điền" (không tách đoàn).']);
if (tabButtons(rt).some((b) => /^cấp phép rời$/i.test(b.textContent.trim()))) return log(['⚠️ Tàu đã có CẤP PHÉP RỜI – không tách điều động nữa.']);
if (KIEU === 'dd') {
const dd0 = getData();
if (dd0 && (dd0.capMan || dd0.denViTri)) {
const vtP0 = dd0.denViTri ? Promise.resolve({ ten: dd0.denViTri, khu: dd0.denViTri, vt: dd0.denVT || '', src: 'tin nhắn', den: true }) : layViTri(dd0.capMan);
return doDieuDongDoan(dd0, vtP0);
}
}
await clickTab(tabButtons(rt)[0]); rt = root();
if (luotId(rt) === 'ID:0') return log(['⚠️ Lượt VÀO chưa LƯU. Bấm LƯU trước, rồi bấm "Tách điều động đoàn".']);
const ds = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
if (ds.length < 2) return log(['⚠️ Lượt vào có ' + ds.length + ' sà lan trong Đoàn lai – không có gì để tách.']);
nhoDoan(dk, ds);
const khu = gv(rt, 'Vào cầu', 'select') || gv(rt, 'Rời cầu', 'select');
const viTri = gv(rt, 'Vị trí', 'select');
const capMan = gv(rt, 'Cập mạn', 'select', 'last');
const mucDich = gv(rt, 'Mục đích', 'select');
const tong = parseInt(gv(rt, 'Số TV', 'text'), 10) || 0;
const caps = chiaCap(ds);
L.push('Đoàn ' + dk + ': tàu đẩy + ' + ds.length + ' sà lan → ' + caps.length + ' lệnh (' + caps.map((c) => c.join('+')).join(' | ') + ')');
if (tong) L.push('Số TV cả đoàn ' + tong + ' → mỗi lệnh: ' + caps.map((c, i) => tvChia(tong, caps.length, i)).join(' / '));
const daCo = new Set();
for (const ten of await dsLenhDD()) {
if (!await moLenh(ten)) continue;
const cc = doanChips(root()).map((c) => soPhao(c.textContent));
const j = caps.findIndex((c) => c.length === cc.length && c.every((x) => cc.includes(x)));
if (j >= 0) daCo.add(j);
}
const canTao = caps.map((c, i) => i).filter((i) => !daCo.has(i));
if (daCo.size) L.push('Đã có lệnh cho: ' + [...daCo].map((i) => caps[i].join('+')).join(' | ') + ' → bỏ qua');
if (!canTao.length) return log(L.concat(['✓ Đã tách đủ ' + caps.length + ' lệnh – không tạo thêm.']));
const daTao = [];
for (const i of canTao) {
const cap = caps[i];
const moi = await taoLuotDDTuVao();
if (typeof moi === 'string') { L.push('⚠️ Lệnh ' + cap.join('+') + ': ' + moi); break; }
rt = root();
const ten = moi.textContent.trim();
const R = [];
const run = async (n, f) => { try { const r = await f(); if (/CẦN|không|LỖI/i.test(r)) R.push(n + ': ' + r); } catch (e) { R.push(n + ': LỖI ' + e.message); } };
await run('Loại', () => setRadio(rt, 'Điều động')); rt = root();
if (luotId(rt) !== 'ID:0') { L.push('⚠️ ' + ten + ': tab đã đổi – dừng để tránh điền nhầm'); break; }
if (khu) await run('Rời cầu', () => setSelect(field(rt, 'Rời cầu', 'select'), khu));
if (viTri) await run('Vị trí', () => setSelect(field(rt, 'Vị trí (', 'select') || field(rt, 'Vị trí', 'select'), viTri));
if (khu) await run('Đến cầu', () => setSelect(field(rt, 'Đến cầu', 'select'), khu));
rt = root();
if (viTri) await run('Vị trí đến', () => setSelect(field(rt, 'Vị trí đến', 'select'), viTri));
if (mucDich) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), mucDich));
if (capMan) {
await run('Cập mạn (tích)', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), true)); rt = root();
await run('Cập mạn', () => setSelect(field(rt, 'Cập mạn', 'select', 'last'), capMan));
}
for (let k = 0; k < 10; k++) {
const bo = doanChips(root()).find((c) => !cap.includes(soPhao(c.textContent)));
if (!bo) break;
const r = await xoaPhao(root(), bo);
if (!/^đã bỏ/.test(r)) { R.push('Đoàn lai: ' + r); mark(bo, '#e53935'); break; }
}
for (const so of cap) if (!doanChips(root()).some((c) => soPhao(c.textContent) === so)) { const r = await themPhao(root(), so); if (!/^đã thêm/.test(r)) R.push('Đoàn lai: ' + r); }
rt = root();
if (tong) await run('Số TV', () => setText(field(rt, 'Số TV', 'text'), String(tvChia(tong, caps.length, i))));
await run('Thời gian rời', () => dienGioDD(rt)); rt = root();
for (const [lab, ghi] of [['Số lệnh', 'Số lệnh ĐĐ'], ['Ngày cấp phép', 'hh:mm DD/MM/YYYY'], ['Ghi chú GP rời', 'vd 21H00 RA NEO ' + (viTri || '')]]) {
const e = field(rt, lab, 'text');
if (e) { if (e.value) await setText(e, ''); toTay(e, ghi); }
}
const con = doanChips(rt).map((c) => soPhao(c.textContent));
const ok = cap.every((x) => con.includes(x)) && con.length === cap.length;
L.push((ok ? '✓ ' : '⚠️ ') + ten + ': tàu đẩy + ' + con.join(' + ') + (tong ? ' · ' + tvChia(tong, caps.length, i) + ' TV' : '') + (ok ? '' : ' – KIỂM TRA đoàn lai'));
R.forEach((x) => L.push('   ' + x));
daTao.push(moi);
}
if (daTao.length) {
await clickTab(daTao[0]);
L.push('', '✍ Ở MỖI lệnh vừa tạo: điền 4 ô tô tím (Thời gian rời · Số lệnh ĐĐ · Ngày cấp phép · Ghi chú GP rời) rồi bấm LƯU.');
if (daTao.length > 1) L.push('→ Lưu xong 1 lệnh, bấm sang tab lệnh kế tiếp. Nếu tab nào biến mất sau khi LƯU, bấm lại "Tách điều động đoàn" – script chỉ tạo lệnh còn thiếu.');
}
document.activeElement && document.activeElement.blur && document.activeElement.blur();
log(L);
}
function selText(e) { return e ? (((rsContainer(e).querySelector('[class*="singleValue"]') || {}).textContent) || '').trim() : ''; }
async function doExport() {
let rt = root(); if (!rt) return log(['Chưa mở form.']);
const tabs0 = tabButtons(rt);
const dangMo = tabs0.find((b) => /contained/.test(b.className));
const tabRoi = tabs0.find((b) => /^cấp phép rời$/i.test(b.textContent.trim()));
const tabVao = tabs0.find((b) => /^cấp phép vào/i.test(b.textContent.trim())) || tabs0[0];
let chepRoi = false;
if (dangMo && dangMo === tabRoi) chepRoi = true;
else if (dangMo && /điều động/i.test(dangMo.textContent)) chepRoi = !!tabRoi;
if (tabs0.length > 1) { await clickTab(chepRoi ? tabRoi : tabVao); rt = root(); }
const g = (lab, kind) => { const e = field(rt, lab, kind); return !e ? '' : isRS(e) ? selText(e) : (e.value || '').trim(); };
const rl = [...rt.querySelectorAll('label')].find((l) => l.querySelector('input[type=radio]:checked'));
const hang = [...rt.querySelectorAll('button')].filter((b) => /^hàng (xếp|dỡ)$/i.test(b.textContent.trim()))[0];
let tenHang = '', soTan = '';
if (hang) {
const by = cy(hang.getBoundingClientRect());
const ins = [...rt.querySelectorAll('input')].filter((e) => e.offsetParent !== null && !e.closest('#cvhh-panel')).filter((e) => Math.abs(cy(rect(e)) - by) < 16);
tenHang = selText(ins.find(isRS));
const tl = labels(rt).find((l) => l.t === 'Tấn:' && Math.abs(cy(l.r) - by) < 16);
const ti = tl && ins.find((e) => !isRS(e) && rect(e).left > tl.r.right - 4); soTan = ti ? ti.value.trim() : '';
}
const d = {
v: 1, soDK: g('Số ĐKHC', 'text'), tenPT: g('Tên phương tiện', 'text'), thuyenTruong: g('T. trưởng', 'text'), soTV: g('Số TV', 'text'),
loai: rl ? rl.textContent.trim() : '', khu: g('Vào cầu', 'select') || g('Rời cầu', 'select'), viTri: g('Vị trí', 'select'),
tgVao: g('Thời gian vào', 'text'), tgRoi: g('Thời gian rời', 'text'), tenHang, soTan,
cap: g('Cấp phương tiện', 'select'), loaiPT: g('Loại phương tiện', 'select'), congDung: g('Công dụng', 'select'), chuPT: g('+Chủ phương tiện', 'select'),
capMan: tkChiTiet(rt).capMan,
};
{ const ph = layPhien(); d.ma = layMa(); d.t = Date.now(); d.ph = ph ? ph.het : 0; d.u = ph ? ph.u : ''; }
if (/điều động/i.test(d.loai)) return log(['⚠️ Lượt điều động không cần chép sang qlvr. Bấm tab CẤP PHÉP VÀO hoặc CẤP PHÉP RỜI rồi bấm lại.']);
if (chepRoi) { d.loai = 'Rời'; d.khu = g('Rời cầu', 'select') || d.khu; d.tgVao = ''; }
const txt = 'CVHH-QLVR:' + JSON.stringify(d);
let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {}
if (d.soDK) window.open('https://qlvr.vimawa.gov.vn/group/lich_su_mien_giam_tthc?keywords=' + encodeURIComponent(d.soDK) + '&_pagging=first&_rows=15&_page=1', '_blank');
log([(chepRoi ? 'Chép lượt RỜI' : 'Chép lượt VÀO' + (/rời/i.test(d.loai) ? ' + RỜI' : '')) + ' sang qlvr.', ok ? '📤 Đã chép và mở qlvr (tab mới, đã tìm ' + d.soDK + '). Ở đó: chọn chuyến mẫu → ≡ → Sao chép → ở tab mới bấm nút 🚢 CVHH Nhập liệu.' : '⚠️ Không chép tự động được. Bôi đen dòng dưới rồi Ctrl+C:', '',
'Tàu ' + d.soDK + ' | ' + d.loai + ' | ' + d.viTri + ' ' + d.khu + ' | vào ' + (d.tgVao || '-') + ' | rời ' + (d.tgRoi || '-') + ' | ' + (soTan ? tenHang + ' ' + soTan + ' tấn' : 'không hàng'),
ok ? '' : txt]);
}
setInterval(() => { const ok = !!root() || !!listFilter(); btn.style.display = ok ? 'block' : 'none'; if (!ok && panel) panel.style.display = 'none'; else if (panel && panel.style.display !== 'none' && panel.parentElement !== host()) host().appendChild(panel); refreshActions(); }, 1000);
window.cvhhDoanDich = (d, co, nho) => doanDich(d, co, d.soDK, nho || []).ds; window.cvhhKieu = (x) => kieuTin(x); window.cvhhCoKhop = (a, b) => coKhop(a, b); window.cvhhDoiChieu = (d) => doiChieuCSDL(root(), d || {}); window.cvhhTaiKhop = (a, b) => taiKhop(a, b); window.cvhhSoVN = (x) => soVN(x); window.cvhhNguyenDoan = (a, b) => nguyenDoan(a, b); window.cvhhParse = parse;
window.cvhhLocate = () => {
const rt = root(); if (!rt) return 'Chưa mở form';
const ttLab = findLabel(rt, 'T. trưởng');
const map = {
'Chọn phương tiện': field(rt, 'Chọn phương tiện', 'select'),
'T. trưởng': field(rt, 'T. trưởng', 'text'),
'Phone TT': field(rt, 'Phone', 'text', 'first', ttLab),
'Số TV': field(rt, 'Số TV', 'text'),
'Chủ PT': field(rt, '+Chủ phương tiện', 'select'),
'Khai thác': field(rt, '+Khai thác', 'select'),
'Đại lý': field(rt, '+Đại lý', 'select'),
'Mục đích': field(rt, 'Mục đích', 'select'),
'Cập mạn (tích)': field(rt, 'Cập mạn', 'checkbox', 'last'),
'Cập mạn': field(rt, 'Cập mạn', 'select', 'last'),
'Hàng trên PT': field(rt, 'Hàng trên phương tiện', 'select'),
'Tên hàng': field(rt, '+Tên hàng', 'select'),
'Số tấn': field(rt, 'Số tấn', 'text'),
'Thời gian': field(rt, 'Thời gian', 'text'),
'Ghi chú': field(rt, 'Ghi chú:', 'text'),
};
const radios = ['Vào + Rời', 'Vào', 'Rời', 'Điều động'].map((t) => t + ':' + !![...rt.querySelectorAll('label')].find((l) => l.textContent.trim() === t && l.querySelector('input[type=radio]')));
return Object.entries(map).map(([k, e]) => { if (e) mark(e, '#1e88e5'); return k + ' -> ' + (e ? (e.id || e.type) + ' = "' + (isRS(e) ? rsContainer(e).textContent : e.value) + '"' : 'KHÔNG THẤY'); }).concat(radios).join('\n');
};
})();
window.__cvhhV=V;setTimeout(function(){var b=document.getElementById('cvhh-btn');if(b&&b.style.display!=='none')b.click();},1200);
})();