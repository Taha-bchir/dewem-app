export const ONBOARDING_STORAGE_KEY = 'dewem:onboarding-completed:v1';

export function markOnboardingCompleted() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage errors during auth completion; FirstVisitGate handles storage checks separately.
  }
}
