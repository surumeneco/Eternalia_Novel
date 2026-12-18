import { observePublicScopedRead } from '../../../../../../apps/api/http-acceptance/public-scoped-read-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observePublicScopedRead();}};}
