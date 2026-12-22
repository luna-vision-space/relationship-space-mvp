const {test}=require('node:test');const assert=require('node:assert/strict');const {chart,aspects}=require('../public/astro.js');
test('missing timezone is not silently assumed',()=>assert.equal(chart({birth:'1998-07-10'}),null));
test('positions are finite; sun in Cancer on July 10',()=>{const c=chart({birth:'1998-07-10',time:'12:00',tz:0});assert.equal(c.length,9);c.forEach(n=>assert.ok(Number.isFinite(n)&&n>=0&&n<360));assert.ok(c[0]>90&&c[0]<120);});
test('unknown birth time excludes lunar aspects',()=>{const a=chart({birth:'1990-01-01',tz:9});assert.ok(aspects(a,a,false,false).every(x=>x.i!==1&&x.j!==1));});
