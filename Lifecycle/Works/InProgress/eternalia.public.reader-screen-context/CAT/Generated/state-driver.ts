import { observeReaderScreenContext } from '../../../../../../apps/web/browser-acceptance/reader-screen-context-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeReaderScreenContext();}};}
