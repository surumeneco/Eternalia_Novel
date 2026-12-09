import { observeWordClassGuidance } from '../../../../../../apps/web/browser-acceptance/word-class-guidance-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeWordClassGuidance();}};}
