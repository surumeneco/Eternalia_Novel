/** Isolated actual Vue SFC + Chromium observer. Nuxt auto-imports and locale
 * are supplied by the harness; no API/DB or full Nuxt UI is emulated/proved. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parse, compileScript } from '@vue/compiler-sfc';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const app = fileURLToPath(new URL('../../../../../../apps/web/app/', import.meta.url));
const source = `import { createApp, h, ref, nextTick } from 'vue';
import LanguageStructureEditor from '~/components/LanguageStructureEditor.vue';
import WordMeaningsEditor from '~/components/WordMeaningsEditor.vue';
window.mountEditor = (f) => {
 const characters = ref(JSON.stringify(f.characters)), classes = ref(JSON.stringify(f.classes)), meanings = ref(JSON.stringify(f.meanings));
 const notifications = [];
 const set = (key, state, value) => { notifications.push(key); state.value = value; };
 createApp({setup(){return () => f.target === '文字'
   ? h(LanguageStructureEditor,{characters:characters.value,wordClasses:classes.value,'onUpdate:characters':v=>set('characters',characters,v),'onUpdate:wordClasses':v=>set('classes',classes,v)})
   : h(WordMeaningsEditor,{modelValue:meanings.value,languages:f.languages,words:f.words,wordClasses:f.choices,'onUpdate:modelValue':v=>set('meanings',meanings,v)})}}).mount('#root');
 window.readEditor = async () => {await nextTick();await nextTick();return {characters:JSON.parse(characters.value),classes:JSON.parse(classes.value),meanings:JSON.parse(meanings.value),notifications:[...notifications]};};
};`;
let cachedBundle;
async function bundle() {
  if (cachedBundle) return cachedBundle;
  const result = await build({ stdin: { contents: source, resolveDir: app, sourcefile: 'cat-editor-entry.ts', loader: 'ts' },
    absWorkingDir:app, bundle:true, format:'iife', platform:'browser', write:false, logLevel:'silent',
    define:{ 'process.env.NODE_ENV':'"development"', __VUE_OPTIONS_API__:'true', __VUE_PROD_DEVTOOLS__:'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false' },
    plugins:[{name:'actual-vue-components', setup(b) {
      b.onResolve({filter:/^~\//},args=>b.resolve(resolve(app,args.path.slice(2)),{kind:args.kind,resolveDir:args.resolveDir}));
      b.onLoad({filter:/\.vue$/},async args=>{
        const {descriptor,errors}=parse(await readFile(args.path,'utf8'),{filename:args.path});
        assert.deepEqual(errors,[]);
        const script=compileScript(descriptor,{id:args.path,inlineTemplate:true});
        // Nuxt auto-import context only. The product SFC's state, template,
        // handlers, watchers and emits are compiled without rewriting them.
        return {contents:`import { ref, watch, computed, nextTick } from 'vue';\nconst useUiLocale=()=>({t:key=>key});\n${script.content}`,loader:'ts',resolveDir:resolve(args.path,'..')};
      });
    }}],
  });
  cachedBundle=result.outputFiles[0].text;
  return cachedBundle;
}
function fixture(target,length) {
  const ids=Array.from({length:target==='文字'?length:3},()=>randomUUID());
  const characters=ids.map((id,i)=>({id,glyph:'glyph-'+i,pronunciation:'sound-'+i,canStart:i%2===0,canEnd:i%2!==0,nextIds:[ids[(i+1)%ids.length]]}));
  const classes=['noun','verb'].map(name=>({id:randomUUID(),name,description:name+' details'}));
  const languageId=randomUUID(), referenceIds=[randomUUID(),randomUUID()];
  const meanings=Array.from({length:target==='意味'?length:3},(_,i)=>({id:randomUUID(),partOfSpeechId:classes[i%2].id,definition:'definition-'+i,
    etymologies:Array.from({length:target==='語源'&&i===0?length:2},(_,j)=>({id:randomUUID(),languageId,wordId:referenceIds[j%2],note:`origin-${i}-${j}`}))}));
  return {target,characters,classes,meanings,languages:[{id:languageId,title:'Source'}],words:referenceIds.map((id,i)=>({id,title:'word-'+i,parentId:languageId})),choices:classes.map(({id,name})=>({id,title:name}))};
}
const collection=(draft,target)=>target==='文字'?draft.characters:target==='意味'?draft.meanings:draft.meanings[0].etymologies;
function otherCollections(draft,target) {
  const result={characters:draft.characters,classes:draft.classes,meanings:draft.meanings};
  if(target==='文字') delete result.characters;
  else if(target==='意味') delete result.meanings;
  else result.meanings=draft.meanings.map((m,i)=>i===0?{...m,etymologies:[]}:m);
  return result;
}
function sameMembers(before,after){return before.length===after.length && before.every(item=>isDeepStrictEqual(after.find(x=>x.id===item.id),item));}
export async function observeEditorOrder(target,position,last,direction) {
  const f=fixture(target,last+1);
  const executablePath=process.env.CAT_COMPONENT_CHROMIUM;
  const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];page.on('pageerror',error=>errors.push(String(error)));
    await page.setContent('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
    await page.addScriptTag({content:await bundle()});
    await page.evaluate(f=>window.mountEditor(f),f);
    const before=await page.evaluate(()=>window.readEditor());
    const rows=target==='文字'?page.locator('.language-structure > fieldset').first().locator('.symbol-entry'):
      target==='意味'?page.locator('.word-meanings > section.word-meaning'):
      page.locator('.word-meanings > section.word-meaning').first().locator('.word-origin');
    const valueSelector=target==='文字'?'input[data-field="glyph"]':target==='意味'?'textarea[data-field="description"]':'textarea[data-field="origin-note"]';
    const valueKey=target==='文字'?'glyph':target==='意味'?'definition':'note';
    const beforeList=collection(before,target);
    assert.equal(await rows.count(),last+1,'actual SFC must render all fixture rows');
    const selected=beforeList[position];
    assert.equal(await rows.nth(position).locator(valueSelector).inputValue(),selected[valueKey]);
    const suffix=direction==='前'?'orderMoveUpSuffix':'orderMoveDownSuffix';
    const row=rows.nth(position);
    // The meaning row contains nested origin controls; observe only its own header.
    const controls=target==='意味'?row.locator(':scope > .word-meaning-header'):row;
    const button=controls.getByRole('button',{name:new RegExp(suffix+'$')});
    const visible=await button.count()===1 && await button.isVisible();
    const enabled=visible && await button.isEnabled();
    if(enabled){await button.focus();await button.press('Enter');}
    const after=await page.evaluate(()=>window.readEditor());
    const afterList=collection(after,target);
    const rendered=await rows.locator(valueSelector).evaluateAll(els=>els.map(el=>el.value));
    const afterPosition=afterList.findIndex(x=>x.id===selected.id);
    const renderPosition=rendered.indexOf(selected[valueKey]);
    const focusRetained=enabled && renderPosition>=0 ? await rows.nth(renderPosition).evaluate(el=>el.contains(document.activeElement)) : null;
    assert.deepEqual(errors,[],'actual Vue runtime errors');
    return { output:{
      '出力.移動後位置':afterPosition,'出力.表示位置':renderPosition,'出力.操作表示':visible,'出力.操作可能':enabled,
      '出力.要素内容保持':sameMembers(beforeList,afterList),
      '出力.他要素順保持':isDeepStrictEqual(beforeList.filter(x=>x.id!==selected.id).map(x=>x.id),afterList.filter(x=>x.id!==selected.id).map(x=>x.id)),
      '出力.別配列保持':isDeepStrictEqual(otherCollections(before,target),otherCollections(after,target)),
      '出力.更新通知':after.notifications.length>before.notifications.length,
    }, focusRetained, notifications:after.notifications, beforeIds:beforeList.map(x=>x.id), afterIds:afterList.map(x=>x.id) };
  } finally {await browser.close();}
}
