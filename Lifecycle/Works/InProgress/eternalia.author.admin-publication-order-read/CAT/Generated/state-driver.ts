import { observeAdminManagementRead } from '../../../../../../apps/web/browser-acceptance/admin-publication-order-read-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAdminManagementRead();}};}
