import { observeReaderLanguageFollowing } from '../../../../../../apps/web/browser-acceptance/reader-language-following-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeReaderLanguageFollowing();}};}
