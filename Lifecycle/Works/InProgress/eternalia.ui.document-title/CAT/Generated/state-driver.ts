import {observeDocumentTitle} from '../../../../../../apps/web/browser-acceptance/document-title-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeDocumentTitle();}};}
