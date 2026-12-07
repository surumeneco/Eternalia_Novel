import { observePublicChildSummaries } from '../../../../../../apps/web/browser-acceptance/public-child-summaries-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observePublicChildSummaries();} }; }
