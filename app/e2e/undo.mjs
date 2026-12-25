// Undo must take the grade back everywhere: card schedule, review log, summary.
import { webkit } from 'playwright';

const BASE = 'http://localhost:4173/vocab-exam-app/';
let failed = 0;
const check = (name, ok) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}`); };

const browser = await webkit.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(5000);
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText('SAT', { exact: true }).click();
await page.getByText('ถัดไป').click();
await page.getByRole('button', { name: 'ข้าม' }).click();
await page.getByText('เริ่มใช้งาน').click();
await page.getByText('เริ่มทบทวน').click();

const saved = () => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('vocab-exam-app');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction(['cards', 'reviewLogs']);
    const cards = tx.objectStore('cards').getAll();
    const logs = tx.objectStore('reviewLogs').getAll();
    tx.oncomplete = () => { open.result.close(); resolve({ cards: cards.result, logs: logs.result }); };
  };
}));
const word = () => page.locator('h2').innerText();
const answer = async (grade, wait = 450) => {
  await page.getByText('แตะเพื่อดูความหมาย').click();
  await page.getByRole('button', { name: grade }).click();
  await page.waitForTimeout(wait);
};
const undo = page.getByRole('button', { name: 'ย้อนกลับ' });

const before = JSON.stringify(await saved());
const first = await word();
for (const grade of ['ง่ายมาก', 'ลืมแล้ว']) {
  await answer(grade);
  check(`"${grade}" is saved`, JSON.stringify(await saved()) !== before);
  await undo.click();
  await page.waitForTimeout(200);
  check(`undo "${grade}" restores saved data exactly`, JSON.stringify(await saved()) === before);
  check(`undo "${grade}" returns to the same word, queue still 15`, await word() === first && await page.getByText('1 / 15').isVisible());
}
// Grade again straight after undo: must not be mistaken for a double tap.
await answer('ง่ายมาก', 300);
await undo.click();
await answer('ยาก');
const { logs } = await saved();
check('regrading right after undo is saved once, with the new grade', logs.length === 1 && logs[0].grade === 'hard');
for (let i = 0; i < 14; i++) await answer('จำได้');
check('summary counts 15 answers', await page.getByText('ทบทวนไปทั้งหมด 15 ครั้ง').isVisible());
await browser.close();
process.exit(failed ? 1 : 0);
