(function () {
  'use strict';
  // ================= BẢO MẬT: MÃ CẤP QUYỀN (người cấp: chủ ứng dụng) =================
  // Mã = dữ liệu (tài khoản csdltau, họ tên, hạn dùng) + chữ ký số ECDSA P-256.
  // Script chỉ có KHOÁ CÔNG KHAI để kiểm tra; khoá bí mật để ký nằm ở trang cấp quyền của chủ ứng dụng.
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
  // qlvr KHÔNG có quyền riêng: chỉ chạy với phiếu vừa chép từ csdltau (trong 30 phút, đang đăng nhập, mã hợp lệ)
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
  try { localStorage.removeItem('cvhh_ma_cap_quyen'); } catch (e) { } // không giữ quyền trên qlvr
  if (window.__cvhhQlvr) return;
  window.__cvhhQlvr = true;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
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

  // Danh sách đang mở có đúng là của ô này không (nằm ngay dưới/trên ô)
  // strict = chỉ xét vị trí (khi script tự mở); không strict = tin cú bấm chuột thật của người dùng
  function ddBelongs(comp, strict) {
    const s = searchBox(); if (!s) return false;
    if (!strict && window.__cvhhLastClick && comp.contains(window.__cvhhLastClick)) return true;
    const box = (comp.querySelector('.n-input') || comp).getBoundingClientRect(), r = s.getBoundingClientRect();
    return Math.abs(r.left - box.left) < 60 && (Math.abs(r.top - box.bottom) < 90 || Math.abs(box.top - r.bottom) < 400);
  }
  function closeDD() { document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); document.body.click(); }
  // khop(prefix): chuỗi -> so đầu chuỗi; hàm -> tự so (dùng cho so khớp CHÍNH XÁC)
  const khop = (prefix) => (typeof prefix === 'function' ? prefix : (t) => norm(t).indexOf(norm(prefix)) === 0);
  const dungHet = (want) => (t) => norm(t).replace(/\s/g, '') === norm(want).replace(/\s/g, '');
  async function selectIn(comp, query, prefix) {
    const ok = khop(prefix);
    const sb = searchBox(); sb.focus(); fireText(sb, query); enter(sb);
    // chờ kết quả lọc có mục khớp (tối đa 1,8 giây) thay vì chờ cố định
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
  // trả về kết quả ngay; nếu cần người bấm thì đăng ký chờ ở nền (không chặn các bước khác)
  async function pick(compName, label, query, prefix, after) {
    const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
    if (khop(prefix)(curText(comp))) { comp.style.outline = ''; return 'đã đúng sẵn'; }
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
        const cc = C(compName); // trang có thể vẽ lại ô → luôn lấy ô hiện tại
        if (!cc) continue;
        if (cc.style.outline.indexOf('3px') < 0) mark(cc, '#e53935');
        if (khop(prefix)(curText(cc))) { job.done = true; mark(cc, '#f5c400'); break; }
        if (searchBox() && ddBelongs(cc, false)) {
          await selectIn(cc, query, prefix); window.__cvhhLastClick = null;
          await sleep(300);
          const c2 = C(compName);
          if (c2 && khop(prefix)(curText(c2))) { job.done = true; c2.style.outline = ''; mark(c2, '#f5c400'); if (after) await after(); break; }
          closeDD(); // chưa chọn được -> vẫn viền đỏ, chờ bấm lại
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
  // Ô ngày giờ: điền rồi bấm Confirm trên bảng lịch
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
  // "13:40 29/11/2026" -> "29/11/2026 13:40"
  const tg = (s) => { const m = (s || '').match(/(\d{2}):(\d{2})\s+(\d{2}\/\d{2}\/\d{4})/); return m ? m[3] + ' ' + m[1] + ':' + m[2] : ''; };
  // "2.234,97" -> "2234.97"
  const num = (s) => (s || '').replace(/\./g, '').replace(',', '.').trim();

  // ---- ĐIỂM NEO: đặt THẲNG giá trị ô Vào cảng / Rời cảng qua dữ liệu danh mục của trang (không cần bấm mở danh sách) ----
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
  const LS_CANG = 'cvhh_cang_qlvr';
  const COT_CANG = ['MaDinhDanh', 'TenGoi', 'type', 'CoQuanQuanLy.MaDinhDanh', 'CoQuanQuanLy.TenGoi', 'CoQuanQuanLy.CoQuanQuanLy.MaDinhDanh', 'CoQuanQuanLy.CoQuanQuanLy.TenGoi', 'BenCang'];
  async function timCang(viTri) {
    const vt = String(viTri || '').trim(), key = norm(vt).replace(/\s/g, '');
    if (!vt) return null;
    let cache = {}; try { cache = JSON.parse(localStorage.getItem(LS_CANG) || '{}'); } catch (e) { }
    if (cache[key] && cache[key].MaDinhDanh) return cache[key];
    const vx = window.vuejx; if (!vx || typeof vx.search !== 'function') return null;
    let ds = [];
    for (const tienTo of [...new Set([vt + '-', vt.toUpperCase() + '-'])]) {
      try {
        const r = await vx.search('T_CangBenThuyNoiDia', COT_CANG.map((c) => c + '.raw'), null, [{ bool: { must: { exists: { field: 'MaDinhDanh' } } } }, { prefix: { 'TenGoi.keyword': tienTo } }], [...COT_CANG, 'TrangThaiDuLieu'], [{ 'MaMuc.keyword': 'asc' }], null, 40, null, 40, 40, undefined);
        ds = ((r && r.dataResults) || []).map((x) => { const o = Object.assign({}, x._source, { _id: x._id }); delete o.TrangThaiDuLieu; return o; })
          .filter((o) => o.MaDinhDanh && norm(o.TenGoi).replace(/\s/g, '').indexOf(key + '-') === 0);
      } catch (e) { ds = []; }
      if (ds.length) break;
    }
    const qn = ds.filter((o) => /quảng ninh/i.test((o.CoQuanQuanLy && o.CoQuanQuanLy.TenGoi) || ''));
    const chon = qn.length === 1 ? qn[0] : ds.length === 1 ? ds[0] : null;
    if (chon) { cache[key] = chon; try { localStorage.setItem(LS_CANG, JSON.stringify(cache)); } catch (e) { } }
    return chon;
  }
  async function datCang(compName, label, viTri) {
    const comp = C(compName); if (!shown(comp)) return 'ô đang ẩn';
    const dung = (t) => norm(t).replace(/\s/g, '').indexOf(norm(viTri).replace(/\s/g, '') + '-') === 0;
    if (dung(curText(comp))) { comp.style.outline = ''; mark(comp, '#f5c400'); return 'đã đúng sẵn'; }
    const o = await timCang(viTri), ci = vueComp(compName);
    if (o && ci) {
      try {
        const v = () => JSON.parse(JSON.stringify(o));
        ci.vnode.props['onUpdate:modelValue'](v());
        if (typeof ci.vnode.props.onChange === 'function') { try { ci.vnode.props.onChange(v()); } catch (e) { } }
      } catch (e) { }
      for (let i = 0; i < 10 && !dung(curText(C(compName))); i++) await sleep(80);
      if (dung(curText(C(compName)))) { mark(C(compName), '#f5c400'); return 'đã điền thẳng: ' + o.TenGoi; }
    }
    // dự phòng: cách cũ (mở danh sách, có thể cần 1 cú bấm)
    return pick(compName, label, viTri, viTri + '-');
  }
  // ---- Ô danh mục (Mục đích, Phân cấp, Công dụng, Đối tượng vận chuyển, Đơn vị): đặt THẲNG giá trị, không cần mở danh sách ----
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
    return pick(compName, label, query || (typeof muon === 'string' ? muon : ''), k); // dự phòng: cách cũ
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

  // ---- KIỂM TRA LẠI thông tin phương tiện trên qlvr so với CSDL Tàu: Số ĐKHC, Tên phương tiện, Chủ phương tiện ----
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

  // ---- Tàu mới: ghép danh mục csdltau -> qlvr (không chắc thì trả null để người làm chọn tay) ----
  function congDungQ(cd, loai) {
    for (const s of [cd, loai]) {
      const t = norm(s); if (!t) continue;
      if (/khi hoa long/.test(t)) return 'Tàu khí hóa lỏng';
      if (/hoa chat/.test(t) && !/dau/.test(t)) return 'Tàu hóa chất';
      if (/\bdau\b/.test(t) && !/dau khi/.test(t)) return 'Tàu dầu';
      if (/^(container|cho container|cho cong te no)$/.test(t)) return 'Tàu container';
      if (/doan lai chuyen dung/.test(t)) return 'Tàu khác';
      if (/(sa lan|doan lai)/.test(t) && /hang/.test(t)) return 'Tàu hàng khô'; // "Đoàn lai chở hàng", "sà lan chở hàng khô"
      if (/sa lan|doan lai/.test(t)) return null; // sà lan không rõ công dụng -> người làm chọn tay (không tự chọn "Sà lan")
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
    await sleep(1000); // nếu qlvr tự tra cứu theo số đăng ký thì để nó xong TRƯỚC, rồi mới chọn theo CSDL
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
  // Sau khi điền xong: trang qlvr có thể tự đổi Công dụng / Phân cấp (tra cứu ngầm) -> kiểm tra lại, sai thì tô đỏ và chọn lại
  async function kiemLaiTauMoi(kq, L) {
    await sleep(1200);
    const ds = [['PhuongTienThuyNoiDia___CongDungPhuongTien', 'Công dụng phương tiện', kq.cdq], ['PhuongTienThuyNoiDia___PhanCapPhuongTien', 'Phân cấp phương tiện', kq.pc]];
    for (const [ten, nhan, muon] of ds) {
      const c = C(ten); if (!c) continue;
      const dang = curText(c);
      if (!dang || norm(dang) === norm(nhan)) continue; // ô còn trống / đang chờ người làm bấm chọn -> không phải bị đổi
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
    if (!tauMoi && norm(formDK).replace(/[\s-]/g, '') !== norm(d.soDK).replace(/[\s-]/g, '')) {
      L.push('⛔ Số đăng ký trên form (' + formDK + ') KHÁC tàu từ CSDL (' + d.soDK + '). Hãy Sao chép đúng tàu rồi bấm lại.'); return;
    }
    const vao = /vào/i.test(d.loai || ''), roi = /rời/i.test(d.loai || '');
    if (!vao && !roi) { L.push('⛔ Loại chuyến "' + d.loai + '" chưa hỗ trợ.'); return; }
    // Chủ hồ sơ LUÔN là Cảng vụ Hàng hải Quảng Ninh (form Sao chép có thể mang chủ hồ sơ khác của chuyến mẫu)
    await run('Chủ hồ sơ', () => pick('ChuHoSo', 'Chủ hồ sơ', 'Cảng vụ Hàng hải Quảng Ninh', dungHet('Cảng vụ Hàng hải Quảng Ninh')));
    const kqMoi = tauMoi ? await fillTauMoi(d, L, run) : null;
    // B1. Bật cả 2 bên để thấy đủ 2 danh sách thuyền viên và 2 nút "Sử dụng dữ liệu"
    await setSwitch(0, true); await setSwitch(1, true); await sleep(400);
    // B2. Chép thuyền viên: bên cần khai mà trống -> bấm "Sử dụng dữ liệu" ở bên có thuyền viên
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
    // 3) THỜI GIAN + HÀNG (tự động)
    // B3. Bật/tắt Miễn vào – Miễn rời đúng theo chuyến
    await run('Miễn vào', () => setSwitch(0, vao));
    await run('Miễn rời', () => setSwitch(1, roi));
    await run('Mục đích', () => datDM('MucDichVao', 'Mục đích', dungHet('Xếp dỡ hàng hóa'), 'Xếp dỡ'));
    if (tauMoi) await thuyenTruong(d, L, run, vao, roi);
    if (kqMoi) await kiemLaiTauMoi(kqMoi, L);
    const viTri = (d.viTri || '').trim();
    // 1) CẢNG – bước duy nhất có thể cần 1 cú bấm chuột (trang chỉ mở danh sách khi bấm thật).
    //    Chọn Vào cảng thì trang tự điền Rời cảng giống hệt.
    if (viTri) {
      // Vào cảng và Rời cảng chọn ĐỘC LẬP (cùng điểm neo): form Sao chép thường giữ Rời cảng cũ của chuyến mẫu,
      // nên không trông vào việc trang tự chép từ Vào sang Rời.
      if (vao) await run('Vào cảng, bến', () => datCang('CapPhepVao___VaoCang', 'Vào cảng, bến', viTri));
      if (roi) { if (vao) await sleep(250); await run('Rời cảng', () => datCang('CapPhepRoi___TuCang', 'Rời cảng', viTri)); }
    } else L.push('⚠️ Không có vị trí từ CSDL – chọn cảng tay.');
    // 2) THUYỀN VIÊN – bên nào trống thì script tự bấm "Sử dụng dữ liệu" ở BÊN CÒN LẠI (bên có thuyền viên)
    if (vao) {
      // Thời gian vào trên qlvr = đúng thời gian vào bên csdltau
      if (d.tgVao) await run('Thời gian vào (theo CSDL)', () => dateText('CapPhepVao___ThoiGianVaoCangTu', tg(d.tgVao)));
      if (d.soTan) {
        // Chọn "Chở hàng khô" thì trang tự điền Đơn vị = Tấn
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
    // Chuyến chỉ RỜI có hàng (rút lượng): hàng khai ở bên RỜI, chép từ CSDL
    if (roi && !vao && d.soTan) {
      await run('Đối tượng vận chuyển (Rời)', () => datDM('CapPhepRoi___LoaiHang', 'Đối tượng vận chuyển (Rời)', dungHet('Chở hàng khô'), 'Chở hàng khô'));
      await sleep(300); { const r = await datDM('CapPhepRoi___DonVi', 'Đơn vị (Rời)', dungHet('Tấn'), 'Tấn'); if (!/đã đúng sẵn|đã chọn/.test(r)) L.push('Đơn vị (Rời): ' + r); }
      await run('Số lượng (Rời)', () => text('CapPhepRoi___SoLuongHang', num(d.soTan)));
      if (d.tenHang) await run('Thông tin hàng hóa (Rời)', () => text('CapPhepRoi___ThongTinHangHoa', d.tenHang.toUpperCase()));
    }
    // Đóng các danh sách / bảng lịch còn mở
    for (let k = 0; k < 2; k++) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
      closeDD(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); await sleep(300);
    }
    // KIỂM TRA LẠI thông tin phương tiện so với CSDL Tàu (đưa lên đầu kết quả)
    const KT = kiemTraTau(d);
    L.unshift('— KIỂM TRA THÔNG TIN PHƯƠNG TIỆN (so với CSDL Tàu) —', ...KT, '');
    updNote();
    L.push('', pending.some((x) => !x.done) ? '👉 Còn ô viền đỏ: bấm 1 lần vào ô đó, script tự chọn. Sau đó kiểm tra rồi bấm LƯU.' : 'Kiểm tra lại (nhất là danh sách thuyền viên) rồi tự bấm LƯU.');
  }

  // ---------- giao diện ----------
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
  panel.innerHTML = `<div class="hd"><div><div class="t">🚢 CVHH Nhập liệu</div><div class="s">qlvr · Khai báo miễn giảm TTHC · v2.42t</div></div><span class="x" id="qv-x" title="Đóng">✕</span></div><div class="b">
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
  // Trang Lịch sử: mở kết quả tìm theo số đăng ký từ CSDL
  window.cvhhQlvrSearch = async function () {
    let c = ''; try { c = await navigator.clipboard.readText(); } catch (e) {}
    const i = c.indexOf('CVHH-QLVR:');
    if (i < 0) { alert('Chưa có dữ liệu từ CSDL Tàu. Trên csdltau bấm "📤 Chép sang qlvr" trước.'); return; }
    let d; try { d = JSON.parse(c.slice(i + 10)); } catch (e) { alert('Dữ liệu bị lỗi, hãy chép lại.'); return; }
    { const qq = await quyenQLVR(d); if (!qq.ok) { alert('🔒 ' + qq.err + '.\nQuay lại CSDL Tàu, đăng nhập rồi bấm "Chép sang qlvr" để mở lại qlvr.'); return; } }
    try { localStorage.setItem('cvhh_qlvr_data', c.slice(i)); } catch (e) {}
    const kw = new URLSearchParams(location.search).get('keywords') || '';
    if (norm(kw) !== norm(d.soDK)) { location.href = '/group/lich_su_mien_giam_tthc?keywords=' + encodeURIComponent(d.soDK) + '&_pagging=first&_rows=15&_page=1'; return; }
    // Tàu mới: chưa có chuyến nào trên qlvr -> sang trang Khai báo để điền mới từ CSDL
    await sleep(1200);
    const dkN = norm(d.soDK).replace(/[\s-]/g, '');
    const coChuyen = [...document.querySelectorAll('tbody tr')].some((tr) => norm(tr.innerText).replace(/[\s-]/g, '').indexOf(dkN) >= 0);
    if (!coChuyen) {
      if (confirm('Tàu ' + d.soDK + ' CHƯA CÓ chuyến nào trên qlvr (tàu mới).\nMở trang Khai báo miễn giảm TTHC để điền mới từ CSDL Tàu?\n\nSang trang đó, bấm nút 🚢 CVHH Nhập liệu một lần nữa.')) location.href = '/group/khai_bao_mien_giam_tthc';
      return;
    }
    // Tô xanh các chuyến cũ có cùng vị trí -> Sao chép bản đó thì không phải chọn lại cảng
    const vt = norm((d.viTri || '') + '-');
    let n = 0, first = null;
    [...document.querySelectorAll('tbody tr')].forEach((tr) => {
      tr.style.background = '';
      if (vt.length > 1 && norm(tr.innerText).indexOf(vt) >= 0) { tr.style.background = '#c8e6c9'; n++; if (!first) first = tr; }
    });
    if (first) first.scrollIntoView({ block: 'center' });
    alert(n ? 'Có ' + n + ' chuyến cũ cùng vị trí ' + d.viTri + ' (tô xanh). Sao chép một chuyến tô xanh – nên chọn chuyến VÀO CẢNG có hàng – thì không phải chọn lại cảng.\nSau khi Sao chép, ở tab mới bấm nút 🚢.'
      : 'Không có chuyến cũ nào cùng vị trí ' + d.viTri + ' trên trang này. Sao chép chuyến gần nhất (nên chọn VÀO CẢNG có hàng); khi script tô đỏ ô Vào cảng thì bấm 1 lần vào ô đó.');
  };
  // ---- THỐNG KÊ QLVR: lượt do ứng dụng điền + người làm bấm "Lưu" và hệ thống báo THÀNH CÔNG -> gửi về tab csdltau
  const CSDL_ORIGIN = 'https://csdltau.cangvuhanghaiquangninh.gov.vn', LS_TKQ = 'cvhh_tk_qlvr';
  // Google Sheet chung (gửi thẳng từ qlvr, không cần tab csdltau)
  const TK_URL_MAC = '__TK_URL__', LS_OUT = 'cvhh_tk_gui';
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
  function guiTKQ() { // gửi toàn bộ (csdltau tự bỏ trùng); tab không do csdltau mở thì không gửi được, giữ lại để lần sau
    const ds = tkqDoc().filter((x) => Date.now() - x.t < 120 * 864e5); if (!ds.length) return;
    try { if (window.opener && !window.opener.closed) window.opener.postMessage({ cvhhTKQ: ds }, CSDL_ORIGIN); } catch (e) { }
  }
  window.addEventListener('storage', (e) => { if (e.key === LS_TKQ) guiTKQ(); }); // tab qlvr khác vừa ghi -> tab do csdltau mở chuyển tiếp
  setTimeout(guiTKQ, 1500);
  let DA_DIEN = null; // tab này vừa được ứng dụng điền form
  const ghiDaDien = (d, u) => { DA_DIEN = { soDK: d.soDK || '', tenPT: d.tenPT || '', u: u || d.u || '', capMan: d.capMan || '', soTan: d.soTan || '', tenHang: d.tenHang || '', tgVao: d.tgVao || '', tgRoi: d.tgRoi || '' }; };
  // Lưu thành công: trang qlvr gọi globalThis.message.success(...) -> bắt trực tiếp (chắc chắn hơn đọc thông báo trên màn hình)
  let CHO_LUU = null; // lượt đang chờ kết quả bấm Lưu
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
    const iv = setInterval(() => { // dự phòng: đọc thông báo trên màn hình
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
