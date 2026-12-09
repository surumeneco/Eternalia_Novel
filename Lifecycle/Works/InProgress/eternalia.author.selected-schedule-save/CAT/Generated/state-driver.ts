import { observeSelectedScheduleSave } from '../../../../../../apps/web/browser-acceptance/selected-schedule-save-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeSelectedScheduleSave();}};}
