/* 組裝學院：原創的循序漸進組裝課（8 關，基礎 → 進階）。
   每一步都有俯視（或側視）示意圖：這一步新增的零件亮起、之前的零件淡化。
   圖是用「0.5 吋孔距格線」畫的示意，不是官方說明書；零件位置請依手上的套件微調。
   路由：#/build/course（課程地圖）、#/build/course/<id>（逐步教學）。進度存在 st.course。 */
(function () {
  'use strict';
  const VX = window.VX;
  if (!VX || !VX.routes) return;
  const { h, toast } = VX;
  const NS = 'http://www.w3.org/2000/svg';
  const T = (s, o) => { let r = (window.VXI18N && window.VXI18N.tr) ? window.VXI18N.tr(s) : s; if (o) Object.keys(o).forEach((k) => { r = r.split('{' + k + '}').join(o[k]); }); return r; };


  /* ---------- 零件小語法（座標單位＝1 個孔距；孔心在整數座標；尺寸用官方 CAD 的真實大小）---------- */
  const bh = (x, y, n) => ({ t: 'beam', x, y, n, d: 'h' });
  const bv = (x, y, n) => ({ t: 'beam', x, y, n, d: 'v' });
  const pin = (x, y) => ({ t: 'pin', x, y });
  const pins = (...xy) => xy.map(([x, y]) => pin(x, y));
  const rect = (t, x, y, w, hh, label) => ({ t, x, y, w, h: hh, label });
  const at = (arr, y3) => arr.map((p) => Object.assign({}, p, { y3 })); // y3＝3D 中心高度（孔距）

  // 底盤：16 孔長 × 13 孔寬；4 根橫樑（第 3、8 孔撐電池與 Brain，第 11、14 孔撐馬達）
  const FRAME = () => [bh(0, 0, 16), bh(0, 12, 16), bv(0, 0, 13), bv(15, 0, 13)];
  const FRAME_PINS = () => pins([0, 0], [15, 0], [0, 12], [15, 12]);
  const CROSS = () => [bv(2, 0, 13), bv(7, 0, 13), bv(10, 0, 13), bv(13, 0, 13)];
  const CROSS_PINS = () => pins([2, 0], [2, 12], [7, 0], [7, 12], [10, 0], [10, 12], [13, 0], [13, 12]);
  const MOTORS = () => [rect('motor', 11.5, 2.5, 4.5, 4, '馬達'), rect('motor', 11.5, 9.5, 4.5, 4, '馬達')];
  const MOTOR_PINS = () => pins([10, 2], [13, 2], [10, 10], [13, 10]);
  const WHEELS = () => [rect('wheel', 11.5, -1.45, 3.5, 1.84), rect('wheel', 11.5, 13.45, 3.5, 1.84)];
  const CASTERS = () => [rect('rover', 1.5, -1.45, 2, 1.94), rect('rover', 1.5, 13.45, 2, 1.94)];
  const BRAIN = () => [rect('battery', 4.5, 6, 8.3, 4.6, '電池'), rect('brain', 4.5, 6, 8.4, 6, 'Brain')];
  const CABLES = () => [{ t: 'cable', pts: [[8.4, 4.6], [9, 4.6], [9, 3.4]] }, { t: 'cable', pts: [[8.4, 7.4], [9, 7.4], [9, 8.6]] }];
  const EXT = () => [bh(14, 4, 8), bh(14, 8, 8)];
  const EXT_PINS = () => pins([14, 4], [14, 8], [15, 4], [15, 8]);
  const ARMBASE = () => [Object.assign(rect('motor', 17.5, 6, 4.5, 4, '手臂馬達'), { y3: 1.96 }), { t: 'gear', x: 19.8, y: 6, tt: 36, y3: 3.3 }];
  const ARMBEAMS = () => at([bh(18, 5, 9), bh(18, 7, 9)], 3.45);
  const CLAW = () => at([bv(27, 4, 5), bh(27, 4, 3), bh(27, 8, 3), pin(27, 4), pin(27, 8), { t: 'band', x: 29, y: 4, x2: 29, y2: 8 }], 3.45);

  /* ---------- 8 關課程 ---------- */
  const COURSE = [
    { id: 'frame', lv: 1, tag: '基礎', min: 10, ic: '⬜', title: '做一個方框', goal: '學會「梁＋銷」怎麼接，做出一個 6×6 孔的方框。',
      need: '6 孔梁 ×4、銷 ×4',
      steps: [
        { say: '把兩根 6 孔梁橫著放，上面一根、下面一根，中間隔 4 個孔。', add: [bh(0, 0, 6), bh(0, 5, 6)], tip: '梁上的孔距都一樣，數孔就能定位，不用尺。' },
        { say: '再拿兩根 6 孔梁直著放，蓋在左右兩端，四個角剛好孔對孔。', add: [bv(0, 0, 6), bv(5, 0, 6)], tip: '先全部擺好再插銷，不要一根一根硬扣。' },
        { say: '在四個角各插 1 支銷，把梁連在一起。', add: pins([0, 0], [5, 0], [0, 5], [5, 5]), tip: '銷要推到底，聽到「喀」一聲或看到銷頭貼平。' },
        { say: '用手對角輕推，感受方框會不會變成平行四邊形。', add: [], tip: '先記住這個「歪歪的」感覺，下一關就會解決它。', check: '我推了方框，它會歪成平行四邊形。' },
      ],
      test: ['四個角都有銷，沒有少', '方框是正方形，四邊都是 6 孔', '推對角時會歪（先記住，下一關解決）'] },
    { id: 'tri', lv: 1, tag: '基礎', min: 10, ic: '🔺', title: '三角形最穩', goal: '加一根斜撐，讓方框推不歪。',
      need: '前一關的方框、斜撐梁 ×1、銷 ×2',
      base: () => [bh(0, 0, 6), bh(0, 5, 6), bv(0, 0, 6), bv(5, 0, 6), ...pins([0, 0], [5, 0], [0, 5], [5, 5])],
      steps: [
        { say: '拿一根長梁，從左上角斜著放到右下角。', add: [{ t: 'diag', x: 0, y: 0, x2: 5, y2: 5 }], tip: '斜撐把四邊形切成兩個三角形，三角形的邊長一定，形狀就不會變。' },
        { say: '用 2 支銷固定斜撐的兩端。', add: pins([0, 0], [5, 5]), tip: '兩端都要固定，只固定一端還是會轉。' },
        { say: '再用手對角推推看，比上一關穩多少？', add: [], tip: '把兩次的感覺寫進工程筆記，這就是「測試紀錄」。', check: '加了斜撐後，推它不再變形。' },
      ],
      test: ['斜撐兩端都有銷', '對角推不變形', '我能用一句話說出「為什麼三角形最穩」'] },
    { id: 'chassis', lv: 2, tag: '基礎', min: 20, ic: '🧱', title: '長方形底盤框架', goal: '做機器人的骨架：16 孔長、13 孔寬，加 4 根橫樑。',
      need: '16 孔梁 ×2、13 孔梁 ×6、銷 ×12',
      steps: [
        { say: '把兩根 16 孔梁橫放，上下相隔 11 個孔。', add: [bh(0, 0, 16), bh(0, 12, 16)], tip: '這是車身的左右兩側，之後輪子會裝在外面。' },
        { say: '用兩根 13 孔梁直放，蓋住兩端，形成外框。', add: [bv(0, 0, 13), bv(15, 0, 13)], tip: '13 孔＝中間隔 11 孔，再加兩根長梁各佔的 1 孔，剛好兩頭疊在孔上。' },
        { say: '四個角插銷。', add: FRAME_PINS(), tip: '每個角至少 1 支銷；想更穩可以多插一支。' },
        { say: '加 4 根 13 孔橫樑，放在左數第 3、8、11、14 個孔，兩頭插銷。', add: [...CROSS(), ...CROSS_PINS()], tip: '後面兩根（3、8）之後撐電池和 Brain；前面兩根（11、14）撐馬達。', check: '四根橫樑的兩端都有插銷。' },
      ],
      test: ['外框長 16 孔、寬 13 孔', '四根橫樑在第 3、8、11、14 個孔', '拿起來不會扭曲或鬆脫'] },
    { id: 'drive', lv: 2, tag: '進階', min: 25, ic: '🛞', title: '裝上馬達與輪子', goal: '做出差速驅動：左右各一顆馬達，各接一個輪子。',
      need: '前面做好的底盤、馬達 ×2、輪子 ×2、萬向輪（或小輪）×2、銷 ×4',
      base: () => [...FRAME(), ...FRAME_PINS(), ...CROSS(), ...CROSS_PINS()],
      steps: [
        { say: '把兩顆馬達放在前面兩根橫樑上：一顆靠左側、一顆靠右側，輸出軸朝外。', add: MOTORS(), tip: '馬達輸出軸要穿出車身外側，輪子才裝得上。' },
        { say: '用銷把馬達固定在橫樑上，每顆 2 支。', add: MOTOR_PINS(), tip: '馬達是機器人最重的零件之一，固定不牢，跑起來會震。' },
        { say: '在車身兩側各裝 1 個輪子，鎖在馬達輸出軸上。', add: WHEELS(), tip: '兩邊輪子要同樣大、同樣位置，才不會往一邊偏。' },
        { say: '在車尾兩側各裝 1 個小輪（或萬向輪），讓車身不會往後翻。', add: CASTERS(), tip: '它們只是「撐著」，不會驅動；摩擦力越小越好。', check: '推車前進時，小輪會自由轉動。' },
      ],
      test: ['左右輪子同大小、對稱', '後面兩個小輪著地、車身水平', '用手推車直走，輪子自由轉動不卡'] },
    { id: 'control', lv: 3, tag: '進階', min: 25, ic: '🧠', title: '大腦、電池與接線', goal: '把電池與 Brain 疊在車尾，接好智慧線。',
      need: '底盤＋驅動、Brain ×1、電池 ×1、智慧線 ×2、銷 ×4',
      base: () => [...FRAME(), ...FRAME_PINS(), ...CROSS(), ...CROSS_PINS(), ...MOTORS(), ...MOTOR_PINS(), ...WHEELS(), ...CASTERS()],
      steps: [
        { say: '把電池放在後面兩根橫樑上，貼著底盤中央。', add: [rect('battery', 4.5, 6, 8.3, 4.6, '電池')], tip: '重的東西放低、放中間，機器人轉彎和急停都不容易翻（重心）。' },
        { say: '把 Brain 疊在電池上面，螢幕朝上。', add: [rect('brain', 4.5, 6, 8.4, 6, 'Brain')], tip: '螢幕和按鈕要摸得到，USB 孔別被擋住。' },
        { say: '接智慧線：Brain 的 1 號、2 號孔分別接左右馬達。', add: CABLES(), tip: '記住孔號！VEXcode 的裝置設定必須和實際插的孔一樣。', check: '我把左馬達接在 1 號、右馬達接在 2 號（或記下自己的接法）。' },
        { say: '用束帶或夾子把線收好，離輪子遠一點。', add: [], tip: '線被輪子捲進去，是新手最常見的故障。' },
      ],
      test: ['電池在最低、最中間的位置', 'Brain 螢幕朝上、按鈕摸得到', '智慧線沒有靠近輪子，也沒有繃太緊'] },
    { id: 'gears', side: true, lv: 3, tag: '進階', min: 25, ic: '⚙️', title: '齒輪減速的手臂', goal: '用 12 齒帶 36 齒，做出一支力氣大的手臂（側面圖）。',
      need: '馬達 ×1、12 齒齒輪 ×1、36 齒齒輪 ×1、梁、軸、銷',
      steps: [
        { say: '先做底座：1 根 10 孔梁當底，再立 1 根 4 孔梁當支柱。', add: [bh(0, 7, 10), bv(7, 4, 4)], tip: '支柱要夠穩，手臂的力氣都靠它撐住。' },
        { say: '把馬達固定在底座左邊，輸出軸朝右。', add: [Object.assign(rect('motor', 2.2, 4.5, 4.5, 2, '馬達'), { y3: 0 })], tip: '側面圖：我們從車旁邊看，馬達是平躺的。' },
        { say: '在馬達輸出軸裝上 12 齒的小齒輪。', add: [{ t: 'gear', x: 4.8, y: 4, tt: 12 }], tip: '小齒輪帶動大齒輪＝減速。' },
        { say: '在支柱頂端的軸上裝 36 齒的大齒輪，並和小齒輪咬合。', add: [{ t: 'gear', x: 7, y: 4, tt: 36 }], tip: '兩個齒輪的齒要「咬進去」但不要擠太緊，轉起來要順。', check: '轉動小齒輪，大齒輪順順地反方向轉。' },
        { say: '把手臂梁固定在 36 齒大齒輪上，往上伸出去。', add: [bv(7, -3, 8)], tip: '手臂和大齒輪同軸轉動。手臂越長越費力，所以才要減速換力氣。' },
        { say: '算一算：小齒輪轉 3 圈，手臂轉幾圈？', add: [], tip: '圈數 ＝ 3 × 12 ÷ 36 ＝ 1 圈。速度變慢 3 倍，力量變大 3 倍。', check: '我實際轉 3 圈，手臂剛好轉了 1 圈。' },
      ],
      test: ['小齒輪是 12 齒、大齒輪是 36 齒', '轉 3 圈小齒輪，手臂轉 1 圈', '手臂用手推不會讓齒輪「跳齒」'] },
    { id: 'claw', lv: 4, tag: '挑戰', min: 20, ic: '🦀', title: '橡皮筋夾爪', goal: '做一個被動夾爪：推進去會張開，橡皮筋讓它夾緊（俯視圖）。',
      need: '5 孔梁 ×1、3 孔梁 ×2、銷 ×2、橡皮筋 ×2',
      steps: [
        { say: '把 5 孔梁直放當「手掌」。', add: [bv(0, 1, 5)], tip: '手掌之後會接在手臂的前端。' },
        { say: '上下各放一根 3 孔梁當「手指」，一端對齊手掌的孔。', add: [bh(0, 1, 3), bh(0, 5, 3)], tip: '手指要能繞著銷轉動，所以銷不要壓太緊。' },
        { say: '用 1 支銷當鉸鏈，把手指接在手掌上，不要鎖死。', add: [pin(0, 1), pin(0, 5)], tip: '「鬆一點」才是對的：它必須能轉動，像手指的關節。' },
        { say: '用橡皮筋把兩根手指的指尖拉在一起。', add: [{ t: 'band', x: 2, y: 1, x2: 2, y2: 5 }], tip: '橡皮筋就是「彈簧」：外力推開，放手就夾回來。', check: '用手把兩根手指撐開，放手後它們自己夾回來。' },
      ],
      test: ['手指能繞著銷轉，不卡', '橡皮筋夾得住一個軟質小方塊', '撐開再放手，夾爪會自己回位'] },
    { id: 'final', lv: 5, tag: '挑戰', min: 45, ic: '🤖', title: '整合：小宇一號', goal: '把底盤、驅動、大腦、手臂與夾爪合成一台完整的練習機器人。',
      need: '前面各關做好的組件、8 孔梁 ×2、9 孔梁 ×2、碰撞開關 ×1、手臂馬達與 12：36 齒輪、橡皮筋夾爪',
      steps: [
        { say: '先把底盤、馬達、輪子與 Brain 組好（前面 3～5 關的成果）。', add: [...FRAME(), ...FRAME_PINS(), ...CROSS(), ...CROSS_PINS(), ...MOTORS(), ...MOTOR_PINS(), ...WHEELS(), ...CASTERS(), ...BRAIN(), ...CABLES()], tip: '每一關都通過檢查了嗎？這裡有鬆動，後面會越來越難找。' },
        { say: '在車頭接出 2 根 8 孔延伸梁，當手臂的底座。', add: [...EXT(), ...EXT_PINS()], tip: '延伸梁要和底盤用銷固定牢，手臂的重量都會壓在這裡。' },
        { say: '把手臂馬達與 36 齒大齒輪裝在延伸梁上（第 6 關做過的齒輪減速）。', add: ARMBASE(), tip: '手臂的重量集中在車頭，要確認車尾的 Brain 與電池能平衡它。' },
        { say: '裝上兩根平行的 9 孔手臂梁，往前伸出去。', add: ARMBEAMS(), tip: '用兩根平行梁，比一根更不容易扭到。' },
        { say: '把橡皮筋夾爪接在手臂前端。', add: CLAW(), tip: '夾爪越輕，手臂越省力。' },
        { say: '在車頭裝一個碰撞開關，並接到 Brain 的第 3 孔。', add: [rect('switch', 16.2, 1.8, 2.1, 2.1, '開關'), { t: 'cable', pts: [[16.2, 1.8], [16.2, -0.6], [4.5, -0.6], [4.5, 3]] }], tip: '碰撞開關讓機器人「知道撞到東西」，之後寫程式會用到。', check: '我把碰撞開關接在 3 號孔（或記下自己的接法）。' },
        { say: '整台舉起來檢查：每一顆螺絲、每一支銷、每一條線。', add: [], tip: '比賽前的「檢錄」就是這個動作，請養成習慣。' },
      ],
      test: ['車身水平，後面兩個小輪都著地', '手臂能順順抬起，夾爪不碰輪子', '所有智慧線與開關線都收好', '我能對著機器人，說出每一個零件的用途'] },
  ];


  /* ---------- 畫圖 ---------- */
  const U = 26;
  const COL = { beam: ['#9fb3cf', '#5d7699'], pin: ['#2f8bff', '#1d5fd0'], motor: ['#2a9d8f', '#1b6f65'], wheel: ['#3a4150', '#1d222d'], brain: ['#1d2430', '#0a0e16'], battery: ['#7e8794', '#4b5360'], gear: ['#f2a65a', '#b36a05'], armbase: ['#e07a5f', '#a24c36'], switch: ['#c34a8a', '#8c2d62'], rover: ['#dfe4ec', '#7e8794'] };
  const el = (t, a, kids) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (kids || []).forEach((c) => e.append(c)); return e; };
  const tx = (x) => x * U, ty = (y) => y * U;
  function extent(p) {
    const x = p.x, y = p.y;
    switch (p.t) {
      case 'beam': return p.d === 'h' ? [x - 0.5, y - 0.5, x + p.n - 0.5, y + 0.5] : [x - 0.5, y - 0.5, x + 0.5, y + p.n - 0.5];
      case 'diag': return [Math.min(x, p.x2) - 0.5, Math.min(y, p.y2) - 0.5, Math.max(x, p.x2) + 0.5, Math.max(y, p.y2) + 0.5];
      case 'band': return [Math.min(x, p.x2) - 0.6, Math.min(y, p.y2) - 0.5, Math.max(x, p.x2) + 0.6, Math.max(y, p.y2) + 0.5];
      case 'cable': { const xs = p.pts.map((q) => q[0]), ys = p.pts.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      case 'gear': { const r = p.tt * 0.045; return [x - r, y - r, x + r, y + r]; }
      case 'pin': case 'caster': return [x - 0.5, y - 0.5, x + 0.5, y + 0.5];
      default: return [x - p.w / 2, y - p.h / 2, x + p.w / 2, y + p.h / 2];
    }
  }
  function drawPart(p, state) { // state: 'new' | 'old'
    const c = COL[p.t] || COL.beam, g = el('g', { class: 'bc-part ' + state });
    const fill = c[0], stroke = c[1];
    if (p.t === 'beam') {
      const w = p.d === 'h' ? p.n : 1, hh = p.d === 'h' ? 1 : p.n;
      g.append(el('rect', { x: tx(p.x - 0.5) + 1, y: ty(p.y - 0.5) + 1, width: tx(w) - 2, height: ty(hh) - 2, rx: 9, fill, stroke, 'stroke-width': 2 }));
      for (let i = 0; i < p.n; i++) g.append(el('circle', { cx: tx(p.d === 'h' ? p.x + i : p.x), cy: ty(p.d === 'h' ? p.y : p.y + i), r: 4.2, fill: '#fff', stroke, 'stroke-width': 1.2 }));
    } else if (p.t === 'diag') {
      g.append(el('line', { x1: tx(p.x), y1: ty(p.y), x2: tx(p.x2), y2: ty(p.y2), stroke, 'stroke-width': U - 6, 'stroke-linecap': 'round' }));
      g.append(el('line', { x1: tx(p.x), y1: ty(p.y), x2: tx(p.x2), y2: ty(p.y2), stroke: fill, 'stroke-width': U - 10, 'stroke-linecap': 'round' }));
    } else if (p.t === 'pin') {
      g.append(el('circle', { cx: tx(p.x), cy: ty(p.y), r: 7, fill, stroke, 'stroke-width': 2 }), el('circle', { cx: tx(p.x), cy: ty(p.y), r: 2.5, fill: '#fff' }));
    } else if (p.t === 'gear') {
      const r = p.tt * 0.045 * U, n = p.tt;
      for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; g.append(el('rect', { x: tx(p.x) + (r + 1) * Math.cos(a) - 3, y: ty(p.y) + (r + 1) * Math.sin(a) - 3, width: 6, height: 6, fill: stroke, transform: 'rotate(' + (a * 180 / Math.PI) + ' ' + (tx(p.x) + (r + 1) * Math.cos(a)) + ' ' + (ty(p.y) + (r + 1) * Math.sin(a)) + ')' })); }
      g.append(el('circle', { cx: tx(p.x), cy: ty(p.y), r, fill, stroke, 'stroke-width': 2 }), el('circle', { cx: tx(p.x), cy: ty(p.y), r: 4, fill: '#fff' }));
      const t = el('text', { x: tx(p.x), y: ty(p.y) + r + 15, 'text-anchor': 'middle', 'font-size': 11, fill: stroke }); t.textContent = T('{n} 齒', { n: p.tt }); g.append(t);
    } else if (p.t === 'band') {
      g.append(el('path', { d: 'M' + tx(p.x) + ',' + ty(p.y) + ' Q' + (tx(p.x) + 22) + ',' + ty((p.y + p.y2) / 2) + ' ' + tx(p.x2) + ',' + ty(p.y2), fill: 'none', stroke: '#d9a300', 'stroke-width': 3, 'stroke-dasharray': '2 3' }));
    } else if (p.t === 'cable') {
      g.append(el('polyline', { points: p.pts.map((q) => tx(q[0]) + ',' + ty(q[1])).join(' '), fill: 'none', stroke: '#c0392b', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    } else if (p.t === 'caster') {
      g.append(el('circle', { cx: tx(p.x), cy: ty(p.y), r: 8, fill, stroke, 'stroke-width': 2, 'stroke-dasharray': '3 2' }));
    } else {
      g.append(el('rect', { x: tx(p.x - p.w / 2), y: ty(p.y - p.h / 2), width: tx(p.w), height: ty(p.h), rx: p.t === 'wheel' ? 6 : 8, fill, stroke, 'stroke-width': 2 }));
      if (p.t === 'wheel') for (let i = 1; i < 8; i++) g.append(el('line', { x1: tx(p.x - p.w / 2) + i * tx(p.w) / 8, y1: ty(p.y - p.h / 2) + 2, x2: tx(p.x - p.w / 2) + i * tx(p.w) / 8, y2: ty(p.y + p.h / 2) - 2, stroke: '#7d8697', 'stroke-width': 1.2 }));
      if (p.label) { const t = el('text', { x: tx(p.x), y: ty(p.y) + 4, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }); t.textContent = p.label; g.append(t); }
    }
    return g;
  }
  function stepSvg(build, k) {
    const baseP = build.base ? build.base() : [];
    const olds = baseP.concat(...build.steps.slice(0, k).map((s) => s.add));
    const news = build.steps[k].add;
    const all = baseP.concat(...build.steps.map((s) => s.add));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    all.forEach((p) => { const e = extent(p); x0 = Math.min(x0, e[0]); y0 = Math.min(y0, e[1]); x1 = Math.max(x1, e[2]); y1 = Math.max(y1, e[3]); });
    const pad = 22, W = tx(x1 - x0) + pad * 2, H = ty(y1 - y0) + pad * 2;
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'bc-svg', role: 'img', 'aria-label': T('{t} 第 {n} 步示意圖', { t: T(build.title), n: k + 1 }) });
    const grid = el('g', { class: 'bc-grid' });
    for (let gx = Math.ceil(x0 - 0.5); gx <= x1 + 0.5; gx++) for (let gy = Math.ceil(y0 - 0.5); gy <= y1 + 0.5; gy++) grid.append(el('circle', { cx: tx(gx), cy: ty(gy), r: 1.3 }));
    const root = el('g', { transform: 'translate(' + (pad - tx(x0)) + ',' + (pad - ty(y0)) + ')' });
    root.append(grid);
    const order = ['rover', 'beam', 'diag', 'motor', 'wheel', 'battery', 'armbase', 'brain', 'switch', 'gear', 'band', 'cable', 'pin'];
    const sorted = (arr, st) => arr.map((p) => [p, st]).sort((a, b) => order.indexOf(a[0].t) - order.indexOf(b[0].t));
    sorted(olds, 'old').concat(sorted(news, 'new')).forEach(([p, st]) => root.append(drawPart(p, st)));
    svg.append(root);
    return svg;
  }
  // 自動統計這一關需要的零件
  function partsCount(build) {
    const all = (build.base ? build.base() : []).concat(...build.steps.map((s) => s.add));
    const own = build.steps.flatMap((s) => s.add), m = {};
    own.forEach((p) => {
      const k = p.t === 'beam' ? T('{n} 孔梁', { n: p.n }) : p.t === 'pin' ? T('銷') : p.t === 'diag' ? T('斜撐梁') : p.t === 'motor' ? T('馬達') : p.t === 'wheel' ? T('輪子') : p.t === 'gear' ? T('{n} 齒齒輪', { n: p.tt }) : p.t === 'brain' ? 'Brain' : p.t === 'battery' ? T('電池') : p.t === 'rover' ? T('萬向輪') : p.t === 'band' ? T('橡皮筋') : p.t === 'switch' ? T('碰撞開關') : p.t === 'cable' ? T('智慧線') : null;
      if (k) m[k] = (m[k] || 0) + 1;
    });
    return Object.entries(m).map(([k, n]) => T('{k} ×{n}', { k, n }));
  }


  /* ---------- 3D 立體 + 爆炸圖 + 組裝動畫：用官方 CAD 零件（真實比例）---------- */
  const BEAMS = [3, 4, 5, 6, 7, 8, 9, 10, 13, 16];
  const BT = 0.48; // 梁厚（孔距）
  let threeP = null; const modelCache = {};
  function loadThree() {
    if (window.THREE && window.THREE.GLTFLoader) return Promise.resolve(window.THREE);
    if (!threeP) {
      const load = (src) => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => no(new Error(src)); document.head.append(sc); });
      threeP = (window.THREE ? Promise.resolve() : load('vendor/three.min.js')).then(() => (window.THREE.GLTFLoader ? 0 : load('vendor/GLTFLoader.js'))).then(() => window.THREE);
    }
    return threeP;
  }
  function loadModel(THREE, id) {
    if (!modelCache[id]) modelCache[id] = new Promise((ok) => { new THREE.GLTFLoader().load('models/course/' + id + '.glb', (g) => ok(g.scene), undefined, () => ok(null)); });
    return modelCache[id];
  }
  const modelKey = (p) => (p.t === 'beam' ? (BEAMS.includes(p.n) ? 'beam' + p.n : null) : p.t === 'diag' ? 'beam8' : p.t === 'pin' ? 'pin' : p.t === 'motor' ? 'motor' : p.t === 'wheel' ? 'tire' : p.t === 'rover' ? 'rover' : p.t === 'gear' ? (p.tt === 12 ? 'gear12' : 'gear36') : p.t === 'brain' ? 'brain' : p.t === 'battery' ? 'battery' : p.t === 'switch' ? 'bumper' : null);
  const TINT = { beam: 0xc3cfe0, diag: 0xc3cfe0, pin: 0x2f8bff, motor: 0x4b5563, wheel: 0x2b303b, rover: 0xe5e7eb, gear: 0xf2a65a, brain: 0x1f2937, battery: 0x6b7280, switch: 0xc34a8a };

  function build3d(THREE, build, models) {
    const side = !!build.side, base = build.base ? build.base() : [];
    const entries = [];
    base.forEach((p) => entries.push({ p, step: -1 }));
    build.steps.forEach((st, i) => st.add.forEach((p) => entries.push({ p, step: i })));
    const beams = [];
    entries.forEach((e) => {
      if (e.p.t !== 'beam') return;
      const r = extent(e.p); let L = 0;
      beams.forEach((b) => { if (r[0] < b.r[2] - 0.1 && r[2] > b.r[0] + 0.1 && r[1] < b.r[3] - 0.1 && r[3] > b.r[1] + 0.1) L = Math.max(L, b.L + 1); });
      e.L = L; beams.push({ r, L });
    });
    const topAt = (x, y) => { let m = -1; beams.forEach((b) => { if (x > b.r[0] && x < b.r[2] && y > b.r[1] && y < b.r[3]) m = Math.max(m, b.L); }); return m; };
    const group = new THREE.Group(), items = [];
    const prim = (g, c) => new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1 }));
    const pos = (x, y, hgt) => (side ? new THREE.Vector3(x, -y, hgt) : new THREE.Vector3(x, hgt, y));
    entries.forEach((e) => {
      const p = e.p, holder = new THREE.Group(); let inner = null, hgt = 0, fly = null;
      const key = modelKey(p), src = key && models[key];
      if (src) { inner = src.clone(true); inner.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.color) o.material.color.setHex(TINT[p.t] || 0xc3cfe0); o.material.roughness = 0.6; o.material.metalness = 0.05; } }); }
      if (p.t === 'beam') {
        hgt = p.y3 != null ? p.y3 : (e.L || 0) * BT + BT / 2;
        if (!inner) inner = prim(new THREE.BoxGeometry(p.d === 'h' ? p.n : p.n, BT, 0.98), TINT.beam);
        if (side) inner.rotation.x = Math.PI / 2;
        holder.rotation[side ? 'z' : 'y'] = p.d === 'v' ? Math.PI / 2 : 0;
        const w = p.d === 'h' ? p.n : 1, d = p.d === 'h' ? 1 : p.n;
        holder.position.copy(pos(p.x + (w - 1) / 2, p.y + (d - 1) / 2, hgt));
        fly = new THREE.Vector3(0, 5, 0);
      } else if (p.t === 'diag') {
        const len = Math.hypot(p.x2 - p.x, p.y2 - p.y); hgt = 2 * BT + BT / 2;
        if (!inner) inner = prim(new THREE.BoxGeometry(len + 1, BT, 0.98), TINT.diag); else inner.scale.x = (len + 1) / 8;
        if (side) inner.rotation.x = Math.PI / 2;
        holder.position.copy(pos((p.x + p.x2) / 2, (p.y + p.y2) / 2, hgt));
        holder.rotation[side ? 'z' : 'y'] = side ? -Math.atan2(-(p.y2 - p.y), p.x2 - p.x) : -Math.atan2(p.y2 - p.y, p.x2 - p.x);
        fly = new THREE.Vector3(0, 5, 0);
      } else if (p.t === 'pin') {
        hgt = p.y3 != null ? p.y3 : (Math.max(topAt(p.x, p.y), 0) + 1) * BT - 0.5;
        if (!inner) inner = prim(new THREE.CylinderGeometry(0.2, 0.2, 2, 14), TINT.pin);
        if (side) inner.rotation.x = Math.PI / 2;
        holder.position.copy(pos(p.x, p.y, hgt)); fly = new THREE.Vector3(0, 4.5, 0); holder.userData.guide = true;
      } else if (p.t === 'motor') {
        hgt = p.y3 != null ? p.y3 : 1.96; if (side) hgt = 0;
        if (!inner) inner = prim(new THREE.BoxGeometry(4.5, 2, 4), TINT.motor);
        holder.position.copy(pos(p.x, p.y, hgt)); fly = new THREE.Vector3(0, 5, 0);
      } else if (p.t === 'wheel' || p.t === 'rover') {
        const r = p.t === 'wheel' ? 1.75 : 1;
        hgt = p.t === 'wheel' ? 2.0 : 1.25;
        if (!inner) { inner = prim(new THREE.CylinderGeometry(r, r, p.h, 28), TINT[p.t]); inner.rotation.x = Math.PI / 2; }
        holder.position.copy(pos(p.x, p.y, hgt)); fly = new THREE.Vector3(0, 0, (p.y < 6 ? -6 : 6));
      } else if (p.t === 'gear') {
        const r = p.tt * 0.045;
        if (!inner) { inner = prim(new THREE.CylinderGeometry(r, r, 0.5, p.tt), TINT.gear); inner.rotation.x = Math.PI / 2; }
        hgt = p.y3 != null ? p.y3 : 1.0;
        holder.position.copy(side ? pos(p.x, p.y, hgt) : pos(p.x, p.y, hgt)); fly = side ? new THREE.Vector3(0, 0, 5) : new THREE.Vector3(0, 0, 5);
      } else if (p.t === 'brain') {
        hgt = p.y3 != null ? p.y3 : 4.54; if (!inner) inner = prim(new THREE.BoxGeometry(p.w, 3.86, p.h), TINT.brain);
        holder.position.copy(pos(p.x, p.y, hgt)); fly = new THREE.Vector3(0, 6, 0);
      } else if (p.t === 'battery') {
        hgt = p.y3 != null ? p.y3 : 1.79; if (!inner) inner = prim(new THREE.BoxGeometry(p.w, 1.65, p.h), TINT.battery);
        holder.position.copy(pos(p.x, p.y, hgt)); fly = new THREE.Vector3(0, 6, 0);
      } else if (p.t === 'switch') {
        hgt = p.y3 != null ? p.y3 : 1.5; if (!inner) inner = prim(new THREE.BoxGeometry(2.1, 2.07, 2.1), TINT.switch);
        holder.position.copy(pos(p.x, p.y, hgt)); fly = new THREE.Vector3(5, 0, 0);
      } else if (p.t === 'band' || p.t === 'cable') {
        const pts = p.t === 'band' ? [[p.x, p.y], [p.x + 0.8, (p.y + p.y2) / 2], [p.x2, p.y2]] : p.pts;
        const hh = p.t === 'band' ? (p.y3 != null ? p.y3 : 0.6) : 3.0;
        const curve = new THREE.CatmullRomCurve3(pts.map((q) => pos(q[0], q[1], hh)));
        inner = prim(new THREE.TubeGeometry(curve, 24, p.t === 'band' ? 0.07 : 0.09, 6, false), p.t === 'band' ? 0xd9a300 : 0xc0392b);
        holder.position.set(0, 0, 0); fly = new THREE.Vector3(0, 3, 0);
      }
      if (!inner) return;
      const spinner = new THREE.Group(); spinner.add(inner); holder.add(spinner);
      const spinAxis = p.t === 'pin' ? (side ? 'z' : 'y') : (p.t === 'wheel' || p.t === 'rover' || p.t === 'gear') ? 'z' : null;
      holder.userData = Object.assign(holder.userData, { step: e.step, home: holder.position.clone(), fly: fly || new THREE.Vector3(0, 5, 0), type: p.t, spinner, spinAxis });
      group.add(holder); items.push(holder);
      if (holder.userData.guide) { const gl = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x5fd4ff, dashSize: 0.18, gapSize: 0.12 })); holder.userData.line = gl; group.add(gl); }
    });
    const box = new THREE.Box3().setFromObject(group), ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    group.position.sub(ctr);
    return { group, items, size, ctr, ctrLocal: ctr, side, box };
  }

  function mount3d(host, build, getState) {
    const wrap = h('div', { class: 'bc-3d' }), status = h('div', { class: 'bc-3d-status' }, '3D…');
    host.append(wrap, status);
    let alive = true, raf = 0, renderer, camera, scene, model, yaw = 0.7, pitch = 0.55, dist = 20, baseDist = 20, zoomMul = 1, spin = false, dragging = false, lx = 0, ly = 0, cur = 0, t0 = performance.now();
    const api = { setStep(k) { cur = k; t0 = performance.now(); }, replay() { t0 = performance.now(); }, spin(v) { spin = v; }, destroy() { alive = false; cancelAnimationFrame(raf); try { renderer.dispose(); } catch (e) { /* ignore */ } } };
    loadThree().then(async (THREE) => {
      const ids = new Set(); const all = (build.base ? build.base() : []).concat(...build.steps.map((s) => s.add));
      all.forEach((p) => { const k = modelKey(p); if (k) ids.add(k); });
      const arr = [...ids], loaded = await Promise.all(arr.map((id) => loadModel(THREE, id)));
      if (!alive) return;
      const models = {}; arr.forEach((id, i) => { models[id] = loaded[i]; });
      status.textContent = '';
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const W = () => wrap.clientWidth || 520, Hh = () => wrap.clientHeight || 400;
      renderer.setSize(W(), Hh()); wrap.append(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(36, W() / Hh(), 0.1, 400);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 0.95));
      const dl = new THREE.DirectionalLight(0xffffff, 0.95); dl.position.set(10, 20, 12); scene.add(dl);
      model = build3d(THREE, build, models);
      scene.add(model.group);
      if (!model.side) { const grid = new THREE.GridHelper(80, 80, 0xbac6d8, 0xdbe2ee); grid.position.y = 0.25 - model.ctr.y; scene.add(grid); }
      baseDist = Math.max(model.size.x, model.size.y, model.size.z) * 1.35 + 6;
      const hi = new THREE.Color(0x2f8bff), none = new THREE.Color(0);
      const ease = (x) => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }; // 到位時輕微回彈
      let exV = 0, exH = 0;
      const upd = () => {
        const st = getState(); exV += (st.explodeV - exV) * 0.12; exH += (st.explodeH - exH) * 0.12;
        const now = performance.now(); let idx = 0, lastStep = -2;
        model.items.forEach((m) => {
          const s = m.userData.step; if (s !== lastStep) { idx = 0; lastStep = s; } else idx++;
          const animating = !st.all && s === cur;
          const p = animating ? Math.min(1, Math.max(0, (now - t0 - idx * 140) / 900)) : 1;
          m.visible = (st.all || s <= cur) && (!animating || p > 0);
          m.position.copy(m.userData.home);
          const fl = (1 - ease(p));
          m.position.addScaledVector(m.userData.fly, fl);
          if (m.userData.spinAxis) m.userData.spinner.rotation[m.userData.spinAxis] = fl * Math.PI * 2.5; // 銷、輪子、齒輪邊進邊旋轉
          // 爆炸：垂直（依步驟分層）＋水平（沿各自的插入方向／由中心向外）
          const lvl = s + 1, home = m.userData.home;
          const vOff = exV * lvl * (model.side ? 1.9 : 1.7);
          if (model.side) m.position.z += vOff; else m.position.y += vOff;
          const hk = exH * (0.6 + 0.35 * lvl);
          const t = m.userData.type;
          if (t === 'wheel' || t === 'rover') m.position.z += (home.z < model.ctrLocal.z ? -1 : 1) * hk * 1.6;          // 輪子沿軸向外
          else if (t === 'gear') m.position.z += hk * 1.6;
          else if (t === 'cable' || t === 'band') { /* 線與橡皮筋不位移 */ }
          else { const dx = home.x - model.ctrLocal.x, dz = model.side ? 0 : home.z - model.ctrLocal.z; const dy = model.side ? home.y - model.ctrLocal.y : 0; const len = Math.hypot(dx, dz, dy) || 1; m.position.x += dx / len * hk * 1.0; if (model.side) m.position.y += dy / len * hk * 1.0; else m.position.z += dz / len * hk * 1.0; }
          m.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) { const on = animating || (!st.all && s === cur); o.material.emissive.copy(on ? hi : none); o.material.emissiveIntensity = on ? 0.4 : 0; o.material.transparent = !st.all && s < cur && s >= 0; o.material.opacity = o.material.transparent ? 0.7 : 1; } });
          if (m.userData.line) { const ln = m.userData.line; ln.geometry.setFromPoints([m.userData.home.clone(), m.position.clone()]); ln.computeLineDistances(); ln.visible = m.visible && (exV > 0.03 || exH > 0.03 || fl > 0.03); }
        });
      };
      const updCam = () => { dist = baseDist * (1 + 0.3 * exV + 0.3 * exH) * zoomMul; const cy = Math.cos(pitch); camera.position.set(Math.sin(yaw) * cy * dist, Math.sin(pitch) * dist, Math.cos(yaw) * cy * dist); camera.lookAt(0, 0, 0); };
      const dom = renderer.domElement; dom.style.touchAction = 'none';
      dom.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; try { dom.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } });
      dom.addEventListener('pointermove', (e) => { if (!dragging) return; yaw -= (e.clientX - lx) * 0.011; pitch = Math.max(-0.2, Math.min(1.45, pitch + (e.clientY - ly) * 0.009)); lx = e.clientX; ly = e.clientY; });
      const stop = () => { dragging = false; }; dom.addEventListener('pointerup', stop); dom.addEventListener('pointercancel', stop);
      dom.addEventListener('wheel', (e) => { e.preventDefault(); zoomMul = Math.max(0.25, Math.min(3, zoomMul * (1 + e.deltaY * 0.0015))); }, { passive: false });
      const ro = new ResizeObserver(() => { if (!alive) return; const w = W(), hh = Hh(); if (w > 40 && hh > 40) { camera.aspect = w / hh; camera.updateProjectionMatrix(); renderer.setSize(w, hh); } }); ro.observe(wrap);
      const tick = () => {
        if (!alive || !document.body.contains(dom)) { alive = false; ro.disconnect(); try { renderer.dispose(); } catch (e) { /* ignore */ } return; }
        if (spin && !dragging) yaw += 0.006;
        upd(); updCam(); renderer.render(scene, camera); raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }).catch(() => { status.textContent = '3D 無法使用，請改看 2D 圖'; });
    return api;
  }


  /* ---------- 進度 ---------- */
  const store = () => { const st = VX.st; st.course = st.course || { pos: {}, done: {}, chk: {} }; return st.course; };
  const isDone = (id) => !!store().done[id];

  /* ---------- 頁面 ---------- */
  function viewMap() {
    const c = store(), doneN = COURSE.filter((b) => c.done[b.id]).length;
    const next = COURSE.find((b) => !c.done[b.id]);
    VX.paint(h('div', null, navBar(),
      h('div', { class: 'panel bc-intro' },
        h('h2', null, '🧱 組裝學院'),
        h('p', { class: 'sub' }, '從「一根梁、一支銷」開始，一關比一關複雜，最後組出完整的練習機器人「小宇一號」。每一步都有示意圖，照著做、做完勾選檢查。'),
        h('div', { class: 'bc-prog' }, h('div', { style: 'width:' + Math.round(doneN / COURSE.length * 100) + '%' })),
        h('div', { class: 'sub' }, T('已完成 {a} / {b} 關', { a: doneN, b: COURSE.length })),
        next ? h('a', { class: 'btn primary', href: '#/build/course/' + next.id }, T(doneN ? '繼續：{t} ▶' : '開始：{t} ▶', { t: T(next.title) })) : h('b', null, '🎉 全部完成！你組出了一台完整的機器人。')),
      h('div', { class: 'bc-ladder' }, COURSE.map((b, i) => h('a', { class: 'bc-card lv' + b.lv + (c.done[b.id] ? ' done' : ''), href: '#/build/course/' + b.id },
        h('span', { class: 'bc-no' }, c.done[b.id] ? '✓' : String(i + 1)),
        h('span', { class: 'bc-body' },
          h('b', null, b.ic + ' ' + b.title),
          h('small', null, b.goal),
          h('span', { class: 'bc-meta' }, h('span', { class: 'bc-tag' }, b.tag), T('約 {m} 分鐘　·　{s} 步', { m: b.min, s: b.steps.length })))))),
      h('div', { class: 'panel' }, h('h3', null, '🔗 對照官方組裝（要正式圖面看這裡）'),
        h('p', { class: 'sub' }, '官方資料庫有 3D 與 PDF 說明。我們的關卡和它的對應：'),
        h('ul', { class: 'bc-off' },
          h('li', null, h('b', null, '第 3～5 關'), '　≈ 官方 BaseBot（2 馬達底盤）'),
          h('li', null, h('b', null, '第 6 關'), '　≈ 官方 M.A.D. Box（齒輪比：力量與速度）'),
          h('li', null, h('b', null, '第 7～8 關'), '　≈ 官方 Simple Clawbot ／ Clawbot（加手臂與夾爪）')),
        h('a', { class: 'btn sm', href: 'https://builds.vex.com/iq', target: '_blank', rel: 'noopener noreferrer' }, '開啟官方 VEX IQ 組裝資料庫 ↗')),
            h('div', { class: 'callout' }, h('b', null, '關於這些圖：'), T(' 這是用「0.5 吋孔距格線」畫的示意圖，不是官方說明書。你的套件零件長度可能不同，請用最接近的，並以「孔數」為準。官方的 Hero Bot 教學請看「學習資源」。')),
        h('p', null, h('a', { class: 'btn sm', href: 'https://instructions.online/?id=4063-2026-2027_viqrc_herobot_flop', target: '_blank', rel: 'noopener noreferrer' }, '想組官方 Hero Bot「Flop」？看官方 3D 說明 ↗'))),
    '組裝學院', '🧱');
  }
  function navBar() {
    return h('div', { class: 'row gap', style: 'margin:0 0 12px;flex-wrap:wrap' },
      [['', '🛠️ 動手組裝挑戰'], ['course', '🧱 組裝學院'], ['official', '📚 官方組裝題庫'], ['parts', '🧩 零件與套件百科'], ['lessons', '📘 機構原理圖解']].map(([k, n]) =>
        h('a', { class: 'btn sm' + (k === 'course' ? ' primary' : ''), href: '#/build' + (k ? '/' + k : '') }, n)));
  }

  function viewBuildCourse(id) {
    const b = COURSE.find((x) => x.id === id);
    if (!b) { location.hash = '#/build/course'; return; }
    const c = store(); let k = Math.min(c.pos[id] || 0, b.steps.length - 1);
    if (!c.chk[id] || Array.isArray(c.chk[id])) c.chk[id] = {};
    const chk = c.chk[id];
    let view3 = null, stage3 = false; const x3 = { explodeV: 0, explodeH: 0, all: false };
    const stage = h('div', { class: 'bc-stage' }), side = h('div', { class: 'bc-side' }), final = h('div', { class: 'bc-final' });
    const go = (n) => { k = Math.max(0, Math.min(b.steps.length - 1, n)); c.pos[id] = k; VX.saveState(); draw(); };
    function draw() {
      const s = b.steps[k], last = k === b.steps.length - 1;
      const is3 = c.mode3d === true;
      const bar = h('div', { class: 'bc-modebar' },
        h('button', { type: 'button', class: 'btn sm' + (!is3 ? ' primary' : ''), onclick: () => { c.mode3d = false; stage3 = false; VX.saveState(); draw(); } }, '2D 圖'),
        h('button', { type: 'button', class: 'btn sm' + (is3 ? ' primary' : ''), onclick: () => { c.mode3d = true; stage3 = false; VX.saveState(); draw(); } }, '3D 立體'));
      if (is3 && view3 && stage3) { view3.setStep(k); } else {
      if (view3) { view3.destroy(); view3 = null; }
      stage3 = is3;
      if (!is3) stage.replaceChildren(bar, stepSvg(b, k), h('div', { class: 'bc-legend' }, h('span', { class: 'lg-new' }, '這一步新增'), h('span', { class: 'lg-old' }, '之前已完成')));
      else {
        const host = h('div', { class: 'bc-3dhost' });
        const mk = (key, label) => { const r = h('input', { type: 'range', min: 0, max: 100, value: Math.round(x3[key] * 100), 'aria-label': label, oninput: () => { x3[key] = r.value / 100; } }); return h('label', { class: 'bc-sl' }, h('span', null, label), r); };
        const slV = mk('explodeV', '↕ 垂直爆炸'), slH = mk('explodeH', '↔ 水平爆炸');
        const all = h('input', { type: 'checkbox' }); all.checked = x3.all; all.addEventListener('change', () => { x3.all = all.checked; });
        const sp = h('input', { type: 'checkbox' }); sp.addEventListener('change', () => { if (view3) view3.spin(sp.checked); });
        stage.replaceChildren(bar, host,
          h('div', { class: 'bc-3dctl' },
            slV, slH,
            h('label', { class: 'check' }, all, h('span', null, '顯示全部步驟')),
            h('label', { class: 'check' }, sp, h('span', null, '自動旋轉')),
            h('button', { type: 'button', class: 'btn sm primary', onclick: () => { if (view3) view3.replay(); } }, '▶ 重播組裝動畫'),
            h('button', { type: 'button', class: 'btn sm', onclick: () => { x3.explodeV = 0; x3.explodeH = 0; slV.querySelector('input').value = 0; slH.querySelector('input').value = 0; } }, '收合'),
            h('button', { type: 'button', class: 'btn sm', onclick: () => { x3.explodeV = 1; x3.explodeH = 1; slV.querySelector('input').value = 100; slH.querySelector('input').value = 100; } }, '全部展開')),
          h('div', { class: 'sub' }, '拖曳旋轉、滾輪或雙指縮放。亮藍色是這一步新增的零件；拉開爆炸拆解，可以看清每一層怎麼疊上去。'));
        view3 = mount3d(host, b, () => x3); view3.setStep(k);
      } }
      const dots = h('div', { class: 'bc-dots', role: 'tablist' }, b.steps.map((_, i) => h('button', { type: 'button', class: 'bc-dot' + (i === k ? ' on' : i < k ? ' past' : ''), 'aria-label': T('第 {n} 步', { n: i + 1 }), onclick: () => go(i) })));
      const ck = s.check ? (() => { const cb = h('input', { type: 'checkbox' }); cb.checked = !!(chk.s && chk.s[k]); cb.addEventListener('change', () => { chk.s = chk.s || {}; chk.s[k] = cb.checked; VX.saveState(); }); return h('label', { class: 'check bc-stepcheck' }, cb, h('span', null, s.check)); })() : null;
      side.replaceChildren(...[
        h('div', { class: 'bc-stepno' }, T('第 {a} / {b} 步', { a: k + 1, b: b.steps.length })), dots,
        h('p', { class: 'bc-say' }, s.say),
        s.add.length ? h('div', { class: 'bc-add' }, h('b', null, T('這一步會用到：')), ' ', summarize(s.add)) : null,
        h('div', { class: 'callout bc-tip' }, '💡 ' + s.tip), ck,
        h('div', { class: 'row gap' },
          h('button', { class: 'btn', disabled: k === 0, onclick: () => go(k - 1) }, '‹ 上一步'),
          last ? h('a', { class: 'btn primary', href: '#bc-final', onclick: (e) => { e.preventDefault(); final.scrollIntoView({ behavior: 'smooth' }); } }, '做完了，去檢查 ▾') : h('button', { class: 'btn primary', onclick: () => go(k + 1) }, '下一步 ›'))].filter(Boolean));
    }
    const summarize = (arr) => { const m = {}; arr.forEach((p) => { const n = { beam: T('{n} 孔梁', { n: p.n }), pin: T('銷'), diag: T('斜撐梁'), motor: T('馬達'), wheel: T('輪子'), gear: T('{n} 齒齒輪', { n: p.tt }), brain: 'Brain', battery: T('電池'), rover: T('萬向輪'), band: T('橡皮筋'), switch: T('碰撞開關'), cable: T('智慧線'), armbase: T('手臂模組') }[p.t]; if (n) m[n] = (m[n] || 0) + 1; }); return Object.entries(m).map(([n, q]) => T('{k} ×{n}', { k: n, n: q })).join(', '); };
    const drawFinal = () => {
      const tc = c.chk[id].t = c.chk[id].t || [];
      const status = h('div');
      const upd = () => {
        const ok = b.test.every((_, i) => tc[i]);
        c.done[id] = ok; VX.saveState();
        const idx = COURSE.findIndex((x) => x.id === id), nxt = COURSE[idx + 1];
        status.replaceChildren(ok ? h('div', { class: 'callout' }, h('b', null, '🟢 這一關通過了！'), T(' 記得拍照存進工程筆記。'), h('div', { class: 'row gap', style: 'margin-top:8px' }, nxt ? h('a', { class: 'btn primary sm', href: '#/build/course/' + nxt.id }, T('下一關：{t} ›', { t: T(nxt.title) })) : null, h('a', { class: 'btn sm', href: '#/build/course' }, '回課程地圖'))) : h('div', { class: 'sub' }, '勾完所有項目就通過。'));
        return ok;
      };
      final.replaceChildren(h('h3', null, '✅ 動手檢查'),
        ...b.test.map((t, i) => { const cb = h('input', { type: 'checkbox' }); cb.checked = !!tc[i]; cb.addEventListener('change', () => { const was = c.done[id]; tc[i] = cb.checked; const ok = upd(); if (ok && !was) { if (VX.act) VX.act('challenge'); toast('🎉 組裝關卡通過！'); if (window.VXFX) setTimeout(() => window.VXFX.confetti(), 120); } }); return h('label', { class: 'check' }, cb, h('span', null, t)); }),
        status);
      upd();
    };
    draw(); drawFinal();
    const onKey = (e) => { if (!document.body.contains(stage)) { window.removeEventListener('keydown', onKey); return; } if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowRight') go(k + 1); if (e.key === 'ArrowLeft') go(k - 1); };
    window.addEventListener('keydown', onKey);
    VX.paint(h('div', null,
      h('a', { class: 'back', href: '#/build/course' }, '‹ 課程地圖'),
      h('div', { class: 'panel' },
        h('div', { class: 'row', style: 'justify-content:space-between;gap:8px;flex-wrap:wrap' }, h('h2', { style: 'margin:0' }, b.ic + ' ' + T('第 {n} 關：{t}', { n: COURSE.indexOf(b) + 1, t: T(b.title) })), h('span', { class: 'bc-tag' }, T('{g}　約 {m} 分鐘', { g: T(b.tag), m: b.min }))),
        h('p', { class: 'sub' }, b.goal),
        h('div', { class: 'bc-need' }, h('b', null, T('準備：')), ' ' + T(b.need), h('div', { class: 'sub' }, T('本關零件統計：') + (partsCount(b).join(', ') || '—')))),
      h('div', { class: 'bc-work' }, stage, side),
      h('div', { class: 'panel', id: 'bc-final' }, final)),
    '組裝學院', '🧱');
  }

  const orig = VX.routes.build;
  VX.routes.build = (a, b, c2) => (a === 'course' ? (b ? viewBuildCourse(b) : viewMap()) : orig(a, b, c2));
  VX.buildCourse = { COURSE };
})();
