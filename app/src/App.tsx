import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAppState, type Screen } from './ui/useAppState';
import { Shell } from './ui/Shell';
import { Onboarding } from './ui/screens/Onboarding';
import { Today } from './ui/screens/Today';
import { Session } from './ui/screens/Session';
import { Summary } from './ui/screens/Summary';
import { WordBank, type BankFilter } from './ui/screens/WordBank';
import { WordDetail } from './ui/screens/WordDetail';
import { Roots } from './ui/screens/Roots';
import { Practice } from './ui/screens/Practice';
import { RootDetail } from './ui/screens/RootDetail';
import { Progress } from './ui/screens/Progress';
import { Settings } from './ui/screens/Settings';
import { getAllRoots } from './content';
import type { ExamTag, RootEntry } from './content/types';

export default function App() {
  const state = useAppState();
  const [roots, setRoots] = useState<RootEntry[]>([]);
  // Word and root pages link to each other, so they open as a stack that
  // "back" unwinds, returning to the scroll position each was left at.
  const [opened, setOpened] = useState<{ kind: 'word' | 'root'; id: string; leftAt: number }[]>([]);
  const scrollTo = useRef(0);
  const [practiceExam, setPracticeExam] = useState<ExamTag>('SAT');
  const [bankFilter, setBankFilter] = useState<BankFilter>({ q: '', exam: null });

  useLayoutEffect(() => {
    window.scrollTo(0, scrollTo.current);
    scrollTo.current = 0;
  }, [opened, state.screen]);

  useEffect(() => {
    getAllRoots().then(setRoots);
  }, []);

  const open = (kind: 'word' | 'root', id: string) => setOpened((s) => [...s, { kind, id, leftAt: window.scrollY }]);
  const back = () => {
    scrollTo.current = opened[opened.length - 1]?.leftAt ?? 0;
    setOpened((s) => s.slice(0, -1));
  };

  // An open word covers whichever tab is underneath, so navigating anywhere
  // has to close it too.
  const navigate = (screen: Screen) => {
    setOpened([]);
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

  const top = opened[opened.length - 1];
  const openWord = top?.kind === 'word' && state.words.find((w) => w.id === top.id);
  const openRoot = top?.kind === 'root' && roots.find((r) => r.id === top.id);
  if (openWord || openRoot) {
    return (
      <Shell screen={state.screen} setScreen={navigate}>
        {openWord && <WordDetail key={openWord.id} word={openWord} onBack={back} onOpenRoot={(id) => open('root', id)} />}
        {openRoot && <RootDetail key={openRoot.id} root={openRoot} words={state.words} onBack={back} onOpenWord={(id) => open('word', id)} />}
      </Shell>
    );
  }

  return (
    <Shell screen={state.screen} setScreen={navigate}>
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
        <Summary words={state.words} roots={roots} results={state.sessionResults} onOpenRoot={(id) => open('root', id)} onDone={() => state.setScreen('today')} />
      )}
      {state.screen === 'bank' && <WordBank words={state.words} filter={bankFilter} setFilter={setBankFilter} onOpen={(id) => open('word', id)} />}
      {state.screen === 'roots' && <Roots roots={roots} words={state.words} onOpen={(id) => open('root', id)} />}
      {state.screen === 'progress' && <Progress wordCount={state.words.length} />}
      {state.screen === 'settings' && <Settings />}
    </Shell>
  );
}
