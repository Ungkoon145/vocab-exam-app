// Ad-hoc WebKit smoke test for the Phase 3 core loop. Not a substitute for
// real-iPhone testing (master-prompt §11 explicitly says Playwright WebKit
// != a real iPhone) — this only catches gross breakage before handing the
// checklist to the user.
import { webkit } from 'playwright';

const BASE = 'http://localhost:4173/vocab-exam-app/';

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);
}

const browser = await webkit.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
page.on('pageerror', (e) => check('no uncaught page error', false, e.message));
page.on('console', (m) => {
  if (m.type() === 'error') check('no console.error', false, m.text());
});

await page.goto(BASE, { waitUntil: 'networkidle' });
check('page loads', true);

// Onboarding: pick SAT, skip date, skip install screenshot, finish.
await page.getByText('SAT', { exact: true }).click();
await page.getByText('ถัดไป').click();
await page.getByRole('button', { name: 'ข้าม' }).click();
await page.getByText('เริ่มใช้งาน').click();
await page.waitForTimeout(300);
check('onboarding completes -> reaches Today', await page.getByRole('heading', { name: 'วันนี้' }).isVisible());

// Today -> start a session.
await page.getByText('เริ่มทบทวน').click();
await page.waitForTimeout(300);
check('session screen reached', await page.getByText('แตะเพื่อดูความหมาย').isVisible().catch(() => false));

// Answer every card as "good" until we land on the Summary screen.
// A grade click now holds a brief colored "stamp" flash before the next
// card mounts (~260ms, see Session.tsx) — wait for the reveal button or the
// grade button to actually be there/enabled rather than a fixed sleep,
// since the old fixed 150ms timeout raced that hold and the deliberately
// disabled-mid-stamp button.
const answerCard = async (label) => {
  await page.getByText('แตะเพื่อดูความหมาย').click();
  await page.getByText(label, { exact: true }).click();
  await page.waitForTimeout(400); // stamp hold (260ms) + settle margin
};
check('first day offers 15 new words, not the whole bank', await page.getByText('1 / 15', { exact: true }).isVisible());
await answerCard('ลืมแล้ว');
check('"again" adds the word back to the queue', await page.getByText('2 / 16', { exact: true }).isVisible());
await page.getByLabel('ย้อนกลับไปตอบคำก่อนหน้าใหม่').click();
check('undo returns to the previous card and queue', await page.getByText('1 / 15', { exact: true }).isVisible());
for (let i = 0; i < 14; i++) await answerCard('จำได้');
await answerCard('ลืมแล้ว');
check('"again" on the last card shows it once more', await page.getByText('16 / 16', { exact: true }).isVisible());
await answerCard('จำได้');
check('session reaches Summary screen', await page.getByText('สรุปเซสชัน').isVisible());

await page.getByText('เสร็จสิ้น').click();
await page.waitForTimeout(200);
check('returns to Today after Summary', await page.getByRole('heading', { name: 'วันนี้' }).isVisible());

check('daily goal is used up after one session', await page.getByText('ครบเป้าของวันนี้แล้ว').isVisible());

// One practice round per exam: answer everything, reach the result.
for (const exam of ['SAT', 'TOEFL iBT', 'IELTS', 'TBAT', 'CU-AAT']) {
  await page.getByRole('button', { name: exam }).click();
  await page.getByText('1 / 10', { exact: true }).waitFor();
  for (let i = 0; i < 10; i++) {
    const option = page.locator('.answer-option').first();
    if (await option.isVisible()) await option.click();
    else await page.getByText('ไม่รู้', { exact: true }).click();
    await page.getByText(i < 9 ? 'ข้อต่อไป' : 'ดูผล').click();
  }
  check(`practice round finishes: ${exam}`, await page.getByText('ข้อที่ตอบถูก').isVisible());
  await page.getByText('เสร็จสิ้น').click();
}

// Word -> root -> another word -> back, then leave through the tab bar.
await page.getByText('คลังคำ').click();
await page.getByLabel('ค้นหาคำ').fill('eloquent');
await page.getByRole('button', { name: /eloquent/ }).click();
await page.getByRole('button', { name: /-loqu-/ }).click();
check('word part opens its root page', await page.getByRole('heading', { name: 'loquor' }).isVisible());
await page.getByRole('button', { name: /^soliloquy/ }).click();
await page.getByText('เปิดหน้าคำนี้').click();
check('root page opens a related word', await page.getByRole('heading', { name: 'soliloquy' }).isVisible());
await page.getByText('← กลับ').click();
check('back returns to the root page', await page.getByRole('heading', { name: 'loquor' }).isVisible());
await page.getByRole('navigation').getByText('วันนี้').click();
check('tab bar leaves a detail page', await page.getByRole('heading', { name: 'วันนี้' }).isVisible());

// Reload mid-state: data must have persisted (IndexedDB survives reload).
await page.reload({ waitUntil: 'networkidle' });
check('onboarding not shown again after reload (progress persisted)', await page.getByRole('heading', { name: 'วันนี้' }).isVisible());

// Offline: go offline, reload, app shell + content should still work.
await context.setOffline(true);
await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
await page.waitForTimeout(500);
check('app shell still renders while offline', await page.getByRole('heading', { name: 'วันนี้' }).isVisible().catch(() => false));
await context.setOffline(false);

// Settings -> export backup triggers a download.
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByLabel('ตั้งค่า').click();
const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.getByText('Export เป็นไฟล์').click(),
]);
const path = await download.path();
check('export produces a downloadable backup file', !!path, path ?? '');

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length > 0 ? 1 : 0);
