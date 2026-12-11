// Renders icons/icon.svg to the PNG app icons. Run: node tools/make-icons.js
// Needs Playwright with Chromium.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const root = path.join(__dirname, '..');
  const b = await chromium.launch();
  for (const size of [180, 192, 512]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.goto('file://' + path.join(root, 'icons/icon.svg'));
    const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`;
    await p.screenshot({ path: path.join(root, 'icons', name) });
    await p.close();
  }
  await b.close();
})();
