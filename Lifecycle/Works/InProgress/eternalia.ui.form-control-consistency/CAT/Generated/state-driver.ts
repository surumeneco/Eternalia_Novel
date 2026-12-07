import { observeFormControlConsistency } from '../../../../../../apps/web/browser-acceptance/form-control-consistency-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeFormControlConsistency();}};}
