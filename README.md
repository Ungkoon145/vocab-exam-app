# แอปคำศัพท์เตรียมสอบ (vocab-exam-app)

PWA ท่องศัพท์เตรียมสอบ SAT, IELTS, TOEFL iBT, CU-AAT Verbal และ TBAT
จุดเด่น: ระบบ etymology ที่ตรวจสอบแหล่งอ้างอิงจริงทุกข้อเท็จจริง (ไม่มี etymology ที่แต่งขึ้นจากความจำของโมเดล)

สร้างตาม `vocab-app-master-prompt.md` — ดำเนินงานทีละเฟสตามข้อ 12 ของเอกสารนั้น

## สถานะ

- ✅ เฟส 0-1: ขอบเขต MVP, ทิศทางภาพ (Direction C "Field Kit"), design tokens
- ✅ เฟส 2: TypeScript schema, content validator, 5 คำตัวอย่าง + sourcing audit เต็มรูปแบบ
- ✅ เฟส 3: แกนหลัก ติดตั้ง → เรียน → บันทึก → offline → backup (ผู้ใช้ทดสอบบน iPhone จริงผ่านแล้ว 2026-12-25)
- 🔶 เฟส 4: หน้ารากเสร็จแล้ว เหลือโจทย์ตามสนาม และเพิ่มเป็น 50 คำ (สนามละ 10)
- ⬜ เฟส 5 ขึ้นไป: ยังไม่เริ่ม

## โครงสร้าง repo

```
data/words/*.json      — คำศัพท์ (content, อ่านอย่างเดียว)
data/roots/*.json      — รากศัพท์
scripts/validate.mjs   — content validator (รัน: node scripts/validate.mjs data/words data/roots)
scripts/bundle-content.mjs — รวม data/* เป็น app/public/data/{words,roots}.json
src/schema/types.ts    — TypeScript schema ต้นฉบับ (คัดลอกเข้า app/src/content/types.ts)
fixtures/              — ข้อมูลเสียสำหรับทดสอบ validator
app/                   — ตัวแอป (Vite + React + TypeScript + Dexie + Workbox)
```

## พัฒนาแอป (app/)

```bash
cd app
npm install
npm run dev        # dev server
npm test           # unit tests (domain/storage logic)
npm run build      # production build -> app/dist
npm run preview    # serve the production build locally on :4173
npm run test:e2e   # WebKit smoke test against the running preview server
```

**สำคัญ:** `npm run build` ต้องมี `app/public/data/words.json` และ `roots.json` ที่รวมจาก `data/` แล้ว
รันด้วย `node scripts/bundle-content.mjs` (จาก root ของ repo) ทุกครั้งที่แก้ `data/words/` หรือ `data/roots/`
ก่อน build — ไม่งั้นแอปจะยังใช้ข้อมูลชุดเก่า

## Deploy

Push ขึ้น branch `main` แล้ว GitHub Actions (`.github/workflows/deploy.yml`) จะ validate → bundle → test → build →
deploy ขึ้น GitHub Pages อัตโนมัติ ต้องเปิด Settings → Pages → Source: GitHub Actions ไว้ก่อนครั้งแรก

## ทดสอบบน iPhone จริง

Playwright WebKit (`npm run test:e2e`) **ไม่เท่ากับ**การทดสอบบน iPhone จริงตามที่ master prompt กำหนด
ดู checklist การทดสอบจริงได้ในข้อความที่ส่งมาพร้อมลิงก์ deploy
