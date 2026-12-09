import test from 'node:test';
import assert from 'node:assert/strict';
import {observeDictionaryDetailNavigation} from './dictionary-detail-navigation-observer.mjs';
test('R16/R17: language and grammar navigation preserves public boundaries',{timeout:360000},async()=>{for(const [key,value] of Object.entries(await observeDictionaryDetailNavigation()))assert.equal(value,true,key);});
