import { observeManagementTableActions } from '../../../../../../apps/web/browser-acceptance/management-table-actions-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeManagementTableActions();}};}
