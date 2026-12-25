// Regression checks: tabs must work while a word is open, and "again" on the
// last card must bring that card back instead of dead-ending the session.
import { webkit } from 'playwright';

const BASE = 'http://localhost:4173/vocab-exam-app/';
let failed = 0;
const check = (name, ok) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}`); };
const seen = (loc) => loc.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false);

const browser = await webkit.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(5000);
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('SAT', { exact: true }).click();
await page.getByText('ถัดไป').click();
await page.getByRole('button', { name: 'ข้าม' }).click();
await page.getByText('เริ่มใช้งาน').click();

const tab = (name) => page.locator('.tab-bar').getByRole('button', { name });
const heading = (name) => page.getByRole('heading', { name, exact: true, level: 1 });
for (const [label, title] of [['วันนี้', 'วันนี้'], ['คลังคำ', 'คลังคำ'], ['ราก', null], ['ความคืบหน้า', null]]) {
  await page.reload({ waitUntil: 'networkidle' });
  await tab('คลังคำ').click();
  await page.getByText('bacterium', { exact: true }).click();
  await heading('bacterium').waitFor();
  await tab(label).click();
  const left = await heading('bacterium').waitFor({ state: 'detached', timeout: 2000 }).then(() => true, () => false);
  check(`word open -> tab "${label}"`, left && (!title || await seen(heading(title))));
}

await page.reload({ waitUntil: 'networkidle' });
await page.getByText('เริ่มทบทวน').click();
const answer = async (grade) => {
  await page.getByText('แตะเพื่อดูความหมาย').click();
  await page.getByRole('button', { name: grade }).click();
  await page.waitForTimeout(450);
};
for (let i = 0; i < 14; i++) await answer('จำได้');
const last = await page.locator('h2').innerText();
await answer('ลืมแล้ว');
const back = await seen(page.locator('h2').getByText(last, { exact: true }));
check('"again" on the last card brings it back', back);
if (back) {
  await answer('จำได้');
  check('session then reaches Summary', await seen(page.getByText('สรุปเซสชัน')));
}
await browser.close();
process.exit(failed ? 1 : 0);
