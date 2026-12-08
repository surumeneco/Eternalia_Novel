import { observeEditorContext } from '../../../../../../apps/web/browser-acceptance/admin-editor-context-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeEditorContext();}};}
