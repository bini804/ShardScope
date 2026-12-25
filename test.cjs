'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {compare,owner,makeRing,trace} = require('./engine.js');
test('clockwise boundaries wrap correctly',()=>{
  const ring=[{at:10,id:0},{at:100,id:1}];
  assert.deepEqual([0,10,11,100,101].map(x=>owner(ring,x)),[0,0,1,1,0]);
});
test('increasing cluster preserves all old tokens',()=>{
  assert.deepEqual(makeRing(5,32).filter(x=>x.id<4),makeRing(4,32));
});
for (const direction of [1,-1]) test('minimal movement for change '+direction,()=>{
  for (let n=2;n<=8;n++) {
    const r=compare(n,direction,8,1000);
    assert.equal(r.load.reduce((a,b)=>a+b),1000);
    for(let i=0;i<1000;i++){
      const x=trace(r,'item-'+i);
      if(x.from!==x.to) assert.equal(direction===1?x.to:x.from,direction===1?n:n-1);
    }
  }
});
test('all keys are owned by the only survivor',()=>assert.deepEqual(compare(2,-1,1,100).load,[100]));
test('invalid cluster sizes fail',()=>assert.throws(()=>compare(1,1,10,10)));
test('sample and trace agree',()=>{
  const r=compare(4,1,32,10000);
  assert.deepEqual(r.examples[42],trace(r,'item-42'));
  assert.ok(r.moved<r.modMoved);
});
