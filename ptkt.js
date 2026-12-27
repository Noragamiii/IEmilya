/* PTKT – BỘ BÁO KỸ THUẬT (đợt 137, 27/12/2026). Người dùng: "thêm tính năng báo về mặt ptkt, dạng bot báo" · "ptkt thì không cần mở lap vì chỉ theo đồ thị" · "gợi ý mua bán nữa nhưng đừng nhiều quá".
 *
 * MỘT bộ luật dùng ở hai nơi: trang điện thoại (web/m/index.html, mục Báo) và bot Telegram chạy trên GitHub (pm/bot_telegram/bot.mjs). Chỉ cần nến ngày, không cần máy tính, không cần app.
 * CHỌN LUẬT BẰNG CÁCH ĐẾM (Claude outputs/dot-137/kc_bao*.py + dem_ptkt.mjs): 316 mã (VN100 + VNSmallCap + mã giữ), 2018 – 12/2026, mua giá mở cửa phiên sau, so với trung bình cả rổ cùng ngày.
 *   • Hơn 30 mẫu quen thuộc đã thử. Cắt MA50, cắt MA200, MA50 cắt MA200, vượt đỉnh 20 phiên, RSI dưới 30, khối lượng đột biến: KHÔNG hơn mua ngẫu nhiên → không gợi ý mua bán theo các mẫu này, chỉ báo để biết.
 *   • Giữ lại 2 mẫu MUA và 2 mẫu BÁN: cùng dấu ở cả hai nửa lịch sử và gần như mọi năm. Lợi thế NHỎ (khoảng 1–2% sau 60 phiên, chưa trừ phí) → để tham khảo, không thay câu chốt của mã (pm/ketluan.py).
 *   • Hạn chế: rổ gồm các mã còn niêm yết tới nay nên quá khứ đẹp hơn thật; thử nhiều mẫu thì luôn có mẫu đẹp do may.
 * Đổi luật thì chạy lại dem_ptkt.mjs và sửa bảng KC. Không viết tên mã ở đây. */
(function (root) {
  'use strict';
  const N = x => typeof x === 'number' && isFinite(x);
  /* KC: [số lần, hơn mặt bằng sau 10 phiên, 20 phiên, 60 phiên, số năm cùng chiều ở 10 phiên, ở 60 phiên, số năm] */
  const KC = { m1: [2962, 0.009, 0.0082, 0.0184, 9, 8, 9], m2: [3257, 0.0034, 0.0058, 0.0148, 7, 8, 9], b1: [5559, -0.0075, -0.0083, -0.0091, 9, 9, 9], b2: [1955, -0.005, -0.0065, -0.0087, 8, 6, 9], u200: [3484, -0.0018, 0.0013, 0.0006, 7, 4, 9], d200: [3667, 0.0009, 0.0004, 0.0004, 4, 4, 9], h52: [2689, 0.0021, 0.0043, 0.0106, 5, 8, 9], l52: [1548, -0.0105, -0.0168, -0.0183, 9, 8, 9], rs: [9476, -0.0064, -0.0062, -0.0065, 9, 7, 9], sp: [9023, -0.0017, -0.0046, -0.0059, 7, 8, 9], vu: [7671, -0.0056, -0.0054, -0.0084, 9, 9, 9], vd: [3862, -0.0001, -0.0017, 0.0031, 7, 5, 9] };
  const TEN = { m1: 'Nghỉ sau nhịp tăng mạnh', m2: 'Lùi về MA20, bán đã cạn', b1: 'Thủng đáy 20 phiên, dưới MA200', b2: 'Thủng MA50 với khối lượng lớn', u200: 'Vượt lên trên MA200', d200: 'Rơi xuống dưới MA200', h52: 'Lên đỉnh cao nhất 1 năm', l52: 'Xuống đáy thấp nhất 1 năm', rs: 'Vượt kháng cự', sp: 'Thủng hỗ trợ', vu: 'Khối lượng lớn, giá tăng', vd: 'Khối lượng lớn, giá giảm' };
  const LOAI = { m1: 'mua', m2: 'mua', b1: 'ban', b2: 'ban' };
  const LAP = 10;                                   // chỉ báo khi 10 phiên liền trước không có cùng mẫu (tính từ nến, không phụ thuộc lúc bắt đầu xem → điện thoại và bot luôn ra cùng kết quả)

  /* rows: [[ngày, mở, cao, thấp, đóng, khối lượng], …] cũ → mới */
  function chi(rows) {
    const n = rows.length, C = rows.map(r => r[4]), V = rows.map(r => r[5] || 0), tb = (X, w) => { const o = Array(n).fill(null); let s = 0; for (let i = 0; i < n; i++) { s += X[i]; if (i >= w) s -= X[i - w]; if (i >= w - 1) o[i] = s / w; } return o; };
    const v = tb(V, 20), R = Array(n).fill(null); let au = 0, ad = 0;
    for (let i = 1; i < n; i++) { const d = C[i] - C[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0); if (i <= 14) { au += u / 14; ad += w / 14; } else { au = (au * 13 + u) / 14; ad = (ad * 13 + w) / 14; } if (i >= 30) R[i] = ad === 0 ? 100 : 100 - 100 / (1 + au / ad); }
    const kyTruoc = (w, f) => i => { if (i < w) return null; let m = C[i - w]; for (let j = i - w + 1; j < i; j++) m = f(m, C[j]); return m; };      // đỉnh / đáy giá đóng cửa của w phiên TRƯỚC phiên i
    return { rows, n, C, V, L: rows.map(r => r[3]), H: rows.map(r => r[2]), m20: tb(C, 20), m50: tb(C, 50), m200: tb(C, 200), R, v20: i => (i > 0 ? v[i - 1] : null), lo20: kyTruoc(20, Math.min), hi250: kyTruoc(250, Math.max), lo250: kyTruoc(250, Math.min), dinh: i => { let m = 0; for (let j = Math.max(0, i - 249); j <= i; j++) m = Math.max(m, C[j]); return m; } };
  }
  /* hỗ trợ / kháng cự – cùng cách tính với bctc/ta.levels của app: đỉnh, đáy cục bộ (3 phiên mỗi bên) trong 250 phiên, gom các mức cách nhau ≤ 1,5%, cần ít nhất 2 lần chạm */
  function muc(I, i, c) {
    const k = 3, P = []; for (let j = Math.max(k, i - 250); j <= i - k; j++) { let hi = true, lo = true; for (let q = j - k; q <= j + k; q++) { if (I.H[q] > I.H[j]) hi = false; if (I.L[q] < I.L[j]) lo = false; } if (hi) P.push(I.H[j]); if (lo) P.push(I.L[j]); }
    P.sort((a, b) => a - b); const G = []; for (const p of P) { const g = G[G.length - 1]; if (g && p <= g.hi * 1.015) { g.hi = p; g.n++; g.s += p; } else G.push({ hi: p, n: 1, s: p }); }
    const L = G.filter(g => g.n >= 2).map(g => [g.s / g.n, g.n]); c = c || I.C[i];
    return { s: L.filter(x => x[0] < c * 0.995).sort((a, b) => b[0] - a[0]).slice(0, 2), r: L.filter(x => x[0] > c * 1.005).sort((a, b) => a[0] - b[0]).slice(0, 2) };
  }
  /* các mẫu đúng ở phiên i (chưa bỏ trùng). tam = phiên đang chạy: chưa đủ khối lượng cả ngày nên không xét mẫu "khối lượng cạn" */
  function mau(I, i, tam) {
    const o = [], c = I.C[i], p = I.C[i - 1]; if (i < 211 || !N(I.m200[i]) || !N(I.m200[i - 1]) || !(p > 0)) return o;
    const a = I.m50[i], a1 = I.m50[i - 1], b = I.m200[i], b1 = I.m200[i - 1], r = I.R[i], r1 = I.R[i - 1], v = I.V[i], v20 = I.v20(i), up = c > a && a > b && a > I.m50[i - 10], cd = c / I.dinh(i) - 1, l = I.lo20(i), l1 = I.lo20(i - 1), ch = c / p - 1;
    if (up && r < 70 && r1 >= 70 && cd > -0.1) o.push('m1');
    if (!tam && up && I.L[i] <= I.m20[i] * 1.01 && c >= I.m20[i] * 0.99 && v < 0.7 * v20 && cd > -0.12) o.push('m2');
    if (c < l && !(p < l1) && c < b) o.push('b1');
    if (c < a && p >= a1 && v >= 1.5 * v20) o.push('b2');
    if (c > b && p <= b1) o.push('u200'); if (c < b && p >= b1) o.push('d200');
    const h2 = I.hi250(i), l2 = I.lo250(i); if (h2 && c > h2) o.push('h52'); if (l2 && c < l2) o.push('l52');
    if (v20 > 0 && v >= 2 * v20 && Math.abs(ch) >= 0.02) o.push(ch > 0 ? 'vu' : 'vd');
    return o;
  }
  /* mẫu + vượt kháng cự / thủng hỗ trợ (mức tính tới phiên trước) */
  function tatCa(I, i, tam) { const k = mau(I, i, tam), m = muc(I, i - 1), c = I.C[i]; if (m.r[0] && c > m.r[0][0] * 1.005) k.push('rs'); if (m.s[0] && c < m.s[0][0] * 0.995) k.push('sp'); return { k, m }; }
  /* danh sách báo của `nhin` phiên cuối, đã bỏ trùng. Mỗi báo: {d, k, b: mua|ban|tin, c, x: số liệu kèm theo, tam} */
  function bao(rows, o) {
    o = o || {}; const I = chi(rows), n = I.n, nhin = o.nhin || 10, out = [], cu = {}; if (n < 215) return { I, L: out };
    for (let i = Math.max(211, n - nhin - LAP); i < n; i++) {
      const tam = !!(o.tam && i === n - 1), K = tatCa(I, i, tam), c = I.C[i];
      for (const k of K.k) { const t = cu[k]; cu[k] = i; if ((t != null && i - t <= LAP) || i < n - nhin) continue;
        out.push({ d: rows[i][0], i, k, b: LOAI[k] || 'tin', c, ch: c / I.C[i - 1] - 1, tam, m20: I.m20[i], m50: I.m50[i], m200: I.m200[i], r: I.R[i], kv: I.v20(i) ? I.V[i] / I.v20(i) : null, cd: c / I.dinh(i) - 1, mv: k === 'rs' ? K.m.r[0] : k === 'sp' ? K.m.s[0] : null }); }
    }
    return { I, L: out };
  }
  const nf = (v, d) => v.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }), gia = v => (N(v) ? nf(v / 1000, 2) : '–'), pt = (v, d) => (N(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v) * 100, d == null ? 1 : d) + '%' : '–');
  /* câu chữ của một báo – không có lời khuyên ngoài điều kiện của mẫu */
  function chu(e) {
    const g = gia(e.c), dc = e.tam ? 'Giá đang ở' : 'Đóng cửa', s = { m1: `RSI 14 phiên vừa về ${nf(e.r, 0)} sau khi lên trên 70. Giá ${g} vẫn trên MA50 (${gia(e.m50)}) và MA200 (${gia(e.m200)}), cách đỉnh 1 năm ${pt(e.cd, 0).replace('−', '')}.`, m2: `Giá ${g} về sát MA20 (${gia(e.m20)}), khối lượng chỉ ${nf(e.kv || 0, 1)} lần trung bình. MA50 vẫn đi lên, trên MA200.`,
      b1: `${dc} ${g}, thấp nhất 20 phiên, dưới MA200 (${gia(e.m200)}).`, b2: `Giá ${g} rơi khỏi MA50 (${gia(e.m50)}), khối lượng ${nf(e.kv || 0, 1)} lần trung bình.`, u200: `Giá ${g}, MA200 đang ở ${gia(e.m200)}.`, d200: `Giá ${g}, MA200 đang ở ${gia(e.m200)}.`, h52: `${dc} ${g}, cao nhất 250 phiên.`, l52: `${dc} ${g}, thấp nhất 250 phiên.`,
      rs: e.mv ? `Giá ${g} qua mức ${gia(e.mv[0])} từng chặn ${e.mv[1]} lần.` : '', sp: e.mv ? `Giá ${g} mất mức ${gia(e.mv[0])} từng đỡ ${e.mv[1]} lần.` : '', vu: `Giá ${pt(e.ch)}, khối lượng ${nf(e.kv || 0, 1)} lần trung bình 20 phiên.`, vd: `Giá ${pt(e.ch)}, khối lượng ${nf(e.kv || 0, 1)} lần trung bình 20 phiên.` };
    return { ten: TEN[e.k], so: s[e.k] || '', sai: e.b === 'mua' ? `Bỏ ý định này nếu đóng cửa dưới MA50 (${gia(e.m50)}).` : '', kc: dem(e.k) };
  }
  /* bằng chứng của một mẫu, viết thành câu: mẫu mua đọc ở 60 phiên (người dùng giữ dài), mẫu bán và mẫu để biết đọc ở 10 phiên */
  const GHI = { rs: 'Đừng mua đuổi.', vu: 'Đừng mua đuổi.', l52: 'Đừng bắt đáy.' };
  function dem(k) {
    const x = KC[k]; if (!x) return ''; const mua = LOAI[k] === 'mua', v = mua ? x[3] : x[1], y = mua ? x[5] : x[4], f = (v > 0 ? 'hơn ' : 'kém ') + nf(Math.abs(v) * 100, 1) + '%';
    if (!LOAI[k] && Math.abs(v) < 0.004) return `Đếm ${nf(x[0], 0)} lần từ 2018: không khác mua ngẫu nhiên.`;
    return `${mua ? 60 : 10} phiên sau thường ${f.replace(/ (.*)/, ' mặt bằng $1')} (đếm ${nf(x[0], 0)} lần từ 2018, đúng ${y}/${x[6]} năm).${GHI[k] ? ' ' + GHI[k] : ''}`;
  }
  root.PTKT = { chi, muc, mau, tatCa, bao, chu, dem, gia, pt, KC, TEN, LOAI, VER: 1 };
})(typeof globalThis !== 'undefined' ? globalThis : this);
