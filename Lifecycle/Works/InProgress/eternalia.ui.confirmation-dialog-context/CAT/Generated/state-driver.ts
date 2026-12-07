import { observeConfirmationDialogContext } from '../../../../../../apps/web/browser-acceptance/confirmation-dialog-context-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeConfirmationDialogContext();}};}
