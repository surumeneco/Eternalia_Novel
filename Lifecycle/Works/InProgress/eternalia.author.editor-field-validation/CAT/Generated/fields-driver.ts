import {observeFields} from './fields-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return (await observeFields()).output;}};}
