import { useState, useEffect } from "react";

const PENDING_KEY = "winwi_onboarding_pending";
const DONE_KEY    = "winwi_onboarding_done";
const EVENT_NAME  = "winwi-onboarding-start";

export function useOnboarding() {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    function startTour() {
      // Clear the pending flag only after the timer actually fires
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        localStorage.removeItem(PENDING_KEY);
        setStep(0);
      }, 900);
    }

    // Case 1: AppLayout mounted AFTER the event fired → check localStorage
    if (localStorage.getItem(PENDING_KEY) === "true") {
      startTour();
    }

    // Case 2: AppLayout was already mounted when the event fires → listen for it
    window.addEventListener(EVENT_NAME, startTour);

    return () => {
      window.removeEventListener(EVENT_NAME, startTour);
      if (timer) clearTimeout(timer);
    };
  }, []);

  function next() {
    setStep(s => {
      if (s === null) return null;
      if (s >= 5) {          // safety: past AI-reveal
        localStorage.setItem(DONE_KEY, "true");
        return null;
      }
      return s + 1;          // 0→welcome 1→earn 2→cashout 3→profile 4→ai-reveal
    });
  }

  function skip() {
    localStorage.setItem(DONE_KEY, "true");
    setStep(null);
  }

  return { step, next, skip, isActive: step !== null };
}

/**
 * Call this right after a successful NEW registration.
 * Always triggers the tour — never blocked by a previous "done" flag,
 * because registering a fresh account is always a first-time experience.
 */
export function markOnboardingPending() {
  localStorage.removeItem(DONE_KEY);          // fresh start for this new account
  localStorage.setItem(PENDING_KEY, "true");  // caught by AppLayout mount check
  window.dispatchEvent(new Event(EVENT_NAME)); // caught if AppLayout already mounted
}
