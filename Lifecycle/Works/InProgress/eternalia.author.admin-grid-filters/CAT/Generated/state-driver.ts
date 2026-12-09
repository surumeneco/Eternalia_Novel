import { observeGridFilters } from '../../../../../../apps/web/browser-acceptance/admin-grid-filters-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeGridFilters();}};}
