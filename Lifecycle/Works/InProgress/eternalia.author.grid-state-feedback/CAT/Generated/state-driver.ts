import { observeGridStateFeedback } from '../../../../../../apps/web/browser-acceptance/grid-state-feedback-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeGridStateFeedback();} }; }
