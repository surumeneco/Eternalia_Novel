import { observeAdminReferenceRead } from '../../../../../../apps/web/browser-acceptance/admin-reference-read-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAdminReferenceRead();}};}
