/* 官方自學地圖：把 VEX 官方免費資源（STEM Labs、單頁 Activities、Competition 101、VEXcode、筆記與評審資源）
   排成 10 個階段，孩子一步一步自己學。本站只放路線、說明（自己寫的）、連結與進度勾選；官方內容留在官方網站。
   路由：#/roadmap。進度存在 st.course.road[key]。
   ⚠ 只收錄 VEX IQ「第 2 代」可用的內容；用 Autopilot 機器人的舊單元與第 1 代內容不放進來。 */
(function () {
  'use strict';
  const VX = window.VX;
  if (!VX || !VX.routes) return;
  const { h, toast } = VX;
  const T = (s, o) => { let r = (window.VXI18N && window.VXI18N.tr) ? window.VXI18N.tr(s) : s; if (o) Object.keys(o).forEach((k) => { r = r.split('{' + k + '}').join(o[k]); }); return r; };

  const ACT = 'https://content.vexrobotics.com/assets/education/stem-labs/docs/iq/Activities/';
  const act = (file, en, zh, min, extra) => Object.assign({ t: 'act', en, zh, min: min || 20, url: ACT + encodeURIComponent('IQ Activity - ' + file) + '.pdf' }, extra || {});
  const pyact = (file, en, zh, min) => ({ t: 'act', en, zh, min: min || 25, url: ACT + encodeURIComponent('IQ Python Activity - ' + file) + '.pdf' });
  const lab = (en, zh, min, url, extra) => Object.assign({ t: 'lab', en, zh, min, url }, extra || {});
  const tool = (en, zh, min, url, extra) => Object.assign({ t: 'tool', en, zh, min, url }, extra || {});
  const site = (en, zh, min, href) => ({ t: 'site', en, zh, min, href });
  const LAB = 'https://education.vex.com/stemlabs/iq/';
  const C101 = LAB + 'competition-101-vex-iq-level-up/';

  const STAGES = [
    { id: 's0', ic: '🧰', name: '準備工具', goal: '裝好 VEXcode、認識套件裡每一種零件的名字。', can: '我知道零件叫什麼，也能打開 VEXcode IQ。',
      items: [
        tool('VEXcode IQ（免費）', '下載或開啟 VEXcode IQ，這是官方寫程式的軟體，用積木或 Python 都可以。', 15, 'https://coding.vex.com'),
        tool('VEX IQ（第 2 代）程式說明書', '之後忘了某個積木或 Python 指令，來這裡查。', 10, 'https://api.vex.com/iq2/home'),
        site('本站「網站教學」', '先看一遍這個網站怎麼用。', 10, '#/guide'),
        act('Can You Name That Part ', 'Can You Name That Part?', '玩遊戲認識套件裡的零件名稱。', 15),
        act('Scavenger Hunt', 'Scavenger Hunt', '在零件裡「尋寶」，練習找零件。', 15),
        act('Advanced Scavenger Hunt', 'Advanced Scavenger Hunt', '用官方互動零件海報，學零件怎麼搭配。', 20),
        site('本站「零件與套件百科」', '本站有每種零件的 3D 模型可以轉著看。', 15, '#/build/parts'),
      ] },
    { id: 's1', ic: '🧱', name: '組裝入門', goal: '會用梁和銷搭出穩固的結構，並組出第一台機器人。', can: '我能組出不會歪的結構，也組好了 BaseBot。',
      items: [
        site('本站「組裝學院」第 1～3 關', '方框、三角補強、長方形底盤，一步一圖，還有 3D。', 40, '#/build/course'),
        act('Get in Shape', 'Get in Shape', '用連接件拼出不同形狀，感受結構。', 15),
        act('Tallest Tower Challenge', 'Tallest Tower Challenge', '蓋出最高又不倒的塔。', 25),
        act('Build It Make It Engineer It', 'Build It, Make It, Engineer It', '蓋一間房子，測試能不能撐過「大風」。', 25),
        act('Hang Out', 'Hang Out', '做一個能掛在桌邊的裝置，練習懸臂結構。', 20),
        site('官方組裝題庫：Speed Build 2.0', '先組一台最快的標準底盤。', 20, '#/build/official'),
        site('官方組裝題庫：BaseBot', '標準 2 馬達底盤，之後很多活動都用它。', 40, '#/build/official'),
      ] },
    { id: 's2', ic: '🚗', name: '開車與程式入門', goal: '寫出第一個讓機器人前進、後退、轉彎的程式。', can: '我能讓機器人走指定的距離、轉指定的角度。',
      items: [
        site('本站「模擬器」', '沒有機器人時，先在模擬器練習積木。', 20, '#/sim'),
        act('Drive Forward and Reverse', 'Drive Forward and Reverse', '寫程式讓機器人自己前進、後退。', 20),
        act('Turn Around', 'Turn Around', '學會讓機器人轉身。', 20),
        act('To the Left To the Right', 'To the Left, To the Right', '練習左轉、右轉。', 20),
        act('Stop and Go', 'Stop and Go', '練習讓機器人停和走。', 20),
        act('Wheel Turns', 'Wheel Turns', '輪子轉幾圈，機器人走多遠？', 20),
        act('Square Dance', 'Square Dance', '寫程式走出一個正方形。', 25),
        act('Marker Maze', 'Marker Maze', '轉對角度，繞過路標不撞倒。', 25),
        act('Cube Pusher', 'Cube Pusher', '寫程式把方塊推出框外。', 25),
        site('本站「挑戰題庫」前幾關', '用我們的挑戰題再練一次。', 30, '#/challenge'),
      ] },
    { id: 's3', ic: '🎮', name: '遙控駕駛', goal: '熟練用遙控器開機器人，這是比賽的基本功。', can: '我能穩穩地用遙控器把東西搬到指定位置。',
      items: [
        act('BaseBot Driver', 'BaseBot Driver', '蓋一座城市，再用遙控器在裡面開。', 30),
        act('Driver Configurations', 'Driver Configurations', '試四種不同的遙控設定，找出自己最順手的。', 25),
        act('Block Party', 'Block Party', '看你多快能用遙控器把三個方塊搬到新地方。', 20),
        act('Navigate the Maze with Driver Control', 'Navigate the Maze with Driver Control', '用遙控器開過方塊迷宮。', 25),
        act('Defend the Castle', 'Defend the Castle', '用 Clawbot 築牆守城堡。', 25),
        site('本站「控制實驗室」', '搖桿、走直線、PID，互動調參看變化。', 30, '#/control'),
      ] },
    { id: 's4', ic: '📡', name: '感測器', goal: '讓機器人會「看」和「感覺」，自己決定怎麼動。', can: '我能用距離、顏色、碰撞、觸控感測器讓機器人自動反應。',
      items: [
        site('官方組裝題庫：BaseBot with Sensors', '在 BaseBot 上裝好四種感測器。', 30, '#/build/official'),
        act('123 Green Light', '1..2..3.. Green Light', '用觸控 LED 做出紅綠燈程式。', 20),
        pyact('Code a Code', 'Code a Code', '用觸控 LED 傳送祕密訊息（Python 版）。', 20),
        act('Secret Code', 'Secret Code', '用觸控 LED 做密碼。', 20),
        act('At a Distance', 'At a Distance', '用距離感測器閃開方塊。', 25),
        act('Magic Movement', 'Magic Movement', '用距離感測器「魔法」般移動機器人。', 25),
        act('Color Sensing ', 'Color Sensing', '用光學感測器，一個方塊接一個方塊走。', 25),
        act('Follow the Light', 'Follow the Light', '用手電筒帶著機器人走。', 25),
        act('Navigate the Maze', 'Navigate the Maze', '用碰撞開關解開方塊迷宮。', 30),
        act('Navigate the Maze Autonomous', 'Navigate the Maze - Autonomous', '寫程式讓機器人自己走出迷宮。', 35),
        act('Cube Crasher Challenge', 'Cube Crasher Challenge', '寫程式讓 BaseBot 撞倒方塊。', 30),
        act('Golf Course Mower', 'Golf Course Mower', '走遍整個「高爾夫球場」，又避開沙坑。', 35),
        lab('Testbed：VEX IQ 感測器', '自己做一個測試台，研究每種感測器的原理（官方 STEM Lab）。', 60, LAB + 'stemlabs-iq/testbed-vex-iq-sensors/the-completed-look-of-the-build'),
      ] },
    { id: 's5', ic: '🧠', name: '程式邏輯與 Python', goal: '學會判斷、迴圈、自訂積木，並開始接觸 Python。', can: '我會用「如果」做決定，也能把重複的程式包成自己的積木。',
      items: [
        act('Decision Maker', 'Decision Maker', '用運算積木讓機器人做決定。', 25),
        act('Basketball Drills', 'Basketball Drills', '用「我的積木」傳參數、整理程式。', 30),
        pyact('Green Light Red Light', 'Green Light Red Light（Python）', '用 Python 做紅綠燈遊戲。', 30),
        pyact('Its All Relative', 'It’s All Relative（Python）', '用乘法把一個模型縮小，練習 Python 計算。', 30),
        site('本站「Python 填空」', '把積木翻成 Python，一格一格填。', 30, '#/workshop/python'),
        tool('VEX Python 說明書', '查每一個 Python 指令的寫法與範例。', 15, 'https://api.vex.com/iq2/home/python/index.html'),
        site('本站「挑戰題庫」進階關', '更難的程式題。', 40, '#/challenge'),
      ] },
    { id: 's6', ic: '⚙️', name: '機構與工程', goal: '懂齒輪、輪胎、槓桿，會自己設計機構。', can: '我能說出為什麼這樣設計，也會用實驗比較兩個設計。',
      items: [
        site('本站「組裝學院」第 4～8 關', '馬達與輪子、大腦電池、齒輪手臂、夾爪、整合。', 120, '#/build/course'),
        lab('M.A.D. Box（齒輪比）', '看清楚齒輪比怎麼影響力量和速度（官方 STEM Lab）。', 50, LAB + 'stemlabs-iq/mad-box/the-completed-look-of-the-build'),
        lab('Grabber（剪刀式連桿）', '用剪刀連桿改變運動方向（官方 STEM Lab）。', 50, LAB + 'stemlabs-iq/grabber/the-completed-look-of-the-build'),
        act('How Big Are Your Teeth ', 'How Big Are Your Teeth?', '算算看齒輪和鏈輪的齒距。', 25),
        act('Get a Grip', 'Get a Grip', '測試不同輪胎的抓地力。', 25),
        act('Rubber Band Car', 'Rubber Band Car', '做一台橡皮筋動力車。', 30),
        act('Ramp Racers', 'Ramp Racers', '斜坡賽車，研究重力與摩擦。', 30),
        act('Pendulum Time', 'Pendulum Time', '擺錘實驗，研究擺動與時間。', 25),
        act('Wheel and Axle Lunar Rover', 'Wheel and Axle Lunar Rover', '用輪軸做月球車。', 30),
        act('The Claw', 'The Claw', '做一個夾爪機構。', 30),
        act('Forward Lift Reverse', 'Forward, Lift, Reverse', '比較往前、舉起、倒退哪個方向搬東西比較快。', 30),
        act('Build a Wagon', 'Build a Wagon', '幫 BaseBot 加上車斗，載方塊爬斜坡。', 35),
        site('官方組裝題庫：Simple Clawbot ／ Clawbot', '加上夾爪與手臂。', 100, '#/build/official'),
        site('官方組裝題庫：被動機構', 'Fork、Spatula、Plow 等，不用馬達的搬運裝置。', 60, '#/build/official'),
      ] },
    { id: 's7', ic: '🎯', name: '完整小專案', goal: '把組裝、程式、策略合在一起，完成官方的迷你比賽。', can: '我能從零開始做出一台能完成任務的機器人，並說出怎麼改進。',
      items: [
        lab('Treasure Hunt', '用光學感測器找出並收集紅色方塊（官方 STEM Lab）。', 120, LAB + 'treasure-hunt'),
        lab('Up and Over', '設計 Clawbot，把方塊搬過場地（官方 STEM Lab）。', 120, LAB + 'up-and-over'),
        lab('Cube Collector', '分辨遙控與自動，寫程式分類並堆疊方塊（官方 STEM Lab）。', 120, LAB + 'cube-collector'),
        lab('Castle Crasher', '用光學與距離感測器撞倒「城堡」（官方 STEM Lab）。', 120, LAB + 'castle-crasher'),
        lab('Tug of War', '研究機械利益與重心，設計最會拉的機器人（官方 STEM Lab）。', 120, LAB + 'tug-of-war'),
        lab('Team Freeze Tag', '遙控、選輪子、加感測器，參加團隊遊戲（官方 STEM Lab）。', 120, LAB + 'team-freeze-tag'),
        lab('Robot Soccer', '做出能抓、傳、射門的機構（官方 STEM Lab）。', 120, LAB + 'robot-soccer'),
        lab('Space Adventure（活動系列）', '用月球基地、越野車、滑輪等五個工程小題探索月球任務。', 120, 'https://content.vexrobotics.com/assets/education/stem-labs/docs/iq/iq_stem_labs/Activity%20Series/Space%20Adventure/IQ%20Activity%20Series%20-%20Space%20Adventure.pdf'),
      ] },
    { id: 's8', ic: '🏆', name: '比賽入門', goal: '照官方的七堂課，一步一步準備第一場比賽。', can: '我知道比賽規則，也有自己的策略，能完整跑完一場比賽。',
      items: [
        lab('Competition 101 第 1 堂：組隊', '認識當季遊戲、訂團隊規則與目標。', 60, C101 + 'getting-started-with-your-team/session-1-getting-started-with-your-team'),
        lab('Competition 101 第 2 堂：組第一台機器人', '一步一步組出當季 Hero Bot「Flop」。', 150, C101 + 'building-your-first-robot/vex-iq-session-2'),
        lab('Competition 101 第 3 堂：開機器人', '在場地上試不同的遙控配置。', 60, C101 + 'driving-your-robot/session-3-driving-your-robot'),
        lab('Competition 101 第 4 堂：做出第一個策略', '練習得分，收集數據，擬定策略。', 60, C101 + 'creating-your-first-strategy/vex-iq-session-4'),
        lab('Competition 101 第 5 堂：改進機器人', '用小改動一次一次改進設計。', 90, C101 + 'improving-your-robot/vex-iq-session-5'),
        lab('Competition 101 第 6、7 堂：準備與回顧比賽', '賽前演練，賽後反思（回課程首頁找 Session 6、7）。', 90, LAB + 'competition-101-vex-iq-level-up'),
        tool('當季比賽手冊（Game Manual）', '官方規則，連結永遠指向最新版（目前是 v2.1）。比賽前務必讀。', 60, 'https://link.vex.com/docs/26-27/viqrc/game-manual'),
        tool('官方規則問答（Q&A）', '規則有疑問時，官方問答的回覆和手冊一樣有效。', 10, 'https://events.vex.com/VIQRC/2026-2027/QA'),
        site('官方組裝題庫：Flop 與場地組裝', '機器人與場地的官方 3D 組裝說明。', 120, '#/build/official'),
        site('本站「比賽專區」', 'Robot Skills、英文術語、面談演練。', 40, '#/compete'),
      ] },
    { id: 's9', ic: '📓', name: '工程筆記與面談', goal: '學會把想法、測試、改進寫成工程筆記，並能對評審說明。', can: '我的筆記有問題、點子、測試和改進，也能用英文說明我的機器人。',
      items: [
        tool('數位工程筆記範本（官方，免費）', 'Google 簡報或 PowerPoint 範本，還有可貼上的零件圖。', 20, 'https://kb.vex.com/hc/en-us/articles/49020662150676'),
        tool('工程筆記入門（VEX Library）', '官方教你筆記要寫哪些東西。', 25, 'https://kb.vex.com/hc/en-us/articles/49010276056596'),
        tool('工程筆記當成學習工具', '給教練與家長看，了解怎麼引導孩子寫。', 15, 'https://kb.vex.com/hc/en-us/articles/24353588304916-Engineering-Notebooks-as-a-Learning-Tool'),
        tool('評審面談評分表（官方）', '看看評審會問什麼、怎麼評分，先自己演練。', 20, 'https://kb.roboticseducation.org/hc/en-us/articles/4971345633815-Judging-Resource-Team-Interview-Rubric'),
        site('本站「工程筆記」', '本站教你寫，也能存照片。', 40, '#/notebook'),
        site('本站「面談模擬」', '用英文練習回答評審的問題。', 30, '#/compete'),
      ] },
  ];
  STAGES.forEach((s) => s.items.forEach((it, i) => { it.key = s.id + '-' + i; }));

  const store = () => { const st = VX.st; st.course = st.course || { pos: {}, done: {}, chk: {} }; st.course.road = st.course.road || {}; return st.course.road; };
  const ICON = { act: '📄', lab: '🔬', tool: '🛠️', site: '🏠' };
  const TYPE = { act: '官方單頁練習', lab: '官方 STEM Lab', tool: '官方資源', site: '本站功能' };
  const open = (id) => { try { return sessionStorage.getItem('vx_rm_' + id) === '1'; } catch (e) { return false; } };
  const hasOpen = (id) => { try { return sessionStorage.getItem('vx_rm_' + id) !== null; } catch (e) { return false; } };
  const setOpen = (id, v) => { try { sessionStorage.setItem('vx_rm_' + id, v ? '1' : '0'); } catch (e) { /* ignore */ } };

  function view() {
    const R = store(), all = STAGES.flatMap((s) => s.items), doneN = all.filter((i) => R[i.key]).length;
    const nextStage = STAGES.find((s) => s.items.some((i) => !R[i.key])), nextItem = nextStage && nextStage.items.find((i) => !R[i.key]);
    const root = h('div');
    const redraw = () => { const y = window.scrollY; view(); window.scrollTo(0, y); };
    const itemEl = (it) => {
      const cb = h('input', { type: 'checkbox', 'aria-label': T('完成') }); cb.checked = !!R[it.key];
      cb.addEventListener('change', () => { R[it.key] = cb.checked; VX.saveState(); const s = STAGES.find((x) => it.key.startsWith(x.id + '-')); if (cb.checked && s.items.every((i) => R[i.key])) { if (VX.act) VX.act('challenge'); toast('🎉 ' + T('完成階段：{n}', { n: T(s.name) })); if (window.VXFX) setTimeout(() => window.VXFX.confetti(), 100); } setOpen(s.id, true); redraw(); });
      const isExt = !!it.url;
      return h('div', { class: 'rm-item' + (R[it.key] ? ' done' : '') },
        h('label', { class: 'rm-ck' }, cb),
        h('div', { class: 'rm-main' },
          h('div', { class: 'rm-title' }, h('span', { 'aria-hidden': 'true' }, ICON[it.t] + ' '), it.en),
          h('div', { class: 'rm-zh' }, T(it.zh)),
          h('div', { class: 'rm-meta' }, h('span', { class: 'bc-tag' }, T(TYPE[it.t])), T('約 {m} 分鐘', { m: it.min }))),
        isExt ? h('a', { class: 'btn sm', href: it.url, target: '_blank', rel: 'noopener noreferrer' }, T('開啟') + ' ↗') : h('a', { class: 'btn sm primary', href: it.href }, T('去看看') + ' ›'));
    };
    const stageEl = (s, i) => {
      const n = s.items.filter((x) => R[x.key]).length, full = n === s.items.length, isNext = nextStage === s;
      const det = h('details', { class: 'rm-stage' + (full ? ' done' : '') + (isNext ? ' next' : '') });
      if (open(s.id) || (isNext && !hasOpen(s.id))) det.setAttribute('open', '');
      det.addEventListener('toggle', () => setOpen(s.id, det.open));
      det.append(h('summary', null,
        h('span', { class: 'rm-no' }, full ? '✓' : String(i)),
        h('span', { class: 'rm-sum' }, h('b', null, s.ic + ' ' + T(s.name)), h('small', null, T(s.goal))),
        h('span', { class: 'rm-cnt' }, n + ' / ' + s.items.length)),
        h('div', { class: 'rm-body' }, h('div', { class: 'callout' }, h('b', null, T('學完你會：')), ' ' + T(s.can)), ...s.items.map(itemEl)));
      return det;
    };
    root.append(
      h('div', { class: 'panel' }, h('h2', null, '🗺️ ' + T('官方自學地圖')),
        h('p', { class: 'sub' }, T('把 VEX 官方的免費資源排成 10 個階段，從認識零件一路學到比賽和工程筆記。照順序一階段一階段做，每做完一項就勾起來。圖片和教材都在官方網站，點「開啟」就會去。')),
        h('div', { class: 'bc-prog' }, h('div', { style: 'width:' + Math.round(doneN / all.length * 100) + '%' })),
        h('div', { class: 'sub' }, T('已完成 {a} / {b} 項', { a: doneN, b: all.length })),
        nextItem ? h('div', { class: 'rm-next' }, h('b', null, T('接下來做：')), ' ', nextItem.en, h('span', { class: 'sub' }, ' — ' + T(nextStage.name)), nextItem.url ? h('a', { class: 'btn primary sm', href: nextItem.url, target: '_blank', rel: 'noopener noreferrer' }, T('開啟') + ' ↗') : h('a', { class: 'btn primary sm', href: nextItem.href }, T('去看看') + ' ›')) : h('b', null, '🎉 ' + T('全部完成！你已經走完官方自學地圖。'))),
      h('div', { class: 'callout' }, h('b', null, T('每一項怎麼學：')), ' ' + T('① 先讀一遍 → ② 動手做 → ③ 把結果記進工程筆記 → ④ 挑戰官方的「Level Up」進階題。做不出來沒關係，回頭看看前一階段。')),
      ...STAGES.map((s, i) => stageEl(s, i + 1)),
      h('div', { class: 'callout warn' }, h('b', null, T('提醒：')), ' ' + T('這些是官方網站的內容，英文為主，網站可能改版。如果連結打不開，請告訴家長或教練。只收錄 VEX IQ 第 2 代（Brain 第 2 代）可以用的內容。')));
    VX.paint(root, T('官方自學地圖'), '🗺️');
  }
  VX.routes.roadmap = () => view();
  VX.roadmap = { STAGES };
})();
