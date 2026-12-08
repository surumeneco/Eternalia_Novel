import { observeEditorRouteTransition } from '../../../../../../apps/web/browser-acceptance/editor-route-transition-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeEditorRouteTransition();}};}
