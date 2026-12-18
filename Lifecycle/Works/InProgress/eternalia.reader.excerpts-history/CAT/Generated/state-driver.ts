import { observeReaderExcerptsHistory } from '../../../../../../apps/web/browser-acceptance/reader-excerpts-history-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeReaderExcerptsHistory();} }; }
