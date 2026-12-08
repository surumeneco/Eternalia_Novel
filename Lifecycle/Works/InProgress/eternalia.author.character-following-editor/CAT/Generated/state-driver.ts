import { observeCharacterFollowingEditor } from '../../../../../../apps/web/browser-acceptance/character-following-editor-observer.mjs';
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(){return await observeCharacterFollowingEditor();}};}
