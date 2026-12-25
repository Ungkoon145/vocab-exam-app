// Root pages: open from the tab and from a word, follow links both ways,
// go back step by step, and reflect review progress.
import { webkit } from 'playwright';

const BASE = 'http://localhost:4173/vocab-exam-app/';
const SHOTS = process.env.SHOTS;
let failed = 0;
const check = (name, ok) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}`); };
const seen = (loc) => loc.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false);

const browser = await webkit.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(5000);
page.on('pageerror', (e) => check(`no page error: ${e.message}`, false));
const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: `${SHOTS}/${name}.png` }); } };
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('SAT', { exact: true }).click();
await page.getByText('ถัดไป').click();
await page.getByRole('button', { name: 'ข้าม' }).click();
await page.getByText('เริ่มใช้งาน').click();

const tab = (name) => page.locator('.tab-bar').getByRole('button', { name });
const h1 = (name) => page.getByRole('heading', { level: 1, name });
const back = () => page.getByRole('button', { name: '← กลับ' }).click();

await tab('ราก').click();
check('all 26 roots are listed', (await seen(page.locator('.root-row').first())) && await page.locator('.root-row').count() === 26);
await shot('1-roots');
await page.locator('.root-row', { hasText: 'stāre' }).scrollIntoViewIfNeeded();
// Record the position at the click itself: Playwright may scroll the row clear of the tab bar first.
await page.evaluate(() => addEventListener('click', () => { window.__leftAt ??= scrollY; }, { capture: true }));
await page.locator('.root-row', { hasText: 'stāre' }).click();
check('root page opens at the top', await seen(h1(/stāre/)) && await page.evaluate(() => scrollY) === 0);
check('progress starts at 0 of 3', await seen(page.getByText('จำได้ 0 จาก 3 คำในคลัง')));
await page.locator('.root-node', { hasText: 'distant' }).click();
check('a word not in the bank explains itself, with no open button', await seen(page.locator('.root-info', { hasText: 'distare' })) && await page.getByText('เปิดคำนี้').count() === 0);
check('its panel is clear of the tab bar', await page.evaluate(() => document.querySelector('.root-info').getBoundingClientRect().bottom <= document.querySelector('.tab-bar').getBoundingClientRect().top));
await shot('2-root-tree');
await page.locator('.root-node', { hasText: 'substantial' }).click();
await page.getByText('เปิดคำนี้').click();
check('opens the word', await seen(h1('substantial')));
await page.getByRole('button', { name: /^sub- / }).click();
check('word part opens its root', await seen(h1(/^sub-/)));
await back();
check('back -> word', await seen(h1('substantial')));
await back();
check('back -> first root', await seen(h1(/stāre/)));
await page.getByRole('button', { name: 'รายการ' }).click();
check('list view shows all 6 words', await page.locator('.root-family-list li').count() === 6);
await shot('3-root-list');
await back();
check('back -> root list, same scroll position', await seen(h1('ราก')) && await page.evaluate(() => window.__leftAt > 0 && Math.abs(scrollY - window.__leftAt) < 2));

await tab('วันนี้').click();
await page.getByText('เริ่มทบทวน').click();
for (let i = 0; i < 15; i++) {
  await page.getByText('แตะเพื่อดูความหมาย').click();
  await page.getByRole('button', { name: 'จำได้' }).click();
  await page.waitForTimeout(450);
}
await page.getByText('เสร็จสิ้น').click();
await tab('ราก').click();
await page.locator('.root-row', { hasText: 'loquī' }).click();
check('progress updates after reviewing', await seen(page.getByText('จำได้ 1 จาก 4 คำในคลัง')));
await shot('4-root-known');
for (const width of [320, 390, 768, 1024]) {
  await page.setViewportSize({ width, height: 800 });
  const over = await page.evaluate(() => [document.documentElement.scrollWidth > innerWidth, ...[...document.querySelectorAll('.root-node')].map((n) => n.scrollWidth > n.clientWidth)].some(Boolean));
  if (width === 320) check('long words stay on one line at 320px', await page.locator('.root-node', { hasText: 'circumlocution' }).evaluate((n) => n.offsetHeight) <= 48);
  check(`nothing overflows at ${width}px`, !over);
}
await page.setViewportSize({ width: 320, height: 800 });
await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.querySelector('.root-tree').scrollIntoView(); });
await shot('5-dark-320');
await browser.close();
process.exit(failed ? 1 : 0);
