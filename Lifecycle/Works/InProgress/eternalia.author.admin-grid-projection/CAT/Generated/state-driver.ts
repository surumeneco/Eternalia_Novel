import { observeAdminGridProjection } from '../../../../../../apps/web/browser-acceptance/admin-grid-projection-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAdminGridProjection();}};}
