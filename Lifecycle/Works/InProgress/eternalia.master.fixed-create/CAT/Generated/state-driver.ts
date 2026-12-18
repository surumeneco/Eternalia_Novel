import { observeMasterFixedCreate } from '../../../../../../apps/web/browser-acceptance/master-fixed-create-observer.mjs';
export function createDriver() { return { async prepare(){}, async observeState(){return {};}, async trigger(){return await observeMasterFixedCreate();} }; }
