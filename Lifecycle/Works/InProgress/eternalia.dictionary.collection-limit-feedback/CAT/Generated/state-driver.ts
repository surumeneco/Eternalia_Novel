import { observeCollectionLimitFeedback } from '../../../../../../apps/web/browser-acceptance/collection-limit-feedback-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeCollectionLimitFeedback();} }; }
