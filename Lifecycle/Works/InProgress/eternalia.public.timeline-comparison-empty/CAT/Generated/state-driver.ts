import {observeTimelineComparisonEmpty} from '../../../../../../apps/web/browser-acceptance/timeline-comparison-empty-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeTimelineComparisonEmpty();}};}
