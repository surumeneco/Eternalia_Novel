import {observeProse} from './prose-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return observeProse();}};}
