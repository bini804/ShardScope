'use strict';
// Deterministic, non-cryptographic 32-bit routing hash.
function position(text) {
  let h = 2166136261;
  for (let i=0;i<text.length;i++) h = Math.imul(h ^ text.charCodeAt(i),16777619);
  h = Math.imul(h ^ (h>>>16),0x85ebca6b);
  h = Math.imul(h ^ (h>>>13),0xc2b2ae35);
  return (h ^ (h>>>16)) >>> 0;
}

function makeRing(nodes,copies) {
  const ring = [];
  for (let id=0;id<nodes;id++) {
    for (let v=0;v<copies;v++) ring.push({id,at:position('server/'+id+'/'+v)});
  }
  return ring.sort((a,b) => a.at-b.at || a.id-b.id);
}

// The first clockwise token owns the key, wrapping back to the start.
function owner(ring,at) {
  let lo = 0, hi = ring.length;
  while (lo<hi) {
    const mid = (lo+hi)>>>1;
    if (ring[mid].at<at) lo=mid+1;
    else hi=mid;
  }
  return ring[lo===ring.length ? 0 : lo].id;
}

function trace(state,key) {
  const hash = position(key);
  return {key,hash,from:owner(state.before,hash),to:owner(state.after,hash),
    oldModulo:hash%state.nodes,newModulo:hash%(state.nodes+state.change)};
}

function compare(nodes,change,copies,count) {
  if (![nodes,copies,count].every(Number.isInteger) || nodes<2 || nodes>8 ||
    ![-1,1].includes(change) || copies<1 || copies>128 || count<1 || count>50000)
    throw Error('Use 2–8 servers, 1–128 tokens per server and 1–50,000 keys.');
  const size = nodes+change;
  const result = {nodes,change,copies,count,before:makeRing(nodes,copies),after:makeRing(size,copies),
    oldLoad:Array(nodes).fill(0),load:Array(size).fill(0),moved:0,modMoved:0,examples:[]};
  for (let i=0;i<count;i++) {
    const row = trace(result,'item-'+i);
    result.oldLoad[row.from]++;
    result.load[row.to]++;
    if (row.from!==row.to) result.moved++;
    if (row.oldModulo!==row.newModulo) result.modMoved++;
    if (i<50) result.examples.push(row);
  }
  result.peakRatio = Math.max(...result.load)*size/count;
  return result;
}
if (typeof module!=='undefined') module.exports = {position,makeRing,owner,trace,compare};
