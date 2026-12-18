import { observePublicationRoute } from '../../../../../../apps/web/browser-acceptance/publication-route-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observePublicationRoute();} }; }
