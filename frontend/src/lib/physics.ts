import { Transition } from 'framer-motion';

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 32,
  mass: 0.75,
};

export const SPRING_SHEET: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 36,
  mass: 0.9,
};

export const SPRING_TAB: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
};

export const SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 22,
};

export function triggerHaptic(pattern: number | number[] = 8) {
  try {
    const enabled = localStorage.getItem('fomo_haptics') !== 'false';
    if (enabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported environments
  }
}
