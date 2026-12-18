import { observeMutationFeedback } from '../../../../../../apps/web/browser-acceptance/mutation-feedback-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeMutationFeedback();} }; }
