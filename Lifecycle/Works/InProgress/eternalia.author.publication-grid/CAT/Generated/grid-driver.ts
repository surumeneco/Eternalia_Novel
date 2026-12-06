import { observePublicationGrid } from '../../../../../../apps/web/browser-acceptance/publication-grid-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observePublicationGrid();} }; }
