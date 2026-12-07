import { observeManagementEntryContext } from '../../../../../../apps/web/browser-acceptance/management-entry-context-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeManagementEntryContext();}};}
