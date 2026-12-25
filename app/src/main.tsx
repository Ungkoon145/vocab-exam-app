import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './ui/base.css';
import App from './App.tsx';

// master-prompt §9: "อัปเดตเวอร์ชันใหม่ต้องแจ้งให้กด ห้าม reload กลาง session"
// — never auto-reload; ask the user and only reload on explicit confirmation.
registerSW({
  immediate: true,
  onNeedRefresh() {
    const ok = window.confirm('มีอัปเดตใหม่ของแอป ต้องการโหลดใหม่ตอนนี้ไหม? (ข้อมูลของคุณจะไม่หาย)');
    if (ok) window.location.reload();
  },
  onOfflineReady() {
    // App shell is cached and ready to work with no network.
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
