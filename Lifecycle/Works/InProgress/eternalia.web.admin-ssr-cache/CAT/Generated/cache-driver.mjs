import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
// Invoke the real TypeScript middleware on real HTTP requests. Only the three
// Nitro auto-imports are adapted to Node's equivalent request/response API.
export async function requestCacheHeader(path, method='GET') {
  const old = Object.fromEntries(['defineEventHandler','getRequestURL','setResponseHeader'].map(k=>[k,globalThis[k]]));
  globalThis.defineEventHandler = handler=>handler;
  globalThis.getRequestURL = event=>new URL(event.node.req.url,'http://127.0.0.1');
  globalThis.setResponseHeader = (event,name,value)=>event.node.res.setHeader(name,value);
  let server;
  try {
    const imported = createRequire(import.meta.url)('../../../../../../apps/web/server/middleware/public-ssr-no-store.ts');
    const handler = imported.default ?? imported;
    server=createServer((req,res)=>{
      try {handler({method:req.method,node:{req,res}});res.end('ok');}
      catch(error){res.statusCode=500;res.end(String(error));}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    const response=await fetch('http://127.0.0.1:'+server.address().port+path,{method});
    assert.equal(response.status,200,'middleware invocation must succeed');
    const value=response.headers.get('cache-control');
    await response.text();
    return value;
  } finally {
    if(server?.listening) await new Promise(resolve=>server.close(resolve));
    for(const [k,v] of Object.entries(old)) {if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
  }
}
export function createDriver(){return {
  async prepare(){},async observeState(){return {};},
  async trigger(name,input){assert.equal(name,'管理HTML要求');const path=input['入力.経路']==='管理ホーム'?'/admin':'/admin/series/example';const value=await requestCacheHeader(path,input['入力.方法']);console.log('A-X16 actual HTTP Cache-Control:',value);return {'出力.Cache-Control':value};}
};}
