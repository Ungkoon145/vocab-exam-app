import { useEffect, useState } from 'react';
import { useAppState, type Screen } from './ui/useAppState';
import { Shell } from './ui/Shell';
import { Onboarding } from './ui/screens/Onboarding';
import { Today } from './ui/screens/Today';
import { Session } from './ui/screens/Session';
import { Summary } from './ui/screens/Summary';
import { WordBank, type BankFilter } from './ui/screens/WordBank';
import { WordDetail } from './ui/screens/WordDetail';
import { Roots } from './ui/screens/Roots';
import { RootDetail } from './ui/screens/RootDetail';
import { Practice } from './ui/screens/Practice';
import { Progress } from './ui/screens/Progress';
import { Settings } from './ui/screens/Settings';
import { getAllRoots } from './content';
import type { ExamTag, RootEntry } from './content/types';

export default function App() {
  const state = useAppState();
  const [roots, setRoots] = useState<RootEntry[]>([]);
  // Word and root pages link to each other, so "back" walks a trail.
  const [trail, setTrail] = useState<{ kind: 'word' | 'root'; id: string }[]>([]);
  const [practiceExam, setPracticeExam] = useState<ExamTag>('SAT');
  const [bankFilter, setBankFilter] = useState<BankFilter>({ q: '', exam: null });

  const openWord = (id: string) => setTrail((t) => [...t, { kind: 'word', id }]);
  const openRoot = (id: string) => setTrail((t) => [...t, { kind: 'root', id }]);
  const back = () => setTrail((t) => t.slice(0, -1));
  const goTo = (screen: Screen) => {
    setTrail([]);
    state.setScreen(screen);
  };

  useEffect(() => {
    getAllRoots().then(setRoots);
  }, []);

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

  const page = trail.at(-1);
  if (page) {
    const word = page.kind === 'word' && state.words.find((w) => w.id === page.id);
    const root = page.kind === 'root' && roots.find((r) => r.id === page.id);
    return (
      <Shell screen={state.screen} setScreen={goTo}>
        {word && <WordDetail key={page.id} word={word} onBack={back} onOpenRoot={openRoot} />}
        {root && <RootDetail key={page.id} root={root} words={state.words} onBack={back} onOpenWord={openWord} />}
      </Shell>
    );
  }

  return (
    <Shell screen={state.screen} setScreen={goTo}>
      {state.screen === 'today' && (
        <Today
          words={state.words}
          onStart={state.startSession}
          onPractice={(exam) => {
            setPracticeExam(exam);
            state.setScreen('practice');
          }}
        />
      )}
      {state.screen === 'practice' && (
        <Practice words={state.words} exam={practiceExam} onExit={() => state.setScreen('today')} />
      )}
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
        <Summary words={state.words} roots={roots} results={state.sessionResults} onOpenRoot={openRoot} onDone={() => state.setScreen('today')} />
      )}
      {state.screen === 'bank' && <WordBank words={state.words} filter={bankFilter} setFilter={setBankFilter} onOpen={openWord} />}
      {state.screen === 'roots' && <Roots roots={roots} words={state.words} onOpen={openRoot} />}
      {state.screen === 'progress' && <Progress wordCount={state.words.length} />}
      {state.screen === 'settings' && <Settings />}
    </Shell>
  );
}
