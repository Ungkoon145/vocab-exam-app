import { db, type ExamProfileSettings } from './db';

const SETTINGS_KEY = 'examProfile';

export const defaultExamProfile: ExamProfileSettings = {
  examFields: [],
  examDate: null,
  dailyGoal: 15,
  dayCutoffHour: 4, // 4am local — avoids splitting a late-night session into two "days"
  voice: 'us',
  theme: 'system',
};

export async function getExamProfile(): Promise<ExamProfileSettings> {
  const row = await db.settings.get(SETTINGS_KEY);
  if (!row) return defaultExamProfile;
  return { ...defaultExamProfile, ...(row.value as Partial<ExamProfileSettings>) };
}

export async function saveExamProfile(profile: ExamProfileSettings): Promise<void> {
  await db.settings.put({ key: SETTINGS_KEY, value: profile });
}

export async function hasOnboarded(): Promise<boolean> {
  const row = await db.meta.get('onboardedAt');
  return !!row;
}

export async function markOnboarded(nowIso: string): Promise<void> {
  await db.meta.put({ key: 'onboardedAt', value: nowIso });
}
