import { useCallback, useEffect, useState } from 'react';
import type { RoleId } from './roles';
import { STUDY_RECORDS, type StudyRecord } from './fictional';

/**
 * Onboarding progress, saved in this browser only so people can stop and resume.
 * Nothing here identifies a person; production would restore context after SSO instead.
 */
export const ONBOARDING_KEY = 'oncosync-onboarding';

export type ReviewConclusion = 'not-significant' | 'needs-data' | 'worth-follow-up';

export interface OnboardingState {
  role: RoleId | null;
  done: Record<RoleId, string[]>;
  startedAt: Record<RoleId, string | null>;
  finishedAt: Record<RoleId, string | null>;
  review: { conclusion: ReviewConclusion | null; note: string };
  documented: boolean;
  handoffAt: string | null;
  records: StudyRecord[];
  walkthrough: boolean;
  updatedAt: string | null;
}

export const initialOnboarding = (): OnboardingState => ({
  role: null,
  done: { physician: [], nurse: [], coordinator: [] },
  startedAt: { physician: null, nurse: null, coordinator: null },
  finishedAt: { physician: null, nurse: null, coordinator: null },
  review: { conclusion: null, note: '' },
  documented: false,
  handoffAt: null,
  records: STUDY_RECORDS.map((r) => ({ ...r })),
  walkthrough: true,
  updatedAt: null,
});

export function loadOnboarding(): OnboardingState {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY);
    if (raw) return { ...initialOnboarding(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return initialOnboarding();
}

/** Marks a step done for a role and stamps start and finish times. Pure, so it can be tested. */
export function completeStep(s: OnboardingState, role: RoleId, step: string, total: number, now = new Date().toISOString()): OnboardingState {
  if (s.done[role].includes(step)) return s;
  const done = [...s.done[role], step];
  return {
    ...s,
    done: { ...s.done, [role]: done },
    startedAt: { ...s.startedAt, [role]: s.startedAt[role] ?? now },
    finishedAt: { ...s.finishedAt, [role]: done.length >= total ? now : s.finishedAt[role] },
  };
}

export function useOnboarding() {
  const [state, setState] = useState<OnboardingState>(loadOnboarding);

  useEffect(() => {
    try { localStorage.setItem(ONBOARDING_KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  }, [state]);

  const update = useCallback((fn: (s: OnboardingState) => OnboardingState) => {
    setState((s) => ({ ...fn(s), updatedAt: new Date().toISOString() }));
  }, []);

  const reset = useCallback(() => setState(initialOnboarding()), []);

  return { state, update, reset };
}
