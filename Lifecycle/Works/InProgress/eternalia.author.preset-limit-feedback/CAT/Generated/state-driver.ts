import { observePresetLimitFeedback } from '../../../../../../apps/web/browser-acceptance/preset-limit-feedback-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observePresetLimitFeedback();} }; }
