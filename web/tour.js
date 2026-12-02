/* 全站「每頁按鍵互動導覽」引擎（Spotlight Coach-mark Tour）。
   讓孩子在任何一個功能頁都能點「❓ 本頁怎麼用」，用聚光燈框出畫面上每個重要按鈕在幹嘛、下一步該點哪裡。
   已看過的導覽記在 localStorage（不佔伺服器 100KB 進度空間）；任何時候都可重看。 */
(function () {
  'use strict';
  const VX = window.VX;
  const { h } = VX;
  const tr = (s) => (window.VXI18N && window.VXI18N.tr) ? window.VXI18N.tr(s) : s;
  const SEEN_KEY = 'vx_tour_seen_v1';

  function getSeen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch (e) { return {}; }
  }
  function markSeen(key) {
    try { const o = getSeen(); o[key] = 1; localStorage.setItem(SEEN_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ }
  }
  function isSeen(key) { return !!getSeen()[key]; }

  /* ---------- 各功能頁的按鍵導覽腳本 ----------
     每步：{ sel: CSS選擇器（可逗號多個，抓第一個可見元素）, t: 標題, d: 白話說明（這顆按鍵幹嘛＋下一步做什麼） } */
  const TOURS = {
    home: [
      { sel: '.hero .btn.primary, .todaycard .btn.primary, .gcard .btn.primary, .gcard', t: '① 先點這裡：跟著下一步走', d: '每次打開網站，不用自己猜要做什麼！這個會發光的大按鈕會直接帶你去今天最該做的一步。' },
      { sel: '.topbar .nav, .subnav', t: '② 上方導覽列：五大功能區', d: '網站分成「學習、程式、硬體、比賽、工具」五大區；不知道怎麼用隨時點「🧭 網站教學」。' },
      { sel: '.dailycard', t: '③ 今日 1 分鐘小謎題', d: '每天只有 1 題輕鬆暖身，答完就能打卡維持連續天數！' },
      { sel: '.tiles', t: '④ 九大實戰工具箱', d: '想寫程式去「模擬器」、想玩投球去「3D 練習場」、想查零件去「零件百科」，點卡片直接進去。' },
      { sel: '.domain, .skills', t: '⑤ 29 個技能地圖（先學再練）', d: '每張卡片代表一個技能：📖 表示還沒學、📖✓ 表示學會了、綠燈＝精通。點任一張卡片就會先教你觀念，再帶你練習！' },
    ],
    plan: [
      { sel: '.plan-presets, .seg, .row.gap', t: '① 選今天有多少時間', d: '可以切換 15、30、45 或 60 分鐘，系統會自動幫你把步驟排好，不會太累也不會超過時間。' },
      { sel: '.vx-step-now, .pstep:not(.done), .panel .btn.primary', t: '② 現在做這一步！', d: '亮起來的那一列就是「你現在該做的事」。直接點右邊的藍色按鈕就會跳去開始！' },
      { sel: '.mbar, .pbar', t: '③ 今日進度條', d: '每完成一步會自動打勾、進度條往前推。做完今天全部步驟還能加碼練 15 分鐘！' },
    ],
    skill: [
      { sel: '.lstepbar', t: '① 五步驟學習路線', d: '照順序走：🤔 先猜猜看 → 📖 看懂它 → 🔬 試試看 → ✅ 小檢查 → 🛠️ 動手做。點上方頁籤也能隨時跳回去重看。' },
      { sel: '.lpanel', t: '② 主學習區', d: '這裡會用生活例子教你觀念，還有互動小工具讓你拉滑桿、排積木、玩連連看。' },
      { sel: '.lnext .btn.primary, .lpanel .btn.primary', t: '③ 跟著發光按鈕往下一步', d: '每看完一張卡或做完一題，點這顆會呼吸發光的按鈕就會帶你到下一步，不會迷路！' },
      { sel: '.lcta', t: '④ 通過小檢查 → 解鎖練習題', d: '小檢查 3 題答對 2 題就算學會，底下的「✏️ 練習這個技能」會立刻亮起來，帶你刷 5 題鞏固！' },
    ],
    practice: [
      { sel: '.quizhead, .pbar', t: '① 題目進度與離開鍵', d: '上面顯示現在做到第幾題；臨時想休息可以點「離開」回首頁。' },
      { sel: '.qbox, .panel', t: '② 題目與作答區', d: '看清楚題目和積木再作答。答錯一次沒關係，網站會給提示讓你再試一次，不會扣分！' },
    ],
    sim: [
      { sel: '.vxcat, .vxpal', t: '① 左邊：積木工具箱', d: '把積木拖曳或點一下放到中間工作區，接在「when started」下面才會執行。' },
      { sel: '.vxrun, button.vxrun, .vxbar', t: '② 上方工具列：RUN 執行與重置', d: '寫好程式按「▶ RUN」看機器人在場地跑起來；跑錯按重置，還能拉時間軸一步一步檢查哪塊積木出錯。' },
      { sel: '.vxfield, canvas', t: '③ 場地與機器人預覽', d: '這裡即時顯示機器人的移動路線、感測器讀數與 Brain 螢幕，完全不用實體機器人也能先測！' },
    ],
    challenge: [
      { sel: '.ch-grid, .cards, .panel', t: '① 挑戰關卡清單', d: '從簡單的「直線衝刺」到進階「除錯偵探」，點一張卡片就會自動載入關卡進模擬器！' },
      { sel: '.stars, .tag', t: '② 三星評分目標', d: '獨立用精簡的積木過關可以拿 3 顆星；卡關時模擬器會一步一步給你提示。' },
    ],
    pathplan: [
      { sel: 'canvas, .panel', t: '① 在場地上點出路線', d: '直接在地圖上點幾下，機器人就會照你點的順序畫出路線。' },
      { sel: '.btn.primary, select', t: '② 自動生成積木與 Python', d: '路線畫好後，下方會自動幫你算出每一段的距離與轉彎角度，直接變成可用的程式！' },
    ],
    control: [
      { sel: '.tabs, .row.gap', t: '① 切換五大控制實驗', d: '可以切換「走直線（P 控制）」「PID 轉向」「里程計」「角度繞回」「走到指定座標」五種互動實驗。' },
      { sel: 'input[type=range], .panel', t: '② 拉動滑桿，馬上看到變化', d: '試著把 Kp 調很小、剛好、很大，直接看右邊曲線和機器人路線怎麼變！' },
    ],
    'build/parts': [
      { sel: 'select, .part3d-layout', t: '① 選擇想認識的零件', d: '從下拉選單切換 Brain、馬達、感測器、線材、橡皮筋或套件，馬上看到詳細介紹。' },
      { sel: 'canvas, .part3d-box', t: '② 互動 3D 模型檢視器', d: '用手指或滑鼠拖曳就能 360° 旋轉零件，兩指或滾輪可以放大看細節！' },
    ],
    build: [
      { sel: '.tabs, .row.gap, .panel', t: '① 實體組裝挑戰（16 關）', d: '照著步驟用真實 VEX IQ 零件組裝，做完後填入量測數據，還能拍照上傳當作作品紀錄！' },
    ],
    arena3d: [
      { sel: 'canvas, .panel', t: '① 3D Level Up 練習場', d: '用鍵盤或螢幕搖桿控制機器人在 3D 場地夾沙包、投球進 L1～L4 球門，體驗 60 秒比賽節奏。' },
      { sel: '.row.gap, .btn', t: '② 切換模式與算分挑戰', d: '可以切換「自由駕駛」「60 秒計時」或「3D 算分挑戰」，順便練熟當季計分規則！' },
    ],
    notebook: [
      { sel: '.tiles', t: '① 選擇筆記範本開始寫', d: '比賽評審最看重工程筆記！點任一張黃色卡片（例如測試紀錄、除錯紀錄），照著格子填就完成一頁。' },
      { sel: '.card, h2', t: '② 我的筆記清單', d: '點標題可以繼續編輯、看家長留言；不需要的草稿可以直接點右邊「🗑 刪除」。' },
    ],
    compete: [
      { sel: '.tiles, .tabs, .panel', t: '① 比賽專區功能總覽', d: '這裡有當季 Level Up 規則整理、2D 視覺計分練習、技能賽分數紀錄、英中術語卡與評審面談練習。' },
    ],
    guide: [
      { sel: '.gd-flow, .gd-hero', t: '① 每天 3 步驟學習流程', d: '每次打開網站照著「① 看今日課表 → ② 先學觀念 → ③ 做練習或模擬器」走，就不會迷路！' },
      { sel: '.gd-tabs', t: '② 切換主題分頁', d: '想查符號意思、卡住怎麼辦、模擬器怎麼玩，點上面分頁隨時查。' },
    ],
    'workshop/robot': [
      { sel: '.ws-ports', t: '① 12 個 Smart Port 接線表', d: '把實體機器人每個埠接了哪顆馬達或感測器記下來，寫程式時直接對照，還會幫你檢查有沒有超過 6 顆馬達上限！' },
      { sel: '.panel:last-child', t: '② 戰車改版與 60 秒分數曲線', d: '每次改完結構就記錄一次分數，看著自己的曲線一路往上爬超有成就感！' },
    ],
    'workshop/troubleshoot': [
      { sel: '.ws-sym, .panel', t: '① 選一個最像的症狀', d: '機器人不動、原地打轉、走不直或下載失敗？點對應卡片，跟著一問一答自己找出原因！' },
    ],
    'workshop/python': [
      { sel: '.lab-two', t: '① 左看積木、右填 Python', d: '對照左邊熟悉的 VEXcode 積木，把右邊空格填對就能過關，輕鬆從積木銜接到 Python！' },
    ],
    'workshop/wrongs': [
      { sel: '.panel .btn.primary, .panel', t: '① 消滅所有錯題', d: '曾經答錯的題目會集中在這裡，按「馬上消滅錯題」重答對一次就會從清單消失！' },
    ],
    'compete/mock': [
      { sel: '.ws-clock, .btn.primary', t: '① 60 秒面談快問快答', d: '按下開始計時、大聲把答案講出來，講完勾選自我檢核表，練到面對評審也不緊張！' },
    ],
    'compete/board': [
      { sel: '.ws-board-cv', t: '① 直接在場地上畫路線', d: '切換藍筆（我方）、紅筆（隊友）、黃筆（黃沙包），賽前拿 iPad 跟隊友 1 分鐘講清戰術！' },
    ],
  };

  function resolveKey(cur, fullKey) {
    if (TOURS[fullKey]) return fullKey;
    if (!cur) return 'home';
    if (TOURS[cur]) return cur;
    if (cur.startsWith('compete')) return 'compete';
    return null;
  }

  function findVisible(sel) {
    if (!sel) return null;
    const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
    for (const p of parts) {
      try {
        const list = document.querySelectorAll(p);
        for (const el of list) {
          const r = el.getBoundingClientRect();
          if (r.width > 8 && r.height > 8) return el;
        }
      } catch (e) { /* ignore invalid selector */ }
    }
    return null;
  }

  let activeCleanup = null;

  function stop() {
    if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  }

  function start(key) {
    stop();
    const steps = TOURS[key];
    if (!steps || !steps.length) return;
    markSeen(key);
    // 把頁面上「未看過」小提示點移除
    document.querySelectorAll('.vx-help-btn.unseen').forEach((b) => b.classList.remove('unseen'));

    let idx = 0;
    const mask = h('div', { class: 'vx-tour-mask', role: 'dialog', 'aria-modal': 'true', 'aria-label': '本頁互動導覽' });
    const spot = h('div', { class: 'vx-tour-spot' });
    const pop = h('div', { class: 'vx-tour-pop' });
    mask.append(spot, pop);
    document.body.append(mask);

    function position() {
      const step = steps[idx];
      const target = findVisible(step.sel);
      const vw = window.innerWidth, vh = window.innerHeight;
      if (target) {
        const r = target.getBoundingClientRect();
        const pad = 6;
        const left = Math.max(4, r.left - pad);
        const top = Math.max(4, r.top - pad);
        const width = Math.min(vw - 8, r.width + pad * 2);
        const height = Math.min(vh - 8, r.height + pad * 2);
        spot.style.display = 'block';
        spot.style.left = left + 'px';
        spot.style.top = top + 'px';
        spot.style.width = width + 'px';
        spot.style.height = height + 'px';

        // 定位氣泡：優先放目標下方，不夠再放上方，都不夠就置中底部
        pop.style.width = Math.min(340, vw - 24) + 'px';
        const pr = pop.getBoundingClientRect();
        let py = top + height + 14;
        if (py + pr.height > vh - 12) py = top - pr.height - 14;
        if (py < 12) py = Math.max(12, vh - pr.height - 16);
        let px = left + width / 2 - pr.width / 2;
        px = Math.max(12, Math.min(vw - pr.width - 12, px));
        pop.style.left = px + 'px';
        pop.style.top = py + 'px';
      } else {
        spot.style.display = 'none';
        pop.style.width = Math.min(360, vw - 24) + 'px';
        const pr = pop.getBoundingClientRect();
        pop.style.left = Math.max(12, (vw - pr.width) / 2) + 'px';
        pop.style.top = Math.max(24, (vh - pr.height) / 2) + 'px';
      }
    }

    function renderStep() {
      const step = steps[idx];
      const target = findVisible(step.sel);
      if (target) {
        const r = target.getBoundingClientRect();
        if (r.top < 70 || r.bottom > window.innerHeight - 80) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      const dots = h('div', { class: 'vx-tour-dots' }, steps.map((_, i) => h('span', { class: i === idx ? 'on' : '' })));
      const prevBtn = idx > 0 ? h('button', { type: 'button', class: 'btn sm', onclick: () => { idx--; renderStep(); } }, '‹ 上一步') : null;
      const nextBtn = idx < steps.length - 1
        ? h('button', { type: 'button', class: 'btn sm primary vx-next-pulse', onclick: () => { idx++; renderStep(); } }, '下一步 ›')
        : h('button', { type: 'button', class: 'btn sm green', onclick: () => stop() }, '我知道了 ✓');
      const closeBtn = h('button', { type: 'button', class: 'vx-tour-x', 'aria-label': '關閉導覽', onclick: () => stop() }, '✕');
      pop.replaceChildren(
        h('div', { class: 'vx-tour-hd' }, h('span', { class: 'vx-tour-cnt' }, '導覽 ' + (idx + 1) + ' / ' + steps.length), closeBtn),
        h('h4', null, step.t),
        h('p', null, step.d),
        h('div', { class: 'vx-tour-ft' }, dots, h('div', { class: 'row gap' }, prevBtn, nextBtn))
      );
      position();
      setTimeout(position, 260);
    }

    const onKey = (e) => {
      if (e.key === 'Escape') stop();
      else if (e.key === 'ArrowRight' && idx < steps.length - 1) { idx++; renderStep(); }
      else if (e.key === 'ArrowLeft' && idx > 0) { idx--; renderStep(); }
    };
    const onResize = () => position();
    mask.addEventListener('click', (e) => { if (e.target === mask) stop(); });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    activeCleanup = () => {
      mask.remove();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
    renderStep();
  }

  // 供 shell() 呼叫：產生掛在每個功能頁頂部的「❓ 本頁怎麼用」按鈕
  function helpBtn(cur, fullKey) {
    const key = resolveKey(cur, fullKey);
    if (!key) return null;
    const unseen = !isSeen(key);
    return h('button', {
      type: 'button',
      class: 'vx-help-btn' + (unseen ? ' unseen' : ''),
      title: '看看這一頁每個按鈕在幹嘛',
      onclick: () => start(key),
    }, '❓ ', h('span', null, '本頁怎麼用'));
  }

  // 供教學頁一鍵前往並啟動該頁導覽
  function goAndTour(href, key) {
    if (location.hash === href) { start(key); return; }
    location.hash = href;
    setTimeout(() => start(key), 350);
  }

  // 換頁時自動收起舊導覽
  window.addEventListener('hashchange', stop);

  VX.tour = { start, stop, helpBtn, goAndTour, has: (cur, fullKey) => !!resolveKey(cur, fullKey), TOURS };
})();
