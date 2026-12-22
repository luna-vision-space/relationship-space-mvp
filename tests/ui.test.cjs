const {test}=require('node:test'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
function setup(){
  let html='';const root={set innerHTML(v){html=v},addEventListener(){}};
  const storage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
  const c=vm.createContext({document:{querySelector:()=>root},localStorage:storage,sessionStorage:storage,location:{hash:'',pathname:'/',origin:'https://example.test'},window:{scrollTo(){}},fetch:async()=>({ok:true,json:async()=>({url:null,key:null,ai:false})}),URLSearchParams,structuredClone,setTimeout,clearTimeout,crypto:require('crypto').webcrypto,console});
  for(const f of ['questions','en','astro','logic','app'])vm.runInContext(fs.readFileSync('public/'+f+'.js','utf8'),c,{filename:f});
  return{run:s=>vm.runInContext(s,c),html:()=>html};
}
test('main routes render in both languages',()=>{const c=setup();for(const lang of ['ru','en'])for(const p of ['home','partners','connection','compat','profile','astro','journal','auth']){c.run('lang='+JSON.stringify(lang)+';go('+JSON.stringify(p)+')');assert.ok(c.html().length>700,p)}});
test('mixed card deck is unique; two taps reveal a card',()=>{const c=setup();c.run("startGame(3);action('tap-card',{});action('tap-card',{})");assert.ok(c.run('game.ready===2&&new Set(game.ids).size===36'));assert.ok(!c.html().includes('Теперь очередь партнёра'));});
test('fictional example has confirmed matches, differences, unknowns and async prompts',async()=>{const c=setup();await c.run("action('sample',{})");assert.ok(c.html().includes('Карта совместимости'));assert.ok(c.run('space().id==="fictional-example"'));c.run("go('connection')");assert.ok(c.html().includes('close-online'));});
