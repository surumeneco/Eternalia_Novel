import test from 'node:test';
import assert from 'node:assert/strict';
import { observeWordClassGuidance } from './word-class-guidance-observer.mjs';
test('word class guidance: one notice, canonical management and preserved input',{timeout:360000},async()=>{const observed=await observeWordClassGuidance();for(const [key,value] of Object.entries(observed))assert.equal(value,true,key);});
