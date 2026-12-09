import { observeOrderRoute } from '../../../../../../apps/web/browser-acceptance/order-route-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeOrderRoute();} }; }
