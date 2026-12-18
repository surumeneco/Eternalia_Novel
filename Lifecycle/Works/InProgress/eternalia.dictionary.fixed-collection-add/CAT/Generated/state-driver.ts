import { observeFixedCollectionAdd } from '../../../../../../apps/web/browser-acceptance/fixed-collection-add-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeFixedCollectionAdd();} }; }
