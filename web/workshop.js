/* 學員實戰工坊（workshop.js）：
   1. #/workshop/robot        — 🤖 我的戰車檔案（12 個 Smart Port 接線圖、改版紀錄、60秒分數折線圖）
   2. #/workshop/troubleshoot — 🩺 機器人故障急救箱（互動式一問一答排錯樹）
   3. #/workshop/python       — 🐍 Blocks → Python 填空小關卡（8 關循序漸進）
   4. #/workshop/wrongs       — 🐛 錯題道場（集中消滅曾經答錯的題目） */
(function () {
  'use strict';
  const VX = window.VX;
  if (!VX) return;
  const { h, api, shell, toast, blocksEl, QS, SK } = VX;

  /* ========== 1. 🤖 我的戰車檔案與 12 埠接線圖 ========== */
  const PORT_TYPES = [
    ['', '— 未接 —'],
    ['motor', '⚙️ Smart Motor（馬達）'],
    ['distance', '📏 Distance（距離感測器）'],
    ['color', '🎨 Color / Optical（顏色／光學）'],
    ['gyro', '🧭 Gyro（陀螺儀）'],
    ['bumper', '🔘 Bumper（碰撞開關）'],
    ['touchled', '💡 Touch LED（觸控燈）'],
    ['vision', '👁️ AI Vision（視覺感測器）'],
  ];

  function scoreChartSvg(logs) {
    if (!logs || !logs.length) return null;
    const pts = logs.slice(-10);
    const maxS = Math.max(20, ...pts.map((x) => Number(x.score) || 0));
    const W = 340, H = 130, pad = 26;
    const xs = (i) => pts.length === 1 ? W / 2 : pad + (i / (pts.length - 1)) * (W - pad * 2);
    const ys = (v) => H - pad - ((Number(v) || 0) / maxS) * (H - pad * 2);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + Math.round(xs(i)) + ' ' + Math.round(ys(p.score))).join(' ');
    const dots = pts.map((p, i) => '<circle cx="' + Math.round(xs(i)) + '" cy="' + Math.round(ys(p.score)) + '" r="4.5" fill="#0ea5e9"/>'
      + '<text x="' + Math.round(xs(i)) + '" y="' + (Math.round(ys(p.score)) - 9) + '" font-size="10" text-anchor="middle" fill="currentColor">' + p.score + '</text>').join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="60秒分數進步曲線" style="width:100%;max-width:420px;height:auto">'
      + '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="var(--bg)" stroke="var(--line)"/>'
      + '<path d="' + d + '" fill="none" stroke="#0ea5e9" stroke-width="3" stroke-linejoin="round"/>' + dots + '</svg>';
  }

  function viewRobot() {
    const st = VX.st;
    if (!st.robot) st.robot = { name: '', team: '', ports: {}, logs: [] };
    const rb = st.robot;
    rb.ports = rb.ports || {};
    rb.logs = rb.logs || [];

    const nameIn = h('input', { type: 'text', value: rb.name || '', placeholder: '幫你的機器人取個帥氣名字（例如：閃電號）' });
    const teamIn = h('input', { type: 'text', value: rb.team || '', placeholder: '隊號或版本（例如：v2.1 底盤升級）' });
    const saveBasic = () => {
      rb.name = nameIn.value.trim().slice(0, 40);
      rb.team = teamIn.value.trim().slice(0, 40);
      VX.saveState();
      toast('已儲存戰車資料 ✔');
    };

    // 12 個 Smart Port 視覺接線格
    const portGrid = h('div', { class: 'ws-ports' }, Array.from({ length: 12 }, (_, idx) => {
      const pNo = String(idx + 1);
      const cur = rb.ports[pNo] || { t: '', n: '', rev: false };
      const sel = h('select', { 'aria-label': '第 ' + pNo + ' 號埠裝置', onchange: () => {
        rb.ports[pNo] = { t: sel.value, n: nm.value.trim().slice(0, 20), rev: rev.checked };
        if (!sel.value) delete rb.ports[pNo];
        VX.saveState();
      } }, PORT_TYPES.map(([k, lb]) => h('option', k === cur.t ? { value: k, selected: '' } : { value: k }, lb)));
      const nm = h('input', { type: 'text', value: cur.n || '', placeholder: '名稱（如 leftMotor）', 'aria-label': '第 ' + pNo + ' 號埠名稱', onchange: () => {
        if (!sel.value) return;
        rb.ports[pNo] = { t: sel.value, n: nm.value.trim().slice(0, 20), rev: rev.checked };
        VX.saveState();
      } });
      const rev = h('input', { type: 'checkbox', checked: !!cur.rev, onchange: () => {
        if (!sel.value) return;
        rb.ports[pNo] = { t: sel.value, n: nm.value.trim().slice(0, 20), rev: rev.checked };
        VX.saveState();
      } });
      return h('div', { class: 'ws-port' + (cur.t ? ' used' : '') },
        h('div', { class: 'ws-pno' }, 'Port ' + pNo),
        sel, nm,
        h('label', { class: 'ws-rev' }, rev, ' Reverse 反轉'));
    }));

    // 改版與 60 秒最高分紀錄
    const verIn = h('input', { type: 'text', placeholder: '改了什麼？（例如：換 12:36 減速手臂）' });
    const scIn = h('input', { type: 'number', min: 0, max: 300, placeholder: '60 秒分數' });
    const addLog = () => {
      const note = verIn.value.trim().slice(0, 60);
      const score = parseInt(scIn.value, 10);
      if (!note && isNaN(score)) return toast('請填寫改版說明或分數');
      rb.logs.push({ d: VX.todayStr(), note: note || '練習紀錄', score: isNaN(score) ? 0 : Math.max(0, Math.min(300, score)) });
      if (rb.logs.length > 20) rb.logs = rb.logs.slice(-20);
      VX.saveState();
      toast('已新增戰車成長紀錄 ✔');
      viewRobot();
    };

    const exportToNote = async () => {
      const lines = Object.keys(rb.ports).sort((a, b) => +a - +b).map((k) => {
        const p = rb.ports[k];
        const lb = (PORT_TYPES.find((x) => x[0] === p.t) || ['', p.t])[1];
        return 'Port ' + k + '：' + lb + (p.n ? '（' + p.n + '）' : '') + (p.rev ? ' [Reverse]' : '');
      });
      const body = (lines.length ? lines.join('\n') : '尚未填寫接線') + (rb.logs.length ? '\n\n最近改版：\n' + rb.logs.slice(-5).map((x) => x.d + '｜' + x.note + '｜' + x.score + ' 分').join('\n') : '');
      try {
        await api('/api/notes', { kind: 'design', title: (rb.name || '我的戰車') + ' 接線與改版檔案', data: { f: { goal: '記錄目前機器人 12 埠接線與改版歷程', plan: body, result: '已核對 VEXcode Devices 設定一致' }, c: [] } });
        if (VX.act) VX.act('note');
        VX.saveState();
        toast('已存成一頁工程筆記 ✔');
      } catch (e) { toast(e.message); }
    };

    const motorCnt = Object.values(rb.ports).filter((p) => p && p.t === 'motor').length;
    const chartHtml = scoreChartSvg(rb.logs);

    VX.app.replaceChildren(shell(h('div', null,
      h('div', { class: 'panel' },
        h('h2', { style: 'margin-top:0' }, '🤖 我的戰車基本資料'),
        h('div', { class: 'grid2' },
          h('label', null, h('b', null, '戰車名字'), nameIn),
          h('label', null, h('b', null, '隊號／目前版本'), teamIn)),
        h('div', { class: 'row gap' },
          h('button', { type: 'button', class: 'btn primary', onclick: saveBasic }, '💾 儲存基本資料'),
          h('button', { type: 'button', class: 'btn', onclick: exportToNote }, '📓 一鍵匯出成工程筆記'))),
      h('div', { class: 'panel' },
        h('div', { class: 'row', style: 'justify-content:space-between;gap:8px' },
          h('h3', { style: 'margin:0' }, '🔌 Brain 12 個 Smart Port 接線圖'),
          h('span', { class: 'tag' + (motorCnt > 6 ? ' bad' : ' ok') }, '馬達數：' + motorCnt + ' / 6 顆')),
        h('p', { class: 'sub' }, '把實體接線記在這裡，寫 VEXcode Devices 時直接對照，不怕接錯埠！（變更會自動存檔）'),
        motorCnt > 6 ? h('div', { class: 'callout warn' }, '⚠️ 比賽規則（R9）全車最多只能裝 6 顆 Smart Motor，目前超過上限了！') : null,
        portGrid),
      h('div', { class: 'panel' },
        h('h3', { style: 'margin-top:0' }, '📈 戰車改版與 60 秒最高分曲線'),
        h('div', { class: 'grid2' }, verIn, scIn),
        h('div', { class: 'row gap' }, h('button', { type: 'button', class: 'btn primary sm', onclick: addLog }, '➕ 新增一筆改版紀錄')),
        chartHtml ? h('div', { style: 'margin:12px 0', html: chartHtml }) : null,
        rb.logs.length ? h('div', { style: 'margin-top:10px' }, rb.logs.slice().reverse().map((x, ri) => h('div', { class: 'chg' },
          h('span', null, x.d + ' · ' + x.note),
          h('span', null, h('b', null, x.score + ' 分'), ' ', h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { rb.logs.splice(rb.logs.length - 1 - ri, 1); VX.saveState(); viewRobot(); } }, '✕'))))) : h('p', { class: 'sub' }, '還沒有改版紀錄，跑完 60 秒練習就記一筆吧！'))
    ), { title: '我的戰車檔案', icon: '🤖' }));
  }

  /* ========== 2. 🩺 機器人故障急救箱（互動排錯樹） ========== */
  const TREES = [
    {
      id: 'nomove', icon: '🛑', title: '馬達完全不會動',
      nodes: {
        start: { q: 'Brain 的螢幕有亮嗎？', yes: 'port', no: 'bat' },
        bat: { fix: '🔋 先檢查電池', body: '確認電池有插緊到卡榫「喀」一聲，且電量指示燈有亮（建議 2 格以上再測試）。' },
        port: { q: '程式裡 Devices 設的埠號，跟實際插在 Brain 上的號碼一模一樣嗎？', yes: 'hat', no: 'fixport' },
        fixport: { fix: '🔌 埠號對不起來！', body: '這是最常見的原因！請看實體線插在哪一號 Smart Port，把 VEXcode 的 Devices 改成同一個號碼再重新下載。' },
        hat: { q: '所有積木都有接在「when started（何時開始）」下面嗎？', yes: 'dl', no: 'fixhat' },
        fixhat: { fix: '🧩 積木沒接到起點', body: '單獨放在旁邊的積木不會執行！請把它往上拖，緊緊扣在「when started」下面。' },
        dl: { fix: '⬇️ 檢查是否重新下載、線有沒有壓壞', body: '改完程式一定要再按一次 Download，並在 Brain 螢幕選對槽位執行。如果還是不動，換一條 Smart Cable 測試。' },
      },
    },
    {
      id: 'spin', icon: '🔄', title: '按前進卻原地打轉',
      nodes: {
        start: { q: '左右兩顆馬達是不是「面對面相反方向」裝在車身上？', yes: 'rev', no: 'gear' },
        rev: { q: '在 VEXcode Devices 裡，你把「兩顆都沒設 Reverse」或「兩顆都設了 Reverse」嗎？', yes: 'fixrev', no: 'cable' },
        fixrev: { fix: '🔁 只要把「其中一顆」設成 Reverse', body: '左右對稱安裝時，必須剛好有一顆反轉、一顆不反轉，按前進才會兩輪一起往前！' },
        cable: { fix: '⚙️ 檢查是否有一邊輪子卡死', body: '用手輕轉左右輪看看阻力是不是一樣：如果一邊被軸環壓太緊，也會讓車子繞著卡住那邊轉圈。' },
        gear: { fix: '⚙️ 檢查左右齒輪數與咬合', body: '兩邊齒輪級數不同（例如一邊 2 顆齒輪、一邊 3 顆齒輪）會造成轉向相反，請確認左右機構完全對稱。' },
      },
    },
    {
      id: 'drift', icon: '〰️', title: '直走總是慢慢偏掉',
      nodes: {
        start: { q: '用手輕轉左右兩邊輪子，有一邊明顯比較緊或卡卡的嗎？', yes: 'fric', no: 'gyro' },
        fric: { fix: '🔧 先解決機械摩擦力', body: '檢查輪軸有沒有歪掉、軸環是不是頂太緊磨到梁。把卡住那邊放鬆一點點，直走就會馬上改善！' },
        gyro: { q: '你有使用 Gyro（陀螺儀）並在開機時靜止校準嗎？', yes: 'kp', no: 'addgyro' },
        addgyro: { fix: '🧭 加上 Gyro 方向鎖定', body: '左右馬達天生會有微小速度差。開機時讓車子靜止 2 秒校準 Gyro，再用 P 控制修正朝向（可到控制實驗室練習）。' },
        kp: { fix: '🎛️ 調整速度與 Kp', body: '速度設 100% 容易起步打滑，建議降到 50%～70% 測試；若左右搖晃代表 Kp 太大，調小一半再測。' },
      },
    },
    {
      id: 'arm', icon: '💪', title: '手臂舉不動或舉起來慢慢掉下去',
      nodes: {
        start: { q: '手臂是「完全舉不起來」，還是「舉起來後鬆手就慢慢掉下來」？', yesLabel: '舉起來慢慢掉下來', noLabel: '完全舉不起來', yes: 'hold', no: 'gear' },
        hold: { fix: '🔒 把馬達停止方式設成 hold（鎖住）', body: '程式開頭加上「set [armMotor] stopping to [hold]」，馬達停住時就會主動出力撐住手臂不垂落！' },
        gear: { fix: '⚙️ 加上減速齒輪＋橡皮筋輔助', body: '馬達直接帶長手臂太吃力！改成小齒輪帶大齒輪（例如 12 齒帶 36 齒或 60 齒，力量變 3～5 倍），也可以掛橡皮筋幫忙向上拉。' },
      },
    },
    {
      id: 'sensor', icon: '📡', title: '感測器沒反應或一直判斷錯',
      nodes: {
        start: { q: '你有把 if 判斷放進「forever（永遠）」或「repeat until」迴圈裡面嗎？', yes: 'env', no: 'loop' },
        loop: { fix: '🔁 單獨的 if 只會檢查 0.001 秒！', body: '如果沒有包在迴圈裡，程式一啟動瞬間檢查完就結束了。請把 if 放進「forever」或改用「wait until <條件>」。' },
        env: { fix: '💡 檢查門檻方向與現場光線／距離', body: '確認小於（<）和大於（>）沒有寫反；顏色感測器請保持離物體 10～35 mm 並在比賽現場重新量測一次數值。' },
      },
    },
    {
      id: 'download', icon: '⬇️', title: '下載程式到 Brain 失敗',
      nodes: {
        start: { q: 'USB-C 線確定有支援「資料傳輸」（不是純充電線）嗎？', yes: 'brain', no: 'cable' },
        cable: { fix: '🔋 換一條有資料傳輸功能的 USB-C 線', body: '很多便宜的手機充電線只能充電不能傳資料！建議使用 VEX 原廠線或確認可傳照片的傳輸線。' },
        brain: { fix: '🔄 重開 Brain 並檢查 VEXcode 狀態圖示', body: '把 Brain 關機重開、拔插 USB 線，確認 VEXcode 右上角 Brain 圖示變綠色；若提示韌體過舊，依指示更新 VEXos。' },
      },
    },
  ];

  function viewTroubleshoot(tid) {
    let curTree = TREES.find((t) => t.id === tid) || null;
    let nodeId = 'start';
    const box = h('div');

    function paint() {
      if (!curTree) {
        box.replaceChildren(
          h('div', { class: 'panel' },
            h('h2', { style: 'margin-top:0' }, '🩺 機器人出狀況了？選一個最像的症狀！'),
            h('p', { class: 'sub' }, '不要慌張！照著一問一答一步步排查，你也能自己當機器人醫生。'),
            h('div', { class: 'grid2' }, TREES.map((t) => h('button', {
              type: 'button', class: 'ws-sym', onclick: () => { curTree = t; nodeId = 'start'; paint(); },
            }, h('span', { class: 'ws-sym-ic' }, t.icon), h('b', null, t.title)))))
        );
        return;
      }
      const nd = curTree.nodes[nodeId];
      if (nd.fix) {
        box.replaceChildren(h('div', { class: 'panel vx-fade-in' },
          h('div', { class: 'lbadge' }, '✅ 找到最可能的原因了！'),
          h('h2', { style: 'margin:8px 0' }, nd.fix),
          h('div', { class: 'callout', style: 'font-size:1.02rem;line-height:1.7' }, nd.body),
          h('div', { class: 'row gap', style: 'margin-top:14px' },
            h('button', { type: 'button', class: 'btn primary', onclick: () => { curTree = null; paint(); } }, '🩺 排查其他症狀'),
            h('button', { type: 'button', class: 'btn', onclick: () => { nodeId = 'start'; paint(); } }, '↩ 從頭再問一次'),
            h('a', { class: 'btn', href: '#/notebook/new/debug' }, '📓 寫進除錯筆記'))));
      } else {
        box.replaceChildren(h('div', { class: 'panel vx-fade-in' },
          h('div', { class: 'sub' }, curTree.icon + ' 症狀：' + curTree.title),
          h('h2', { style: 'margin:8px 0 16px' }, '❓ ' + nd.q),
          h('div', { class: 'row gap' },
            h('button', { type: 'button', class: 'btn primary big vx-next-pulse', onclick: () => { nodeId = nd.yes; paint(); } }, '✔ ' + (nd.yesLabel || '是的')),
            h('button', { type: 'button', class: 'btn big', onclick: () => { nodeId = nd.no; paint(); } }, '✕ ' + (nd.noLabel || '不是／沒有'))),
          h('div', { class: 'row gap', style: 'margin-top:16px' },
            h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { curTree = null; paint(); } }, '‹ 換一個症狀'))));
      }
    }
    paint();
    VX.app.replaceChildren(shell(box, { title: '機器人故障急救箱', icon: '🩺' }));
  }

  /* ========== 3. 🐍 Blocks → Python 填空小關卡 ========== */
  const PY_LEVELS = [
    { id: 'p1', t: '第 1 關：往前走 200 毫米', blocks: ['驅動 [向前] 為 (200) [毫米]'], pre: 'drivetrain.drive_for(FORWARD, ', post: ', MM)', ans: ['200'], hint: '填入要前進的距離數字（200）。' },
    { id: 'p2', t: '第 2 關：向右轉 90 度', blocks: ['旋轉 [正確的] 度 (90) 度'], pre: 'drivetrain.turn_for(', post: ', 90, DEGREES)', ans: ['RIGHT'], hint: '英文「右轉」要寫大寫 RIGHT。' },
    { id: 'p3', t: '第 3 關：設定驅動速度 60%', blocks: ['將驅動速度設定為 (60) [%]'], pre: 'drivetrain.set_drive_velocity(', post: ', PERCENT)', ans: ['60'], hint: '填入速度百分比的數字。' },
    { id: 'p4', t: '第 4 關：等待 2 秒', blocks: ['等待 2 秒'], pre: 'wait(', post: ', SECONDS)', ans: ['2', '2.0'], hint: '填入等待的秒數（2）。' },
    { id: 'p5', t: '第 5 關：重複 4 次走正方形', blocks: ['重複 (4)', '  驅動 [向前] 為 (300) [毫米]', '  旋轉 [正確的] 度 (90) 度'], pre: 'for i in range(', post: '):\n    drivetrain.drive_for(FORWARD, 300, MM)\n    drivetrain.turn_for(RIGHT, 90, DEGREES)', ans: ['4'], hint: '正方形有 4 條邊，range() 裡面填重複次數。' },
    { id: 'p6', t: '第 6 關：如果距離小於 150 就停止', blocks: ['如果 <距離 < 150 毫米> 則', '  停止駕駛'], pre: 'if distance_1.object_distance(MM) < ', post: ':\n    drivetrain.stop()', ans: ['150'], hint: '填入停止門檻距離 150。' },
    { id: 'p7', t: '第 7 關：建立變數 d 並每次加 50', blocks: ['將 [d] 設定為 (100)', '將 [d] 改為 (50)'], pre: 'd = 100\nd = d + ', post: '', ans: ['50'], hint: '「改為 50」在 Python 就是加上 50。' },
    { id: 'p8', t: '第 8 關：把手臂馬達設成 hold 鎖住', blocks: ['將 [armMotor] 停止方式設為 [hold]'], pre: 'arm_motor.set_stopping(', post: ')', ans: ['HOLD'], hint: '鎖住模式在 VEXcode Python 要寫大寫 HOLD。' },
  ];

  function viewPython() {
    const st = VX.st;
    st.pyDone = st.pyDone || {};
    let idx = Math.max(0, PY_LEVELS.findIndex((x) => !st.pyDone[x.id]));
    const wrap = h('div');

    function paint() {
      const lv = PY_LEVELS[idx];
      const doneN = PY_LEVELS.filter((x) => st.pyDone[x.id]).length;
      const inp = h('input', { type: 'text', class: 'ws-py-in', placeholder: '填這裡', 'aria-label': 'Python 填空答案', autocomplete: 'off', autocapitalize: 'characters' });
      const fb = h('div', { class: 'lfb' });
      const check = () => {
        const val = inp.value.trim().replace(/\s+/g, '');
        const ok = lv.ans.some((a) => a.toUpperCase() === val.toUpperCase());
        if (ok) {
          st.pyDone[lv.id] = 1;
          VX.saveState();
          fb.className = 'lfb show ok';
          fb.textContent = '🎉 答對了！你已經看懂積木跟 Python 的對應了！';
          if (window.VXFX) window.VXFX.confetti();
          setTimeout(() => { if (idx < PY_LEVELS.length - 1) { idx++; paint(); } else paint(); }, 1100);
        } else {
          fb.className = 'lfb show bad';
          fb.textContent = '❌ 差一點點！提示：' + lv.hint;
          inp.focus();
        }
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });

      const navBtns = PY_LEVELS.map((x, i) => h('button', {
        type: 'button',
        class: 'lcard-dot' + (i === idx ? ' on' : st.pyDone[x.id] ? ' past' : ''),
        onclick: () => { idx = i; paint(); },
      }, (st.pyDone[x.id] ? '✓ ' : '') + (i + 1)));

      wrap.replaceChildren(
        h('div', { class: 'panel' },
          h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' },
            h('h2', { style: 'margin:0' }, '🐍 Blocks → Python 填空挑戰'),
            h('span', { class: 'tag ok' }, '已完成 ' + doneN + ' / ' + PY_LEVELS.length + ' 關')),
          h('p', { class: 'sub' }, '看左邊的 VEXcode 積木，把右邊 Python 缺少的那一格填上去，無痛銜接文字程式！'),
          h('div', { class: 'lcard-dots' }, navBtns)),
        h('div', { class: 'panel vx-fade-in' },
          h('h3', { style: 'margin-top:0' }, lv.t),
          h('div', { class: 'lab-two' },
            h('div', null, h('b', null, '🧩 VEXcode 積木'), blocksEl(lv.blocks)),
            h('div', null, h('b', null, '🐍 對應 Python 程式碼'),
              h('div', { class: 'ws-py-box', 'data-notrans': '1' }, lv.pre, inp, lv.post))),
          fb,
          h('div', { class: 'row gap', style: 'margin-top:12px' },
            h('button', { type: 'button', class: 'btn primary vx-next-pulse', onclick: check }, '✔ 送出檢查'),
            h('button', { type: 'button', class: 'btn', onclick: () => { fb.className = 'lfb show soft'; fb.textContent = '💡 提示：' + lv.hint; } }, '💡 看提示')))
      );
      setTimeout(() => inp.focus(), 50);
    }
    paint();
    VX.app.replaceChildren(shell(wrap, { title: 'Python 填空關卡', icon: '🐍' }));
  }

  /* ========== 4. 🐛 錯題道場（消滅歷史錯題） ========== */
  function viewWrongs() {
    const st = VX.st;
    const pool = (st.wrongPool || []).filter((qid) => QS.some((q) => q.id === qid));
    if (st.wrongPool && pool.length !== st.wrongPool.length) { st.wrongPool = pool; VX.saveState(); }

    const startClear = () => {
      const skills = [...new Set(pool.map((qid) => { const q = QS.find((x) => x.id === qid); return q && q.s; }).filter(Boolean))];
      if (!skills.length) return;
      VX.startDrill(skills, []);
    };

    VX.app.replaceChildren(shell(h('div', null,
      h('div', { class: 'panel' },
        h('div', { class: 'row', style: 'justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap' },
          h('div', null,
            h('h2', { style: 'margin:0' }, '🐛 錯題道場'),
            h('p', { class: 'sub' }, '每次練習答錯的題目會自動收到這裡；只要重新答對一次，就會從清單消滅！')),
          pool.length ? h('button', { type: 'button', class: 'btn primary big vx-next-pulse', onclick: startClear }, '⚔️ 馬上消滅錯題（' + pool.length + ' 題）') : null),
        pool.length
          ? h('div', { style: 'margin-top:12px' }, pool.map((qid) => {
            const q = QS.find((x) => x.id === qid);
            if (!q) return null;
            return h('div', { class: 'wrongitem' },
              h('div', { class: 'row', style: 'justify-content:space-between;gap:8px' },
                h('b', null, '【' + (SK[q.s] ? SK[q.s].name : q.s) + '】' + q.q),
                h('a', { class: 'btn sm', href: '#/skill/' + q.s }, '📖 回去看教學')),
              q.code ? blocksEl(q.code) : null,
              h('div', { class: 'wa' }, '💡 解釋：' + q.why));
          }))
          : h('div', { class: 'lresult ok', style: 'margin-top:12px;text-align:center' },
            h('h3', { style: 'margin:0 0 6px' }, '🎉 太棒了！目前沒有待消滅的錯題！'),
            h('p', { style: 'margin:0 0 12px' }, '保持這個好狀態，去今日課表或練習題繼續挑戰新技能吧！'),
            h('a', { class: 'btn primary', href: '#/plan' }, '📅 回今日課表')))
    ), { title: '錯題道場', icon: '🐛' }));
  }

  VX.routes.workshop = (sub, arg) => {
    if (sub === 'troubleshoot') return viewTroubleshoot(arg);
    if (sub === 'python') return viewPython();
    if (sub === 'wrongs') return viewWrongs();
    return viewRobot();
  };
  VX.workshop = { viewRobot, viewTroubleshoot, viewPython, viewWrongs, PY_LEVELS, TREES };
})();
