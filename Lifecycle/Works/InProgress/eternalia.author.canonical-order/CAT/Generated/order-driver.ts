import { observeCanonicalOrder } from '../../../../../../apps/web/browser-acceptance/canonical-order-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeCanonicalOrder();} }; }
