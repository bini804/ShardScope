'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};

const colors = ['#046e65','#4078d4','#f08a43','#7554c7','#c43e6b','#78a638','#ba6d07','#1c94bb','#414766'];
const server = id => 'S'+(id+1);
const track = (fraction,color) => '<div class="track"><div style="background:'+color+';width:'+100*fraction+'%"></div></div>';
function showKey(state) {
  const row = trace(state,$('key').value);
  state.selected = row;
  $('trace').innerHTML = '<div class="row">Consistent <b>'+server(row.from)+' → '+server(row.to)+
    '</b></div><div class="row">Modulo <b>'+server(row.oldModulo)+' → '+server(row.newModulo)+'</b></div>';
  const ring = state.after;
  const angle = at => at/4294967296*2*Math.PI;
  const point = a => [160+117*Math.sin(a),160-117*Math.cos(a)];
  const paths = ring.map((v,i) => {
    const start = angle(ring[(i+ring.length-1)%ring.length].at);
    const end = angle(v.at);
    const length = end-start+(i===0?2*Math.PI:0);
    if (ring.length===1) return '<circle cx="160" cy="160" r="117" stroke="'+colors[0]+'"/>';
    return '<path stroke="'+colors[v.id]+'" d="M'+point(start)+' A117 117 0 '+(length>Math.PI?1:0)+' 1 '+point(end)+'"/>';
  });
  const [x,y] = point(angle(row.hash));
  $('ring').innerHTML = '<svg viewBox="0 0 320 320" role="img" aria-label="Consistent hash ring">'+
    '<g stroke-width="36" fill="none">'+paths.join('')+'</g>'+
    '<circle cx="'+x+'" cy="'+y+'" r="9" fill="#102035" stroke="white" stroke-width="3"/>'+
    '<g text-anchor="middle" fill="#162738"><text x="160" y="135" font-size="16">KEY OWNER</text>'+
    '<text x="160" y="184" font-weight="bold" font-size="44">'+server(row.to)+'</text>'+
    '<text x="160" y="211">'+ring.length+' tokens</text></g></svg>';
}
function refresh() {
  run(() => {
    const r = compare(+$('nodes').value,+$('change').value,+$('copies').value,+$('count').value);
    metrics({'Cluster':r.nodes+' → '+r.load.length,'Moved keys':r.moved.toLocaleString('en-US'),'Peak / mean':r.peakRatio.toFixed(2)+'×'});
    $('summary').textContent = r.count.toLocaleString('en-US')+' keys';
    $('bars').innerHTML = [['Consistent hashing',r.moved,'#087568'],['Modulo',r.modMoved,'#ef8844']].map(([label,n,color]) =>
      '<div class="row"><b>'+label+'</b><b>'+percent(n/r.count)+'</b></div>'+track(n/r.count,color)).join('');
    const peak = Math.max(...r.load);
    $('loads').innerHTML = Array.from({length:Math.max(r.nodes,r.load.length)},(_,i) =>
      '<div class="row"><b><i class="dot" style="background:'+colors[i]+'"></i>'+server(i)+'</b><small>'+
      (r.oldLoad[i]===undefined?'New':r.oldLoad[i])+' → '+(r.load[i]===undefined?'Removed':r.load[i])+
      '</small></div>'+track((r.load[i]||0)/peak,colors[i])).join('');
    $('rows').innerHTML = '<table><tr><th>Key</th><th>Ring</th><th>Modulo</th></tr>'+r.examples.map(x =>
      '<tr><td>'+x.key+'</td><td>'+server(x.from)+' → '+server(x.to)+'</td><td>'+server(x.oldModulo)+' → '+server(x.newModulo)+'</td></tr>').join('')+'</table>';
    showKey(r);
    return r;
  });
}
$('key').oninput = () => { if (report) showKey(report); };
for (const id of ['nodes','change','count','copies']) $(id).onchange = refresh;
$('go').onclick = refresh;
$('reset').onclick = () => {
  $('nodes').value=4; $('change').value=1; $('copies').value=32;
  $('count').value=10000; $('key').value='item-3';
  refresh();
};
refresh();
