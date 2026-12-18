import { observeReaderRoute } from '../../../../../../apps/web/browser-acceptance/reader-route-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeReaderRoute();} }; }
