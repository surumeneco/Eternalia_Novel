import {observeCatalogUiCutover} from '../../../../../../apps/web/browser-acceptance/catalog-ui-cutover-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeCatalogUiCutover();}};}
