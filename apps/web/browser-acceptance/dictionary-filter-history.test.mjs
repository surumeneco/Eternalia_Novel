import test from 'node:test';
import assert from 'node:assert/strict';
import {observeDictionaryFilterHistory} from './dictionary-filter-history-observer.mjs';
test('R15: dictionary query and POS restoration, same-sense filter and public scope',{timeout:360000},async()=>{for(const [key,value] of Object.entries(await observeDictionaryFilterHistory()))assert.equal(value,true,key);});
