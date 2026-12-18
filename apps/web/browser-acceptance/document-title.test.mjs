import test from 'node:test';
import assert from 'node:assert/strict';
import {observeDocumentTitle} from './document-title-observer.mjs';
test('R-04/R-10: document titles identify the authorized screen across SSR, navigation and locale',{timeout:360000},async()=>{for(const [key,value] of Object.entries(await observeDocumentTitle()))assert.equal(value,true,key);});
