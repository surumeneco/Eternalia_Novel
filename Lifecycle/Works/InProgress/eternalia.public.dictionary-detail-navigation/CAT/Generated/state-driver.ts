import {observeDictionaryDetailNavigation} from '../../../../../../apps/web/browser-acceptance/dictionary-detail-navigation-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeDictionaryDetailNavigation();}};}
