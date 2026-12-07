import { observeAdminGridContext } from '../../../../../../apps/web/browser-acceptance/admin-grid-context-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAdminGridContext();}};}
