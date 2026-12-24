// 스테이지 전체를 스크립트로 자동 플레이해 처음부터 끝까지 깰 수 있는지 확인합니다.
// 실행: node tests/playthrough.js  (playwright 필요)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 544 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const out = await p.evaluate(() => {
    const MF = () => window.__game.state.enemies.filter(e => e.region === -1 && e.type === 'f').sort((a, b) => a.x - b.x), MW = () => window.__game.state.enemies.find(e => e.region === -1 && e.type === 'w');
    const G = window.__game, K = G.keys, P = G.pressed, S = () => G.state;
    const log = []; let O = 0;
    const snap = (tag) => { const s = S(); log.push(tag + ' mode=' + s.mode + ' si=' + s.si + ' score=' + s.score + ' x=' + (s.player.x - O).toFixed(0) + '(+' + O + ') y=' + s.player.y.toFixed(0) + ' g=' + s.player.gdir + ' dead=' + s.deadT.toFixed(2) + ' cam=' + s.cam.toFixed(0)); };
    const run = (cond, max = 2000) => { for (let i = 0; i < max; i++) { if (cond(S())) return true; G.step(1); if (S().deadT > 0) return false; } return false; };
    const press = k => { P[k] = true; G.step(1); };
    const wait = n => { for (let i = 0; i < n; i++) G.step(1); };
    const X = s => s.player.x - O;
    const until = (key, cond, max) => { K[key] = true; const r = run(cond, max); K[key] = false; return r; };
    const hopTo = (tx) => { K.jump = true; press('jump'); K.right = true; for (let i = 0; i < 200; i++) { if (S().player.x >= tx) K.right = false; G.step(1); if (i > 5 && S().player.ground) break; if (S().deadT > 0) break; } K.jump = false; K.right = false; };
    try {
      G.startGame(0); wait(10);
      // A
      until('right', s => X(s) > 530); press('s1'); until('right', s => s.si === 1); snap('-> B');
      O = 896;
      until('right', s => X(s) > 230); press('s2'); wait(100); snap('B ceil');
      until('right', s => X(s) > 285); K.right = true; K.jump = true; press('jump'); wait(40); K.jump = false; wait(30); K.right = false;
      K.right = true; run(s => X(s) > 400); press('s2'); wait(58); press('s2'); wait(90); K.right = false; snap('B past wall');
      until('right', s => X(s) > 815); press('s2'); run(s => s.player.ground, 300); snap('B floor');
      until('right', s => s.si === 2); snap('-> C'); O = 896 * 2;
      until('right', s => X(s) > 280);
      K.right = true; K.jump = true; press('jump'); wait(50); K.jump = false; K.right = false; wait(30);
      K.right = true; K.jump = true; press('jump'); wait(50); K.jump = false; K.right = false; wait(30); snap('C on B');
      until('right', s => X(s) > 540 && s.player.ground); K.right = true; K.jump = true; press('jump'); wait(45); K.jump = false; run(s => s.player.ground, 200); K.right = false; snap('C over coin');
      until('right', s => s.si === 3); snap('-> D'); O = 896 * 3;
      until('right', s => X(s) > 205); snap('D edge2');
      run(s => MF()[0].y > 14 * 32 - 8, 2000); press('s3');
      snap('D frozen'); for (let j = 0; j < 4; j++) { hopTo(MF()[j].x + 4); snap('hop'+j+' ex='+(MF()[j].x-O)+' ey='+MF()[j].y.toFixed(0)); }
      hopTo(O + 22 * 32 + 8); snap('D across');
      const w = () => MW();
      run(s => w().x < O + 25.5 * 32 || (w().vx < 0 && w().x < O + 26.5 * 32), 3000); run(s => s.stab >= 40, 600); press('s3');
      K.right = true; run(s => s.player.x + 20 >= w().x - 2, 300); K.jump = true; press('jump'); wait(40); K.jump = false;
      run(s => s.si === 4, 600); K.right = false; snap('-> E'); O = 896 * 4;
      until('right', s => X(s) >= 99); press('s1'); snap('E clipped');
      until('right', s => X(s) > 230); press('s2'); wait(80);
      until('right', s => X(s) > 318); K.right = true; K.jump = true; press('jump'); wait(40); K.jump = false; wait(30); K.right = false;
      until('right', s => X(s) > 590); snap('E at gate'); press('s2'); run(s => s.player.ground, 300);
      run(s => MF()[4].y > 14 * 32 - 8, 2000); press('s3');
      for (let j = 4; j < 6; j++) hopTo(MF()[j].x + 4);
      hopTo(O + 27 * 32 + 4); K.right = true; run(s => s.mode !== 'play', 600); K.right = false; snap('END');
      wait(400); snap('after');
    } catch (e) { log.push('EXC ' + e.message); snap('at exc'); }
    return log;
  });
  console.log(out.join('\n'));
  if (errs.length) console.log('page errors:', errs);
  await b.close();
  const ok = !errs.length && out.some(l => l.startsWith('after mode=ending'));
  console.log(ok ? 'PASS: 처음부터 출구까지 클리어' : 'FAIL');
  process.exit(ok ? 0 : 1);
})();
