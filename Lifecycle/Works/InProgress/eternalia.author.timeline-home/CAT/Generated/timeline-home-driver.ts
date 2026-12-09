import {observeHome} from './timeline-home-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeHome();}};}
