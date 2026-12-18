import {observeGrid} from './grid-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeGrid();}};}
