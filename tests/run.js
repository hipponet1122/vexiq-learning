#!/usr/bin/env node
/* 自動測試（不需要安裝任何套件）：node tests/run.js
   涵蓋：題庫結構、當季計分題算術、挑戰參考解答、模擬引擎、程式碼轉換、.iqblocks 匯入。 */
const assert = require('assert');
const { load } = require('./harness');
const { VX, VXEN, data, content } = load();
const S = VX.sim, IQ = VX.iq;
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('  ✓', name); } catch (e) { fail++; console.log('  ✗', name, '\n     ', e.message.split('\n')[0]); } };
const group = (n) => console.log('\n' + n);
const run = (code, ch) => { const w = S.makeWorld(ch || null); const r = S.simulate(S.parseDsl(code), w); return { r, j: S.judge(r) }; };

group('題庫結構');
const { QS, SKILLS } = data;
t('題數 175、技能 29', () => { assert.strictEqual(QS.length, 175); assert.strictEqual(SKILLS.length, 29); });
t('題號不重複、技能都存在', () => {
  const ids = new Set(), sk = new Set(SKILLS.map((s) => s.id));
  for (const q of QS) { assert(!ids.has(q.id), '重複 ' + q.id); ids.add(q.id); assert(sk.has(q.s), q.id + ' 技能不存在'); }
});
t('每題有題目與解釋', () => QS.forEach((q) => assert(q.q && q.why, q.id)));
t('選擇題：答案索引有效、選項不重複、tags 長度一致', () => {
  QS.filter((q) => q.t === 'mc').forEach((q) => {
    assert(q.a >= 0 && q.a < q.opts.length, q.id + ' 答案超界');
    assert.strictEqual(new Set(q.opts).size, q.opts.length, q.id + ' 選項重複');
    if (q.tags) assert.strictEqual(q.tags.length, q.opts.length, q.id + ' tags 長度');
  });
});
t('每個技能至少 3 題', () => SKILLS.forEach((s) => assert(QS.filter((q) => q.s === s.id).length >= 3, s.id)));

group('當季計分（Level Up）');
const num = (id) => String(QS.find((q) => q.id === id).a);
t('F1-2 = 3×3+2×1 = 11', () => assert.strictEqual(num('F1-2'), '11'));
t('F1-4 = 16+12+2×6 = 40', () => assert.strictEqual(num('F1-4'), '40'));
t('F1-5 = 2×12+4×1 = 28', () => assert.strictEqual(num('F1-5'), '28'));
t('F2-1 = 60÷12 = 5；F2-5 = 60÷15 = 4', () => { assert.strictEqual(num('F2-1'), '5'); assert.strictEqual(num('F2-5'), '4'); });
t('F2-3 = (60÷20)×12 = 36', () => assert.strictEqual(num('F2-3'), '36'));
t('計分表：Floor 1、L1 3、L2 6、L3 12、L4 16', () => {
  const p = Object.fromEntries(content.SEASON.scoring.map((s) => [s.k, s.p]));
  assert.deepStrictEqual(p, { floor: 1, l1: 3, l2: 6, l3: 12, l4: 16 });
});

group('挑戰：參考解答要能通過，空程式不能通過');
content.CHALLENGES.forEach((ch) => {
  t(ch.id + ' ' + ch.title + '：參考解答通過', () => { const { j } = run(ch.code, ch); assert(j.ok, (j.msgs || []).join(' / ')); });
  t(ch.id + '：空程式不算通過', () => { const { j } = run(['何時開始'], ch); assert(!j.ok); });
});

group('模擬引擎');
t('向前 1000 mm ＝ 走 1000、約 5 秒', () => { const { j } = run(['何時開始', '驅動 [向前] 為 (1000) [毫米]']); assert.strictEqual(j.dist, 1000); assert.strictEqual(j.secs, '5.0'); });
t('等待 2 秒會讓時間增加', () => { const a = run(['何時開始', '等待 (2) 秒']).j; assert(parseFloat(a.secs) >= 2); });
t('永遠迴圈不會卡死，會在上限停下', () => { const { j } = run(['何時開始', '永遠', '  等待 (1) 秒']); assert(j.msgs.join('').includes('120')); });
t('重複 4 次：走 4 趟', () => { const { j } = run(['何時開始', '重複 (4)', '  驅動 [向前] 為 (100) [毫米]']); assert.strictEqual(j.dist, 400); });
t('同樣程式、同樣場地，結果每次一樣（決定性）', () => {
  const ch = content.CHALLENGES[1]; const a = run(ch.code, ch).j, b = run(ch.code, ch).j;
  assert.deepStrictEqual([a.secs, a.dist, a.ok], [b.secs, b.dist, b.ok]);
});

group('模擬引擎：感測器');
const record = (name, v) => ({ t: 'setvar', name, v });
const drive = (mm) => ({ t: 'drive', dir: mm < 0 ? '反向' : '向前', v: String(Math.abs(mm)) });
t('距離從車頭量到最近的牆，前進後讀值會縮短', () => {
  const w = S.makeWorld(null); // 車心 x = 100，朝東，車頭 x = 190（毫米）
  w.walls = [[800, 600, 200, 200], [400, 600, 200, 200]];
  const dist = { e: 'sensor', k: 'dist' };
  const { vars } = S.simulate([record('start', dist), drive(100), record('end', dist)], w).C;
  assert.deepStrictEqual([vars.start, vars.end], [210, 110]);
});
t('找到物體：距離正好 1500 毫米時仍為否，再靠近才為是', () => {
  const w = S.makeWorld(null);
  w.cols = 10;
  w.walls = [[1692, 600, 200, 200]]; // 起始距離 1502 毫米
  const found = { e: 'found' };
  const { vars } = S.simulate([
    record('far', found), drive(2), record('edge', found), drive(2), record('near', found),
  ], w).C;
  assert.deepStrictEqual([vars.far, vars.edge, vars.near], [0, 0, 1]);
});
t('顏色依車心所在格判斷，進入及離開色塊都會更新', () => {
  const w = S.makeWorld(null);
  w.colors = [{ x: 300, y: 700, color: 'red' }];
  const red = { e: 'color', color: 'red' };
  const { vars } = S.simulate([
    drive(99), record('before', red), drive(1), record('inside', red),
    record('other', { e: 'color', color: 'blue' }), drive(200), record('outside', red),
  ], w).C;
  assert.deepStrictEqual([vars.before, vars.inside, vars.other, vars.outside], [0, 1, 0, 0]);
});
t('車頭撞牆會按下碰撞開關，倒退離開會放開，車尾撞牆不會按下', () => {
  const w = S.makeWorld(null);
  w.walls = [[400, 600, 200, 200]];
  const bumper = { e: 'bumper' };
  const { vars, hits } = S.simulate([
    record('start', bumper), drive(300), record('front', bumper),
    drive(-20), record('clear', bumper), drive(-300), record('rear', bumper),
  ], w).C;
  assert.strictEqual(hits, 2);
  assert.deepStrictEqual([vars.start, vars.front, vars.clear, vars.rear], [0, 1, 0, 0]);
});

group('題目積木英文化');
const en = VXEN.toEn;
t('驅動／旋轉', () => { assert.strictEqual(en('驅動 [向前] 為 (200) [毫米]'), 'drive [forward] for (200) [mm]'); assert.strictEqual(en('旋轉 [正確的] 度 (90) 度'), 'turn [right] for (90) [degrees]'); assert.strictEqual(en('旋轉 [左邊] 度 (90) 度'), 'turn [left] for (90) [degrees]'); });
t('控制與變數', () => { assert.strictEqual(en('重複 (4)'), 'repeat (4)'); assert.strictEqual(en('等待 (2) 秒'), 'wait (2) seconds'); assert.strictEqual(en('將 [score] 設定為 (0)'), 'set [score] to (0)'); assert.strictEqual(en('將 [score] 改為 (5)'), 'change [score] by (5)'); assert.strictEqual(en('何時開始'), 'when started'); });
t('條件', () => { assert.strictEqual(en('如果 <距離 < 100 毫米> 則'), 'if <Distance < 100 mm> then'); assert.strictEqual(en('而 <距離 > 150 毫米>'), 'while <Distance > 150 mm>'); assert.strictEqual(en('重複直到 <碰撞開關被按下>'), 'repeat until <Bumper pressed?>'); });
t('題庫與挑戰裡所有積木行都轉成英文（不剩中文）', () => {
  const lines = [];
  QS.forEach((q) => { if (Array.isArray(q.code)) lines.push(...q.code); });
  content.CHALLENGES.forEach((c) => lines.push(...c.code));
  const left = lines.filter((l) => /[\u4e00-\u9fff]/.test(en(l)));
  assert.strictEqual(left.length, 0, '還有中文：' + [...new Set(left)].slice(0, 5).join(' | '));
});

t('題目文字、選項、排序項目裡的積木也轉英文', () => {
  const copy = JSON.parse(JSON.stringify(QS)); VXEN.localize(copy);
  const all = []; copy.forEach((q) => { all.push(q.q, q.why, ...(q.opts || []), ...(q.items || [])); });
  const left = all.filter((x) => typeof x === 'string' && (/「(驅動|旋轉|等待|重複|將驅動速度)[^」：]*」/.test(x) || /^(驅動|旋轉) ?\[/.test(x.trim())));
  assert.strictEqual(left.length, 0, '還有中文積木：' + left.slice(0, 3).join(' | '));
  assert.strictEqual(copy.find((q) => q.id === 'C1-2').items[0], 'drive [forward] for (300) [mm]');
});

t('課文與挑戰提示裡的 <code>／「」積木也轉英文，且不動 code 陣列', () => {
  const sk = JSON.parse(JSON.stringify(SKILLS)), ch = JSON.parse(JSON.stringify(content.CHALLENGES));
  VXEN.localizeDeep(sk); VXEN.localizeDeep(ch);
  const txt = JSON.stringify([sk, ch.map((c) => Object.assign({}, c, { code: null, path: null }))]);
  const left = txt.match(/<code>[^<]*(驅動|旋轉|等待|重複|將驅動速度)[^<]*<\/code>|「(驅動|旋轉|重複)[^」：]*」/g) || [];
  assert.strictEqual(left.length, 0, '還有：' + left.slice(0, 3).join(' | '));
  assert.strictEqual(JSON.stringify(ch.map((c) => c.code)), JSON.stringify(content.CHALLENGES.map((c) => c.code)));
});


group('模擬引擎：我的積木與變數');
const CH = (id) => content.CHALLENGES.find((c) => c.id === id);
t('我的積木：square(100) 走 4 邊共 400 mm', () => { const { j } = run(['定義 sq (size)', '  重複 (4)', '    驅動 [向前] 為 (size) [毫米]', '    旋轉 [正確的] 度 (90) 度', '何時開始', 'sq (100)'], CH('ch4')); assert.strictEqual(j.dist, 400); });
t('變數：d 從 100 每次加 50，重複 3 次 → 100+150+200 = 450', () => {
  const prog = { main: [{ t: 'setvar', name: 'd', v: '100' }, { t: 'repeat', v: '3', kids: [{ t: 'drive', dir: '向前', v: 'd' }, { t: 'chvar', name: 'd', v: '50' }] }], defs: [] };
  const w = S.makeWorld(CH('ch1')); const j = S.judge(S.simulate(prog, w)); assert.strictEqual(j.dist, 450);
});
t('撞牆會被偵測（往牆的方向走）', () => {
  const ch = content.CHALLENGES.find((c) => c.id === 'ch12'); const { j } = run(['何時開始', '驅動 [向前] 為 (1000) [毫米]'], ch);
  assert(!j.ok); assert(j.msgs.join('').includes('撞到'), j.msgs.join('/'));
});

group('閉合圖形關卡：順／逆時針、不同角度與防誤判');
t('ch6 正三角形：順時針（先左轉 60、再右轉 120 三次）通過', () => {
  const { j } = run([
    '何時開始', '旋轉 [左邊] 度 (60) 度',
    '驅動 [向前] 為 (400) [毫米]', '旋轉 [正確的] 度 (120) 度',
    '驅動 [向前] 為 (400) [毫米]', '旋轉 [正確的] 度 (120) 度',
    '驅動 [向前] 為 (400) [毫米]', '旋轉 [正確的] 度 (120) 度',
  ], CH('ch6'));
  assert(j.ok, (j.msgs || []).join(' / '));
});
t('ch6 正三角形：旋轉角度（先左轉 30、再走正三角形）通過', () => {
  const { j } = run(['何時開始', '旋轉 [左邊] 度 (30) 度', '重複 (3)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (120) 度'], CH('ch6'));
  assert(j.ok, (j.msgs || []).join(' / '));
});
t('ch6 正三角形：畫正方形不算通過、走完開走不算通過、轉內角 60° 不算通過', () => {
  assert(!run(['何時開始', '重複 (4)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (90) 度'], CH('ch6')).j.ok);
  assert(!run(['何時開始', '重複 (3)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (120) 度', '驅動 [向前] 為 (400) [毫米]'], CH('ch6')).j.ok);
  assert(!run(['何時開始', '重複 (3)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (60) 度'], CH('ch6')).j.ok);
});
t('ch4 正方形：逆時針走一樣通過', () => {
  const { j } = run(['何時開始', '旋轉 [正確的] 度 (90) 度', '重複 (4)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (90) 度'], CH('ch4'));
  assert(j.ok, (j.msgs || []).join(' / '));
});
t('ch7 兩個大小方形：逆時針走通過，但先大後小不通過', () => {
  const ok = run(['何時開始', '旋轉 [正確的] 度 (90) 度', '重複 (4)', '  驅動 [向前] 為 (200) [毫米]', '  旋轉 [左邊] 度 (90) 度', '重複 (4)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (90) 度'], CH('ch7')).j;
  assert(ok.ok, (ok.msgs || []).join(' / '));
  const revOrder = run(['何時開始', '重複 (4)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [正確的] 度 (90) 度', '重複 (4)', '  驅動 [向前] 為 (200) [毫米]', '  旋轉 [正確的] 度 (90) 度'], CH('ch7')).j;
  assert(!revOrder.ok);
});
t('ch13 正六邊形：順時針走一樣通過', () => {
  const { j } = run(['何時開始', '旋轉 [左邊] 度 (120) 度', '重複 (6)', '  驅動 [向前] 為 (300) [毫米]', '  旋轉 [正確的] 度 (60) 度'], CH('ch13'));
  assert(j.ok, (j.msgs || []).join(' / '));
});
t('ch6 正三角形：倒三角形與不加最後一轉都通過', () => {
  const inv = run(['何時開始', '旋轉 [左邊] 度 (60) 度', '重複 (3)', '  驅動 [向前] 為 (400) [毫米]', '  旋轉 [左邊] 度 (120) 度'], CH('ch6')).j;
  assert(inv.ok, (inv.msgs || []).join(' / '));
  const noLastTurn = run(['何時開始', '旋轉 [左邊] 度 (60) 度', '驅動 [向前] 為 (400) [毫米]', '旋轉 [正確的] 度 (120) 度', '驅動 [向前] 為 (400) [毫米]', '旋轉 [正確的] 度 (120) 度', '驅動 [向前] 為 (400) [毫米]'], CH('ch6')).j;
  assert(noLastTurn.ok, (noLastTurn.msgs || []).join(' / '));
});
t('lu2 來回兩趟：第二趟停在球門旗子上也通過，但只走一趟不通過', () => {
  const stopAtGoal = run(['何時開始', '驅動 [向前] 為 (600) [毫米]', '驅動 [反向] 為 (600) [毫米]', '驅動 [向前] 為 (600) [毫米]'], CH('lu2')).j;
  assert(stopAtGoal.ok, (stopAtGoal.msgs || []).join(' / '));
  const oneTrip = run(['何時開始', '驅動 [向前] 為 (600) [毫米]'], CH('lu2')).j;
  assert(!oneTrip.ok);
  const oneRound = run(['何時開始', '驅動 [向前] 為 (600) [毫米]', '驅動 [反向] 為 (600) [毫米]'], CH('lu2')).j;
  assert(!oneRound.ok);
});
t('ch11 來回跑一趟：走到最右邊 1000 mm 再轉身回來也通過', () => {
  const { j } = run(['何時開始', '驅動 [向前] 為 (1000) [毫米]', '旋轉 [正確的] 度 (180) 度', '驅動 [向前] 為 (1000) [毫米]'], CH('ch11'));
  assert(j.ok, (j.msgs || []).join(' / '));
});
t('負數距離與負數角度會反方向移動／轉彎（與 VEXcode 一致）', () => {
  const w1 = S.makeWorld(CH('lu2'));
  const r1 = S.simulate({ main: [{ t: 'drive', dir: '向前', v: '600' }, { t: 'drive', dir: '向前', v: '-600' }, { t: 'drive', dir: '向前', v: '600' }], defs: [] }, w1);
  assert(S.judge(r1).ok, 'drive 負數應倒退');
  const w2 = S.makeWorld(CH('ch6'));
  const r2 = S.simulate({ main: [{ t: 'repeat', v: '3', kids: [{ t: 'drive', dir: '向前', v: '400' }, { t: 'turn', dir: '正確的', v: '-120' }] }], defs: [] }, w2);
  assert(S.judge(r2).ok, 'turn 負數應反向轉');
});


group('控制實驗室（走直線／PID／里程計的簡化模型）');
const CT = VX.ctl;
t('走直線：不修正會偏，加 P 控制偏移明顯變小', () => { const a = CT.simStraight({ drift: 3, kp: 0, on: false }), b = CT.simStraight({ drift: 3, kp: 2, on: true }); assert(a.maxOff > 200, '不修正偏 ' + a.maxOff); assert(b.maxOff < a.maxOff / 4, 'P 控制偏 ' + b.maxOff); });
t('走直線：Kp 越大偏移越小（在不震盪的範圍）', () => { const o = (kp) => CT.simStraight({ drift: 3, kp, on: true }).maxOff; assert(o(1) > o(2) && o(2) > o(4)); });
t('走直線：Kp 太大會左右擺動（震盪）', () => assert(CT.simStraight({ drift: 3, kp: 12, on: true }).flips >= 6));
t('走直線：Kp 合理時不擺動', () => assert(CT.simStraight({ drift: 3, kp: 4, on: true }).flips <= 1));
t('PID：Kp 太小很慢、停在差一點的地方；加 Ki 能縮小最後誤差', () => {
  const p = CT.simPid({ kp: 0.5, ki: 0, kd: 0 }), pi = CT.simPid({ kp: 0.5, ki: 0.3, kd: 0.1 });
  assert(Math.abs(p.endErr) > 5, 'P 末誤差 ' + p.endErr); assert(Math.abs(pi.endErr) < 2, 'PID 末誤差 ' + pi.endErr);
});
t('PID：加 Kd 會讓過衝變小', () => assert(CT.simPid({ kp: 3, ki: 0, kd: 0.15 }).over < CT.simPid({ kp: 3, ki: 0, kd: 0 }).over));
t('里程計：沒有打滑時走正方形會回到起點、朝向轉 360°', () => {
  const C = 200, T = 180, t90 = (Math.PI / 2) * T / 2 / C, sq = []; for (let i = 0; i < 4; i++) { sq.push([1.5, 1.5]); sq.push([-t90, t90]); }
  const r = CT.odo(sq, C, T, 0, 7, false); assert(r.err < 0.01 && Math.abs(r.ith - 360) < 0.01, r.err + ' ' + r.ith);
});
t('里程計：有打滑誤差會累積；用 Gyro 校正朝向後誤差小很多', () => {
  const C = 200, T = 180, t90 = (Math.PI / 2) * T / 2 / C, sq = []; for (let i = 0; i < 4; i++) { sq.push([1.5, 1.5]); sq.push([-t90, t90]); }
  const a = CT.odo(sq, C, T, 4, 7, false), b = CT.odo(sq, C, T, 4, 7, true); assert(a.err > 30, '打滑誤差 ' + a.err); assert(b.err < a.err / 4, 'Gyro 後 ' + b.err);
});
t('里程計：右輪走比較遠會往左轉（數學上角度為正）', () => assert(CT.odo([[1, 1.4]], 200, 180, 0, 1, false).ith > 0));
t('進階技能 E5、E6 各有 6～7 題，且解答算式正確', () => {
  assert(QS.filter((q) => q.s === 'E5').length >= 6 && QS.filter((q) => q.s === 'E6').length >= 6);
  assert.strictEqual(num('E5-3'), '12'); assert.strictEqual(num('E5-4'), '10'); assert.strictEqual(num('E6-2'), '500'); assert.strictEqual(num('E6-3'), '250');
  assert.strictEqual(90 - 78, 12); assert.strictEqual(2 * 5, 10); assert.strictEqual(2.5 * 200, 500); assert.strictEqual((200 + 300) / 2, 250);
});

t('角度繞回：誤差換算到 −180～180', () => { const w = CT.wrap180; assert.strictEqual(w(340), -20); assert.strictEqual(w(-340), 20); assert.strictEqual(w(20), 20); assert.strictEqual(w(350 - 10), -20); assert.strictEqual(w(10 - 350), 20); assert.strictEqual(Math.abs(w(180)), 180); });
const G0 = { tx: -100, ty: 500, h0: 10, kh: 2, kd: 1, mode: 'blend', wrap: true, x0: 0, y0: 0 };
t('走到座標：兩種做法都能到達目標', () => { ['blend', 'turn'].forEach((m) => { const r = CT.simGoto({ ...G0, mode: m }); assert(r.reached && r.end < 10, m + ' ' + r.end); }); });
t('走到座標：沒做角度繞回會繞大圈（轉很多、很慢或到不了）', () => {
  const a = CT.simGoto(G0), b = CT.simGoto({ ...G0, wrap: false });
  assert(b.spun > a.spun * 5, '轉角 ' + a.spun + ' vs ' + b.spun); assert(!b.reached || b.time > a.time * 1.4, '時間 ' + a.time + ' vs ' + b.time);
});
t('走到座標：目標在正後方也到得了；Kh 太小到不了', () => { assert(CT.simGoto({ ...G0, tx: 0, ty: -300, h0: 0 }).reached); assert(!CT.simGoto({ ...G0, kh: 0.5 }).reached); });
t('方向鎖定：被撞偏 15° 後，有鎖定會轉回來，沒鎖定一路歪', () => {
  const a = CT.simStraight({ drift: 2, kp: 3, on: true, kick: 15 }), b = CT.simStraight({ drift: 2, kp: 0, on: false, kick: 15 });
  assert(Math.abs(a.endErr) < 2, '有鎖定末誤差 ' + a.endErr); assert(Math.abs(b.endErr) > 20, '沒鎖定 ' + b.endErr); assert(b.maxOff > a.maxOff * 5);
});
t('進階技能 E5／E7 的新題答案正確', () => {
  assert.strictEqual(num('E5-9'), '20'); assert.strictEqual(num('E7-1'), '500'); assert.strictEqual(num('E7-5'), '180');
  assert.strictEqual(Math.hypot(300, 400), 500); assert.strictEqual(CT.wrap180(350 - 10), -20);
  assert(QS.filter((q) => q.s === 'E7').length >= 5);
});

group('程式碼轉換');
t('Python 與 C++ 都有 drive 動作', () => {
  const p = S.parseDsl(['何時開始', '驅動 [向前] 為 (200) [毫米]']);
  assert(/drivetrain\.drive_for/.test(S.toPython(p.main, p.defs)), 'python');
  assert(/Drivetrain\.driveFor/.test(S.toCpp(p.main, p.defs)), 'cpp');
});
t('未經 normDirs 的中文方向也能正確轉成 Python／C++', () => {
  const p = S.parseDsl(['何時開始', '驅動 [反向] 為 (100) [毫米]', '旋轉 [左邊] 度 (90) 度']);
  const py = S.toPython(p.main, p.defs), cpp = S.toCpp(p.main, p.defs);
  assert(/REVERSE/.test(py) && /LEFT/.test(py), py);
  assert(/reverse/.test(cpp) && /left/.test(cpp), cpp);
});
t('迴圈內連續播放聲音會有數量上限，不會造成聲音風暴', () => {
  const prog = { main: [{ t: 'repeat', v: '200', kids: [{ t: 'sound', snd: 'siren' }] }], defs: [] };
  const r = S.simulate(prog, S.makeWorld(null));
  assert(r.C.sounds.length <= 40, 'sounds=' + r.C.sounds.length);
});

group('.iqblocks 匯入（用自己手寫的小範例）');
const iq = (xml, extra) => JSON.stringify(Object.assign({ mode: 'Blocks', workspace: xml, robotConfig: [] }, extra || {}));
const AUTO = '<xml><block type="iq_events_when_started"><next><block type="iq_drivetrain_drive_for"><field name="DIRECTION">fwd</field><field name="UNITS">mm</field><value name="AMOUNT"><shadow type="math_number"><field name="NUM">1000</field></shadow></value></block></next></block></xml>';
t('讀得懂並判成自動程式', () => { const p = IQ.parseIq(iq(AUTO), 't.iqblocks'); assert.strictEqual(IQ.detectKind(p), 'auto'); assert.strictEqual(p.scripts.length, 1); });
t('自動程式能轉成模擬器程式並跑完', () => {
  const p = IQ.parseIq(iq(AUTO), 't.iqblocks'); const a = IQ.analyzeAuto(p, content.CHALLENGES[0]);
  assert.strictEqual(a.kind, 'auto'); assert(a.result || a.model.main.length === 1);
  assert.strictEqual(a.model.main[0].t, 'drive'); assert.strictEqual(String(a.model.main[0].v), '1000');
});
t('沒接「when started」會被抓到', () => {
  const x = '<xml><block type="iq_drivetrain_drive_for"><field name="DIRECTION">fwd</field><value name="AMOUNT"><shadow type="math_number"><field name="NUM">100</field></shadow></value></block></xml>';
  const a = IQ.analyzeAuto(IQ.parseIq(iq(x), 't'), null); assert(a.findings.some((f) => f.id === 'no-start'));
});
t('不是 JSON → 友善錯誤', () => assert.throws(() => IQ.parseIq('abc', 'x'), /不是 VEXcode/));
t('缺 workspace → 友善錯誤', () => assert.throws(() => IQ.parseIq('{"mode":"Blocks"}', 'x'), /找不到積木/));
t('Python 專案 → 說明目前只能檢查積木', () => assert.throws(() => IQ.parseIq(JSON.stringify({ mode: 'Python', workspace: '<xml/>' }), 'x'), /目前只能檢查積木/));

group('.iqblocks 匯入：遙控程式');
const motor = (type, name, dir) => `<block type="${type}"><field name="MOTOR">${name}</field><field name="DIRECTION">${dir || 'fwd'}</field></block>`;
const pressed = (b) => `<block type="iq_sensing_pressing_controller"><field name="BUTTON">${b}</field></block>`;
const cfg = (...names) => names.map((n) => ({ name: n, type: 'Motor' }));
const TELE_OK = `<xml><block type="iq_events_when_started"><next><block type="iq_control_forever"><statement name="SUBSTACK"><block type="iq_control_if_then_else"><value name="CONDITION">${pressed('ButtonRUp')}</value><statement name="SUBSTACK">${motor('iq_motion_spin', 'Arm')}</statement><statement name="SUBSTACK2">${motor('iq_motion_stop_motor', 'Arm')}</statement></block></statement></block></next></block></xml>`;
const TELE_BAD = `<xml><block type="iq_events_when_started"><next><block type="iq_control_if_then"><value name="CONDITION">${pressed('ButtonRUp')}</value><statement name="SUBSTACK">${motor('iq_motion_spin', 'Arm')}</statement></block></next></block></xml>`;
const TELE_DEV = TELE_OK.replace(/Arm/g, 'Claw');
const tele = (xml, devs) => IQ.analyzeTeleop(IQ.parseIq(iq(xml, { robotConfig: cfg(...devs) }), 't'));
const ids = (a) => a.findings.map((f) => f.id);
t('判成遙控程式', () => assert.strictEqual(IQ.detectKind(IQ.parseIq(iq(TELE_OK, { robotConfig: cfg('Arm') }), 't')), 'teleop'));
t('寫得好的遙控程式：沒有「一定要改」的問題，且有對照表', () => { const a = tele(TELE_OK, ['Arm']); assert(!a.findings.some((f) => f.level === 'error'), ids(a).join(',')); assert(a.table.length >= 1); });
t('只檢查一次按鈕、沒有 stop：抓到兩個錯誤', () => { const a = tele(TELE_BAD, ['Arm']); assert(ids(a).includes('t-noloop'), ids(a).join(',')); assert(ids(a).includes('t-nostop'), ids(a).join(',')); });
t('用到沒設定的裝置：抓到', () => assert(ids(tele(TELE_DEV, ['Arm'])).includes('t-baddev')));
const chain = (a, b) => a.replace(/<\/block>$/, '<next>' + b + '</next></block>');
const TELE2 = (extra) => `<xml><block type="iq_events_when_started"><next><block type="iq_control_forever"><statement name="SUBSTACK"><block type="iq_control_if_then_else"><value name="CONDITION">${pressed('ButtonRUp')}</value><statement name="SUBSTACK">${chain(motor('iq_motion_spin', 'Left'), motor('iq_motion_spin', 'Right'))}</statement><statement name="SUBSTACK2">${chain(motor('iq_motion_stop_motor', 'Left'), motor('iq_motion_stop_motor', 'Right'))}</statement>${extra ? '<next>' + extra + '</next>' : ''}</block></statement></block></next></block></xml>`;
t('遙控程式有兩顆以上馬達、沒用 Gyro：提示可以加方向鎖定（只是建議，不算錯誤）', () => { const a = tele(TELE2(), ['Left', 'Right']); assert(ids(a).includes('t-lock'), ids(a).join(',')); assert(!a.findings.some((f) => f.level === 'error'), ids(a).join(',')); assert.strictEqual(a.findings.find((f) => f.id === 't-lock').level, 'tip'); });
t('有用到 Gyro 的遙控程式：不再提示方向鎖定', () => { const a = tele(TELE2('<block type="iq_sensing_gyro_heading"></block>'), ['Left', 'Right']); assert(!ids(a).includes('t-lock'), ids(a).join(',')); });
t('空的工作區：抓到', () => assert(ids(IQ.analyzeTeleop(IQ.parseIq(iq('<xml></xml>'), 't'))).includes('t-empty')));
t('缺 MOTOR 欄位的積木不會把 null 當成馬達名稱', () => {
  const x = '<xml><block type="iq_events_when_started"><next><block type="iq_motion_spin"></block></next></block></xml>';
  const a = IQ.analyzeTeleop(IQ.parseIq(iq(x), 't'));
  assert(!a.facts.motors.includes('null') && !a.facts.motors.includes(null));
});

group('教練介入與類似題推薦');
t('空程式失敗診斷：提醒從左邊拉 drive 積木', () => {
  const ch = content.CHALLENGES[0];
  const { r } = run(['何時開始'], ch);
  const tips = S.diagnoseFail(r, ch);
  assert(tips.length >= 1 && tips[0].includes('drive'), tips.join(' | '));
});
t('方向走反失敗診斷：提醒檢查方向', () => {
  const ch = content.CHALLENGES[0]; // 起點在左、旗子在右，改用反向走遠
  const { r } = run(['何時開始', '驅動 [反向] 為 (300) [毫米]'], ch);
  const tips = S.diagnoseFail(r, ch);
  assert(tips.some((x) => x.includes('方向')), tips.join(' | '));
});
t('撞牆失敗診斷：提醒縮短距離或提早轉彎', () => {
  const ch = content.CHALLENGES[2]; // ch3 有障礙牆
  const { r } = run(['何時開始', '驅動 [向前] 為 (800) [毫米]'], ch);
  const tips = S.diagnoseFail(r, ch);
  assert(tips.some((x) => x.includes('障礙') || x.includes('撞')), tips.join(' | '));
});
t('模擬通過時不產生失敗診斷', () => {
  const ch = content.CHALLENGES[0];
  const { r } = run(ch.code, ch);
  assert.strictEqual(S.diagnoseFail(r, ch).length, 0);
});
t('過關後推薦類似挑戰：不會推同一關，且優先同技能未完成', () => {
  const ch1 = content.CHALLENGES[0]; // skills: ['C1', 'B2']
  const nxt = S.pickNextChallenge(ch1, { ch1: { sim: true } });
  assert(nxt && nxt.id !== ch1.id, '應推薦其他關卡');
  assert((nxt.skills || []).some((s) => ch1.skills.includes(s)), '應優先同技能關卡：' + nxt.id);
});
t('所有挑戰都有對應有效技能（過關小考不落空）', () => {
  const skIds = new Set(SKILLS.map((s) => s.id));
  content.CHALLENGES.forEach((c) => {
    assert(Array.isArray(c.skills) && c.skills.length >= 1, c.id + ' 缺 skills');
    c.skills.forEach((s) => assert(skIds.has(s), c.id + ' 無效技能 ' + s));
  });
});

group('除錯偵探、積木追蹤與三星評分');
content.CHALLENGES.filter((c) => c.starter).forEach((ch) => {
  t(ch.id + ' ' + ch.title + '：初始 bug 程式不通過，修正後通過', () => {
    const bad = run(ch.starter, ch);
    assert(!bad.j.ok, ch.id + ' 的 starter 應該要失敗');
    const good = run(ch.code, ch);
    assert(good.j.ok, ch.id + ' 的參考解答應該要通過');
  });
});
t('模擬執行會記錄當下執行中的積木編號（frames[i][3]）', () => {
  const ch = content.CHALLENGES[0];
  const parsed = S.parseDsl(ch.code);
  S.tagBids(parsed.main, parsed.defs);
  const res = S.simulate(parsed, S.makeWorld(ch));
  const bids = new Set(res.frames.map((f) => f[3]).filter(Boolean));
  assert(bids.has('b1'), '應追蹤到 b1 積木，實際：' + [...bids].join(','));
});
t('三星評分：精簡獨立過關 3 星、載入解答 1 星、過長寫法 1 星、未過關 0 星', () => {
  const ch = content.CHALLENGES[0]; // drive 1000
  const ref = S.parseDsl(ch.code);
  const resOk = S.simulate(ref, S.makeWorld(ch)); resOk.j = S.judge(resOk);
  assert.strictEqual(S.calcStars(ch, ref.main, ref.defs, resOk, false), 3);
  assert.strictEqual(S.calcStars(ch, ref.main, ref.defs, resOk, true), 1);
  const longLines = ['何時開始', ...Array(10).fill('驅動 [向前] 為 (100) [毫米]')];
  const longP = S.parseDsl(longLines);
  const resLong = S.simulate(longP, S.makeWorld(ch)); resLong.j = S.judge(resLong);
  assert(resLong.j.ok);
  assert.strictEqual(S.calcStars(ch, longP.main, longP.defs, resLong, false), 1);
  const bad = run(['何時開始'], ch);
  assert.strictEqual(S.calcStars(ch, [], [], bad.r, false), 0);
});
t('judge 回傳 goalDist 供「更靠近旗子」新紀錄比較', () => {
  const ch = content.CHALLENGES[0];
  const a = run(['何時開始', '驅動 [向前] 為 (200) [毫米]'], ch).j;
  const b = run(['何時開始', '驅動 [向前] 為 (600) [毫米]'], ch).j;
  assert(typeof a.goalDist === 'number' && typeof b.goalDist === 'number' && b.goalDist < a.goalDist);
});

t('積木編號 _bid 不會被序列化進存檔', () => {
  const p = S.parseDsl(content.CHALLENGES[0].code);
  S.tagBids(p.main, p.defs);
  assert(p.main[0]._bid, '應有編號');
  assert(!JSON.stringify(p).includes('_bid'), '存檔不該含 _bid');
});
t('dbg3 的 bug 程式：診斷說「有執行但沒動」，不是「還沒放積木」', () => {
  const ch = content.CHALLENGES.find((c) => c.id === 'dbg3');
  const { r } = run(ch.starter, ch);
  const tips = S.diagnoseFail(r, ch);
  assert(tips.length && !tips[0].includes('還沒有讓車子動'), tips.join('|'));
});
t('實體組裝挑戰（BUILD_LABS）：16 關結構完整、技能與量測上下界皆有效', () => {
  const labs = content.BUILD_LABS || [], cats = new Set((content.BUILD_LAB_CATS || []).map((c) => c.id));
  const sk = new Set(SKILLS.map((s) => s.id)), ids = new Set();
  assert.strictEqual(labs.length, 16);
  labs.forEach((lab) => {
    assert(!ids.has(lab.id), '重複 ' + lab.id); ids.add(lab.id);
    assert(cats.has(lab.cat), lab.id + ' 無效分類');
    assert(sk.has(lab.skill), lab.id + ' 無效技能');
    assert(lab.lv >= 1 && lab.lv <= 4, lab.id + ' 無效難度');
    assert(lab.steps.length >= 3 && lab.checks.length >= 3, lab.id + ' 步驟或檢核不足');
    (lab.measures || []).forEach((m) => assert(m.min <= m.max && m.failTip, lab.id + ' 量測設定無效'));
  });
});

group('今日自動學習課表');
t('15／30／45／60 分鐘課表皆能正確產出，60 分鐘含中途休息提醒', () => {
  const baseSt = { done: true, m: { A1: { p: 0.9, n: 5, t: Date.now() }, A2: { p: 0.3, n: 2, t: Date.now() } }, ch: {}, days: {}, act: {} };
  const s15 = VX.guide.buildSchedule(baseSt, 15);
  const s30 = VX.guide.buildSchedule(baseSt, 30);
  const s45 = VX.guide.buildSchedule(baseSt, 45);
  const s60 = VX.guide.buildSchedule(baseSt, 60);
  assert.strictEqual(s15.length, 2); // 先學觀念＋練 5 題（不另外暖身）
  assert.strictEqual(s30.length, 5); // 暖身、先學、練習、動手、筆記
  assert.strictEqual(s45.length, 7);
  assert.strictEqual(s60.length, 8);
  assert(s15.reduce((a, x) => a + x.mins, 0) <= 16, '15 分鐘課表不能排超過時間');
  assert(s30.reduce((a, x) => a + x.mins, 0) <= 36, '30 分鐘課表不能排太多');
  assert(s60.some((x) => x.breakBefore), '60 分鐘課表應含中途休息提醒');
});
t('自動避開已精通技能，並將超過 7 天未練的已精通技能排入暖身複習', () => {
  const oldT = Date.now() - 12 * 86400000;
  const st = { done: true, m: { A1: { p: 0.9, n: 6, t: oldT }, A2: { p: 0.2, n: 1, t: Date.now() } }, ch: {}, days: {}, act: {} };
  const steps = VX.guide.buildSchedule(st, 30);
  assert.strictEqual(steps[0].kind, 'warmup');
  assert(steps[0].gain.includes('A1'), '超過 7 天沒練的 A1 應排進暖身複習');
  assert(!steps[1].gain.includes('A1'), '核心學習應避開已精通的 A1');
});
t('全部技能皆精通時仍能穩定排課不當掉', () => {
  const m = {};
  SKILLS.forEach((s) => { m[s.id] = { p: 0.95, n: 10, t: Date.now() }; });
  const st = { done: true, m, ch: {}, days: {}, act: {} };
  const steps = VX.guide.buildSchedule(st, 60);
  assert(steps.length >= 4, '全精通學員也應有完整課表');
});
t('同一天維持穩定課表、自動偵測完成進度、支援加碼第 2 輪', () => {
  const st = { done: true, m: { A1: { p: 0.2, n: 1, t: Date.now() } }, ch: {}, days: {}, act: {} };
  const p1 = VX.guide.getDailyPlan(st, 15);
  const p2 = VX.guide.getDailyPlan(st);
  assert.strictEqual(p1, p2, '同一天應回傳同一份課表');
  let sum = VX.guide.summarizePlan(st, p1);
  assert.strictEqual(sum.doneN, 0);
  assert(!sum.allDone);
  // 模擬完成所有站點
  p1.steps.forEach((x) => { p1.done[x.id] = true; });
  sum = VX.guide.summarizePlan(st, p1);
  assert(sum.allDone && sum.remainMin === 0);
  // 加碼 15 分鐘進入第 2 輪
  const bonus = VX.guide.getDailyPlan(st, 15, true, true);
  assert.strictEqual(bonus.round, 2);
  assert.strictEqual(VX.guide.summarizePlan(st, bonus).doneN, 0);
});
t('零件與套件百科（PARTS）：涵蓋主機、遙控器、感測器、線材、橡皮筋與基礎／進階套件', () => {
  const parts = content.PARTS || [];
  assert(parts.length >= 20, '零件百科條目數不足：' + parts.length);
  const cats = new Set(parts.map((p) => p.cat));
  ['core', 'sensor', 'cable', 'elastic', 'mech', 'kit'].forEach((c) => assert(cats.has(c), '缺少分類：' + c));
  const kits = new Set(parts.map((p) => p.kit));
  assert(kits.has('basic') && kits.has('adv'), '應同時包含基礎與進階套件分類');
  parts.forEach((p) => assert(p.id && p.n && p.z && p.tip, '欄位不完整：' + p.n));
});


group('介面語言（中／English）');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const I18N = path.join(__dirname, '..', 'i18n');
const H = (z) => crypto.createHash('md5').update(z).digest('hex').slice(0, 6);
const enMap = {};
fs.readdirSync(path.join(I18N, 'en')).filter((f) => f.endsWith('.tsv')).forEach((f) => {
  fs.readFileSync(path.join(I18N, 'en', f), 'utf8').split('\n').forEach((ln) => { const m = ln.match(/^([0-9a-f]{6})[|\t](.*)$/); if (m && m[2].trim()) enMap[m[1]] = m[2]; });
});
const srcOf = (a) => JSON.parse(fs.readFileSync(path.join(I18N, 'src', a + '.json'), 'utf8'));
const missing = (a) => srcOf(a).filter((z) => !enMap[H(z)]);
t('擷取清單內的字串雜湊不衝突', () => {
  const seen = {};
  fs.readdirSync(path.join(I18N, 'src')).forEach((f) => srcOf(f.replace('.json', '')).forEach((z) => { const h = H(z); assert(!seen[h] || seen[h] === z, '雜湊衝突 ' + h); seen[h] = z; }));
});
[['data-QS', 0], ['data-SKILLS', 0], ['data-DOMAINS', 0], ['data-TAGS', 0], ['content-CHALLENGES', 0], ['content-NB_LESSONS', 0], ['content-NB_KINDS', 0], ['content-BUILD', 0], ['content-PARTS', 0],
  ['content-BUILD_LAB_CATS', 0], ['content-BUILD_LABS', 0],
  ['content-INTERVIEW', 0], ['content-SEASON', 0], ['server', 0], ['page', 0], ['ui-app', 12], ['ui-modules', 2], ['ui-guide', 0], ['ui-tour', 0], ['ui-workshop', 0], ['ui-compete-pro', 0], ['ui-extras', 0], ['ui-about', 0], ['ui-a11y', 0], ['ui-learn', 0], ['ui-lessons-a', 0], ['ui-lessons-b', 0], ['ui-lessons-c', 0], ['ui-iqimport', 5], ['ui-sim', 70], ['ui-arena3d', 0], ['ui-pathplan', 5], ['ui-control', 0], ['ui-taiwan', 0]].forEach(([a, allow]) => {
  t('英文翻譯齊全：' + a + (allow ? '（容許 ' + allow + ' 句中文積木字樣不翻）' : ''), () => { const m = missing(a); assert(m.length <= allow, '還有 ' + m.length + ' 句沒翻：' + m.slice(0, 3).join(' | ')); });
});
t('翻譯過的課文 HTML 標籤跟原文一致（不會把頁面弄壞）', () => {
  const tags = (x) => (x.match(/<\/?(?:b|i|em|strong|code|br|p|ul|ol|li|table|tr|td|th|div|small|span|a|svg|text)\b[^>]*>/g) || []).map((s) => s.replace(/\s.*>/, '>')).sort().join(',');
  let n = 0;
  fs.readdirSync(path.join(I18N, 'src')).forEach((f) => srcOf(f.replace('.json', '')).forEach((z) => { if (/<[a-zA-Z]/.test(z) && enMap[H(z)]) { n++; assert.strictEqual(tags(enMap[H(z)]), tags(z), '標籤不同：' + H(z) + ' ' + z.slice(0, 30)); } }));
  assert(n > 30, 'HTML 翻譯數量異常：' + n);
});
t('web/i18n-en.js 是最新的（改了翻譯要跑 python3 tools/i18n_build.py）', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'web', 'i18n-en.js'), 'utf8');
  const dict = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
  const want = new Set(Object.keys(enMap)); let have = 0;
  fs.readdirSync(path.join(I18N, 'src')).forEach((f) => srcOf(f.replace('.json', '')).forEach((z) => { if (want.has(H(z))) { have++; assert(dict[z] !== undefined, '字典缺：' + z.slice(0, 30)); } }));
  assert(have > 2000, '字典條目太少：' + have);
});

t('逐段翻譯：中文句子拼著數字也能翻對，不會翻成一半中一半英', () => {
  const vm = require('vm');
  const js = fs.readFileSync(path.join(__dirname, '..', 'web', 'i18n-en.js'), 'utf8');
  const dict = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
  const box = { window: {}, document: { documentElement: {}, addEventListener() {}, write() {} }, location: { search: '' }, localStorage: { getItem: () => 'en', setItem() {} }, navigator: { language: 'en' }, URLSearchParams };
  box.window = box; vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'web', 'i18n.js'), 'utf8'), box);
  const { tr } = box.VXI18N.makeTr(dict);
  const ZH = /[一-鿿]/;
  const cases = ['熟練度 2 顆星（滿分 3 顆）', '預估得分：5 分　用掉時間：48 / 60 秒', '這回合答對 3 題', '已精通 4 / 26 個技能　·　連續練習 3 天', '模擬時間 5.2 秒　·　走了約 1000 mm'];
  cases.forEach((c) => { const r = tr(c); assert(!ZH.test(r), c + ' → ' + r); });
  assert.strictEqual(tr('熟練度 2 顆星（滿分 3 顆）'), 'Mastery 2 stars (out of 3)');
  assert.strictEqual(tr('測試'), '測試'); // 使用者名字不亂翻
});


group('技能教學（先學再練）');
const LESSONS = (() => {
  const vm = require('vm'), fs2 = require('fs'), path2 = require('path');
  const box = { window: {} }; box.window = box; vm.createContext(box);
  ['lessons-a.js', 'lessons-b.js', 'lessons-c.js'].forEach((f) => vm.runInContext(fs2.readFileSync(path2.join(__dirname, '..', 'web', f), 'utf8'), box));
  return box.VX_LESSONS;
})();
const LAB_TYPES = ['calc', 'walk', 'trace', 'match', 'order'];
t('29 個技能都有教學內容，沒有多的', () => {
  assert.strictEqual(JSON.stringify(Object.keys(LESSONS).sort()), JSON.stringify(SKILLS.map((s) => s.id).sort()));
});
t('每個教學：看懂 3～4 張卡、小檢查 3 題、動手做、時間合理', () => {
  Object.entries(LESSONS).forEach(([id, L]) => {
    assert(L.cards && L.cards.length >= 3 && L.cards.length <= 4, id + ' 卡片數');
    L.cards.forEach((c) => assert(c.t && c.b, id + ' 卡片缺標題或內容'));
    assert(L.check && L.check.length === 3, id + ' 小檢查要 3 題');
    assert(L.doit && L.doit.t && L.doit.steps && L.doit.steps.length >= 2 && L.doit.note, id + ' 動手做');
    assert(L.min >= 5 && L.min <= 15, id + ' 時間');
    assert(L.guess && L.guess.opts.length >= 3 && L.guess.a >= 0 && L.guess.a < L.guess.opts.length, id + ' 先猜');
  });
});
t('小檢查與先猜：答案索引有效、選項不重複、有解釋', () => {
  Object.entries(LESSONS).forEach(([id, L]) => [L.guess].concat(L.check).forEach((q) => {
    assert(q.q && q.why, id + ' 缺題目或解釋');
    assert(q.a >= 0 && q.a < q.opts.length, id + ' 答案超界：' + q.q);
    assert.strictEqual(new Set(q.opts).size, q.opts.length, id + ' 選項重複：' + q.q);
  }));
});
t('互動小工具：類型有效、必要欄位齊全、算式不會出錯', () => {
  Object.entries(LESSONS).forEach(([id, L]) => {
    const labs = Array.isArray(L.lab) ? L.lab : [L.lab];
    labs.forEach((lb) => {
      assert(LAB_TYPES.includes(lb.type), id + ' 未知小工具 ' + lb.type);
      if (lb.type === 'calc') {
        const grid = (p) => p.opts ? p.opts.map((o) => o[0]) : [p.min, p.v, p.max];
        const combos = lb.params.reduce((acc, p) => acc.flatMap((a) => grid(p).map((x) => Object.assign({}, a, { [p.k]: x }))), [{}]);
        combos.forEach((v) => {
          lb.outs.forEach((o) => { const r = o.f(v); assert(r !== undefined && r !== null && !/NaN|undefined|Infinity/.test(String(r)), id + ' 算式結果異常：' + o.l + ' ' + JSON.stringify(v)); });
          if (lb.viz) assert(!/NaN|undefined/.test(lb.viz(v)), id + ' 圖形異常 ' + JSON.stringify(v));
        });
      }
      if (lb.type === 'trace') lb.steps.forEach((st) => assert(st.line >= 0 && st.line < lb.code.length, id + ' trace 行號超界'));
      if (lb.type === 'match') assert(lb.pairs.length >= 3 && new Set(lb.pairs.map((p) => p[1])).size === lb.pairs.length, id + ' 連連看');
      if (lb.type === 'order') assert(lb.steps.length >= 3, id + ' 排順序');
      if (lb.type === 'walk') assert(Array.isArray(lb.start || []), id + ' walk');
    });
  });
});
t('教學連結都指向存在的頁面', () => {
  const ok = /^#\/(build|build\/parts|build\/lessons|sim|challenge|notebook|control|pathplan|arena3d|compete\/(season|skills|taiwan|interview|vocab)|resources)$/;
  Object.entries(LESSONS).forEach(([id, L]) => (L.doit.links || []).forEach(([, hr]) => assert(ok.test(hr), id + ' 連結：' + hr)));
});
t('教學內容的公式與算例正確（抽驗）', () => {
  const B3 = LESSONS.B3.lab; const v = { a: 12, b: 36, n: 9 };
  assert.strictEqual(B3.outs[0].f(v), 3); // 9 × 12 ÷ 36
  const B2 = LESSONS.B2.lab; assert.strictEqual(B2.outs[1].f({ d: 50, n: 4 }), 628);
  const F1 = LESSONS.F1.lab; assert.strictEqual(F1.outs[0].f({ floor: 2, l1: 1, l2: 1, l3: 0, l4: 0 }), 11);
  const F2 = LESSONS.F2.lab; assert.strictEqual(F2.outs[0].f({ t: 15, p: 6 }), 4); assert.strictEqual(F2.outs[1].f({ t: 15, p: 6 }), 24);
  const E7 = LESSONS.E7.lab; assert.strictEqual(E7.outs[0].f({ x: 300, y: 400 }), 500);
  const D5 = LESSONS.D5.lab; assert.strictEqual(D5.outs[0].f({ cur: 350, tg: 10 }), 20); assert.strictEqual(D5.outs[1].f({ cur: 350, tg: 10 }), '右轉（順時針）');
  const E6 = LESSONS.E6.lab; assert.strictEqual(E6.outs[0].f({ l: 300, r: 500 }), 400);
  const B4 = LESSONS.B4.lab.outs[0].f;
  assert(/往右/.test(B4({ l: 70, r: 30 })));
  assert(/向左/.test(B4({ l: -80, r: -20 })));
  assert(/向右/.test(B4({ l: 20, r: -80 })));
});
t('小檢查的標準答案與教學內容一致（抽驗）', () => {
  const ans = (id, i) => LESSONS[id].check[i].opts[LESSONS[id].check[i].a];
  assert.strictEqual(ans('B3', 0), '3 圈'); assert.strictEqual(ans('B2', 0), '628 mm'); assert.strictEqual(ans('C2', 0), '120 度');
  assert.strictEqual(ans('D2', 0), '300 mm'); assert.strictEqual(ans('F1', 0), '11'); assert.strictEqual(ans('F2', 1), '24');
});
t('教學進度怎麼影響練習與課表（learn.js 的判斷）', () => {
  const guide = VX.guide;
  assert(guide && guide.plan, 'guide.plan 不存在');
  const st = { done: true, m: {}, seen: {}, days: {} };
  const p1 = guide.plan(st).today.tasks.map((x) => x.t).join('|');
  assert(/先學觀念/.test(p1), '新技能的課表要先排「先學觀念」：' + p1);
  const st2 = { done: true, m: {}, seen: {}, days: {}, lrn: Object.fromEntries(Object.keys(LESSONS).map((k) => [k, { d: '2026-11-24', s: 5, c: 3, w: 0 }])) };
  const p2 = guide.plan(st2).today.tasks.map((x) => x.t).join('|');
  assert(!/先學觀念/.test(p2), '都學過就不該再排：' + p2);
});

console.log(`\n${pass} 通過、${fail} 失敗`);
process.exit(fail ? 1 : 0);
