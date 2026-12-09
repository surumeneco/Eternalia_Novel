import test from 'node:test';
import assert from 'node:assert/strict';
import {observeChapterSaveFeedback} from './chapter-save-feedback-observer.mjs';
test('E04: manual and automatic save feedback stays truthful and concise',{timeout:360000},async()=>{for(const [key,value] of Object.entries(await observeChapterSaveFeedback()))assert.equal(value,true,key);});
