import { observeAdminSeriesContextRead } from '../../../../../../apps/web/browser-acceptance/admin-series-context-read-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeAdminSeriesContextRead();}};}
