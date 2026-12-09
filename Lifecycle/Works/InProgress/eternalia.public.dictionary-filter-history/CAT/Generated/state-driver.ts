import {observeDictionaryFilterHistory} from '../../../../../../apps/web/browser-acceptance/dictionary-filter-history-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeDictionaryFilterHistory();}};}
