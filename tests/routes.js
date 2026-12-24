// 정해진 순서 말고 다른 방법들이 실제로 되는지 확인합니다: 숨겨진 섹터 입구 5곳 각각의 진입 루트 + 중력 반전으로 로봇 삭제.
// 실행: node tests/routes.js  (playwright 필요)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 544 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const out = await p.evaluate(() => {
    const MF = () => window.__game.state.enemies.filter(e => e.region === -1 && e.type === 'f').sort((a, b) => a.x - b.x), MW = () => window.__game.state.enemies.find(e => e.region === -1 && e.type === 'w');
    const G = window.__game, K = G.keys, P = G.pressed, S = () => G.state, log = [];
    const run = (c, m = 2000) => { for (let i = 0; i < m; i++) { if (c(S())) return true; G.step(1); if (S().deadT > 0) return false; } return false; };
    const press = k => { P[k] = true; G.step(1); }, wait = n => { for (let i = 0; i < n; i++) G.step(1); };
    const until = (k, c, m) => { K[k] = true; const r = run(c, m); K[k] = false; return r; };
    const rep = t => log.push(t + ': room=' + (S().room ? S().room.k : '-') + ' stab=' + S().stab.toFixed(0) + ' dead=' + S().deadT.toFixed(2) + ' x=' + S().player.x.toFixed(0));
    // A: jump-clip through wall at row 11
    G.startGame(0); wait(5); until('right', s => s.player.x > 530); K.jump = true; press('jump'); wait(28); press('s1'); K.jump = false; wait(60); rep('A jump-clip');
    // B: flip, walk ceiling, clip through hanging wall
    G.startGame(1); wait(5); const OB = 896; until('right', s => s.player.x > OB + 230); press('s2'); wait(100);
    until('right', s => s.player.x > OB + 285); K.right = true; K.jump = true; press('jump'); wait(40); K.jump = false; wait(30); K.right = false;
    until('right', s => s.player.x > OB + 440); wait(5); press('s1'); wait(5); rep('B ceiling clip');
    // C: clip up under platform A right end (col 12)
    G.startGame(2); wait(5); const OC = 1792; until('right', s => s.player.x > OC + 386); wait(10); K.up = true; press('s1'); K.up = false; wait(30); rep('C clip up');
    // D: freeze drones at mid height, hop across, jump between drone1 and drone2 for the shard
    G.startGame(3); wait(5); const OD = 2688; until('right', s => s.player.x > OD + 205);
    run(s => Math.abs(MF()[0].y - 411) < 2 && MF()[0].ph % 6.283 > 3.14, 3000); press('s3');
    const hopTo = tx => { K.jump = true; press('jump'); K.right = true; for (let i = 0; i < 200; i++) { if (S().player.x >= tx) K.right = false; G.step(1); if (i > 5 && S().player.ground) break; if (S().deadT > 0) break; } K.jump = false; K.right = false; };
    hopTo(MF()[0].x + 4); hopTo(MF()[1].x + 4); hopTo(MF()[2].x + 4); rep('D drone hop');
    // D walker: stand at start, flip when walker under ceiling spikes (col 22 or 28)
    G.startGame(3); wait(5);
    const w = () => MW();
    run(s => { const c = Math.floor((w().x + 13) / 32) - 84; return c === 22 && w().x >= (84 + 22) * 32 && w().x + 26 <= (84 + 24) * 32; }, 5000);
    press('s2'); wait(120); log.push('walker dead=' + w().dead + ' kills=' + S().stats.k + ' player y=' + S().player.y.toFixed(0) + ' dead=' + S().deadT); press('s2'); wait(100);
    // E: flip at start then clip right through wall on ceiling
    G.startGame(4); wait(5); press('s2'); wait(90); K.right = true; wait(2); K.right = false; press('s1'); wait(5); rep('E ceiling clip');
    return log;
  });
  console.log(out.join('\n'));
  if (errs.length) console.log('page errors:', errs);
  await b.close();
  const want = ['A jump-clip', 'B ceiling clip', 'C clip up', 'D drone hop', 'E ceiling clip'];
  const ok = !errs.length && want.every((k, i) => (out.find(l => l.startsWith(k)) || '').includes('room=' + i)) && out.some(l => l.startsWith('walker dead=true'));
  console.log(ok ? 'PASS: 숨겨진 섹터 입구 5곳 + 중력으로 로봇 삭제' : 'FAIL');
  process.exit(ok ? 0 : 1);
})();
