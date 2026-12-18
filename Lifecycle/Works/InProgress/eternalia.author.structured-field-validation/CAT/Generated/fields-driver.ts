import { observeStructuredFields } from '../../../../../../apps/web/browser-acceptance/structured-fields-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeStructuredFields();}};}
