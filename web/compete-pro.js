/* 比賽實戰進階工具（compete-pro.js）：
   1. #/compete/mock  — 🎤 評審面談「模擬計時快問快答」（抽 3 題＋60秒計時＋自評表）
   2. #/compete/board — 🤝 團隊合作賽（Teamwork）策略白板（在 Level Up 場地畫路線、30秒交棒提醒、下載圖片） */
(function () {
  'use strict';
  const VX = window.VX;
  if (!VX) return;
  const { h, api, shell, toast, shuffle } = VX;

  /* ========== 1. 🎤 評審面談模擬計時快問快答 ========== */
  const MOCK_CHECKS = [
    '我有講清楚「目標或問題是什麼」',
    '我有提到「實際測試數據或次數」',
    '我有說明「遇到什麼失敗、怎麼改進」',
    '我講話聲音清楚、沒有一直低頭看稿',
  ];

  function viewMock() {
    const pool = (window.INTERVIEW || []).slice();
    let qs = shuffle(pool).slice(0, 3);
    let qi = 0;
    let sec = 60;
    let timer = null;
    let checks = [false, false, false, false];
    let scores = [];
    const wrap = h('div');

    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
    window.addEventListener('hashchange', stopTimer, { once: true });

    let actx = null;
    function beep(freq) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = actx || new AC();
        if (actx.state === 'suspended') actx.resume();
        const osc = actx.createOscillator();
        const g = actx.createGain();
        osc.frequency.value = freq || 660;
        g.gain.value = 0.08;
        osc.connect(g); g.connect(actx.destination);
        osc.start(); osc.stop(actx.currentTime + 0.14);
      } catch (e) { /* ignore */ }
    }

    function paint() {
      stopTimer();
      if (qi >= qs.length) {
        const total = scores.reduce((a, b) => a + b, 0);
        const maxT = qs.length * MOCK_CHECKS.length;
        const saveNote = async () => {
          const summary = qs.map((q, i) => (i + 1) + '. ' + q.q + '（自評 ' + scores[i] + '/' + MOCK_CHECKS.length + '）').join('\n');
          try {
            await api('/api/notes', { kind: 'interview', title: '評審面談模擬 ' + total + '/' + maxT + ' 分', data: { f: { q: '3 題快問快答模擬', answer: summary, date: VX.todayStr() }, c: [] } });
            if (VX.act) VX.act('note');
            VX.saveState();
            toast('已存進工程筆記 ✔');
          } catch (e) { toast(e.message); }
        };
        wrap.replaceChildren(h('div', { class: 'panel center vx-fade-in' },
          h('div', { class: 'big' }, total >= maxT - 2 ? '🏆' : '🎤'),
          h('h2', null, '模擬面談完成！自評總分 ' + total + ' / ' + maxT),
          h('p', { class: 'sub' }, '每次練習大聲講出來，真正面對評審就不會緊張！'),
          h('div', { class: 'row gap', style: 'justify-content:center' },
            h('button', { type: 'button', class: 'btn primary', onclick: () => { qs = shuffle(pool).slice(0, 3); qi = 0; scores = []; checks = [false, false, false, false]; sec = 60; paint(); } }, '🔁 再抽 3 題練習'),
            h('button', { type: 'button', class: 'btn', onclick: saveNote }, '📓 存成工程筆記'),
            h('a', { class: 'btn', href: '#/compete' }, '‹ 回比賽專區'))));
        return;
      }

      const q = qs[qi];
      sec = 60;
      checks = [false, false, false, false];
      const clk = h('div', { class: 'ws-clock' }, '60 秒');
      const startBtn = h('button', { type: 'button', class: 'btn primary vx-next-pulse', onclick: () => {
        if (timer) { stopTimer(); startBtn.textContent = '▶ 繼續計時'; return; }
        beep(720);
        startBtn.textContent = '⏸ 暫停計時';
        timer = setInterval(() => {
          sec = Math.max(0, sec - 1);
          clk.textContent = sec + ' 秒';
          if (sec === 15) { clk.classList.add('warn'); beep(540); }
          if (sec === 0) { stopTimer(); beep(440); startBtn.textContent = '⏰ 時間到！'; }
        }, 1000);
      } }, '▶ 開始 60 秒計時並大聲回答');

      const chkEls = MOCK_CHECKS.map((lb, i) => {
        const cb = h('input', { type: 'checkbox', onchange: () => { checks[i] = cb.checked; } });
        return h('label', { class: 'ws-chk' }, cb, ' ', lb);
      });

      wrap.replaceChildren(
        h('div', { class: 'panel vx-fade-in' },
          h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' },
            h('span', { class: 'tag' }, '評審面談第 ' + (qi + 1) + ' / ' + qs.length + ' 題'),
            clk),
          h('h2', { style: 'margin:10px 0' }, '🎤 「' + q.q + '」'),
          q.tip ? h('div', { class: 'callout' }, '💡 評審想聽到的重點：' + q.tip) : null,
          h('div', { class: 'row gap', style: 'margin:12px 0' }, startBtn),
          h('h4', { style: 'margin:14px 0 6px' }, '講完後自己勾選檢核：'),
          h('div', { class: 'lab-col' }, chkEls),
          h('div', { class: 'row gap', style: 'margin-top:14px' },
            h('button', { type: 'button', class: 'btn primary', onclick: () => {
              stopTimer();
              scores.push(checks.filter(Boolean).length);
              qi++;
              paint();
            } }, qi === qs.length - 1 ? '看模擬結果 ›' : '下一題 ›'),
            h('a', { class: 'btn ghost', href: '#/compete' }, '‹ 回比賽專區')))
      );
    }
    paint();
    VX.app.replaceChildren(shell(wrap, { title: '評審面談模擬', icon: '🎤' }));
  }

  /* ========== 2. 🤝 團隊合作賽（Teamwork）策略白板 ========== */
  function viewBoard() {
    const W = 720, H = 440;
    const cv = h('canvas', { width: W, height: H, class: 'ws-board-cv' });
    const ctx = cv.getContext('2d');
    let color = '#0284c7';
    let strokes = [];
    let curStroke = null;

    function drawField() {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, W, H);
      // 場地格線（示意 6×8 格）
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 73.3) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // 場地邊框
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 5; ctx.strokeRect(3, 3, W - 6, H - 6);
      // 紅球門（左）與藍球門（右）示意
      ctx.fillStyle = 'rgba(239,68,68,.22)'; ctx.fillRect(16, 110, 86, 220);
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.strokeRect(16, 110, 86, 220);
      ctx.fillStyle = '#991b1b'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('紅球門 L1~L3', 20, 102);

      ctx.fillStyle = 'rgba(37,99,235,.22)'; ctx.fillRect(W - 102, 110, 86, 220);
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3; ctx.strokeRect(W - 102, 110, 86, 220);
      ctx.fillStyle = '#1e40af'; ctx.fillText('藍球門 L1~L3', W - 104, 102);

      // 中央 L4 黃色高塔（2 個）
      [165, 275].forEach((cy) => {
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(W / 2, cy, 22, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#713f12'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('L4', W / 2, cy + 4); ctx.textAlign = 'left';
      });
      // 裝填區標記
      ctx.fillStyle = '#475569'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText('紅裝填區', 16, H - 14);
      ctx.fillText('藍裝填區', W - 70, H - 14);
      ctx.fillText('起跑區', W / 2 - 20, H - 14);

      // 重繪所有筆畫
      strokes.forEach((st) => {
        if (!st.pts.length) return;
        ctx.strokeStyle = st.c; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        st.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      });
    }

    function getPos(e) {
      const r = cv.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return [(t.clientX - r.left) * (W / r.width), (t.clientY - r.top) * (H / r.height)];
    }
    const down = (e) => { e.preventDefault(); curStroke = { c: color, pts: [getPos(e)] }; strokes.push(curStroke); drawField(); };
    const move = (e) => { if (!curStroke) return; e.preventDefault(); curStroke.pts.push(getPos(e)); drawField(); };
    const up = () => { curStroke = null; };
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('hashchange', () => window.removeEventListener('pointerup', up), { once: true });

    const penBtns = [
      ['#0284c7', '🔵 我方路線'],
      ['#dc2626', '🔴 隊友路線'],
      ['#eab308', '🟡 黃沙包目標'],
    ].map(([c, lb]) => {
      const b = h('button', { type: 'button', class: 'btn sm' + (c === color ? ' primary' : ''), onclick: () => {
        color = c;
        penBtns.forEach((x) => x.classList.remove('primary'));
        b.classList.add('primary');
      } }, lb);
      return b;
    });

    const downloadPng = () => {
      const a = document.createElement('a');
      a.download = 'level-up-strategy-' + VX.todayStr() + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      toast('已下載策略圖 ✔');
    };

    drawField();
    VX.app.replaceChildren(shell(h('div', null,
      h('div', { class: 'panel' },
        h('h2', { style: 'margin-top:0' }, '🤝 團隊合作賽（Teamwork）策略白板'),
        h('p', { class: 'sub' }, '賽前 5 分鐘直接拿 iPad 在場地上畫路線跟隊友溝通：誰搶黃色沙包？誰負責紅藍球門？30 秒交換駕駛時誰先退讓？'),
        h('div', { class: 'row gap', style: 'margin-bottom:10px;flex-wrap:wrap' },
          ...penBtns,
          h('button', { type: 'button', class: 'btn sm', onclick: () => { strokes.pop(); drawField(); } }, '↩ 復原'),
          h('button', { type: 'button', class: 'btn sm', onclick: () => { strokes = []; drawField(); } }, '🗑 清空'),
          h('button', { type: 'button', class: 'btn sm green', onclick: downloadPng }, '📸 下載策略圖')),
        cv,
        h('div', { class: 'callout', style: 'margin-top:10px' }, '💡 溝通三問：① 我們起跑放左邊還是右邊？ ② 前 30 秒誰先拿中央黃色沙包？ ③ 最後 5 秒記得離開沙包避免碰觸不算分！'))
    ), { title: '合作策略白板', icon: '🤝' }));
  }

  VX.competePro = { viewMock, viewBoard };
})();
