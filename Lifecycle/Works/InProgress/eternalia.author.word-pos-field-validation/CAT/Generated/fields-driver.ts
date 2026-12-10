import { observeWordPosFields } from '../../../../../../apps/web/browser-acceptance/word-pos-field-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeWordPosFields();}};}
