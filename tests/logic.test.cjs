const {test}=require('node:test');const assert=require('node:assert/strict');const {compareAnswers}=require('../public/logic.js');
const groups=[{name:'Test',qs:[['a','Q',['a','b']],['b','Q',['a','b']],['c','Q',['a','b']]]}];
test('missing and provisional values are distinct; confirmed overrides draft',()=>{const result=compareAnswers(groups,{a:{choice:0},b:{choice:1}},{a:{choice:1}},{a:{choice:0},b:{choice:1}})[0];assert.equal(result.discuss,1);assert.equal(result.aligned,1);assert.equal(result.unknown,1);assert.equal(result.provisional,1);assert.equal(result.rows[0].provisional,false);});
test('invalid answer values are unknown',()=>assert.equal(compareAnswers(groups,{a:{choice:99}},{a:{choice:99}})[0].unknown,3));
