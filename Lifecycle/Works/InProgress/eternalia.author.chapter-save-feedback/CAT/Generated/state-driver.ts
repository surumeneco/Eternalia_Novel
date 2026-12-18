import {observeChapterSaveFeedback} from '../../../../../../apps/web/browser-acceptance/chapter-save-feedback-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeChapterSaveFeedback();}};}
