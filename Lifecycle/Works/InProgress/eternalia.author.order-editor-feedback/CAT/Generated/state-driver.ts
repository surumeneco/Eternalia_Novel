import { observeOrderEditorFeedback } from '../../../../../../apps/web/browser-acceptance/order-editor-feedback-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeOrderEditorFeedback();} }; }
