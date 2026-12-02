/* 官方組裝題庫：把 VEX 官方資料庫（builds.vex.com/iq）的每一台機器人做成一道題。
   本站只放連結與我們自己寫的挑戰任務／檢查表，不複製官方的圖或說明；孩子點連結到官方看 3D／PDF 步驟，回來勾檢查表。
   路由：#/build/official。進度存在 st.course.off[id]。 */
(function () {
  'use strict';
  const VX = window.VX;
  if (!VX || !VX.routes) return;
  const { h, toast } = VX;
  const T = (s, o) => { let r = (window.VXI18N && window.VXI18N.tr) ? window.VXI18N.tr(s) : s; if (o) Object.keys(o).forEach((k) => { r = r.split('{' + k + '}').join(o[k]); }); return r; };

  const LIB = 'https://builds.vex.com/iq';
  const CATS = [
    { id: 'all', ic: '🧰', n: '全部' },
    { id: 'start', ic: '🚗', n: '入門底盤' },
    { id: 'claw', ic: '🦾', n: '夾爪機器人' },
    { id: 'mech', ic: '🧲', n: '被動機構' },
    { id: 'comp', ic: '🏆', n: '比賽機器人' },
    { id: 'field', ic: '🏟️', n: '場地與檢錄' },
  ];
  // d3＝3D 說明、pdf＝PDF 說明、labs＝官方 STEM Lab 活動、extra＝其他連結
  const B = [
    { id: 'speed', cat: 'start', lv: 1, en: 'Speed Build 2.0', zh: '快速組裝底盤', goal: '最快組出一台能開的標準底盤，適合第一次練手感。', kit: '教育套件', min: 20,
      d3: 'https://instructions.online/?id=4063-iq_speed_build_2.0', pdf: 'https://link.vex.com/speed-build-2',
      task: '組完後計時：不看說明，第二次能不能比第一次快 5 分鐘？把兩次時間記在工程筆記。' },
    { id: 'basebot', cat: 'start', lv: 1, en: 'BaseBot', zh: '標準 2 馬達底盤', goal: '最基本的前進、後退、轉彎機器人，其他很多機器人都從它開始改。', kit: '教育套件', min: 40,
      d3: 'https://instructions.online/?id=4093-VEX_IQ_Basebot_2.0', pdf: 'https://link.vex.com/iq/builds/basebot/iq-2nd-gen-basebot',
      labs: [['Tug of War', 'https://education.vex.com/stemlabs/iq/tug-of-war'], ['Team Freeze Tag', 'https://education.vex.com/stemlabs/iq/team-freeze-tag']],
      extra: [['AI 視覺感測器支架 3D', 'https://instructions.online/?id=4063-iq_basebot_ai_vision_mount'], ['AI 視覺感測器支架 PDF', 'https://link.vex.com/iq/builds/basebot/iq-2nd-gen-basebot-ai-vision']],
      task: '寫程式讓它直走 1 公尺再停下，量實際走了多遠，誤差要小於 5 公分。' },
    { id: 'basebot-s', cat: 'start', lv: 2, en: 'BaseBot with Sensors', zh: '加上感測器的底盤', goal: '在 BaseBot 上加觸控 LED、光學、距離感測器和碰撞開關。', kit: '教育套件', min: 30,
      d3: 'https://instructions.online/?id=4093-VEX_IQ_Basebot_with_sensors_2.0', pdf: 'https://link.vex.com/iq/builds/basebot/iq-2nd-gen-basebot-with-sensors',
      labs: [['Tug of War', 'https://education.vex.com/stemlabs/iq/tug-of-war'], ['Team Freeze Tag', 'https://education.vex.com/stemlabs/iq/team-freeze-tag'], ['1..2..3.. Green Light', 'https://docs.google.com/document/d/1Nf_Wy4c2fR4XD3o7TkggqvzPvHR7NFsYjB9FVenFcUE/edit#'], ['Decision Maker', 'https://docs.google.com/document/d/1H-EpYF-hQyLq2xbnEPyOUPrwS7hRWCn9f12nHv5xb6s/edit#'], ['Secret Code', 'https://docs.google.com/document/d/1xk47iqBFJjnD8Ts-oStaqWuKDQ66iTDhCgrmU1p4KHc/edit#']],
      task: '程式題：機器人往前開，距離感測器看到 20 公分內有東西就停下，並在螢幕印出距離。' },
    { id: 'simple-claw', cat: 'claw', lv: 2, en: 'Simple Clawbot', zh: '簡易夾爪機器人', goal: '在 BaseBot 上加一個夾爪，可以夾起、放下東西。', kit: '教育套件', min: 30,
      d3: 'https://instructions.online/?id=4093-VEX_IQ_Simple_Clawbot_2.0', pdf: 'https://link.vex.com/simple-clawbot',
      labs: [['Treasure Hunt', 'https://education.vex.com/stemlabs/iq/treasure-hunt']],
      task: '把 3 個小物件從桌子一邊夾到另一邊，計時；想想夾爪怎樣最不容易掉。' },
    { id: 'clawbot', cat: 'claw', lv: 3, en: 'Clawbot', zh: '手臂＋夾爪機器人', goal: '在 BaseBot 上加手臂和夾爪，能把東西舉高再放下。', kit: '教育套件', min: 60,
      d3: 'https://instructions.online/?id=4063-iq_clawbot_2.0', pdf: 'https://link.vex.com/clawbot',
      labs: [['Up and Over', 'https://education.vex.com/stemlabs/iq/up-and-over'], ['Cube Collector', 'https://education.vex.com/stemlabs/iq/cube-collector']],
      extra: [['AI 視覺感測器支架 3D', 'https://instructions.online/?id=4063-iq_clawbot_ai_vision_sensor_mount'], ['AI 視覺感測器支架 PDF', 'https://link.vex.com/iq/builds/clawbot/iq-2nd-gen-clawbot-ai-vision']],
      task: '手臂舉到最高再放下 10 次，看馬達有沒有跳齒或發抖；再試著把一個物件放到比車身高的箱子上。' },
    { id: 'clawbot-s', cat: 'claw', lv: 3, en: 'Clawbot with Sensors', zh: '加感測器的夾爪機器人', goal: '在 Clawbot 上加四種感測器，讓它能「看」再動作。', kit: '教育套件', min: 40,
      d3: 'https://instructions.online/?id=4063-iq_clawbot_with_sensors', pdf: 'https://link.vex.com/clawbot-with-sensors',
      labs: [['Up and Over', 'https://education.vex.com/stemlabs/iq/up-and-over'], ['Cube Collector', 'https://education.vex.com/stemlabs/iq/cube-collector']],
      task: '程式題：用距離感測器自動停在物件前 5 公分，再自己夾起它。' },
    { id: 'mad', cat: 'mech', lv: 2, en: 'M.A.D. Box', zh: '齒輪比實驗盒', goal: '看清楚齒輪比怎麼改變力量和速度。', kit: '教育套件', min: 30,
      d3: 'https://instructions.online/?id=4063-iq_M.A.D_box_2.0', pdf: 'https://link.vex.com/iq/builds/mechanisms/mad-box',
      labs: [['M.A.D. Box', 'https://education.vex.com/stemlabs/iq/stemlabs-iq/mad-box/the-completed-look-of-the-build']],
      task: '換不同的齒輪組合，各轉輸入軸 10 圈，數輸出軸轉幾圈，填成一張表，並對照我們「機構原理圖解」的齒輪比公式。' },
    { id: 'fork', cat: 'mech', lv: 2, en: 'Fork', zh: '叉子', goal: '兩根梁組成的被動機構，用來推、撥東西。裝在已經組好的機器人上。', kit: '教育套件', min: 15,
      d3: 'https://link.vex.com/iq/builds/mechanisms/fork-3d', pdf: 'https://link.vex.com/iq/builds/mechanisms/fork',
      task: '裝到 BaseBot 上，用它把一個物件推進指定區域，看車速快慢對結果的影響。' },
    { id: 'spatula', cat: 'mech', lv: 2, en: 'Spatula', zh: '鏟子', goal: '兩根梁貼地鏟起東西的被動機構。', kit: '教育套件', min: 15,
      d3: 'https://link.vex.com/iq/builds/mechanisms/spatula-3d', pdf: 'https://link.vex.com/iq/builds/mechanisms/spatula',
      task: '裝到機器人上，試著把場地上平放的物件鏟起來，想想梁和地面的角度要多少才鏟得起。' },
    { id: 'fork-spatula', cat: 'mech', lv: 3, en: 'Fork + Spatula', zh: '叉子加鏟子', goal: '同時有叉和鏟，能一邊托起、一邊推動物件。', kit: '教育套件', min: 25,
      d3: 'https://link.vex.com/iq/builds/mechanisms/fork-spatula-3d', pdf: 'https://link.vex.com/iq/builds/mechanisms/fork-spatula',
      task: '比較單用叉子、單用鏟子、兩個一起，哪一種搬 3 個物件最快，記錄在筆記。' },
    { id: 'wheel-grabber', cat: 'mech', lv: 3, en: 'Wheel Grabber', zh: '輪胎抓取器', goal: '用輪胎的摩擦力把東西帶著走的被動機構。', kit: '教育套件', min: 25,
      d3: 'https://link.vex.com/iq/builds/mechanisms/wheel-grabber-3d', pdf: 'https://link.vex.com/iq/builds/mechanisms/wheel-grabber',
      task: '想一想：為什麼輪胎能抓住物件？換一種表面比較看看，把結果寫進筆記（摩擦力）。' },
    { id: 'plow', cat: 'mech', lv: 2, en: 'Plow', zh: '推雪板', goal: '寬面推板，一次把很多東西往同一個方向推。', kit: '教育套件', min: 15,
      d3: 'https://link.vex.com/iq/builds/mechanisms/plow-3d', pdf: 'https://link.vex.com/iq/builds/mechanisms/plow',
      task: '一次推 5 個物件到指定區域，記錄成功的次數，並想辦法改進。' },
    { id: 'pen', cat: 'mech', lv: 3, en: 'BaseBot + Pen Holder', zh: '畫圖機器人', goal: '在 BaseBot 加筆架，讓機器人在紙上畫出路線。需要另外的 Linear Motion Pack。', kit: '額外套件', min: 40,
      d3: 'https://instructions.online/?id=4063-iq_pen_holder', pdf: 'https://link.vex.com/iq/builds/basebot/iq-2nd-gen-basebot-pen-holder',
      extra: [['Linear Motion Pack（官方商店）', 'https://www.vexrobotics.com/228-7887.html']],
      task: '寫程式讓它畫出一個正方形，量四邊和四個角，看誤差在哪裡。' },
    { id: 'fling', cat: 'comp', lv: 3, en: 'Fling', zh: '投擲機器人（較早年度）', goal: '早期比賽的 Hero Bot，只有 PDF 說明。', kit: '競賽套件', min: 90,
      pdf: 'https://link.vex.com/docs/viqc/pitching-in/Fling-BI-gen2',
      task: '組完後，量它能把物件丟多遠，改變一個地方（例如橡皮筋數量）再量一次。' },
    { id: 'snapshot', cat: 'comp', lv: 4, en: 'Snapshot', zh: 'Snapshot 比賽機器人', goal: '2022–23 賽季的 Hero Bot，官方有影片講解怎麼改造。', kit: '競賽套件', min: 120,
      d3: 'https://link.vex.com/docs/2022-2023/viqc-slapshot/Snapshot-Gen2-animated-BI', pdf: 'https://link.vex.com/docs/2022-2023/viqc-slapshot/Snapshot-Gen2-BI',
      extra: [['影片：Introduction to Snapshot', 'https://youtu.be/GfLqX9iOkUA'], ['影片：Modifying Snapshot', 'https://youtu.be/gcbz8ajtq00']],
      task: '看完官方「改造 Snapshot」影片，列出你想改的 2 個地方，並說明為什麼。' },
    { id: 'byte', cat: 'comp', lv: 4, en: 'Byte', zh: 'Byte 比賽機器人', goal: '2023–24 賽季的 Hero Bot，說明分兩個部分。', kit: '競賽套件', min: 150,
      d3: 'https://link.vex.com/docs/23-24/viqrc-full-volume/Byte-BI', pdf: 'https://link.vex.com/docs/23-24/viqrc-full-volume/Byte-BI-PDF',
      extra: [['3D 說明第 2 部分', 'https://instructions.online/?id=4091-23-24%20hero%20part%202'], ['寫程式文章：Coding Byte', 'https://kb.vex.com/hc/en-us/articles/15768222047252']],
      task: '分兩次組完（每部分各一次），每次結束都做「整台舉起檢查」，並讀 Coding Byte 文章寫一段手動駕駛的程式。' },
    { id: 'swish', cat: 'comp', lv: 4, en: 'Swish', zh: 'Swish 比賽機器人', goal: '2024–25 賽季的 Hero Bot。', kit: '競賽套件', min: 150,
      d3: 'https://link.vex.com/docs/24-25/viqrc-rapid-relay/Swish', pdf: 'https://link.vex.com/docs/24-25/viqrc-rapid-relay/Swish-pdf',
      task: '組完後做一次完整檢錄：尺寸、零件、線路，用我們的「檢核表」逐項勾。' },
    { id: 'huey', cat: 'comp', lv: 5, en: 'Huey', zh: 'Huey 比賽機器人', goal: '2025–26 賽季 Mix & Match 的 Hero Bot，有零件清單可核對。', kit: '競賽套件', min: 150,
      d3: 'https://link.vex.com/docs/25-26/mix-and-match-huey-BI', pdf: 'https://link.vex.com/docs/25-26/mix-and-match-huey-BI-pdf',
      extra: [['零件清單（Google 試算表）', 'https://docs.google.com/spreadsheets/d/17-46jRymXEPhfQ-tcS1S0CtZY7u5i5fynD7_kjZ_1dc/edit?gid=0#gid=0']],
      task: '開工前先用零件清單把零件全部點一遍，缺什麼先記下來。' },
    { id: 'flop', cat: 'comp', lv: 5, en: 'Flop', zh: 'Flop 比賽機器人（當季）', goal: '2026–27 賽季 Level Up 的 Hero Bot，官方 Competition 101 課程第 2 堂就是在組它。', kit: '競賽套件', min: 180,
      d3: 'https://link.vex.com/docs/26-27/viqrc/hero-robot-instructions', pdf: 'https://link.vex.com/docs/26-27/viqrc/hero-robot-instructions-pdf',
      labs: [['Competition 101: VEX IQ Level Up（官方課程）', 'https://education.vex.com/stemlabs/iq/competition-101-vex-iq-level-up']],
      extra: [['零件清單（Google 試算表）', 'https://docs.google.com/spreadsheets/d/134rXfE9KyW5ffhzk2MDPSEsMF4Amvvg5eddhcFC66zA/edit?usp=sharing'], ['VEX IQ 競賽套件（官方商店）', 'https://www.vexrobotics.com/iq-competition-kits.html']],
      task: '照官方課程分階段組完，每個階段結束就拍一張照存進工程筆記，最後用駕駛程式開一圈。' },
    { id: 'f-levelup', cat: 'field', lv: 2, en: 'VIQRC Level Up Field Assembly', zh: '2026–27 Level Up 場地組裝', goal: '當季比賽場地怎麼搭。', kit: '場地套件', min: 60,
      d3: 'https://link.vex.com/docs/26-27/viqrc/buildinstructions', pdf: 'https://link.vex.com/docs/26-27/viqrc/buildinstructions-pdf',
      extra: [['Level Up 全套場地元素（官方商店）', 'https://www.vexrobotics.com/228-9258.html']],
      task: '搭好場地後，量場地尺寸，和遊戲手冊的數字對照。' },
    { id: 'f-mm', cat: 'field', lv: 2, en: 'VIQRC Mix & Match Field Assembly', zh: '2025–26 Mix & Match 場地組裝', goal: '上一季比賽場地怎麼搭。', kit: '場地套件', min: 60,
      d3: 'https://link.vex.com/docs/25-26/viqrc-mixandmatch-bi', pdf: 'https://link.vex.com/docs/25-26/viqrc-mixandmatch-bi-pdf',
      task: '想想和當季場地有什麼不同，列出 3 點。' },
    { id: 'f-rr', cat: 'field', lv: 2, en: 'VIQRC Rapid Relay Field Assembly', zh: '2024–25 Rapid Relay 場地組裝', goal: '2024–25 賽季場地。', kit: '場地套件', min: 60,
      d3: 'https://link.vex.com/docs/24-25/viqrc-rapid-relay/FieldAssembly', pdf: 'https://link.vex.com/docs/24-25/viqrc-rapid-relay/FieldAssembly-pdf',
      task: '看圖說出場地上每一種得分元素的位置。' },
    { id: 'f-fv', cat: 'field', lv: 2, en: 'VIQRC Full Volume Field Assembly', zh: '2023–24 Full Volume 場地組裝', goal: '2023–24 賽季場地。', kit: '場地套件', min: 60,
      d3: 'https://link.vex.com/docs/23-24/viqrc-full-volume/field-assembly-instructions', pdf: 'https://link.vex.com/docs/23-24/viqrc-full-volume/field-assembly-instructions-pdf',
      task: '看圖說出場地上每一種得分元素的位置。' },
    { id: 'sizing', cat: 'field', lv: 2, en: 'Competition Robot Sizing Tool', zh: '機器人尺寸檢錄量規', goal: '比賽前檢查機器人有沒有超過尺寸的量規怎麼做。', kit: '自己動手', min: 30,
      d3: 'https://instructions.online/?id=4094-updated%20vex%20iq%20sizing%20tool',
      task: '做好量規後，量自己的機器人（收起狀態）能不能通過。' },
  ];

  const store = () => { const st = VX.st; st.course = st.course || { pos: {}, done: {}, chk: {} }; st.course.off = st.course.off || {}; return st.course.off; };
  const CHECKS = ['照官方步驟組完，沒有跳步驟', '每一支銷都推到底、沒有鬆動', '整台舉起來檢查，沒有多出來的零件', '挑戰任務做完了，結果記在筆記'];
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  let cat = 'all', q = '';

  const link = (txt, href) => h('a', { class: 'btn sm', href, target: '_blank', rel: 'noopener noreferrer' }, txt + ' ↗');
  function card(b) {
    const rec = store()[b.id] || (store()[b.id] = { c: [] });
    const doneN = CHECKS.filter((_, i) => rec.c[i]).length, done = doneN === CHECKS.length;
    const det = h('details', { class: 'ob-det' });
    const sum = h('summary', null, T('開始這一題'), h('span', { class: 'ob-prog' }, ' ' + doneN + '/' + CHECKS.length));
    const boxes = CHECKS.map((t, i) => { const cb = h('input', { type: 'checkbox' }); cb.checked = !!rec.c[i]; cb.addEventListener('change', () => { rec.c[i] = cb.checked; const n = CHECKS.filter((_, k) => rec.c[k]).length; sum.lastChild.textContent = ' ' + n + '/' + CHECKS.length; const was = rec.done; rec.done = n === CHECKS.length; el.classList.toggle('done', rec.done); VX.saveState(); if (rec.done && !was) { if (VX.act) VX.act('challenge'); toast('🎉 ' + T('官方組裝題完成！')); if (window.VXFX) setTimeout(() => window.VXFX.confetti(), 100); } }); return h('label', { class: 'check' }, cb, h('span', null, T(t))); });
    det.append(sum, h('div', { class: 'ob-body' },
      h('ol', { class: 'ob-how' }, h('li', null, T('先點上面的「3D 說明」，照官方步驟一步一步組。')), h('li', null, T('遇到看不懂的步驟，改看 PDF 或放大圖片。')), h('li', null, T('組完做下面的「挑戰任務」，再勾檢查表。'))),
      h('div', { class: 'callout' }, h('b', null, T('挑戰任務：')), ' ' + T(b.task)), ...boxes));
    const links = [];
    if (b.d3) links.push(link(T('3D 說明'), b.d3));
    if (b.pdf) links.push(link(T('PDF 說明'), b.pdf));
    (b.labs || []).forEach(([n, u]) => links.push(link(n, u)));
    (b.extra || []).forEach(([n, u]) => links.push(link(T(n), u)));
    const el = h('div', { class: 'ob-card panel' + (rec.done ? ' done' : ''), 'data-cat': b.cat },
      h('div', { class: 'ob-head' }, h('div', null, h('h3', null, b.en), h('div', { class: 'sub' }, T(b.zh))), h('div', { class: 'ob-meta' }, h('span', { class: 'ob-lv', title: T('難度') }, stars(b.lv)), h('span', { class: 'bc-tag' }, T(b.kit)))),
      h('p', null, T(b.goal)), h('div', { class: 'sub' }, T('約 {m} 分鐘', { m: b.min })),
      h('div', { class: 'row gap ob-links' }, ...links), det);
    return el;
  }
  function view() {
    const st = store(), total = B.length, doneN = B.filter((b) => (st[b.id] || {}).done).length;
    const list = h('div', { class: 'ob-list' });
    const draw = () => { const k = q.trim().toLowerCase(); list.replaceChildren(...B.filter((b) => (cat === 'all' || b.cat === cat) && (!k || (b.en + b.zh + b.goal).toLowerCase().includes(k))).map(card)); if (!list.children.length) list.append(h('p', { class: 'sub' }, T('沒有符合的題目。'))); };
    const chips = h('div', { class: 'ob-chips', role: 'tablist' }, CATS.map((c) => h('button', { type: 'button', class: 'ob-chip' + (c.id === cat ? ' on' : ''), onclick: () => { cat = c.id; chips.querySelectorAll('.ob-chip').forEach((x, i) => x.classList.toggle('on', CATS[i].id === cat)); draw(); } }, c.ic + ' ' + T(c.n))));
    const search = h('input', { type: 'text', class: 'ob-search', placeholder: T('搜尋：BaseBot、Clawbot、Flop…'), value: q, 'aria-label': T('搜尋'), oninput: () => { q = search.value; draw(); } });
    draw();
    VX.paint(h('div', null, navBar(),
      h('div', { class: 'panel' }, h('h2', null, T('📚 官方組裝題庫')),
        h('p', { class: 'sub' }, T('官方的每一台機器人都是一道題：點連結到官方看 3D／PDF 步驟，照著組，回來做挑戰任務、勾檢查表。圖片和說明都在官方網站，本站只放題目與檢查表。')),
        h('div', { class: 'bc-prog' }, h('div', { style: 'width:' + Math.round(doneN / total * 100) + '%' })), h('div', { class: 'sub' }, T('已完成 {a} / {b} 題', { a: doneN, b: total })),
        h('div', { class: 'row gap' }, h('a', { class: 'btn sm', href: LIB, target: '_blank', rel: 'noopener noreferrer' }, T('開啟官方 VEX IQ 組裝資料庫') + ' ↗'))),
      h('div', { class: 'callout' }, h('b', null, T('建議順序：')), ' ' + T('Speed Build → BaseBot → Simple Clawbot → Clawbot → 被動機構 → 比賽機器人。難度星星越多越難。')),
      search, chips, list), T('官方組裝題庫'), '📚');
  }
  function navBar() {
    return h('div', { class: 'row gap', style: 'margin:0 0 12px;flex-wrap:wrap' },
      [['', '🛠️ 動手組裝挑戰'], ['course', '🧱 組裝學院'], ['official', '📚 官方組裝題庫'], ['parts', '🧩 零件與套件百科'], ['lessons', '📘 機構原理圖解']].map(([k, n]) =>
        h('a', { class: 'btn sm' + (k === 'official' ? ' primary' : ''), href: '#/build' + (k ? '/' + k : '') }, T(n))));
  }
  const prev = VX.routes.build;
  VX.routes.build = (a, b, c) => (a === 'official' ? view() : prev(a, b, c));
  VX.officialBuilds = { B };
})();
