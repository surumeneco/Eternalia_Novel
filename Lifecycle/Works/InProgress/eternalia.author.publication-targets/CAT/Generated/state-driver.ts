import { observePublicationTargets } from '../../../../../../apps/web/browser-acceptance/publication-targets-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observePublicationTargets();} }; }
