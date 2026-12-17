import { measureKeyboard as measure, observeKeyboard as observe } from '../../../eternalia.reader.timeline-keyboard/CAT/Generated/keyboard-observer.mjs';

export const measureKeyboard = (action, options) => measure(action, { ...options, enlarged: true });
export const observeKeyboard = action => observe(action, { enlarged: true });
