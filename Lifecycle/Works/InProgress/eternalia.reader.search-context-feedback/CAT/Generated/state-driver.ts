import { observeSearchContextFeedback } from '../../../../../../apps/web/browser-acceptance/search-context-feedback-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeSearchContextFeedback();} }; }
