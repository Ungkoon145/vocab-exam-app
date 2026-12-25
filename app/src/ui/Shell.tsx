import type { Screen } from './useAppState';

const TABS: { screen: Screen; label: string; icon: string }[] = [
  { screen: 'today', label: 'วันนี้', icon: '◎' },
  { screen: 'bank', label: 'คลังคำ', icon: '▤' },
  { screen: 'roots', label: 'ราก', icon: '✶' },
  { screen: 'progress', label: 'ความคืบหน้า', icon: '▲' },
];

const TAB_SCREENS: Screen[] = ['today', 'bank', 'roots', 'progress'];

export function Shell({
  screen,
  setScreen,
  children,
}: {
  screen: Screen;
  setScreen: (s: Screen) => void;
  children: React.ReactNode;
}) {
  const showChrome = TAB_SCREENS.includes(screen) || screen === 'settings';
  return (
    <div className="app-shell">
      {showChrome && screen !== 'settings' && (
        <header style={{ position: 'absolute', top: 'var(--space-6)', right: 'var(--space-6)', zIndex: 10 }}>
          <button
            className="btn"
            style={{ minWidth: 44, minHeight: 44, padding: 0 }}
            onClick={() => setScreen('settings')}
            aria-label="ตั้งค่า"
          >
            ⚙
          </button>
        </header>
      )}
      {children}
      {showChrome && (
        <nav className="tab-bar" aria-label="เมนูหลัก">
          {TABS.map((t) => (
            <button key={t.screen} aria-current={screen === t.screen ? 'page' : undefined} onClick={() => setScreen(t.screen)}>
              <span aria-hidden="true">{t.icon}</span>
              <span className="tab-pill" lang="th">{t.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
