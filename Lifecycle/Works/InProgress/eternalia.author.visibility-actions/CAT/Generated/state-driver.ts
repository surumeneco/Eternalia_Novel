import { observeVisibilityActions } from '../../../../../../apps/web/browser-acceptance/visibility-actions-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeVisibilityActions();} }; }
