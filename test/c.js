

(function () {
  'use strict';
  // ===== TRANG "VỊ TRÍ TÀU TẠI CẢNG" (kht1): đọc vị trí tất cả tàu, gửi về CSDL Tàu =====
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
  // Mật khẩu: chỉ lưu MÃ BĂM (PBKDF2-SHA256, 100.000 vòng, có muối) bên trong mã cấp quyền đã ký
  async function bamMatKhau(mk, muoiB64) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(mk)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64uBytes(muoiB64), iterations: 100000, hash: 'SHA-256' }, k, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const layMa = () => { try { return localStorage.getItem(LS_MA) || ''; } catch (e) { return ''; } };
  const luuMa = (m) => { try { localStorage.setItem(LS_MA, String(m).trim()); } catch (e) { } };
  // Tài khoản đang đăng nhập csdltau (đọc từ thẻ đăng nhập của trang, chỉ lấy tên)
  function taiKhoanCSDL() {
    try {
      let raw = localStorage.getItem('CVHH_JWT') || '';
      try { const j = JSON.parse(raw); raw = typeof j === 'string' ? j : (j.token || j.access_token || j.accessToken || ''); } catch (e) { }
      const p = String(raw).split('.')[1]; if (!p) return '';
      const o = JSON.parse(new TextDecoder().decode(b64uBytes(p)));
      return String(o.unique_name || o.name || o.sub || '').trim();
    } catch (e) { return ''; }
  }
  // Phiên đăng nhập: tài khoản + mật khẩu; tự hết sau 12 giờ hoặc khi bấm Thoát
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
  // ---- Học cách trang gọi API (header đăng nhập, mã khu vực) để script tự hỏi vị trí tàu mẹ ----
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
  // Vị trí HIỆN TẠI của tàu mẹ (tàu biển) theo CSDL – luôn hỏi mới, không dùng bộ nhớ
  async function viTriTauMe(ten) {
    const k = (x) => norm(x || '').replace(/[^a-z0-9]/g, '');
    const r = await apiCall('Proc_TT_Chuyen_Filter_CapMan', { MaKV: API.maKV || 4, TieuChi: ten });
    const list = (r && r.TT_Chuyen) || [];
    let hit = list.filter((c) => k(c.TenTau) === k(ten));
    if (!hit.length) hit = list.filter((c) => k(c.TenTau).startsWith(k(ten)));
    if (hit.length !== 1) return { err: hit.length ? 'có ' + hit.length + ' tàu biển trùng tên "' + ten + '"' : 'không thấy tàu biển "' + ten + '" đang ở cảng (CSDL)' };
    const d = await apiCall('Proc_TT_TauBien_GetHangTrenTau', { MaChuyen: hit[0].MaChuyen });
    const c = ((d && d.TT_Chuyen) || [])[0] || {};
    const khu = c.MaCang_Den_Ten || c.MaCang_Ten, vt = c.MaVT_Den_Ten || c.MaVT_Ten;
    if (!khu || !vt) return { err: 'CSDL chưa có vị trí của tàu "' + hit[0].TenTau + '"' };
    return { ten: hit[0].TenTau, khu, vt, src: 'CSDL' };
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  const YEAR = new Date().getFullYear();
  const LS_DAILY = 'cvhh_daily_macdinh';

  // =====================================================================
  // 1. TÁCH DỮ LIỆU TỪ TIN NHẮN ZALO
  // =====================================================================
  const PREFIX = 'HD|HP|QN|NĐ|ND|NB|TB|HY|HN|HNa|BN|BG|TH|HB|PT|VP|SG|ĐN|HT|NA|QB|LS|CB|YB|TN|BD|VL|KG|AG|HG|BL|ST|ĐT|LA|TG|BTr|BR';

  function fixNumber(s) {
    if (!s) return '';
    s = s.trim().replace(/[.,]$/, '');
    // 2234.97 -> 2234,97 (form dùng dấu phẩy thập phân)
    if (/^\d+\.\d{1,3}$/.test(s) && !s.includes(',')) {
      const dec = s.split('.')[1];
      if (dec.length <= 2) s = s.replace('.', ',');
    }
    return s;
  }
  const cap = (s) => (s || '').trim().replace(/\s+/g, ' ')
    .split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

  // QUY TẮC CỐ ĐỊNH (csdltau): thời gian vào = giờ hiện tại + 1 giờ 15 phút, ngày giữ nguyên (hôm nay)
  function gioMacDinh() {
    const n = new Date(), x = new Date(n.getTime() + 75 * 60000);
    let H = x.getHours(), M = x.getMinutes();
    if (x.getDate() !== n.getDate()) { H = 23; M = 59; } // không cho sang ngày hôm sau
    const p2 = (v) => String(v).padStart(2, '0');
    return p2(H) + ':' + p2(M) + ' ' + p2(n.getDate()) + '/' + p2(n.getMonth() + 1) + '/' + n.getFullYear();
  }

  // Thời gian rời = thời gian vào + 9 tiếng (có thể sang ngày hôm sau)
  function cong9h(tg) {
    const m = (tg || '').match(/^(\d{2}):(\d{2}) (\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return tg;
    const d = new Date(+m[5], +m[4] - 1, +m[3], +m[1], +m[2]);
    d.setHours(d.getHours() + 9);
    const p2 = (v) => String(v).padStart(2, '0');
    return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ' ' + p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  // Rút lượng rời: thời gian rời = giờ hiện tại + 1 giờ 10 phút
  function gioRutLuong() {
    const x = new Date(Date.now() + 70 * 60000), p2 = (v) => String(v).padStart(2, '0');
    return p2(x.getHours()) + ':' + p2(x.getMinutes()) + ' ' + p2(x.getDate()) + '/' + p2(x.getMonth() + 1) + '/' + x.getFullYear();
  }

  // Lấy tên tàu: các từ VIẾT HOA liền nhau, dừng ở từ thường hoặc từ nối (SANG, RA, VỀ...)
  // ---------- TÌM TÊN TÀU MẸ (tàu biển cập mạn) – mỗi đại lý ghi một kiểu, tên tàu luôn IN HOA ----------
  //  "tàu biển X" · "tàu X" · "tàu mẹ X" · "TB X" · "T/B X" · "M/V X" · "MV X" · "cập mạn (tàu) X" · "cập X" · "mạn tàu X"
  //  · một dòng chỉ có tên IN HOA không dấu (vd "GREAT BERYL"). Bỏ số đăng ký phương tiện (QN 8485, NB-6609…).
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
      if (/\s\d[\d.,]*$/.test(ten) && /^\s*t[ấa]n/i.test(t.slice(x.index + x[0].length))) ten = ten.replace(/\s+\d[\d.,]*$/, ''); // "JASPER 3500 tấn"
      ten = ten.replace(/\s+\p{Lu}{1,3}[\s\-.]*\d{3,5}\b.*$/u, '').replace(/[\s.\-]+$/, ''); // "PACIFIC GRACE NB 8809" -> bỏ số ĐK dính sau
      if (ten.length < 3 || LA_SO_DK.test(ten) || KHONG_PHAI_TAU.test(ten) || !/\p{Lu}{2}/u.test(ten)) continue;
      out.push({ ten, i: x.index });
    }
    // dòng chỉ có tên tàu IN HOA không dấu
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
  // ---------- CHUẨN HOÁ CHÍNH TẢ tin nhắn đại lý ----------
  // So khớp trên chữ đã bỏ dấu (giữ nguyên độ dài để biết vị trí), rồi thay bằng từ đúng chính tả.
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
      const f = boDau(t); // cùng độ dài với t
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
  // Tên hàng viết sai -> tên chuẩn trong danh mục
  function chuanHang(h) {
    const f = boDau(h || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (/^c[ơo]?\s*l[ai]n?h?\s*k[eơ]r?$|^clin|^clan|^cl[ie]n?ke/.test(f)) return 'CLINKER';
    if (/^than/.test(f)) return 'THAN';
    if (/^xi ?mang/.test(f)) return 'XI MĂNG';
    return (h || '').trim();
  }

  // Số tấn HÀNG: "N tấn" nhưng bỏ qua khi số đó là trọng tải (TTTP 4110 tấn, TP ..., trọng tải ...)
  function timTan(t) {
    const re = /(?<![\d.,])(\d[\d.,]*)\s*t[ấa]n(?![a-zà-ỹ])/giu; let m;
    while ((m = re.exec(t))) {
      const truoc = boDau(t.slice(Math.max(0, m.index - 18), m.index)).toLowerCase();
      if (/(tttp|ttp|tp|tt|trong\s*tai|dwt|tai\s*trong)\s*[:=]?\s*$/.test(truoc)) continue;
      return m[1];
    }
    return '';
  }
  // mode: 'moi' = ô Tàu mới (không bao giờ là điều động), 'dd' = ô Lệnh điều động (luôn là điều động), bỏ trống = tự nhận dạng
  function parse(txt, mode) {
    const t = chuanHoa((txt || '').normalize('NFC').replace(/\r/g, '').replace(/\u00a0/g, ' ').replace(/[ \t]{2,}/g, ' '));
    const lines = t.split('\n').map((s) => s.trim()).filter(Boolean);
    // Đoạn: theo dòng VÀ theo dấu " . " / " ; " / " | " (tin viết liền 1 dòng)
    const segs = t.split(/\n|[ \t]+[.;|][ \t]+|[ \t]+\.(?=[ \t]*$)/m).map((s) => s.replace(/^[\s.\-•*]+|[\s.]+$/g, '').trim()).filter(Boolean);
    const r = {};
    let m;

    // Số đăng ký: HD 6996, HP-3347, QN.4020 ...
    m = t.match(new RegExp('(?:^|[^A-Za-zĐđ])(' + PREFIX + ')[\\s\\-\\.]*(\\d{3,5})(?!\\d)', 'i'));
    if (m) {
      let p = m[1].toUpperCase();
      if (p === 'ND') p = 'NĐ';
      if (p === 'HNA') p = 'HNa';
      r.soDK = p + '-' + m[2];
    }

    // Đoàn lai (phao / sà lan đi kèm): "sà lan 8672/8676", "phao NB 8560, 8561, 6618"
    m = t.match(/(?:\d{0,2}\s*(?:s[àa]\s*lan|x[àa]\s*lan|sl|xl|phao)|đo[àa]n\s*lai|k[èe]m)\s*[:\-]?\s*((?:(?:[A-ZĐ]{1,3})[ \t]*[-.]?[ \t]*)?\d{3,5}(?:(?:[ \t]*(?:[\/,;&+]|và)[ \t]*|[ \t]+)(?:(?:[A-ZĐ]{1,3})[ \t]*[-.]?[ \t]*)?\d{3,5}(?![.,]\d))*)/i);
    if (m && r.soDK) {
      const pre0 = r.soDK.split('-')[0];
      const ds = [...m[1].matchAll(/(?:([A-ZĐ]{1,3})\s*[-.]?\s*)?(\d{3,5})/gi)].map((x) => (x[1] ? x[1].toUpperCase() : pre0) + '-' + x[2]).filter((x) => x !== r.soDK);
      if (ds.length) r.doanLai = ds.join(', ');
    }

    // Chủ phương tiện: dòng bắt đầu bằng CTY / CÔNG TY / C.TY / DNTN / HTX
    const coLine = segs.find((l) => /^(c[ôo]ng\s*ty|c\.\s*ty|cty|dntn|htx|doanh nghi[eệ]p)/i.test(l));
    if (coLine) r.chuPT = coLine.replace(/\s{2,}/g, ' ').toUpperCase();

    // Thuyền trưởng: "TT: ..." / "Thuyền trưởng ..." hoặc dòng toàn chữ IN HOA 2–5 từ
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

    // Số điện thoại
    m = t.match(/(?<![\d,.])0(?:[\s.]?\d){9}(?!\d)/);
    if (m) r.phone = m[0].replace(/\D/g, '');

    // Số thuyền viên
    m = t.match(/(\d{1,2})\s*(?:tv(?![a-z])|thuy[eề]n vi[eê]n|người)/i);
    if (m) r.soTV = m[1];

    // Trọng tải toàn phần (chỉ để đối chiếu)
    m = t.match(/(?<![\p{L}])(?:tttp|tp|tt)\s*[:=]?\s*(\d[\d.,]*)/iu);
    if (m) r.tttp = fixNumber(m[1]);

    // Số tấn hàng: "ttchở 2234,97", "chở 1500", "số tấn: ..."
    m = t.match(/(?:tt\s*ch[ởo]|s[ốo]\s*t[ấa]n|kh[ốo]i\s*l[ưu][ợo]ng|(?:^|\s)ch[ởo])\s*[:=]?\s*([\d][\d.,]*)/i);
    if (m) r.soTan = fixNumber(m[1]);
    if (!r.soTan) { const tn = timTan(t); if (tn) r.soTan = fixNumber(tn); }

    // Hàng
    if (/(kh[ôo]ng|ko|k)\s*h[àa]ng/i.test(t) || /r[ỗo]ng/i.test(t)) r.coHang = 'Không';
    m = t.match(/h[àa]ng\s+([^\n,;]+?)(?=\s+(?:tàu|tầu|tb|từ|của|cho|cập|mạn|ttchở|chở)(?:\s|$)|\s*[,;\n]|$)/i);
    if (m && !/^(kh[ôo]ng|ko|r[ỗo]ng)/i.test(m[1])) { r.tenHang = m[1].trim(); r.coHang = 'Có hàng'; }
    if (!r.coHang && r.soTan) r.coHang = 'Có hàng';

    // Cập mạn tàu biển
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

    // Loại chuyến
    // chỉ nhận là TỪ RIÊNG (tránh "MẶT TRỜI" bị hiểu là "rời", "TỚI" trong tên...)
    const W = (re) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + re + ')(?![\\p{L}\\p{N}])', 'iu');
    const reRoi = W('rời|xin đi|ra cảng|xuất bến|xin về|xin chạy về|xin đi về|xin ra|xin chạy|chạy về'), mRoi = reRoi.exec(t);
    // "QN 8265 . Ht 1972 anh xin về hải phòng" = rời; "về X" trơn (không có từ/đến/vào/tới) cũng là rời
    const veTron = !mRoi && W('về').test(t) && !W('từ|đến|vào|tới|cập cảng').test(t);
    const roi = !!mRoi || veTron;
    // "Rút rời không hàng tàu BN 2839 vào khe dây": chữ "vào" sau "rời" = nơi đến -> chỉ xét phần TRƯỚC chữ "rời"
    const vao = W('đến|vào|cập cảng|tới').test(mRoi ? t.slice(0, mRoi.index) : t) || (!mRoi && /(?<![\p{L}])t[ừu]\s+\S[^\n]*?\s+v[ềe](?![\p{L}])/iu.test(t)); // "từ Ninh Bình về Cẩm Phả" = vào
    if (/(điều động|di chuyển|chuyển neo|chuyển vị trí)/i.test(t)) r.loai = 'Điều động';
    else if (vao && roi) r.loai = 'Vào + Rời';
    else if (roi) r.loai = 'Rời';
    else if (vao) r.loai = 'Vào';

    // Tuyến: "Từ Ninh Bình đến và xin rời về Hòn Gai"
    m = t.match(/t[ừu]\s+(.+?)\s+(?:đến|vào|về|tới|sang)/i);
    if (m) r.tu = cap(m[1]);
    if (!r.tu) { m = t.match(/(?:đến|tới|vào|v[ềe])\s+t[ừu]\s+([^\n.,;]+)/i); if (m) r.tu = cap(m[1].trim()); }
    m = t.match(/(?<![\p{L}\p{N}])(?:rời|xin đi)[^\n]*?\s(?:về|đi về|đến|sang|vào|ra)\s+([^\n,.;]+)/iu) ||
      t.match(/(?<![\p{L}\p{N}])(?:rời|xin đi)\s+(?:về\s+|đến\s+|đi\s+|sang\s+)?([^\n,.;]+)/iu);
    if (m && !/^(kh[ôo]ng|ko|k)\s*h[àa]ng|^t[àầa]u\s|^\p{Lu}{1,3}[\s\-.]*\d{3,5}/iu.test(m[1].trim())) r.ve = cap(m[1]);
    if (!r.ve && (r.loai === 'Rời' || r.loai === 'Vào + Rời')) { // "xin về hải phòng", "chạy về HP"
      m = t.match(/(?<![\p{L}\p{N}])(?:xin\s+)?(?:chạy\s+|đi\s+)?về\s+(?!kh[ôo]ng\s*h[àa]ng)([^\n,.;]+)/iu);
      if (m && !/^t[àầa]u\s|^\p{Lu}{1,3}[\s\-.]*\d{3,5}/iu.test(m[1].trim())) r.ve = cap(m[1]);
    }
    if (r.tu || r.ve) r.ghiChu = [r.tu ? 'Từ ' + r.tu : '', r.ve ? 'rời về ' + r.ve : ''].filter(Boolean).join(', ');

    // QUY TẮC: có nêu số tấn chở -> Có hàng, Mục đích = Dỡ hàng, thêm dòng HÀNG DỠ
    //          không nêu số tấn   -> Không hàng, Mục đích = Xếp hàng
    if (r.soTan) { r.coHang = 'Có hàng'; r.mucDich = 'Dỡ hàng'; }
    else { r.coHang = 'Không'; r.mucDich = 'Xếp hàng'; delete r.tenHang; }

    // Thời gian: "15h30 29/11", "8:00 ngày 30/11/2026"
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
    // QUY TẮC CỐ ĐỊNH: thời gian = giờ hiện tại + 1 giờ 15 phút, ngày giữ nguyên (hôm nay).
    // Không lấy giờ trong tin nhắn.
    r.thoiGian = gioMacDinh();
    // RÚT LƯỢNG RỜI: "Rút lượng tàu biển JASPER / HÀNG THAN / NB 8809 lấy về Ninh bình"
    if (mode !== 'dd' && mode !== 'vao' && mode !== 'vr' && /r[úu]t\s*(?:l[ưu][ợo]ng|r[ờo]i|ra|v[ềe])/i.test(t)) {
      r.rutLuong = 'Có';
      r.loai = 'Rời';
      const khongHang = /(kh[ôo]ng|ko|k)\s*h[àa]ng|(?<![\p{L}])r[ỗo]ng(?![\p{L}])/iu.test(t);
      m = t.match(/(?:lấy\s+về|chạy\s+về|đi\s+về|về|đi|vào|sang|ra)\s+(?!kh[ôo]ng\s*h[àa]ng)([^\n,.;]+)/i);
      if (m && !/^t[àầa]u\s/i.test(m[1])) { r.ve = cap(m[1]); delete r.tu; }
      delete r.soTan; // số tấn nhập tay theo biên bản giám định
      m = khongHang ? null : t.match(/h[àa]ng\s+([^\n,;]+?)(?=\s+(?:tàu|tầu|tb|từ|của|cho|cập|mạn|lấy|về)(?:\s|$)|\s*[,;\n]|$)/i);
      if (m && !/^(kh[ôo]ng|ko|r[ỗo]ng)/i.test(m[1])) r.tenHang = m[1].trim().toUpperCase(); else delete r.tenHang;
      if (khongHang) r.khongHang = 'Có';
      delete r.capMan; // cập mạn lấy theo tàu cập mạn CUỐI CÙNG trong bản ghi
      delete r.mucDich; delete r.coHang; delete r.ghiChu;
      r.thoiGian = gioRutLuong();
    }
    // ĐIỀU ĐỘNG: "Hàng Clinke tầu biển ROYAL ARKAN ... Chuyển từ tàu biển JEWELGOLD Sang 2100 tấn"
    //   cũng áp dụng: chuyển từ cầu Xi măng / cầu Than Cẩm Phả, từ khu neo Con Ong ra Hòn Nét ...
    // Vị trí TRONG khu Cẩm Phả: khu neo Con Ong (CO1, CO2), Hòn Nét (HN1, HN2), Hòn Ót, phao, cầu xi măng Cẩm Phả, cầu/cảng than Cẩm Phả
    const VT_CP = '(?:khu\\s*neo|con\\s*ong|h[òo]n\\s*(?:n[ée]t|[óo]t)|phao|HN\\s*\\d|CO\\s*\\d|xi\\s*m[ăa]ng\\s*c[ẩa]m\\s*ph[ảa]|xm\\s*c[ẩa]m\\s*ph[ảa]|c[ầa]u\\s*(?:xm|xi\\s*m[ăa]ng|than)\\s*c[ẩa]m\\s*ph[ảa]|c[ảa]ng\\s*than\\s*c[ẩa]m\\s*ph[ảa]|c[ầa]u\\s*\\d{1,3}[.,]?\\d{0,3}\\s*dwt)';
    // Vị trí CHUNG (có thể ở nơi khác: "cảng than Hòn Gai", "xi măng Thăng Long"): chỉ coi là điều động khi đi "ra / sang / qua / cập"
    const VT_CHUNG = '(?:c[ầa]u|b[ếe]n|c[ảa]ng\\s*than|than|xi\\s*m[ăa]ng|xm)';
    const VT_CP_CHAT = '(?:(?:khu\\s*neo\\s+)?(?:con\\s*ong|h[òo]n\\s*(?:n[ée]t|[óo]t))|HN\\s*\\d|CO\\s*\\d|c[ầa]u\\s*(?:xm|xi\\s*m[ăa]ng|than)\\s*c[ẩa]m\\s*ph[ảa]|c[ảa]ng\\s*than\\s*c[ẩa]m\\s*ph[ảa]|xi\\s*m[ăa]ng\\s*c[ẩa]m\\s*ph[ảa])';
    const tuTrong2 = new RegExp('(?:^|\\s)t[ừu]\\s+' + VT_CP_CHAT + '(?![\\p{L}])', 'iu').test(t) && (dsTauMe(t).length > 0 || /\d\s*sl|s[àa]\s*lan|x[àa]\s*lan/i.test(t));
    const tuTrong = tuTrong2 || new RegExp('(?:^|\\s)t[ừu]\\s+' + VT_CP + '[^\\n]*?\\s(?:ra|sang|v[ềe]|đến|qua|c[ậa]p)\\s', 'i').test(t) ||
      new RegExp('(?:^|\\s)t[ừu]\\s+' + VT_CHUNG + '[^\\n]*?\\s(?:ra|sang|qua|c[ậa]p)\\s', 'i').test(t);
    if (mode === 'dd' || (!['moi', 'vao', 'roi', 'vr'].includes(mode) && !r.rutLuong && (tuTrong || /(chuy[eể]n\s+(t[ừu]|sang|ra|đi|qua|v[ềe]|neo|v[ịi]\s*tr[íi])|đi[eề]u\s*đ[ộo]ng|di\s*chuy[eể]n|shift(?:ing)?|ra\s+(ngo[àa]i\s+)?n[ée]t)/i.test(t)))) {
      r.dieuDong = 'Có';
      r.loai = 'Điều động';
      // tất cả tên tàu biển trong tin nhắn
      const tb = dsTauMe(t);
      const tuM = t.match(/(?:(?:chuy[eể]n|đi[eề]u\s*đ[ộo]ng)\s+)?t[ừu]\s+/i);
      const cu = tuM ? tb.find((x) => x.i >= tuM.index && x.i <= tuM.index + tuM[0].length + 2) : null;
      if (cu) r.capManCu = cu.ten.toUpperCase();
      else { m = t.match(/(?:(?:chuy[eể]n|đi[eề]u\s*đ[ộo]ng)\s+)?t[ừu]\s+([^\n]+?)(?=\s+(?:sang|ra|v[ềe]|đến|qua)\s|$)/i); if (m) r.tuViTri = m[1].trim(); }
      const moi = tb.filter((x) => x !== cu && (!cu || norm(x.ten).replace(/\W/g, '') !== norm(cu.ten).replace(/\W/g, '')));
      if (moi.length) r.capMan = moi[0].ten.toUpperCase(); else delete r.capMan;
      { const tn = timTan(t); if (tn) r.soTan = fixNumber(tn); } // nếu không ghi "N tấn" thì giữ số "ttchở" (nếu có)
      m = t.match(/h[àa]ng\s+([^\n,;]+?)(?=\s+(?:tàu|tầu|tb|từ|của|cho|cập|mạn|chuyển)(?:\s|$)|\s*[,;\n]|$)/i);
      if (m && !/^(kh[ôo]ng|ko|r[ỗo]ng)/i.test(m[1])) r.tenHang = m[1].trim().toUpperCase();
      delete r.tu; delete r.ve; delete r.ghiChu; delete r.mucDich; delete r.coHang;
      r.thoiGian = gioRutLuong();
    }
    if (r.tenHang) r.tenHang = chuanHang(r.tenHang);
    if (r.loai === 'Rời' || mode === 'roi') delete r.mucDich; // form RỜI không có ô Mục đích
    // Ô người làm chọn quyết định loại chuyến
    if (mode === 'vao') { r.loai = 'Vào'; delete r.ve; }
    else if (mode === 'vr') r.loai = 'Vào + Rời';
    else if (mode === 'roi') r.loai = 'Rời';
    r.daiLy = localStorage.getItem(LS_DAILY) || '';
    return r;
  }
  // Tin nhắn thuộc ô nào: vao | roi | vr | dd
  function kieuTin(txt) {
    const r = parse(txt);
    if (r.dieuDong) return 'dd';
    if (r.rutLuong || r.loai === 'Rời') return 'roi';
    if (r.loai === 'Vào + Rời') return 'vr';
    return 'vao';
  }
  // Điều động đoàn đẩy ĐI NGUYÊN ĐOÀN (1 lệnh + đủ đoàn lai) khi đến khu neo Con Ong / Cặp Tiên
  function nguyenDoan(txt, vt) {
    const t = norm(txt || '');
    const theoTin = /(?:vao|ra|sang|ve|den|toi|shifting|shift|chuyen|di chuyen|cap)\s+(?:khu\s*neo\s+|kn\s+)?(?:con\s*ong|cap\s*tien)/.test(t) ||
      /(?:vao|ra|sang|ve|den|toi)\s+(?:khu\s*neo\s+)?co\s*\d/.test(t) || /(?:shifting|shift)\b[^\n]*(?:con\s*ong|cap\s*tien)/.test(t);
    const v = norm(vt && !vt.err ? (vt.khu || '') + ' ' + (vt.vt || '') : '');
    const theoViTri = /con\s*ong|cap\s*tien/.test(v) || /(?:^|\s)co\s*\d/.test(v);
    return { co: theoTin || theoViTri, theoTin, theoViTri };
  }

  // =====================================================================
  // 2. TÌM Ô TRÊN FORM THEO NHÃN
  // =====================================================================
  // Tìm form nhẹ nhàng: lần theo nhãn "Tên phương tiện(*)" rồi đi lên, có ghi nhớ (tránh làm đơ trang)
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
      // chữ ẩn cho trình đọc màn hình của ô danh mục ("option HẢI PHÒNG, selected") – không phải nhãn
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

  // =====================================================================
  // 3. ĐIỀN Ô
  // =====================================================================
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const tsetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  function setVal(e, v) {
    (e.tagName === 'TEXTAREA' ? tsetter : setter).call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // ---- Đánh dấu màu GẮN VỚI TAB: csdltau dùng lại cùng 1 ô nhập cho mọi tab (vd "Số lệnh ĐĐ" = "Số giấy phép"),
  //      nên màu chỉ hiện ở đúng tab đã điền, chuyển tab là ẩn, quay lại thì hiện lại.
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
  async function setSelect(e, query, { allowDup = true, onlyIfEmpty = false, khongKiem = false } = {}) {
    if (!e) return 'không thấy ô';
    const cont = rsContainer(e);
    const cur = (cont.querySelector('[class*="singleValue"]') || {}).textContent || '';
    if (onlyIfEmpty && cur.trim() && !/^(chưa xác định|--|select)/i.test(cur.trim())) return 'giữ nguyên (đã có: ' + cur.trim() + ')';
    if (norm(cur) === norm(query)) { mark(e, '#f5c400'); return 'đã đúng sẵn'; }
    const pre = e.id.replace(/-input$/, '') + '-option-';
    const q = norm(query), qHoa = String(query).trim().toUpperCase();
    const giaTri = () => ((rsContainer(e).querySelector('[class*="singleValue"]') || {}).textContent || '').trim();
    let opts = [], tenChon = '';
    for (let lan = 0; lan < 3; lan++) {
      e.focus(); setVal(e, query);
      // chờ danh sách gợi ý XUẤT HIỆN rồi ỔN ĐỊNH (danh mục tải lại sau khi gõ -> bấm sớm là bấm vào phần tử cũ)
      let sig = '', yen = 0;
      for (let i = 0; i < 60 && yen < 3; i++) {
        await sleep(80);
        opts = [...document.querySelectorAll('[id^="' + pre + '"]')];
        const s2 = opts.map((o) => o.id + o.textContent).join('|');
        if (opts.length && s2 === sig) yen++; else { yen = 0; sig = s2; }
      }
      const exact = opts.filter((o) => norm(o.textContent) === q);
      const dungDau = exact.filter((o) => o.textContent.trim().toUpperCase() === qHoa); // ưu tiên đúng cả dấu
      let pick = null;
      if (dungDau.length) pick = dungDau[0];
      else if (exact.length === 1 || (exact.length > 1 && allowDup)) pick = exact[0];
      else if (!exact.length) {
        const inc = opts.filter((o) => norm(o.textContent).includes(q));
        const starts = inc.filter((o) => norm(o.textContent).startsWith(q)).sort((a, b) => a.textContent.length - b.textContent.length);
        if (inc.length === 1) pick = inc[0];
        else if (starts.length) pick = starts[0];
        else if (!inc.length && opts.length === 1) pick = opts[0];
      }
      if (!pick) break;
      tenChon = pick.textContent.trim();
      const menuMo = () => !!document.querySelector('[id^="' + pre + '"]');
      pick.click(); await sleep(300);
      if (menuMo() && norm(giaTri()) !== norm(tenChon)) { // danh sách vẫn mở = cú bấm chưa nhận -> bấm lại bằng chuỗi sự kiện chuột
        const p2 = document.getElementById(pick.id);
        if (p2) { ['mouseover', 'mousemove', 'mousedown', 'mouseup', 'click'].forEach((t) => p2.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, button: 0 }))); await sleep(300); }
      }
      if (norm(giaTri()) === norm(tenChon)) { mark(e, '#f5c400'); return 'đã chọn: ' + tenChon; }
      if (!menuMo()) {
        // danh sách đã đóng = hệ thống ĐÃ NHẬN cú chọn -> KHÔNG gõ/chọn lại (chọn lại làm form tải đi tải lại)
        if (khongKiem) { mark(e, '#f5c400'); return 'đã chọn: ' + tenChon; }
        const gt = await waitFor(() => giaTri() || null, 700, 70);
        if (gt && norm(gt) === norm(tenChon)) { mark(e, '#f5c400'); return 'đã chọn: ' + tenChon; }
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

  // Rút gọn tên công ty để tìm trong danh mục: "CTY TNHH HẢI YẾN" -> "HẢI YẾN"
  const coKey = (s) => (s || '').replace(/^(c[ôo]ng\s*ty|c\.\s*ty|cty|dntn|htx)\s*/i, '')
    .replace(/^(tnhh\s*(mtv|một thành viên)?|cổ phần|cp|tm|dv|vt|vận tải|thương mại|\s)+/ig, '').trim() || s;

  // =====================================================================
  // 4. GIAO DIỆN
  // =====================================================================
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
  // 4 ô dán tin nhắn: mỗi ô một loại chuyến, ô quyết định loại
  const KIEU_DS = [['vao', 'Tàu vào', 'Dán tin nhắn TÀU VÀO'], ['roi', 'Tàu rời', 'Dán tin nhắn TÀU RỜI / rút lượng / rút rời'], ['vr', 'Vào + Rời', 'Dán tin nhắn VÀO VÀ RỜI cùng lúc'], ['dd', 'Điều động', 'Dán tin nhắn LỆNH ĐIỀU ĐỘNG / chuyển tàu / shifting']];
  const TEN_KIEU = { vao: 'Tàu vào', roi: 'Tàu rời', vr: 'Vào + Rời', dd: 'Điều động' };
  const TA = (k) => panel.querySelector('#cvhh-t-' + k);
  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'cvhh-panel';
    panel.innerHTML = `<div class="hd"><span class="t">CVHH Nhập liệu</span><span class="v">v2.42t</span><span class="out" id="cvhh-thoat" title="Thoát tài khoản" style="display:none">Thoát</span><span class="x" id="cvhh-close" title="Đóng">✕</span></div>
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
          // chủ quản: tự tải số liệu mọi tài khoản từ Google Sheet (tháng đang chọn và tháng của ngày đang xem)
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
      const n = tkXuat(iso); log(['📊 Đã xuất file thống kê ngày ' + iso.split('-').reverse().join('/') + ': ' + n + ' lượt.']);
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
    // Bấm ô khác: nếu ô đó trống thì CHUYỂN tin nhắn đang làm sang ô đó (đổi loại chuyến), rồi tách lại theo loại mới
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
    // Dán -> tách ngay; sửa tay -> tự tách lại sau 0,6 giây; luôn lưu bản đang sửa
    //  Dán vào ô TRỐNG -> ứng dụng tự nhận loại và đưa sang đúng ô; sửa tay -> giữ nguyên ô, tách lại theo ô đó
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
  // Tin nhắn đang làm: lưu lại để bấm THÊM / mở lại không mất bản đã sửa; clip = tin gốc đã dán (để không dán đè)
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
    if (m === 'moi') m = KIEU === 'dd' ? 'vao' : KIEU; // tên cũ
    KIEU = TEN_KIEU[m] ? m : 'vao';
    MODE = KIEU === 'dd' ? 'dd' : 'moi';
    panel.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.m === KIEU));
    KIEU_DS.forEach(([k]) => { TA(k).style.display = k === KIEU ? 'block' : 'none'; });
  }

  // Form csdltau là hộp thoại (MUI Dialog) giữ con trỏ trong nó -> phải đặt khung dán BÊN TRONG hộp thoại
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
    // Khôi phục tin nhắn đang làm (kể cả bản đã sửa tay) nếu ô đang trống
    const tin = tinDoc();
    if (KIEU_DS.every(([k]) => !TA(k).value.trim())) {
      if (tin.moi && !tin.vao && !tin.roi && !tin.vr) tin[kieuTin(tin.moi)] = tin.moi; // dữ liệu bản cũ
      if (tin.mode === 'dd' && !tin.kieu) tin.kieu = 'dd';
      KIEU_DS.forEach(([k]) => { TA(k).value = tin[k] || ''; });
      const m = TEN_KIEU[tin.kieu] ? tin.kieu : (KIEU_DS.find(([k]) => (tin[k] || '').trim()) || ['vao'])[0];
      setMode(m); if (curTA().value.trim()) doParse(m);
    }
    try {
      // Chỉ tự dán khi bộ nhớ chép có TIN NHẮN MỚI (khác tin đã dán lần trước) -> bản đã sửa tay không bị dán đè
      const c = await navigator.clipboard.readText();
      if (c && c.trim() && !/^CVHH-/.test(c) && c.trim() !== (tin.clip || '').trim() && c.trim() !== (curTA().value || '').trim()) {
        // tin nhắn MỚI = việc mới: xoá các ô, đưa tin vào đúng ô theo loại nhận dạng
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
  // Chỉ hiện các nút đúng với màn hình đang mở

  // =====================================================================
  // THỐNG KÊ: ghi lại lượt do CVHH Nhập liệu điền VÀ người làm đã bấm LƯU (chưa lưu / đã xoá thì không tính)
  // =====================================================================
  const TK = 'cvhh_thongke', TKP = 'cvhh_tk_cho', TK_GIU = 120 * 864e5, TK_CHO = 6 * 3600e3;
  const tkDoc = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
  const tkGhi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const dkChuan = (x) => String(x || '').toUpperCase().replace(/[\s.\-]/g, '');
  const idThat = (x) => !!x && !/^ID:\s*0?\s*$/.test(x);
  // ---- GOOGLE SHEET CHUNG: mọi máy gửi lượt đã lưu lên Sheet của chủ quản (DATNGUYEN xem/sửa tổng hợp) ----
  const TK_URL_MAC = '__TK_URL__'; // địa chỉ Web App (Apps Script) – điền khi phát hành
  const LS_TKURL = 'cvhh_tk_url', LS_TKMA = 'cvhh_tk_ma_xem', LS_OUT = 'cvhh_tk_gui', LS_SHEET = 'cvhh_tk_sheet';
  const tkUrl = () => { let u = ''; try { u = localStorage.getItem(LS_TKURL) || ''; } catch (e) { } if (!u && /^https:\/\/script\.google\.com\//.test(TK_URL_MAC)) u = TK_URL_MAC; return u; };
  const khoaTK = (r) => heCua(r) + '|' + dkChuan(r.soDK) + '|' + String(r.id || '').replace(/^ID:\s*/, '');
  function guiSheet(ds) { // đưa vào hàng đợi (giữ trong máy nếu mất mạng) rồi gửi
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
  // Chi tiết lượt trên form: tàu cập mạn, lượng hàng, thời gian vào/rời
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
  function tkCho(soDK) { // ứng dụng vừa điền cho tàu này -> chờ người làm bấm LƯU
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
    if (!id) return; // lưu không thành công
    await sleep(400);
    const f = tkForm() || f0, ph = layPhien(), l = tkDoc(TK), ct = tkChiTiet(root());
    let rec = l.find((x) => x.id === id && dkChuan(x.soDK) === dkChuan(f.soDK));
    if (rec) { rec.xoa = false; rec.ht = hinhThuc(f.loai, f.tab); Object.assign(rec, ct); } // lưu lại lượt đã có: giữ thời gian lần đầu
    else { rec = Object.assign({ id, soDK: f.soDK, tenPT: f.tenPT, ht: hinhThuc(f.loai, f.tab), tab: f.tab, t: Date.now(), u: ph ? ph.u : '' }, ct); l.push(rec); }
    tkGhi(TK, l.filter((x) => Date.now() - x.t < TK_GIU));
    guiSheet([recGui(rec)]);
  }
  async function tkSauXoa(f) {
    // chỉ đánh dấu xoá khi lượt đó thật sự biến mất (người làm có thể bấm Huỷ ở hộp xác nhận)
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

  // ---- Xuất Excel (.xlsx tự tạo, không cần thư viện) ----
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zipStore(files) { // [{name, text}] -> Uint8Array (ZIP không nén)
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
  function taoXlsx(rows, widths, tenSheet, khoa) { // rows: [[{v, s}]], s: 0 thường, 1 tiêu đề, 2 đầu cột, 3 ô có viền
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
  // Khoá file Excel (chỉ chủ quản biết mật khẩu mở khoá; mật khẩu không nằm trong mã, chỉ có mã băm SHA-512)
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
  // Lượt QLVR gửi về từ tab qlvr (do tab này mở) – chỉ nhận từ đúng trang qlvr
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

  // ---------- Tổng tháng theo tài khoản (chỉ chủ quản) + gộp file thống kê từ máy khác ----------
  const TKG = 'cvhh_thongke_gop';
  function tkTatCa() { // máy này (chưa xoá) + đã gộp (+ Google Sheet với chủ quản); bỏ trùng theo hệ + Số ĐKHC + ID lượt
    const m = new Map();
    tkDoc(TKG).concat(tkDoc(TK).filter((x) => !x.xoa)).forEach((x) => m.set(khoaTK(x), x));
    if (laChuQuan()) {
      // Sheet là bản CHUẨN (chủ quản có thể đã sửa/xoá trên Sheet): tháng nào đã tải từ Sheet thì lấy theo Sheet,
      // chỉ giữ thêm lượt của máy này chưa kịp gửi lên
      const sh = tkSheetDoc(), choGui = new Set(tkDoc(LS_OUT).filter((x) => x.op === 'ghi').map((x) => x.k));
      Object.keys(sh).forEach((ym) => { for (const [k, x] of m) if (thangCua(x.t) === ym && !choGui.has(k)) m.delete(k); (sh[ym].ds || []).forEach((x) => m.set(khoaTK(x), x)); });
    }
    return [...m.values()];
  }
  const tkSheetDoc = () => { try { return JSON.parse(localStorage.getItem(LS_SHEET) || '{}'); } catch (e) { return {}; } };
  async function tkTaiSheet(ym) { // chỉ chủ quản: tải toàn bộ lượt của mọi tài khoản trong tháng từ Google Sheet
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
  // Đọc file .xlsx thống kê (do ứng dụng xuất, kể cả đã mở/lưu lại bằng Excel)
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


  // =====================================================================
  // ĐỐI CHIẾU TIN NHẮN ĐẠI LÝ với dữ liệu phương tiện trong CSDL (CSDL luôn đúng)
  //   Số ĐKHC · Chủ phương tiện · Trọng tải toàn phần. Khớp -> điền bình thường; lệch -> tô đỏ, KHÔNG ghi đè CSDL.
  // =====================================================================
  function soVN(x) { // "2.779,3" | "3305,6" | "2251.41" | "4.110" -> số
    let s = String(x || '').replace(/\s/g, ''); if (!/\d/.test(s)) return NaN;
    if (s.includes('.') && s.includes(',')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (s.includes(',')) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return parseFloat(s);
  }
  const CO_CHUNG = ['doanhnghieptunhan', 'trachnhiemhuuhan', 'motthanhvien', 'congty', 'cophan', 'tnhh', 'mtv', 'cty', 'vantaithuy', 'vantaibien', 'vantai', 'vtt', 'thuongmai', 'dichvu', 'xaydung', 'dautu', 'phattrien', 'sanxuat', 'kinhdoanh', 'hoptacxa', 'htx', 'dntn', 'xuatnhapkhau', 'tm', 'dv', 'vt'];
  function coLoi(x) { // phần tên riêng của công ty
    let t = norm(x || '').replace(/[^a-z0-9]/g, '');
    for (let lap = 0; lap < 3; lap++) for (const w of CO_CHUNG) { if (t.startsWith(w)) t = t.slice(w.length); }
    for (const w of CO_CHUNG) if (w.length >= 5) t = t.split(w).join('');
    return t;
  }
  function coKhop(a, b) { // true / false / null (không đủ dữ liệu)
    const x = coLoi(a), y = coLoi(b); if (!x || !y || /^chuaxacdinh/.test(norm(b).replace(/[^a-z0-9]/g, ''))) return null;
    if (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)))) return true;
    let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
    return i / Math.min(x.length, y.length) >= 0.75 && i >= 5;
  }
  function taiKhop(tttp, ds) { // tttp tin nhắn khớp một trong các trọng tải CSDL (sai số 1 tấn / 0,2%)
    const a = soVN(tttp); const b = ds.map(soVN).filter((v) => v > 0); if (!(a > 0) || !b.length) return null;
    return b.some((v) => Math.abs(v - a) <= Math.max(1, v * 0.002));
  }
  function doiChieuCSDL(rt, d) {
    const L = []; if (!rt) return L;
    const dkF = gv(rt, 'Số ĐKHC', 'text'), chuF = gv(rt, '+Chủ phương tiện', 'select');
    const taiF = { 'Trọng tải': gv(rt, 'Trọng tải:', 'text'), S1: gv(rt, 'Trọng tải S1', 'text'), S2: gv(rt, 'Trọng tải S2', 'text'), SB: gv(rt, 'Trọng tải SB', 'text') };
    if (!dkF) return L;
    // xoá viền đỏ của lần đối chiếu trước (nếu lần này khớp thì không còn đỏ)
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
    if (!rt && listFilter()) return doFindRL(); // đang ở màn hình danh sách: tìm & mở tàu luôn
    if (!rt) return log(['Chưa mở form Phương tiện thủy nội địa.']);
    const d = getData(); if (!d.soDK) return log(['Chưa có Số ĐKHC.']);
    const e = field(rt, 'Chọn phương tiện', 'select');
    let r = await setSelect(e, d.soDK, { allowDup: false, khongKiem: true });
    if (r.startsWith('CẦN')) { // các lựa chọn trùng tên y hệt (vd 2 dòng "VIỆT THUẬN TĐ-08") -> chọn dòng đầu rồi kiểm tra Số ĐKHC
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
    // Đối chiếu tin nhắn với CSDL TRƯỚC khi điền (Số ĐKHC, Chủ PT, TTTP) – lệch thì tô đỏ, không ghi đè CSDL
    const DC = doiChieuCSDL(rt, d);
    // Ghi nhớ đoàn lai TRƯỚC khi điền: chọn "Cập mạn" ô trên cùng làm hệ thống xoá Đoàn lai
    const doanTruoc = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
    if (doanTruoc.length >= 2 && !dsTin(d).length) nhoDoan(d.soDK || gv(rt, 'Số ĐKHC', 'text'), doanTruoc);
    // Cập mạn: điền vào ô "Cập mạn" trên cùng -> hệ thống tự điền vị trí + cập mạn phía dưới
    if (d.capMan) { await run('Cập mạn (ô trên cùng)', () => setSelect(field(rt, 'Cập mạn', 'select', 'first'), d.capMan, { khongKiem: true })); await sleep(800); }
    const ttLab = findLabel(rt, 'T. trưởng');
    if (d.thuyenTruong) await run('Thuyền trưởng', () => setText(field(rt, 'T. trưởng', 'text'), d.thuyenTruong));
    if (d.phone) await run('Phone', () => setText(field(rt, 'Phone', 'text', 'first', ttLab), d.phone));
    if (d.soTV) await run('Số TV', () => setText(field(rt, 'Số TV', 'text'), d.soTV));
    // Chủ PT: chỉ điền khi CSDL đang TRỐNG (CSDL đã có thì giữ, lệch đã tô đỏ ở bước đối chiếu). Khai thác: không điền.
    if (d.chuPT && !gv(rt, '+Chủ phương tiện', 'select')) await run('Chủ PT (CSDL trống – theo tin nhắn, kiểm tra)', () => setSelect(field(rt, '+Chủ phương tiện', 'select'), coKey(d.chuPT), { onlyIfEmpty: true }));
    if (d.daiLy) await run('Đại lý', () => setSelect(field(rt, '+Đại lý', 'select'), d.daiLy));
    if (d.loai) await run('Loại chuyến', () => setRadio(rt, d.loai));
    await sleep(300);
    if (d.mucDich) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), d.mucDich));
    // Phần "Hàng trên phương tiện / Tên hàng / Số tấn" phía trên: KHÔNG điền (theo yêu cầu)
    if (d.soTan && d.coHang !== 'Không') await run('Hàng hóa xếp/dỡ', () => addHangXepDo(rt, 'dỡ', d.tenHang, d.soTan));
    if (d.tu) await run('Đến từ cảng', () => setSelect(field(rt, '+Đến từ cảng', 'select'), d.tu));
    if (d.ve) await run('Cảng đến tiếp theo', () => setSelect(field(rt, '+Cảng đến tiếp theo', 'select'), d.ve));
    if (d.thoiGian) d.thoiGian = gioMacDinh(); // tính lại đúng lúc bấm ②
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
    // Ngày cấp phép = ngày của Thời gian vào (DD/MM/YYYY)
    if (d.thoiGian) {
      const ngay = d.thoiGian.split(' ')[1];
      if (ngay) await run('Ngày cấp phép', () => setText(field(rt, 'Ngày cấp phép', 'text'), ngay));
    }
    if (d.ghiChu) await run('Ghi chú', () => setText(field(rt, 'Ghi chú:', 'text'), d.ghiChu));
    // Đoàn lai: thêm lại sà lan bị hệ thống xoá mất
    {
      const dk = d.soDK || gv(root(), 'Số ĐKHC', 'text');
      // KHÔNG gộp đoàn cũ với tin nhắn: đích = tin nhắn (nếu có) hoặc đoàn trên form trước khi điền
      try { const x = await kiemTraDoanMoi(Object.assign({}, d, { soDK: dk }), doanTruoc); if (x.length) L.push('', ...x); } catch (e) { L.push('Đoàn lai: lỗi ' + e.message); }
    }
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    L.push('', 'Còn lại tự điền: Số giấy phép… rồi bấm LƯU.');
    log((DC.length ? DC.concat(['']) : []).concat(L));
  }

  // ================= RÚT LƯỢNG RỜI =================
  // Màn hình danh sách: ô lọc "Số ĐKHC/Tên phương tiện"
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
    f.focus(); setVal(f, d.soDK); f.dispatchEvent(new Event('change', { bubbles: true }));
    const btnTK = [...document.querySelectorAll('button')].find((b) => /tìm kiếm/i.test(b.textContent) && b.offsetParent !== null && !b.closest('#cvhh-panel'));
    const key = norm(d.soDK).replace(/[^a-z0-9]/g, '');
    const coDong = () => [...document.querySelectorAll('.InovuaReactDataGrid__row')].some((r) => r.offsetParent !== null && norm(r.textContent).replace(/[^a-z0-9]/g, '').indexOf(key) >= 0);
    if (btnTK) btnTK.click();
    await sleep(400); await waitFor(coDong, 3000, 100); await sleep(150);
    const rows = [...document.querySelectorAll('.InovuaReactDataGrid__row, [role=row], tr')].filter((r) => r.offsetParent !== null && !r.closest('#cvhh-panel') && norm(r.textContent).replace(/[^a-z0-9]/g, '').indexOf(key) >= 0);
    if (rows.length !== 1) return log(['Tìm thấy ' + rows.length + ' dòng có ' + d.soDK + '. ' + (rows.length ? 'Nhấp đúp đúng dòng đang làm hàng rồi bấm ④.' : 'Kiểm tra lại số ĐKHC / khu vực / "Chưa kết thúc".')]);
    const cell = rows[0].querySelector('.InovuaReactDataGrid__cell__content, [role=cell], [role=gridcell], td') || rows[0];
    const cr = cell.getBoundingClientRect();
    const mo = { bubbles: true, cancelable: true, view: window, clientX: cr.left + 5, clientY: cr.top + 5 };
    ['mousedown', 'mouseup', 'click', 'mousedown', 'mouseup', 'click'].forEach((t, i) => cell.dispatchEvent(new MouseEvent(t, { ...mo, detail: i < 3 ? 1 : 2 })));
    cell.dispatchEvent(new MouseEvent('dblclick', { ...mo, detail: 2 }));
    for (let i = 0; i < 12 && !root(); i++) await sleep(300);
    if (!root()) { // dự phòng: dòng đã được chọn -> bấm SỬA
      const sua = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'SỬA' && !b.disabled && b.offsetParent !== null);
      if (sua) sua.click();
      for (let i = 0; i < 15 && !root(); i++) await sleep(300);
    }
    if (!root()) return log(['Không tự mở được – nhấp đúp vào dòng ' + d.soDK + ' rồi bấm ④.']);
    const h = host(); if (panel.parentElement !== h) h.appendChild(panel);
    const L0 = ['Đã mở ' + d.soDK + '. Bấm ' + (d.dieuDong ? '⑤ Tạo điều động & điền.' : '④ Tạo lượt rời & điền.')];
    log(L0.concat(['(đang kiểm tra vị trí tàu mẹ…)']));
    try { const w = await kiemTraTauMe(root()); log(L0.concat(w)); } catch (e) { log(L0); }
  }
  // ---- chờ thông minh: chạy tiếp ngay khi trang sẵn sàng (thay cho chờ cố định) ----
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
  function toTay(e, ghi) { // ô để người làm tự điền: tô tím/vàng (chỉ ở tab hiện tại)
    if (!e) return;
    if (e.dataset.cvhhPh === undefined) e.dataset.cvhhPh = e.placeholder || '';
    dau(boxEl(e), { style: { outline: '3px solid #8e24aa', outlineOffset: '-1px' } });
    dau(e, { style: { background: '#fff8c5' }, ph: ghi || e.placeholder });
  }
  function tabButtons(rt) {
    return [...rt.querySelectorAll('button')].filter((b) => b.offsetParent !== null && /^(cấp phép (vào|rời|vào rời)|điều động lần|lần khác)/i.test(b.textContent.trim()))
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  }
  // Đọc tab CUỐI của bản ghi: vị trí + tàu cập mạn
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
  // So vị trí trong bản ghi với vị trí HIỆN TẠI của tàu mẹ trên CSDL (chạy ngầm)
  async function kiemTraTauMe(rt) {
    if (!rt) return [];
    try { // nhớ đoàn lai đầy đủ (tab vào) để lần nhập mới tự bổ sung phao thiếu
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
    // 0) đoàn lai + Số TV đầy đủ của lượt VÀO (lượt rời phải có đủ đoàn)
    await clickTab(tabs[0]); rt = root();
    const doanVao = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
    const tvVao = gv(rt, 'Số TV', 'text');
    if (doanVao.length >= 2) nhoDoan(dkForm, doanVao);
    // 1) đọc vị trí + tàu cập mạn CUỐI CÙNG (tab điều động gần nhất, hoặc cấp phép vào)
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
    // 2) + -> Lượt rời (tạo từ tab cuối, kiểm tra đúng tab mới ID:0 trước khi điền)
    const moiR = await taoLuotDDTu(last.textContent.trim(), /lượt rời/i);
    if (typeof moiR === 'string') return log(L.concat(['⚠️ ' + moiR + ' – bấm tay + → Lượt rời rồi bấm ④ lại.']));
    rt = root();
    L.push('Tạo tab: ' + moiR.textContent.trim() + ' ✓');
    // 3) điền cấp phép rời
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
    // hàng xếp: dòng có sẵn thì sửa, chưa có thì thêm. RỜI KHÔNG HÀNG: không khai hàng xếp.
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
    // đoàn lai: lượt rời phải có ĐỦ sà lan như lượt vào; Số TV như lượt vào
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

  // ================= ĐIỀU ĐỘNG SANG TÀU KHÁC =================
  // Vị trí tàu biển lấy từ trang https://kht1.cangvuhanghaiquangninh.gov.vn/vitritau.aspx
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
    if (!o) w = window.open(VT_URL, 'cvhh_vitritau'); // mở NGAY lúc bấm (trình duyệt chỉ cho mở tab khi vừa bấm)
    if (!o) { // thử bộ nhớ copy (khi tab vị trí không gửi được trực tiếp)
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
    if (hit.length !== 1) return { err: (hit.length ? 'Có ' + hit.length + ' tàu trùng tên "' + ten + '"' : 'Không thấy tàu "' + ten + '" trên trang Vị trí tàu') + ' – chọn Đến cầu / Vị trí đến bằng tay.' };
    return hit[0];
  }
  const p2 = (v) => String(v).padStart(2, '0');
  const fmtTG = (x) => p2(x.getHours()) + ':' + p2(x.getMinutes()) + ' ' + p2(x.getDate()) + '/' + p2(x.getMonth() + 1) + '/' + x.getFullYear();
  const tanVN = (v) => { const [a, b] = String(v).replace(/\./g, '').split(','); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
  // ---------- ĐOÀN ĐẨY (1 tàu đẩy + các phao/sà lan) ----------
  function doanChips(rt) {
    const lab = labels(rt).find((l) => /^Đoàn lai\s*:?$/.test(l.t)); if (!lab) return [];
    const ly = cy(lab.r);
    return [...rt.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.closest('#cvhh-panel') && Math.abs(cy(b.getBoundingClientRect()) - ly) < 16 && /[A-ZĐ]{1,3}-?\d{3,5}/.test(b.textContent))
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  }
  const soPhao = (t) => ((t || '').match(/([A-ZĐ]{1,3})-?(\d{3,5})/) || []).slice(1).join('-');
  // Chia cặp theo số đăng ký liền nhau: 6315+6316, 6318+6319 ...
  function chiaCap(list) {
    const s = [...list].sort((a, b) => (+(a.split('-')[1] || 0)) - (+(b.split('-')[1] || 0)));
    const out = []; for (let i = 0; i < s.length; i += 2) out.push(s.slice(i, i + 2)); return out;
  }
  // Số TV: tàu đẩy 3 người đi cả 2 lượt, thuyền viên trên phao chia đôi (lượt 1 nhận phần lẻ)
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
  function nhoDoan(soDK, ds, ghiDe) { // ghiDe: danh sách từ TIN NHẮN -> thay hẳn đoàn đã nhớ
    if (!soDK || !ds || (!ghiDe && ds.length < 2) || !ds.length) return;
    try { const o = JSON.parse(localStorage.getItem(LS_DOAN) || '{}'); const cu = o[soDK] || []; if (ghiDe || ds.length >= cu.length) { o[soDK] = ds; localStorage.setItem(LS_DOAN, JSON.stringify(o)); } } catch (e) { }
  }
  // ĐOÀN LAI ĐÍCH cho lượt này:
  //  1) tin nhắn có ghi sà lan  -> ĐÚNG danh sách tin nhắn (bỏ phao cũ không có trong tin, thêm phao thiếu)
  //  2) tin nhắn không ghi      -> GIỮ NGUYÊN đoàn trên form (2 là 2, 4 là 4);
  //     chỉ khi form là một PHẦN của đoàn đầy đủ chuyến trước (hệ thống chép thiếu, vd lệnh tách cặp) mới bổ sung cho đủ
  const dsTin = (d) => (d && d.doanLai ? [...new Set(d.doanLai.toUpperCase().split(/[,;\s]+/).map(soPhao).filter(Boolean))] : []);
  function doanDich(d, co, dk, nhoThu) {
    const tin = dsTin(d);
    if (tin.length) return { ds: tin, nguon: 'theo tin nhắn' };
    const nho = nhoThu || doanDaNho(dk);
    if (co.length && nho.length > co.length && co.every((x) => nho.includes(x))) return { ds: nho, nguon: 'đủ đoàn chuyến trước (form chỉ chép ' + co.length + ')' };
    if (co.length) return { ds: co, nguon: 'giữ nguyên như chuyến cũ' };
    return { ds: nho, nguon: 'đoàn chuyến trước' };
  }
  async function datDoan(dich, L) { // đưa đoàn lai trên form về ĐÚNG danh sách dich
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
  // Thêm 1 phao: "+" cạnh Đoàn lai -> "PT thủy nội địa" -> ô "Chọn tàu" -> OK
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
  // So đoàn lai trên form với danh sách đầy đủ (tin nhắn > đã nhớ) -> thêm phao thiếu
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


  // ================= ĐOÀN ĐẨY CHUYỂN SANG TÀU MẸ KHÁC =================
  // Mỗi cặp sà lan 1 lệnh: chép từ lệnh GẦN NHẤT của cặp đó (vd ĐĐ1 -> ĐĐ3, ĐĐ2 -> ĐĐ4),
  // rời từ vị trí hiện tại của cặp -> đến vị trí tàu mẹ mới, cập mạn tàu mẹ mới.
  // Thời gian rời / Số lệnh ĐĐ / Ngày cấp phép / Ghi chú GP rời để trống (tô tím).
  // Mục đích lệnh điều động ra TÀU MẸ: theo hàng của lệnh điều động CUỐI
  // lệnh cuối KHÔNG hàng -> Xếp hàng; có hàng (hoặc tin nhắn nêu số tấn) -> Dỡ hàng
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
    // lượt vào
    await clickTab(tabs[0]); rt = root();
    const ds = doanChips(rt).map((c) => soPhao(c.textContent)).filter(Boolean);
    nhoDoan(dk, ds);
    const vao = { khu: gv(rt, 'Vào cầu', 'select') || gv(rt, 'Rời cầu', 'select'), vt: gv(rt, 'Vị trí', 'select'), cap: gv(rt, 'Cập mạn', 'select', 'last'), md: gv(rt, 'Mục đích', 'select'), tv: gv(rt, 'Số TV', 'text'), hang: gv(rt, 'Hàng trên phương tiện', 'select') };
    const tong = parseInt(vao.tv, 10) || 0;
    const caps = chiaCap(ds);
    L.push('Đoàn ' + dk + ': ' + caps.length + ' lệnh (' + caps.map((c) => c.join('+')).join(' | ') + ') → tàu mẹ mới ' + (d.capMan || '?'));
    if (tong) L.push('Số TV cả đoàn ' + tong + ' → mỗi lệnh: ' + caps.map((c, i) => tvChia(tong, caps.length, i)).join(' / ') + ' (tàu đẩy 3 + chia đều thuyền viên sà lan)');
    // đọc các lệnh điều động đã có
    const dd = [];
    for (const t of tabButtons(root()).slice(1)) {
      if (!/điều động/i.test(t.textContent)) continue;
      await clickTab(t); const r2 = root();
      dd.push({ ten: t.textContent.trim(), id: luotId(r2), chips: doanChips(r2).map((c) => soPhao(c.textContent)), den: gv(r2, 'Đến cầu', 'select'), vtDen: gv(r2, 'Vị trí đến', 'select'), cap: gv(r2, 'Cập mạn', 'select', 'last'), md: gv(r2, 'Mục đích', 'select'), tv: gv(r2, 'Số TV', 'text'), hang: gv(r2, 'Hàng trên phương tiện', 'select') });
    }
    if (dd.some((x) => x.id === 'ID:0')) return log(L.concat(['⚠️ Đang có lệnh điều động CHƯA LƯU (' + dd.filter((x) => x.id === 'ID:0').map((x) => x.ten).join(', ') + '). LƯU hoặc HỦY rồi bấm lại.']));
    const vt = await vtP;
    if (vt.stop) return;
    if (vt.err) L.push('⚠️ Vị trí tàu mẹ mới: ' + vt.err);
    else L.push('Vị trí hiện tại ' + vt.ten + ': ' + vt.khu + ' / ' + vt.vt);
    const daTao = [];
    for (let i = 0; i < caps.length; i++) {
      const cap = caps[i];
      // lệnh điều động CUỐI có chứa cặp này (kể cả lệnh đi nguyên đoàn) -> Rời cầu = Đến cầu của lệnh đó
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
      const md = mdH || (src && src.md) || vao.md;
      if (md && norm(gv(rt, 'Mục đích', 'select')) !== norm(md)) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), md));
      if (d.capMan) {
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
      // Số TV theo công thức: tàu đẩy 3 người đi mọi lệnh, thuyền viên còn lại (cả đoàn - 3) chia đều, lệnh đầu nhận phần lẻ
      const tvMoi = tong ? String(tvChia(tong, caps.length, i)) : ((src && src.tv) || '');
      if (tvMoi && gv(rt, 'Số TV', 'text') !== tvMoi) await run('Số TV', () => setText(field(rt, 'Số TV', 'text'), tvMoi));
      for (const [lab, ghi] of [['Thời gian rời', 'hh:mm DD/MM/YYYY'], ['Số lệnh', 'Số lệnh ĐĐ'], ['Ngày cấp phép', 'hh:mm DD/MM/YYYY'], ['Ghi chú GP rời', 'Ghi chú GP rời']]) {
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
    let vtP = d.capMan ? layViTri(d.capMan) : null; // bắt đầu tra vị trí ngay (có thể mở tab Vị trí tàu)
    let NGUYEN = false, dsVao = [], tongVao = 0; // NGUYEN: đoàn đi nguyên đoàn (Con Ong / Cặp Tiên) -> 1 lệnh
    // ĐOÀN ĐẨY (lượt vào có ≥2 sà lan) -> tách mỗi cặp 1 lệnh, chép từ lệnh gần nhất của cặp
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
    // 1) vị trí + cập mạn + mục đích của tab CUỐI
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
    // đoàn đẩy?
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
        let idx = 0, luot = 0; // luot: 0 = lượt đầu của đợt (nhiều TV hơn), 1 = lượt sau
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
    // vị trí tàu biển mới (trang Vị trí tàu tại cảng)
    if (!d.capMan && (doan || NGUYEN) && capCu) { d.capMan = capCu; L.push('Tàu mẹ (theo tab cuối): ' + capCu); }
    if (!vtP) vtP = d.capMan ? layViTri(d.capMan) : Promise.resolve({ err: 'tin nhắn không có tàu biển mới – chọn Đến cầu / Vị trí đến bằng tay' });
    const vt = await vtP;
    if (vt.stop) return;
    rt = root(); if (!rt) return log(['Form đã đóng – mở lại tàu (③) rồi bấm ⑤.']);
    if (vt.err) L.push('⚠️ ' + vt.err);
    else L.push('Vị trí hiện tại tàu mẹ ' + vt.ten + ' (' + (vt.src || 'trang Vị trí tàu') + '): ' + vt.khu + ' / ' + vt.vt);
    // 2) + -> Điều động (tạo từ tab cuối, kiểm tra đúng tab mới ID:0 trước khi điền)
    // Nguyên đoàn: tạo từ tab có ĐỦ đoàn lai (tab cuối nếu đủ, không thì tab CẤP PHÉP VÀO); vị trí rời vẫn là vị trí CUỐI
    const nguon = NGUYEN && chipsCuoi.length < dsVao.length ? tabs[0] : last;
    const tabMoi = await taoLuotDDTu(nguon.textContent.trim(), /^điều động/i);
    if (typeof tabMoi === 'string') return log(L.concat(['⚠️ ' + tabMoi + ' – bấm tay + → Điều động rồi bấm lại.']));
    rt = root();
    L.push('Tạo tab: ' + tabMoi.textContent.trim() + ' ✓');
    // 3) điền
    await run('Loại chuyến', () => setRadio(rt, 'Điều động')); await sleep(500); rt = root();
    let khuR = khu, viTriR = viTri;
    if (khuR) await run('Rời cầu/Khu neo', () => setSelect(field(rt, 'Rời cầu', 'select'), khuR));
    await sleep(400);
    if (viTriR) await run('Vị trí (rời)', () => setSelect(field(rt, 'Vị trí (', 'select') || field(rt, 'Vị trí', 'select'), viTriR));
    await sleep(300);
    if (!vt.err) {
      await run('Đến cầu/Khu neo', () => setSelect(field(rt, 'Đến cầu', 'select'), vt.khu)); await sleep(500); rt = root();
      await run('Vị trí đến', () => setSelect(field(rt, 'Vị trí đến', 'select'), vt.vt));
    } else { mark(field(rt, 'Đến cầu', 'select'), '#e53935'); mark(field(rt, 'Vị trí đến', 'select'), '#e53935'); }
    if (d.capMan) await run('Tích Cập mạn', () => setCheck(field(rt, 'Cập mạn', 'checkbox', 'last'), true));
    if (d.capMan && k(gv(rt, 'Cập mạn', 'select', 'last')) !== k(d.capMan)) await run('Cập mạn (dưới)', () => setSelect(field(rt, 'Cập mạn', 'select', 'last'), d.capMan));
    if (d.capMan && !vt.err) { const m2 = mdTheoHang(hangCuoi, d.soTan); if (m2) { mucDich = m2; L.push('Mục đích: lệnh cuối ' + (hangCuoi || '?') + (d.soTan ? ', tin nêu ' + d.soTan + ' tấn' : '') + ' → ' + m2); } }
    if (mucDich && norm(gv(rt, 'Mục đích', 'select')) !== norm(mucDich)) await run('Mục đích', () => setSelect(field(rt, 'Mục đích', 'select'), mucDich));
    const tg = new Date(Date.now() + 70 * 60000);
    const tgr = fmtTG(tg), ncp = fmtTG(new Date(tg.getTime() - 3 * 60000));
    await run('Thời gian rời (+1h10)', () => setText(field(rt, 'Thời gian rời', 'text'), tgr));
    await run('Ngày cấp phép (−3 phút)', () => setText(field(rt, 'Ngày cấp phép', 'text'), ncp));
    // Số lệnh ĐĐ: NHẬP TAY – tô nổi bật
    const sl = field(rt, 'Số lệnh', 'text');
    if (sl) toTay(sl, '⚠ NHẬP SỐ LỆNH ĐĐ');
    L.push('Số lệnh ĐĐ: ⚠️ NHẬP TAY (ô tô tím/vàng)');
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
    // hàng dỡ: sửa dòng có sẵn hoặc thêm dòng mới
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

  // ================= TÁCH ĐIỀU ĐỘNG ĐOÀN ĐẨY =================
  // Đoàn 1 tàu đẩy + N sà lan: mỗi lệnh = tàu đẩy + 2 sà lan (cặp số liền nhau; lẻ thì lệnh cuối 1 sà lan).
  // Bấm 1 lần -> tạo TẤT CẢ các lệnh còn thiếu (bỏ qua cặp đã có lệnh, không tạo trùng).
  // Mỗi lệnh tạo từ tab CẤP PHÉP VÀO (hệ thống chép đủ đoàn lai, không chép ghi chú cũ).
  // Vị trí / cập mạn / mục đích giữ như lượt VÀO. Số TV: tàu đẩy 3 người đi mọi lệnh,
  // thuyền viên còn lại chia đều cho các lệnh (lệnh đầu nhận phần lẻ). 4 ô để người làm tự điền.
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
  async function taoLuotDDTuVao() { return taoLuotDDTu(null); }
  // Tạo lượt điều động mới từ tab nguồn (đã LƯU). Hệ thống chép dữ liệu của tab đang mở sang lượt mới.
  async function taoLuotDDTu(tenNguon, menuRe) {
    menuRe = menuRe || /^điều động/i;
    const laRoi = /rời/i.test(String(menuRe));
    let rt = root();
    const nguon = tenNguon ? tabButtons(rt).find((b) => b.textContent.trim() === tenNguon) : tabButtons(rt)[0];
    if (!nguon) return 'không thấy tab ' + (tenNguon || 'CẤP PHÉP VÀO');
    await clickTab(nguon); rt = root();
    if (!/contained/.test(nguon.className) && !/contained/.test(((tabButtons(rt).find((b) => b.textContent.trim() === nguon.textContent.trim())) || {}).className || '')) return 'không mở được tab ' + nguon.textContent.trim();
    if (luotId(rt) === 'ID:0') return 'tab ' + nguon.textContent.trim() + ' chưa LƯU';
    const plus = timPlusTab(rt); if (!plus) return 'không thấy nút "+"';
    const n = tabButtons(rt).length;
    plus.click();
    const mi = await chonMenu(menuRe);
    if (!mi) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true })); return 'nút "+" không mở menu ' + (laRoi ? 'Lượt rời' : 'Điều động'); }
    mi.click();
    if (!await waitFor(() => root() && tabButtons(root()).length > n, 3500, 80)) return 'không thấy tab mới';
    await sleep(250);
    const moi = laRoi ? (tabButtons(root()).find((b) => /^cấp phép rời$/i.test(b.textContent.trim())) || tabButtons(root()).slice(-1)[0]) : tabButtons(root()).slice(-1)[0];
    for (let k = 0; k < 3; k++) { // hệ thống hay tự nhảy sang tab khác -> bấm lại tab mới và kiểm tra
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
    // 1) lượt VÀO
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
    // 2) cặp nào đã có lệnh (kể cả lệnh chưa lưu) -> bỏ qua, tránh trùng
    const daCo = new Set();
    for (const t of tabButtons(root()).slice(1)) {
      if (!/điều động/i.test(t.textContent)) continue;
      await clickTab(t);
      const cc = doanChips(root()).map((c) => soPhao(c.textContent));
      const j = caps.findIndex((c) => c.length === cc.length && c.every((x) => cc.includes(x)));
      if (j >= 0) daCo.add(j);
    }
    const canTao = caps.map((c, i) => i).filter((i) => !daCo.has(i));
    if (daCo.size) L.push('Đã có lệnh cho: ' + [...daCo].map((i) => caps[i].join('+')).join(' | ') + ' → bỏ qua');
    if (!canTao.length) return log(L.concat(['✓ Đã tách đủ ' + caps.length + ' lệnh – không tạo thêm.']));
    // 3) tạo từng lệnh còn thiếu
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
      for (const [lab, ghi] of [['Thời gian rời', 'hh:mm DD/MM/YYYY'], ['Số lệnh', 'Số lệnh ĐĐ'], ['Ngày cấp phép', 'hh:mm DD/MM/YYYY'], ['Ghi chú GP rời', 'vd 21H00 RA NEO ' + (viTri || '')]]) {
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

  // ---- Chép dữ liệu chuyến (đang hiện trên form) sang qlvr qua bộ nhớ copy ----
  function selText(e) { return e ? (((rsContainer(e).querySelector('[class*="singleValue"]') || {}).textContent) || '').trim() : ''; }
  async function doExport() {
    let rt = root(); if (!rt) return log(['Chưa mở form.']);
    // qlvr chỉ cần lượt VÀO hoặc lượt RỜI – KHÔNG chép lượt điều động.
    //  đang ở tab vào -> chép VÀO; đang ở tab rời -> chép RỜI; đang ở tab điều động -> RỜI nếu đã có, chưa có thì VÀO.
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
      // cho tàu mới chưa có trên qlvr
      cap: g('Cấp phương tiện', 'select'), loaiPT: g('Loại phương tiện', 'select'), congDung: g('Công dụng', 'select'), chuPT: g('+Chủ phương tiện', 'select'),
      capMan: tkChiTiet(rt).capMan, // cho thống kê qlvr
    };
    // Phiếu chuyển sang qlvr: mã cấp quyền + thời điểm chép + hạn phiên đăng nhập csdltau (qlvr chỉ nhận trong 30 phút)
    { const ph = layPhien(); d.ma = layMa(); d.t = Date.now(); d.ph = ph ? ph.het : 0; d.u = ph ? ph.u : ''; }
    if (/điều động/i.test(d.loai)) return log(['⚠️ Lượt điều động không cần chép sang qlvr. Bấm tab CẤP PHÉP VÀO hoặc CẤP PHÉP RỜI rồi bấm lại.']);
    if (chepRoi) { d.loai = 'Rời'; d.khu = g('Rời cầu', 'select') || d.khu; d.tgVao = ''; }
    const txt = 'CVHH-QLVR:' + JSON.stringify(d);
    let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {}
    // Mở sẵn trang Lịch sử qlvr đã tìm theo số đăng ký
    if (d.soDK) window.open('https://qlvr.vimawa.gov.vn/group/lich_su_mien_giam_tthc?keywords=' + encodeURIComponent(d.soDK) + '&_pagging=first&_rows=15&_page=1', '_blank');
    log([(chepRoi ? 'Chép lượt RỜI' : 'Chép lượt VÀO' + (/rời/i.test(d.loai) ? ' + RỜI' : '')) + ' sang qlvr.', ok ? '📤 Đã chép và mở qlvr (tab mới, đã tìm ' + d.soDK + '). Ở đó: chọn chuyến mẫu → ≡ → Sao chép → ở tab mới bấm nút 🚢 CVHH Nhập liệu.' : '⚠️ Không chép tự động được. Bôi đen dòng dưới rồi Ctrl+C:', '',
      'Tàu ' + d.soDK + ' | ' + d.loai + ' | ' + d.viTri + ' ' + d.khu + ' | vào ' + (d.tgVao || '-') + ' | rời ' + (d.tgRoi || '-') + ' | ' + (soTan ? tenHang + ' ' + soTan + ' tấn' : 'không hàng'),
      ok ? '' : txt]);
  }

  // Hiện nút khi form đang mở
  setInterval(() => { const ok = !!root() || !!listFilter(); btn.style.display = ok ? 'block' : 'none'; if (!ok && panel) panel.style.display = 'none'; else if (panel && panel.style.display !== 'none' && panel.parentElement !== host()) host().appendChild(panel); refreshActions(); }, 1000);

  // Cho phép kiểm tra từ Console
  window.cvhhDoanDich = (d, co, nho) => doanDich(d, co, d.soDK, nho || []).ds; window.cvhhKieu = (x) => kieuTin(x); window.cvhhCoKhop = (a, b) => coKhop(a, b); window.cvhhDoiChieu = (d) => doiChieuCSDL(root(), d || {}); window.cvhhTaiKhop = (a, b) => taiKhop(a, b); window.cvhhSoVN = (x) => soVN(x); window.cvhhNguyenDoan = (a, b) => nguyenDoan(a, b); window.cvhhParse = parse;
  // Kiểm tra vị trí các ô (chỉ đánh dấu xanh, không điền): gõ cvhhLocate() trong Console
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

























































































