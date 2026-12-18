import { observeSuccessFeedback } from '../../../../../../apps/web/browser-acceptance/success-feedback-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeSuccessFeedback();}};}
