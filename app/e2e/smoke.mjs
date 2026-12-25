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
for (let i = 0; i < 20; i++) {
  const onSummary = await page.getByText('สรุปเซสชัน').isVisible().catch(() => false);
  if (onSummary) break;
  const reveal = page.getByText('แตะเพื่อดูความหมาย');
  await reveal.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  if (await reveal.isVisible().catch(() => false)) await reveal.click();
  const gradeBtn = page.getByText('จำได้', { exact: true });
  await gradeBtn.waitFor({ state: 'visible', timeout: 5000 });
  await gradeBtn.click();
  await page.waitForTimeout(400); // stamp hold (260ms) + settle margin
}
check('session reaches Summary screen', await page.getByText('สรุปเซสชัน').isVisible());

await page.getByText('เสร็จสิ้น').click();
await page.waitForTimeout(200);
check('returns to Today after Summary', await page.getByRole('heading', { name: 'วันนี้' }).isVisible());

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
