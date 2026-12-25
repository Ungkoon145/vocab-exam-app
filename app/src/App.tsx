import { useEffect, useState } from 'react';
import { useAppState, type Screen } from './ui/useAppState';
import { Shell } from './ui/Shell';
import { Onboarding } from './ui/screens/Onboarding';
import { Today } from './ui/screens/Today';
import { Session } from './ui/screens/Session';
import { Summary } from './ui/screens/Summary';
import { WordBank } from './ui/screens/WordBank';
import { WordDetail } from './ui/screens/WordDetail';
import { Roots } from './ui/screens/Roots';
import { Progress } from './ui/screens/Progress';
import { Settings } from './ui/screens/Settings';
import { getAllRoots } from './content';
import type { RootEntry } from './content/types';

export default function App() {
  const state = useAppState();
  const [roots, setRoots] = useState<RootEntry[]>([]);
  const [openWordId, setOpenWordId] = useState<string | null>(null);

  useEffect(() => {
    getAllRoots().then(setRoots);
  }, []);

  // An open word covers whichever tab is underneath, so navigating anywhere
  // has to close it too.
  const navigate = (screen: Screen) => {
    setOpenWordId(null);
    state.setScreen(screen);
  };

  if (state.screen === 'loading') {
    return (
      <div className="app-main">
        <p lang="th">กำลังโหลด…</p>
      </div>
    );
  }

  if (state.screen === 'onboarding') {
    return <Onboarding onDone={() => state.setScreen('today')} />;
  }

  if (openWordId) {
    const word = state.words.find((w) => w.id === openWordId);
    if (word) {
      return (
        <Shell screen={state.screen} setScreen={navigate}>
          <WordDetail word={word} onBack={() => setOpenWordId(null)} />
        </Shell>
      );
    }
  }

  return (
    <Shell screen={state.screen} setScreen={navigate}>
      {state.screen === 'today' && <Today words={state.words} onStart={state.startSession} />}
      {state.screen === 'session' && (
        <Session
          words={state.words}
          wordIds={state.sessionWordIds}
          onAnswer={state.recordSessionResult}
          onUndo={state.undoSessionResult}
          onExit={() => state.setScreen('today')}
          onFinish={state.endSession}
        />
      )}
      {state.screen === 'summary' && (
        <Summary words={state.words} results={state.sessionResults} onDone={() => state.setScreen('today')} />
      )}
      {state.screen === 'bank' && <WordBank words={state.words} onOpen={setOpenWordId} />}
      {state.screen === 'roots' && <Roots roots={roots} />}
      {state.screen === 'progress' && <Progress />}
      {state.screen === 'settings' && <Settings />}
    </Shell>
  );
}
