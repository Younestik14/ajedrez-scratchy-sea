// Prueba de humo: abre la app, juega unas jugadas en modo entrenamiento y comprueba tutor, porcentajes y bot.
const { _electron } = require('playwright');
const path = require('path');
(async () => {
  const app = await _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'] });
  const win = await app.firstWindow();
  const errors = [];
  win.on('pageerror', (e) => errors.push(e.message));
  win.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await win.setViewportSize({ width: 1280, height: 820 });
  await win.evaluate(() => localStorage.removeItem('ajedrez.skins')); // skins por defecto
  await win.reload();
  await win.waitForSelector('#menu:not(.hidden)');
  await win.screenshot({ path: process.argv[2] + '/menu.png' });
  await win.click('[data-mode=entreno]');
  await win.click('input[name=diff][value=manual]');
  await win.fill('#level', '3');
  await win.dispatchEvent('#level', 'input');
  await win.screenshot({ path: process.argv[2] + '/setup.png' });
  await win.click('#start-btn');
  await win.waitForSelector('#g-training-list li', { timeout: 30000 });
  const marked = await win.$$eval('.sq.marked', (m) => m.map((x) => x.dataset.sq + ':' + x.textContent.trim()));
  console.log('MARKS', marked.join(' '));
  if (marked.length < 2) errors.push('modo entrenamiento sin casillas coloreadas');
  const clickMove = async (from, to) => { await win.click(`[data-sq=${from}]`); await win.click(`[data-sq=${to}]`); };
  await clickMove('e2', 'e4');
  await win.waitForFunction(() => document.querySelectorAll('#g-moves .mv').length >= 2, null, { timeout: 30000 });
  await win.waitForSelector('#g-training-list li', { timeout: 30000 });
  // blunder a propósito: dama a h5 y luego a una casilla atacada
  await clickMove('d1', 'h5');
  await win.waitForFunction(() => document.querySelectorAll('#g-moves .mv').length >= 4, null, { timeout: 30000 });
  await win.waitForTimeout(2500);
  await win.screenshot({ path: process.argv[2] + '/game.png' });
  const feed = await win.$$eval('#g-feed .msg', (m) => m.map((x) => x.textContent));
  const moves = await win.$$eval('#g-moves .mv', (m) => m.map((x) => x.textContent));
  console.log('MOVES', moves.join(' | '));
  console.log('FEED\n' + feed.join('\n'));
  console.log('ERRORS', errors);
  await app.close();
  if (errors.length || moves.length < 4) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
