import { observeDialogTargetLayout } from '../../../../../../apps/web/browser-acceptance/dialog-target-layout-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeDialogTargetLayout();}};}
