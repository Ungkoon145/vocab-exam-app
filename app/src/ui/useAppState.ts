import { useEffect, useState, useCallback } from 'react';
import { systemClock } from '../domain/clock';
import { hasOnboarded, getExamProfile } from '../storage/settings';
import type { ExamProfileSettings } from '../storage/db';
import { getAllWords } from '../content';
import type { WordEntry } from '../content/types';

export type Screen = 'loading' | 'onboarding' | 'today' | 'bank' | 'roots' | 'progress' | 'settings' | 'session' | 'summary' | 'practice';

export interface AppState {
  screen: Screen;
  setScreen: (s: Screen) => void;
  onboarded: boolean;
  profile: ExamProfileSettings | null;
  words: WordEntry[];
  reloadProfile: () => Promise<void>;
  sessionWordIds: string[];
  startSession: (wordIds: string[]) => void;
  sessionResults: { wordId: string; grade: string }[];
  recordSessionResult: (wordId: string, grade: string) => void;
  undoSessionResult: () => void;
  endSession: () => void;
}

export function useAppState(): AppState {
  const [screen, setScreen] = useState<Screen>('loading');
  const [onboarded, setOnboarded] = useState(false);
  const [profile, setProfile] = useState<ExamProfileSettings | null>(null);
  const [words, setWords] = useState<WordEntry[]>([]);
  const [sessionWordIds, setSessionWordIds] = useState<string[]>([]);
  const [sessionResults, setSessionResults] = useState<{ wordId: string; grade: string }[]>([]);

  const reloadProfile = useCallback(async () => {
    const p = await getExamProfile();
    setProfile(p);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [onb, p, w] = await Promise.all([hasOnboarded(), getExamProfile(), getAllWords()]);
      if (cancelled) return;
      setOnboarded(onb);
      setProfile(p);
      setWords(w);
      setScreen(onb ? 'today' : 'onboarding');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep a stable reference to systemClock; harmless if unused directly here.
  void systemClock;

  const startSession = useCallback((wordIds: string[]) => {
    setSessionWordIds(wordIds);
    setSessionResults([]);
    setScreen('session');
  }, []);

  const recordSessionResult = useCallback((wordId: string, grade: string) => {
    setSessionResults((prev) => [...prev, { wordId, grade }]);
  }, []);

  const undoSessionResult = useCallback(() => {
    setSessionResults((prev) => prev.slice(0, -1));
  }, []);

  const endSession = useCallback(() => {
    setScreen('summary');
  }, []);

  return {
    screen,
    setScreen,
    onboarded,
    profile,
    words,
    reloadProfile,
    sessionWordIds,
    startSession,
    sessionResults,
    recordSessionResult,
    undoSessionResult,
    endSession,
  };
}
