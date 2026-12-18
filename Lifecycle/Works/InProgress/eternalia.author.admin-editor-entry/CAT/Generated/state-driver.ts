import { observeEditorEntry } from '../../../../../../apps/web/browser-acceptance/admin-editor-entry-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeEditorEntry();}};}
