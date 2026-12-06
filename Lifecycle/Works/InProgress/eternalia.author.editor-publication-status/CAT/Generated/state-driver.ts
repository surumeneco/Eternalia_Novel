import { observeEditorPublicationStatus } from '../../../../../../apps/web/browser-acceptance/editor-publication-status-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeEditorPublicationStatus();} }; }
