// 숨겨진 섹터 5곳을 각각 입구에서 들어가 스크립트로 풀고, 손상 파일을 얻어 메인으로 돌아오는지 확인합니다.
// 실행: node tests/rooms.js  (playwright 필요)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 544 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const out = await p.evaluate(() => {
    const MF = () => window.__game.state.enemies.filter(e => e.region === -1 && e.type === 'f').sort((a, b) => a.x - b.x);
    const G = window.__game, K = G.keys, P = G.pressed, S = () => G.state, log = [];
    const run = (c, m = 2000) => { for (let i = 0; i < m; i++) { if (c(S())) return true; G.step(1); if (S().deadT > 0) return false; } return false; };
    const press = k => { P[k] = true; G.step(1); }, wait = n => { for (let i = 0; i < n; i++) G.step(1); };
    const until = (k, c, m) => { K[k] = true; const r = run(c, m); K[k] = false; return r; };
    let RX = 0, F0 = 0; const X = () => (S().player.x - RX) / 32, Y = () => S().player.y;
    const RF = () => S().enemies.filter(e => e.region === S().room.k && e.type === 'f').sort((a, b) => a.x - b.x);
    const walkTo = col => { const tx = RX + col * 32; if (S().player.x < tx) until('right', s => s.player.x >= tx); else until('left', s => s.player.x <= tx); wait(15); };
    const hopTo = tx => { K.jump = true; press('jump'); K.right = true; for (let i = 0; i < 200; i++) { if (S().player.x >= tx) K.right = false; G.step(1); if (i > 5 && S().player.ground) break; if (S().deadT > 0) break; } K.jump = false; K.right = false; };
    const jumpRight = n => { K.right = true; K.jump = true; press('jump'); wait(n); K.jump = false; run(s => s.player.ground, 200); K.right = false; };
    const waitStab = v => run(s => s.stab >= v, 2000);
    const rep = t => log.push(t + ' room=' + (S().room ? S().room.k : '-') + ' found=' + S().found.length + ' score=' + S().score + ' col=' + X().toFixed(2) + ' y=' + Y().toFixed(0) + ' g=' + S().player.gdir + ' dead=' + S().deadT.toFixed(2));
    const enter = k => { const r = S().room; RX = r ? 0 : 0; if (!S().room || S().room.k !== k) { log.push('ENTER FAIL ' + k); return false; } RX = S().cam; F0 = S().found.length; wait(5); return true; };
    const done = t => { rep(t); const ok = S().room === null && S().found.length === F0 + 1; log.push(t + (ok ? ' -> back to main' : ' -> NOT RETURNED / no file')); };
    try {
      // ---- 0: 수직 관통 (벽 뚫기만) ----
      G.startGame(0); wait(5); until('right', s => s.player.x > 530); K.jump = true; press('jump'); wait(28); press('s1'); K.jump = false; wait(5);
      if (enter(0)) {
        walkTo(21); K.up = true; press('s1'); K.up = false; wait(30); rep('r0 floor11');
        walkTo(5); waitStab(30); K.up = true; press('s1'); K.up = false; wait(30); rep('r0 floor7');
        walkTo(7.4); waitStab(30); press('s1'); wait(20); rep('r0 tunnel'); walkTo(14.5); waitStab(30); K.up = true; press('s1'); K.up = false; wait(30); rep('r0 top');
        walkTo(5); rep('r0 file'); for (let i = 0; i < 900 && S().room; i++) { K.right = true; G.step(1); if (S().deadT > 0) { rep('r0 died'); break; } } K.right = false; rep('r0 after'); wait(5); done('room0');
      }
      // ---- 1: 방화벽 슬라럼 ----
      G.startGame(1); wait(5); { const OB = 896; until('right', s => s.player.x > OB + 230); press('s2'); wait(100);
        until('right', s => s.player.x > OB + 285); K.right = true; K.jump = true; press('jump'); wait(40); K.jump = false; wait(30); K.right = false;
        until('right', s => s.player.x > OB + 440); wait(5); press('s1'); wait(5); }
      if (enter(1)) {
        walkTo(6.2); jumpRight(45); rep('r1 pad1');
        walkTo(10.5); K.right = true; press('s2'); run(s => s.player.ground && s.player.gdir < 0, 300); K.right = false; rep('r1 ceil pad');
        walkTo(16.6); K.right = true; press('s2'); run(s => s.player.x > RX + 21 * 32 + 4, 300); K.right = false; run(s => s.player.ground, 300); rep('r1 floor pad');
        walkTo(21.6); K.right = true; press('s2'); run(s => s.room === null || s.deadT > 0, 400); K.right = false; done('room1');
      }
      // ---- 2: 정확히 000 ----
      G.startGame(2); wait(5); { const OC = 1792; until('right', s => s.player.x > OC + 386); wait(10); K.up = true; press('s1'); K.up = false; wait(5); }
      if (enter(2)) {
        walkTo(13); rep('r2 floor 850?'); press('s2'); run(s => s.player.ground, 300); rep('r2 ceil');
        walkTo(20); rep('r2 =000?'); walkTo(24); press('s2'); run(s => s.player.ground, 300);
        K.right = true; run(s => s.room === null, 400); K.right = false; done('room2');
      }
      // ---- 3: 드론 계단 ----
      G.startGame(3); wait(5); { const OD = 2688; until('right', s => s.player.x > OD + 205);
        run(s => Math.abs(MF()[0].y - 411) < 2 && MF()[0].ph % 6.283 > 3.14, 3000); press('s3');
        hopTo(MF()[0].x + 4); hopTo(MF()[1].x + 4); hopTo(MF()[2].x + 4); }
      if (enter(3)) {
        press('s2'); wait(90); const w = S().enemies.find(e => e.region === 3 && e.type === 'w'); log.push('r3 walker dead=' + w.dead); press('s2'); run(s => s.player.ground, 300);
        waitStab(70);
        run(s => Math.abs(RF()[0].y - 420) < 2 && RF()[0].ph % 6.283 > 3.14, 3000); press('s3');
        for (let j = 0; j < 5; j++) { hopTo(RF()[j].x + 4); rep('r3 hop' + j); }
        hopTo(RX + 24 * 32); K.right = true; run(s => s.room === null, 400); K.right = false; done('room3');
      }
      // ---- 4: 루트킷 ----
      G.startGame(4); wait(5); press('s2'); wait(90); K.right = true; wait(2); K.right = false; press('s1'); wait(5);
      if (enter(4)) {
        press('s2'); wait(90); walkTo(3.3); waitStab(30); press('s1'); wait(10); rep('r4 clipped');
        walkTo(8.0); jumpRight(40); rep('r4 over o'); jumpRight(40); rep('r4 past vv'); walkTo(19.5); rep('r4 =000?');
        walkTo(21.1); press('s2'); run(s => s.player.ground, 300); rep('r4 floor');
        waitStab(40); run(s => s.stab >= 40 && RF()[0].y > 14 * 32 - 8, 3000); press('s3');
        hopTo(RF()[0].x + 4); hopTo(RF()[1].x + 4); hopTo(RX + 27 * 32); K.right = true; run(s => s.room === null, 400); K.right = false; done('room4');
      }
    } catch (e) { log.push('EXC ' + e.message); rep('exc'); }
    return log;
  });
  console.log(out.join('\n'));
  if (errs.length) console.log('page errors:', errs);
  await b.close();
  const ok = !errs.length && [0, 1, 2, 3, 4].every(k => out.includes('room' + k + ' -> back to main'));
  console.log(ok ? 'PASS: 숨겨진 섹터 5곳 모두 클리어' : 'FAIL');
  process.exit(ok ? 0 : 1);
})();
