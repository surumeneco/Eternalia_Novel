import test from 'node:test';
import assert from 'node:assert/strict';
import {observeTimelineComparisonEmpty} from './timeline-comparison-empty-observer.mjs';
test('R19: public timeline distinguishes no comparable year from no events and preserves links and year zero',{timeout:180000},async()=>{for(const [key,value] of Object.entries(await observeTimelineComparisonEmpty()))assert.equal(value,true,key);});
