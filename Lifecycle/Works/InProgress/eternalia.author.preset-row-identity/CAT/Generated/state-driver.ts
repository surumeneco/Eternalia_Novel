import { observePresetRowIdentity } from '../../../../../../apps/web/browser-acceptance/preset-row-identity-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observePresetRowIdentity();}};}
