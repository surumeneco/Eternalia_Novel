import {observeNavigation} from './navigation-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return (await observeNavigation()).output;}};}
