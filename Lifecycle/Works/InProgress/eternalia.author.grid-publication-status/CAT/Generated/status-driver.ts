import {observeStatus} from './status-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeStatus();}};}
