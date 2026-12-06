import { observeEditorRoute } from '../../../../../../apps/web/browser-acceptance/editor-route-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeEditorRoute();} }; }
