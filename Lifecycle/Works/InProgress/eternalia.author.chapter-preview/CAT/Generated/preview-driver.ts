import { observeChapterPreview } from '../../../../../../apps/web/browser-acceptance/chapter-preview-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeChapterPreview();}};}
