/* LÕI BIỂU ĐỒ NẾN DÙNG CHUNG – máy tính (web/kchart.js) và điện thoại (web/m/index.html) (30/11/2026 – đợt 54).
 * Thư viện vẽ: KLineChart 10.1.0 (Apache 2.0) – web/klinecharts.min.js; thiếu tệp thì tự tải từ jsDelivr / unpkg.
 * Ở đây có: nạp thư viện, tiếng Việt, định dạng số kiểu Việt Nam (20,05 · 1.652,64 · 10,33M · 2,1 tỷ), màu theo giao diện,
 * công cụ vẽ tự làm (hình chữ nhật, chữ, thước đo, vị thế mua R:R, đường giá vốn / giá chờ mua, mốc cung – cầu),
 * chỉ báo RSI có vạch 30 / 70, danh sách công cụ vẽ & chỉ báo dùng chung cho thanh công cụ, chuyển dữ liệu & gộp nến tuần / tháng.
 * Giá cổ phiếu vẽ theo NGHÌN ĐỒNG (như bảng giá), chỉ số theo điểm. */
(function () {
  'use strict';
  if (window.KLV) return;
  const KLV = {};
  const isNum = v => typeof v === 'number' && isFinite(v);
  KLV.isNum = isNum;

  /* ---------------- số kiểu Việt Nam ---------------- */
  /* "1234.56" → "1.234,56"; giữ dấu và đuôi chữ (M, K, %, tỷ) */
  function vnNum(s) {
    const m = /^([+\-−]?)(\d+)(?:\.(\d+))?(.*)$/.exec(String(s));
    if (!m) return String(s);
    return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (m[3] ? ',' + m[3] : '') + m[4];
  }
  KLV.vnNum = vnNum;
  const fx = (v, d) => (isNum(v) ? vnNum(v.toFixed(d)) : '–');
  KLV.fx = fx;
  function big(v) {
    const n = +v; if (!isNum(n)) return String(v);
    const a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + (a / 1e9).toFixed(2) + ' tỷ';
    if (a >= 1e6) return s + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e4) return s + (a / 1e3).toFixed(1) + 'K';
    return s + Math.round(a);
  }
  KLV.big = v => vnNum(big(v));
  KLV.pct = (v, d = 2) => (isNum(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + vnNum(Math.abs(v * 100).toFixed(d)) + '%' : '–');

  /* ---------------- nạp thư viện ---------------- */
  let P = null;
  KLV.load = function (base) {
    if (window.klinecharts) { setup(); return Promise.resolve(window.klinecharts); }
    if (P) return P;
    const SRC = [(base || '/web/') + 'klinecharts.min.js', 'https://cdn.jsdelivr.net/npm/klinecharts@10.1.0/dist/umd/klinecharts.min.js', 'https://unpkg.com/klinecharts@10.1.0/dist/umd/klinecharts.min.js'];
    const one = src => new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = () => (window.klinecharts ? res() : rej(new Error('rỗng'))); sc.onerror = () => rej(new Error('lỗi')); document.head.appendChild(sc); });
    P = SRC.reduce((p, src) => p.catch(() => one(src)), Promise.reject(new Error('bắt đầu')))
      .then(() => { setup(); return window.klinecharts; })
      .catch(() => { P = null; throw new Error('Không tải được thư viện biểu đồ (thiếu tệp klinecharts.min.js và máy không vào được mạng).'); });
    return P;
  };

  /* ---------------- màu ---------------- */
  /* t: {up, down, ref, ceil, floor, text, text2, text3, grid, bg, surface, accent, font, dark} */
  KLV.styles = function (t) {
    const f = t.font || 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    const tx = (c, s, w) => ({ color: c, size: s || 11, family: f, weight: w || 'normal' });
    return {
      grid: { horizontal: { color: t.grid, style: 'dashed', dashedValue: [3, 3] }, vertical: { color: t.grid, show: false } },
      candle: {
        type: 'candle_solid',
        bar: { compareRule: 'current_open', upColor: t.up, downColor: t.down, noChangeColor: t.ref || t.text3, upBorderColor: t.up, downBorderColor: t.down, noChangeBorderColor: t.ref || t.text3, upWickColor: t.up, downWickColor: t.down, noChangeWickColor: t.ref || t.text3 },
        area: { lineColor: t.accent, lineSize: 1.6, backgroundColor: [{ offset: 0, color: hexA(t.accent, 0.02) }, { offset: 1, color: hexA(t.accent, 0.22) }] },
        priceMark: {
          high: Object.assign(tx(t.text2, 10), { color: t.text2, textSize: 10, textFamily: f }),
          low: Object.assign(tx(t.text2, 10), { color: t.text2, textSize: 10, textFamily: f }),
          last: { upColor: t.up, downColor: t.down, noChangeColor: t.ref || t.text3, compareRule: 'previous_close', line: { show: true, style: 'dashed', dashedValue: [4, 4], size: 1 }, text: { show: true, size: 11, family: f, weight: '700', paddingLeft: 4, paddingRight: 4, paddingTop: 3, paddingBottom: 3, color: '#FFFFFF', borderRadius: 3 } },
        },
        tooltip: { showRule: 'always', showType: 'standard', title: { show: false }, legend: Object.assign(tx(t.text2, 12), { marginLeft: 6, marginTop: 4, marginRight: 6, marginBottom: 2, defaultValue: '–' }) },
      },
      indicator: {
        ohlc: { upColor: hexA(t.up, 0.75), downColor: hexA(t.down, 0.75), noChangeColor: t.text3 },
        bars: [{ upColor: hexA(t.up, 0.62), downColor: hexA(t.down, 0.62), noChangeColor: t.text3 }],
        lines: [{ color: '#E08A1E', size: 1.2 }, { color: '#3B6FD9', size: 1.2 }, { color: '#9B4FD1', size: 1.2 }, { color: '#12A5A5', size: 1.2 }, { color: '#D14F8E', size: 1.2 }],
        lastValueMark: { show: false },
        tooltip: { showRule: 'always', showType: 'standard', title: Object.assign(tx(t.text2, 11, '700'), { show: true, showName: true, showParams: true }), legend: Object.assign(tx(t.text2, 11), { marginLeft: 6, marginTop: 3, marginRight: 4, marginBottom: 2 }) },
      },
      xAxis: { axisLine: { color: t.grid }, tickLine: { color: t.grid }, tickText: tx(t.text3, 11) },
      yAxis: { axisLine: { color: t.grid }, tickLine: { color: t.grid }, tickText: tx(t.text3, 11) },
      separator: { size: 1, color: t.grid, fill: true, activeBackgroundColor: hexA(t.accent, 0.12) },
      crosshair: {
        horizontal: { line: { color: t.text3, dashedValue: [4, 3] }, text: { color: t.bg, backgroundColor: t.text, borderColor: t.text, size: 11, family: f, borderRadius: 3 } },
        vertical: { line: { color: t.text3, dashedValue: [4, 3] }, text: { color: t.bg, backgroundColor: t.text, borderColor: t.text, size: 11, family: f, borderRadius: 3 } },
      },
      overlay: {
        point: { color: t.accent, borderColor: hexA(t.accent, 0.35), activeColor: t.accent, activeBorderColor: hexA(t.accent, 0.35), radius: 4.5, activeRadius: 5.5 },
        line: { color: t.accent, size: 1.4 },
        rect: { color: hexA(t.accent, 0.14), borderColor: t.accent, borderSize: 1 },
        polygon: { color: hexA(t.accent, 0.14), borderColor: t.accent },
        circle: { color: hexA(t.accent, 0.14), borderColor: t.accent },
        text: { color: '#FFFFFF', backgroundColor: t.accent, borderColor: t.accent, size: 11, family: f, borderRadius: 3 },
      },
    };
  };
  function hexA(c, a) {
    c = String(c || '#888').trim();
    let m = /^#([0-9a-f]{3})$/i.exec(c);
    if (m) c = '#' + m[1].split('').map(x => x + x).join('');
    m = /^#([0-9a-f]{6})$/i.exec(c);
    if (m) { const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
    m = /^rgba?\(([^)]+)\)$/i.exec(c);
    if (m) { const p = m[1].split(',').map(s => s.trim()); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; }
    return c;
  }
  KLV.hexA = hexA;

  /* ---------------- định dạng ngày / số cho từng biểu đồ ---------------- */
  const TPL = { 'YYYY-MM-DD': 'DD/MM/YYYY', 'MM-DD': 'DD/MM', 'YYYY-MM': 'MM/YYYY', 'YYYY-MM-DD HH:mm': 'HH:mm DD/MM', 'MM-DD HH:mm': 'DD/MM HH:mm', YYYY: 'YYYY', 'HH:mm': 'HH:mm', 'HH:mm:ss': 'HH:mm:ss' };
  KLV.formatter = () => ({
    formatDate: ({ dateTimeFormat, timestamp, template }) => window.klinecharts.utils.formatDate(dateTimeFormat, timestamp, TPL[template] || template),
    formatBigNumber: big,
  });
  KLV.init = function (el, theme, extra) {
    const kc = window.klinecharts;
    const ch = kc.init(el, Object.assign({
      locale: 'vi-VN', timezone: 'Asia/Ho_Chi_Minh', styles: KLV.styles(theme), formatter: KLV.formatter(),
      thousandsSeparator: { sign: '.', format: v => vnNum(v) }, hotkey: { enabled: false },
      layout: { barSpaceLimit: { min: 0.25, max: 60 } },
    }, extra || {}));
    return ch;
  };

  /* ---------------- dữ liệu ---------------- */
  const D2TS = d => Date.parse(d + 'T00:00:00+07:00');
  KLV.d2ts = D2TS;
  /* rows ngày [[yyyy-mm-dd, o, h, l, c, v]] (đồng) → nến (nghìn đồng nếu k = 1000) */
  KLV.bars = (rows, k) => rows.map(r => ({ timestamp: D2TS(r[0]), open: r[1] / k, high: r[2] / k, low: r[3] / k, close: r[4] / k, volume: r[5] || 0 }));
  /* rows trong phiên [[epoch giây, o, h, l, c, v]] */
  KLV.ibars = (rows, k) => rows.map(r => ({ timestamp: r[0] * 1000, open: r[1] / k, high: r[2] / k, low: r[3] / k, close: r[4] / k, volume: r[5] || 0 }));
  /* gộp nến ngày → tuần ('W') / tháng ('M'); mốc thời gian = phiên ĐẦU của tuần / tháng (nét vẽ đổi khung vẫn đúng chỗ) */
  KLV.agg = function (rows, tf) {
    if (tf !== 'W' && tf !== 'M') return rows;
    const key = d => { if (tf === 'M') return d.slice(0, 7); const x = new Date(d + 'T00:00:00Z'), day = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - day); return x.toISOString().slice(0, 10); };
    const out = []; let cur = null, ck = null;
    for (const r of rows) { const k = key(r[0]); if (k !== ck) { cur = [r[0], r[1], r[2], r[3], r[4], r[5] || 0]; out.push(cur); ck = k; } else { cur[2] = Math.max(cur[2], r[2]); cur[3] = Math.min(cur[3], r[3]); cur[4] = r[4]; cur[5] += r[5] || 0; } }
    return out;
  };
  KLV.period = tf => (tf === 'W' ? { type: 'week', span: 1 } : tf === 'M' ? { type: 'month', span: 1 } : tf === 'D' ? { type: 'day', span: 1 } : +tf >= 60 ? { type: 'hour', span: +tf / 60 } : { type: 'minute', span: +tf });

  /* ---------------- màu giá theo quy ước Việt Nam ---------------- */
  /* 'ce' trần (tím) · 'fl' sàn (xanh lam) · 'rf' tham chiếu (vàng) · 'up' tăng (xanh lá) · 'dn' giảm (đỏ) */
  KLV.cls = (p, q) => {
    if (!isNum(p) || !q) return '';
    if (isNum(q.ceil) && p >= q.ceil - 1e-6) return 'ce';
    if (isNum(q.floor) && p <= q.floor + 1e-6) return 'fl';
    if (isNum(q.ref)) return Math.abs(p - q.ref) < 1e-6 ? 'rf' : p > q.ref ? 'up' : 'dn';
    return '';
  };

  /* ---------------- công cụ vẽ ---------------- */
  /* [tên overlay, biểu tượng SVG path, tên tiếng Việt, mẹo] */
  const I = (d, extra) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra || ''}</svg>`;
  KLV.TOOLS = [
    ['segment', I('<path d="M4 19 20 5"/><circle cx="4" cy="19" r="1.6" fill="currentColor"/><circle cx="20" cy="5" r="1.6" fill="currentColor"/>'), 'Đường xu hướng', 'Bấm 2 điểm. Kéo điểm đầu / cuối để chỉnh.'],
    ['rayLine', I('<path d="M4 19 20 5"/><circle cx="4" cy="19" r="1.6" fill="currentColor"/><path d="m16 5h4v4"/>'), 'Tia', 'Đường xu hướng kéo dài về bên phải.'],
    ['straightLine', I('<path d="M2 21 22 3"/>'), 'Đường thẳng', 'Kéo dài cả hai phía.'],
    ['horizontalStraightLine', I('<path d="M2 12h20"/>'), 'Đường ngang', 'Hỗ trợ / kháng cự: bấm 1 điểm.'],
    ['horizontalRayLine', I('<path d="M6 12h16"/><circle cx="6" cy="12" r="1.6" fill="currentColor"/>'), 'Tia ngang', 'Mức giá kéo từ một phiên sang phải.'],
    ['priceLine', I('<path d="M3 14h12"/><rect x="15" y="10" width="7" height="8" rx="1.5"/>'), 'Đường giá có nhãn', 'Đường ngang kèm nhãn giá.'],
    ['verticalStraightLine', I('<path d="M12 2v20"/>'), 'Đường dọc', 'Đánh dấu một phiên (ngày công bố BCTC, sự kiện…).'],
    ['parallelStraightLine', I('<path d="M3 17 17 5M7 21 21 9"/>'), 'Kênh song song', 'Bấm 3 điểm: 2 điểm cho đường thứ nhất, điểm 3 cho độ rộng kênh.'],
    ['priceChannelLine', I('<path d="M3 18 21 8M3 12 21 2M3 22 21 13" stroke-dasharray="0"/>'), 'Kênh giá', 'Kênh 3 đường song song.'],
    ['fibonacciLine', I('<path d="M3 4h18M3 9h18M3 13h18M3 16h18M3 20h18" stroke-width="1.3"/>'), 'Fibonacci thoái lui', 'Bấm đỉnh rồi đáy (hoặc ngược lại): các mức 23,6% · 38,2% · 50% · 61,8% · 78,6%.'],
    ['kcRect', I('<rect x="4" y="6" width="16" height="12" rx="1"/>'), 'Hình chữ nhật', 'Khoanh vùng tích lũy / vùng giá: bấm 2 góc.'],
    ['kcText', I('<path d="M5 6h14M12 6v13"/>'), 'Ghi chữ', 'Bấm vào chỗ muốn ghi rồi gõ nội dung. Bấm đúp vào chữ để sửa.'],
    ['kcMeasure', I('<path d="M4 20 20 4"/><path d="m6 16 2 2M9 13l2 2M12 10l2 2M15 7l2 2"/>'), 'Thước đo', 'Bấm 2 điểm: chênh lệch giá, %, số nến, số ngày.'],
    ['kcLong', I('<path d="M4 4h16v7H4z" stroke-opacity=".8"/><path d="M4 13h16v7H4z" stroke-opacity=".8"/><path d="M4 12h16" stroke-width="2.2"/>'), 'Vị thế mua (R:R)', 'Bấm 3 lần: giá MUA → giá CẮT LỖ → giá CHỐT LỜI (điểm này cũng quyết định độ rộng). Tự tính lời / lỗ %, tỷ lệ R:R trước và sau phí.'],
    ['brush', I('<path d="M3 20c3-1 4-4 6-6s4-1 6-4 3-5 6-6"/>'), 'Bút vẽ tự do', 'Giữ chuột / ngón tay và kéo.'],
  ];
  KLV.TOOL_NAME = Object.fromEntries(KLV.TOOLS.map(x => [x[0], x[2]]));

  /* ---------------- chỉ báo ---------------- */
  /* [mã, tên hiển thị, khung ('main' = trên biểu đồ giá, 'sub' = khung phụ), tham số, màu, mô tả] */
  KLV.INDS = [
    ['MA', 'MA 20/50/200', 'main', [20, 50, 200], ['#E08A1E', '#3B6FD9', '#9B4FD1'], 'Đường trung bình giá 20 / 50 / 200 phiên.'],
    ['EMA', 'EMA 9/21', 'main', [9, 21], ['#12A5A5', '#D14F8E'], 'Trung bình lũy thừa – nhạy hơn MA.'],
    ['BOLL', 'Bollinger', 'main', [20, 2], ['#8A7F72', '#8A7F72', '#8A7F72'], 'Dải Bollinger 20 phiên ±2 độ lệch chuẩn.'],
    ['SAR', 'Parabolic SAR', 'main', [2, 2, 20], ['#8A7F72'], 'Điểm dừng theo xu hướng.'],
    ['VOL', 'Khối lượng', 'sub', [20], ['#3B6FD9'], 'Khối lượng + trung bình 20 phiên.'],
    ['MACD', 'MACD', 'sub', [12, 26, 9], ['#3B6FD9', '#E08A1E', '#8A7F72'], 'MACD 12, 26, 9.'],
    ['kcRSI', 'RSI 14', 'sub', [14], ['#9B4FD1'], 'RSI 14 phiên (Wilder): trên 70 quá mua, dưới 30 quá bán.'],
    ['KDJ', 'Stochastic (KDJ)', 'sub', [9, 3, 3], ['#3B6FD9', '#E08A1E', '#9B4FD1'], 'Dao động ngẫu nhiên 9, 3, 3.'],
    ['OBV', 'OBV', 'sub', [30], ['#3B6FD9', '#E08A1E'], 'Khối lượng cân bằng – dòng tiền vào / ra.'],
    ['DMI', 'DMI / ADX', 'sub', [14, 6], ['#3B6FD9', '#D9534A', '#2E9E6E', '#E08A1E'], 'Sức mạnh xu hướng: ADX > 25 là có xu hướng.'],
    ['CCI', 'CCI', 'sub', [20], ['#3B6FD9'], 'Chỉ số kênh hàng hóa 20 phiên.'],
    ['WR', 'Williams %R', 'sub', [14], ['#3B6FD9'], 'Williams %R 14 phiên.'],
  ];
  /* bật một chỉ báo; trả paneId */
  KLV.addInd = function (ch, name) {
    const x = KLV.INDS.find(z => z[0] === name); if (!x) return null;
    const cfg = { name, calcParams: x[3].slice(), styles: { lines: x[4].map(c => ({ color: c, size: 1.2 })) } };
    if (x[2] === 'main') { cfg.paneId = 'candle_pane'; return ch.createIndicator(cfg, true); }
    cfg.paneId = 'kc_' + name.toLowerCase();
    return ch.createIndicator(cfg, false);
  };
  KLV.removeInd = function (ch, name) {
    const x = KLV.INDS.find(z => z[0] === name); if (!x) return;
    ch.removeIndicator(x[2] === 'main' ? { paneId: 'candle_pane', name } : { paneId: 'kc_' + name.toLowerCase() });
  };

  /* ---------------- đăng ký (1 lần) ---------------- */
  let READY = false;
  function setup() {
    if (READY || !window.klinecharts) return;
    READY = true;
    const kc = window.klinecharts;
    kc.registerLocale('vi-VN', { time: 'Thời gian', open: 'Mở', high: 'Cao', low: 'Thấp', close: 'Đóng', volume: 'KL', change: '±', turnover: 'GT', second: 'giây', minute: 'phút', hour: 'giờ', day: 'ngày', week: 'tuần', month: 'tháng', year: 'năm' });

    /* RSI Wilder 14 (như các trang khác của app) + vạch 30 / 70 */
    kc.registerIndicator({
      name: 'kcRSI', shortName: 'RSI', calcParams: [14], precision: 1, minValue: 0, maxValue: 100,
      figures: [{ key: 'rsi', title: 'RSI: ', type: 'line' }],
      calc: (list, ind) => {
        const n = ind.calcParams[0] || 14; let au = 0, ad = 0;
        return list.map((k, i) => {
          if (i === 0) return {};
          const d = k.close - list[i - 1].close, u = Math.max(d, 0), w = Math.max(-d, 0);
          if (i <= n) { au += u / n; ad += w / n; if (i < n) return {}; }
          else { au = (au * (n - 1) + u) / n; ad = (ad * (n - 1) + w) / n; }
          return { rsi: ad === 0 ? 100 : 100 - 100 / (1 + au / ad) };
        });
      },
      draw: ({ ctx, bounding, yAxis }) => {
        ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(138,127,114,.55)';
        for (const v of [30, 70]) { const y = Math.round(yAxis.convertToPixel(v)) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(bounding.width, y); ctx.stroke(); }
        ctx.restore(); return false;
      },
    });

    const txt = (x, y, text, st, align, base) => ({ type: 'text', attrs: { x, y, text, align: align || 'left', baseline: base || 'middle' }, styles: st, ignoreEvent: true });
    const label = (bg, col) => ({ color: col || '#fff', backgroundColor: bg, borderColor: bg, size: 11, weight: '700', borderRadius: 3, paddingLeft: 5, paddingRight: 5, paddingTop: 3, paddingBottom: 3 });
    const P2 = v => fx(v, 2);

    kc.registerOverlay({
      name: 'kcRect', totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: ({ coordinates, overlay }) => {
        if (coordinates.length < 2) return [];
        const [a, b] = coordinates, c = (overlay.extendData && overlay.extendData.color) || '#3B5FD9';
        return [{ type: 'rect', attrs: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) }, styles: { style: 'stroke_fill', color: hexA(c, 0.12), borderColor: c, borderSize: 1 } }];
      },
    });

    kc.registerOverlay({
      name: 'kcText', totalStep: 2, needDefaultPointFigure: true, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
      createPointFigures: ({ coordinates, overlay }) => {
        const e = overlay.extendData || {}, s = String(e.text || 'Ghi chú');
        return [{ type: 'text', attrs: { x: coordinates[0].x, y: coordinates[0].y, text: s, baseline: 'bottom', align: 'left' }, styles: { color: e.color || '#E9A234', size: 13, weight: '700', backgroundColor: 'rgba(0,0,0,0)', borderColor: 'rgba(0,0,0,0)', borderSize: 0, paddingLeft: 2, paddingRight: 2, paddingTop: 1, paddingBottom: 3 } }];
      },
    });

    kc.registerOverlay({
      name: 'kcMeasure', totalStep: 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: ({ coordinates, overlay }) => {
        if (coordinates.length < 2) return [];
        const [a, b] = coordinates, [p, q] = overlay.points;
        if (!p || !q || !isNum(p.value) || !isNum(q.value)) return [];
        const dv = q.value - p.value, up = dv >= 0, c = up ? '#2E9E6E' : '#D9534A';
        const bars = isNum(p.dataIndex) && isNum(q.dataIndex) ? q.dataIndex - p.dataIndex : null, days = isNum(p.timestamp) && isNum(q.timestamp) ? Math.round((q.timestamp - p.timestamp) / 864e5) : null;
        const t = `${up ? '+' : '−'}${P2(Math.abs(dv))} (${KLV.pct(p.value ? dv / p.value : null)})${bars != null ? ` · ${Math.abs(bars)} nến` : ''}${days ? ` · ${Math.abs(days)} ngày` : ''}`;
        const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
        return [
          { type: 'rect', attrs: { x: x0, y: y0, width: w, height: h }, styles: { style: 'fill', color: hexA(c, 0.16) }, ignoreEvent: false },
          { type: 'line', attrs: { coordinates: [{ x: a.x, y: a.y }, { x: b.x, y: b.y }] }, styles: { color: c, size: 1, style: 'dashed', dashedValue: [4, 3] } },
          txt(x0 + w / 2, up ? y0 - 4 : y0 + h + 4, t, label(c), 'center', up ? 'bottom' : 'top'),
        ];
      },
    });

    /* Vị thế mua: điểm 0 = giá mua, điểm 1 = cắt lỗ, điểm 2 = chốt lời (cũng là mép phải) */
    kc.registerOverlay({
      name: 'kcLong', totalStep: 4, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true,
      createPointFigures: ({ coordinates, overlay }) => {
        const pts = overlay.points, out = [];
        if (coordinates.length < 2 || pts.length < 2) return out;
        const e = pts[0].value, sl = pts[1].value, tp = pts[2] ? pts[2].value : null;
        const x0 = coordinates[0].x, xr = Math.max(...coordinates.map(c => c.x)), x1 = xr - x0 < 40 ? x0 + 140 : xr, w = x1 - x0;
        const yE = coordinates[0].y, yS = coordinates[1].y, yT = coordinates[2] ? coordinates[2].y : null;
        out.push({ type: 'rect', attrs: { x: x0, y: Math.min(yE, yS), width: w, height: Math.abs(yS - yE) }, styles: { style: 'fill', color: 'rgba(217,83,74,.18)' } });
        if (yT != null) out.push({ type: 'rect', attrs: { x: x0, y: Math.min(yE, yT), width: w, height: Math.abs(yT - yE) }, styles: { style: 'fill', color: 'rgba(46,158,110,.18)' } });
        out.push({ type: 'line', attrs: { coordinates: [{ x: x0, y: yE }, { x: x1, y: yE }] }, styles: { color: '#8A7F72', size: 1.5 } });
        const risk = Math.abs(e - sl), FB = 0.0015, FS = 0.0025;
        out.push(txt(x0 + 4, yS + (yS > yE ? 3 : -3), `Cắt lỗ ${P2(sl)} (${KLV.pct(e ? sl / e - 1 : null)})`, label('#D9534A'), 'left', yS > yE ? 'top' : 'bottom'));
        if (tp != null) {
          const rew = Math.abs(tp - e), rr = risk > 0 ? rew / risk : null;
          const netRew = tp * (1 - FS) - e * (1 + FB), netRisk = e * (1 + FB) - sl * (1 - FS), rrn = netRisk > 0 ? netRew / netRisk : null;
          out.push(txt(x0 + 4, yT + (yT > yE ? 3 : -3), `Chốt lời ${P2(tp)} (${KLV.pct(e ? tp / e - 1 : null)})`, label('#2E9E6E'), 'left', yT > yE ? 'top' : 'bottom'));
          out.push(txt(x1 - 4, yE - 3, `Mua ${P2(e)} · R:R ${isNum(rr) ? fx(rr, 2) : '–'}${isNum(rrn) ? ` (sau phí ${fx(rrn, 2)})` : ''}`, label('#51483F'), 'right', 'bottom'));
        } else out.push(txt(x0 + 4, yE - 3, `Mua ${P2(e)}`, label('#51483F'), 'left', 'bottom'));
        return out;
      },
    });

    /* Mốc cung – cầu (VN-Index): 1 điểm, chữ trong vòng tròn màu – trên đỉnh nến hoặc dưới đáy nến */
    kc.registerOverlay({
      name: 'kcMark', totalStep: 2, lock: true, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
      createPointFigures: ({ coordinates, overlay }) => {
        const e = overlay.extendData || {}, c = coordinates[0];
        return [txt(c.x, e.below ? c.y + 6 : c.y - 6, e.t || '•', { color: '#fff', backgroundColor: e.c || '#2F51C4', borderColor: e.c || '#2F51C4', size: 10, weight: '800', borderRadius: 8, paddingLeft: 4, paddingRight: 4, paddingTop: 2, paddingBottom: 2 }, 'center', e.below ? 'top' : 'bottom')];
      },
    });

    /* Đường giá vốn / giá chờ mua: ngang hết khung, có nhãn trái và nhãn trục giá */
    kc.registerOverlay({
      name: 'kcHLine', totalStep: 2, lock: true, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
      createPointFigures: ({ coordinates, bounding, overlay }) => {
        const e = overlay.extendData || {}, y = coordinates[0].y, c = e.c || '#E08A1E';
        return [{ type: 'line', attrs: { coordinates: [{ x: 0, y }, { x: bounding.width, y }] }, styles: { style: 'dashed', color: c, size: 1.2, dashedValue: [6, 4] }, ignoreEvent: true },
          txt(6, y - 2, `${e.name || ''} ${P2(overlay.points[0].value)}`, { color: c, backgroundColor: 'rgba(0,0,0,0)', borderColor: 'rgba(0,0,0,0)', borderSize: 0, size: 11, weight: '700', paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0 }, 'left', 'bottom')];
      },
      createYAxisFigures: ({ coordinates, bounding, overlay }) => {
        const e = overlay.extendData || {}, c = e.c || '#E08A1E';
        return [txt(2, coordinates[0].y, P2(overlay.points[0].value), label(c), 'left', 'middle')];
      },
    });
  }

  /* ---------------- ô nhập chữ nhỏ ngay trên biểu đồ (thay cho hộp thoại trình duyệt) ---------------- */
  KLV.ask = function (host, title, value, x, y) {
    return new Promise(res => {
      const box = document.createElement('form');
      box.className = 'klv-ask';
      box.style.cssText = `position:absolute;z-index:30;left:${Math.max(4, Math.min((x || 40), host.clientWidth - 250))}px;top:${Math.max(4, Math.min((y || 40), host.clientHeight - 60))}px;display:flex;gap:6px;align-items:center;background:var(--klv-bg,#fff);border:1px solid rgba(0,0,0,.2);border-radius:10px;padding:6px;box-shadow:0 6px 20px rgba(0,0,0,.18)`;
      box.innerHTML = `<input type="text" maxlength="120" aria-label="${title}" placeholder="${title}" style="font:600 14px system-ui,sans-serif;width:180px;padding:6px 8px;border:1px solid rgba(0,0,0,.25);border-radius:7px;color:inherit;background:transparent"><button type="submit" style="font:700 13px system-ui,sans-serif;padding:6px 10px;border:0;border-radius:7px;background:#3B5FD9;color:#fff">OK</button>`;
      const inp = box.querySelector('input'); inp.value = value || '';
      let done = false; const fin = v => { if (done) return; done = true; box.remove(); res(v); };
      box.addEventListener('submit', e => { e.preventDefault(); fin(inp.value.trim()); });
      inp.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(null); } });
      inp.addEventListener('blur', () => setTimeout(() => fin(inp.value.trim() || null), 150));
      host.appendChild(box); setTimeout(() => inp.focus(), 20);
    });
  };

  window.KLV = KLV;
})();
