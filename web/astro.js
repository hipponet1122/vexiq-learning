/* 小宇：首頁的宇宙機器人吉祥物＋「救出小機器人」收集列。
   以 MutationObserver 補在首頁主視覺上，不改 app.js 的版面邏輯。 */
(function () {
  'use strict';
  const app = document.getElementById('app');
  if (!app) return;
  const NS = 'http://www.w3.org/2000/svg';
  function mascot() {
    const d = document.createElement('div');
    d.className = 'astro-mascot'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<svg viewBox="0 0 120 130" xmlns="' + NS + '">'
      + '<ellipse class="glow" cx="60" cy="122" rx="26" ry="6" fill="#4cc2ff"/>'
      + '<rect x="22" y="14" width="76" height="70" rx="30" fill="#f4f6fb"/>'
      + '<rect x="30" y="26" width="60" height="44" rx="20" fill="#0a1020"/>'
      + '<g class="eyes"><ellipse cx="47" cy="48" rx="6.5" ry="9" fill="#5fd4ff"/><ellipse cx="73" cy="48" rx="6.5" ry="9" fill="#5fd4ff"/></g>'
      + '<rect x="34" y="82" width="52" height="30" rx="14" fill="#e3e8f2"/>'
      + '<circle cx="60" cy="97" r="6" fill="#0a1020"/><circle cx="60" cy="97" r="2.6" fill="#5fd4ff"/>'
      + '<rect x="14" y="88" width="16" height="12" rx="6" fill="#f4f6fb"/><rect x="90" y="88" width="16" height="12" rx="6" fill="#f4f6fb"/>'
      + '<rect x="42" y="112" width="12" height="8" rx="4" fill="#9aa8bd"/><rect x="66" y="112" width="12" height="8" rx="4" fill="#9aa8bd"/></svg>';
    return d;
  }
  function rescueRow(done, total) {
    const w = document.createElement('div');
    w.className = 'astro-rescue';
    w.setAttribute('role', 'img'); w.setAttribute('aria-label', '已救出 ' + done + ' / ' + total + ' 個小機器人');
    for (let i = 0; i < total; i++) { const b = document.createElement('i'); if (i < done) b.className = 'on'; w.append(b); }
    return w;
  }
  function enhance() {
    const hero = app.querySelector('.hero:not(.astro-done)');
    if (!hero) return;
    hero.classList.add('astro-done');
    hero.append(mascot());
    const VX = window.VX;
    if (VX && VX.st && VX.st.done && Array.isArray(VX.SKILLS) && VX.SKILLS.length <= 60) {
      const done = VX.SKILLS.filter((s) => VX.pOf(s.id) >= 0.8).length;
      const box = hero.querySelector('div');
      if (box) box.append(rescueRow(done, VX.SKILLS.length));
    }
  }
  new MutationObserver(enhance).observe(app, { childList: true, subtree: true });
  enhance();
})();
