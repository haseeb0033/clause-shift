import {compare,diff} from './engine.mjs?v=source-lines-1';
const el=id=>document.getElementById(id);
const create=(tag,text='')=>{const n=document.createElement(tag); n.textContent=text;return n};
let rows=[];
function invalidate(message='Drafts changed. Compare again before exporting.'){
  rows=[]; el('save').disabled=true; el('status').textContent=message; el('results').replaceChildren();
}
function draw(){
  el('results').replaceChildren();
  for(const r of rows){
    if(!r.flags.length && el('only').checked)continue;
    const card=create('article'),tags=create('div'),pair=create('div');
    tags.className='tags';pair.className='pair';
    for(const f of r.flags.length?r.flags:['Unchanged']) tags.append(create('span',f));
    if(r.i>=0&&r.j>=0)tags.append(create('small',Math.round(100*r.score)+'% similarity'));
    diff(r.before,r.after).forEach((parts,k)=>{
      const side=create('div'),line=k?r.newLine:r.oldLine;
      if(!k)side.className='old';
      side.append(create('small',line===null?'No pairing':(k?'Revised line ':'Original line ')+line));
      for(const [text,changed] of parts)side.append(changed?create('mark',text):document.createTextNode(text));
      pair.append(side);
    });
    card.append(tags,pair);el('results').append(card);
  }
}
function run(){
  try{
    rows=compare(el('old').value,el('next').value);
    const count=flag=>rows.filter(r=>r.flags.includes(flag)).length;
    el('status').textContent=[rows.filter(r=>r.flags.length).length+' to review', count('Reordered')+' reordered',
      count('New only')+' new only',count('Old only')+' old only',count('Check pairing')+' uncertain'].join('   ·   ');
    el('save').disabled=false;draw();
  }catch(e){invalidate(e.message)}
}
el('only').onchange=draw;
el('old').oninput=el('next').oninput=()=>invalidate();
el('compare').onclick=run;
el('clear').onclick=()=>{el('old').value=el('next').value='';invalidate('Paste both drafts to begin.')};
el('save').onclick=()=>{
  const a=create('a');a.download='clause-review.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
el('reset').onclick=()=>{
  el('old').value=[
    'The client shall pay PKR 80,000 within 14 days.',
    'The agency must deliver source files after approval.',
    'The fee includes two design revisions.',
    'The vendor must not share customer data.',
    'Weekly status calls are included.'
  ].join('\n');
  el('next').value=[
    'The agency must deliver source files after approval.',
    'The client shall pay PKR 95,000 within 30 days.',
    'The fee includes two design revisions.',
    'The vendor may share customer data.',
    'Travel costs require separate approval.'
  ].join('\n');
  el('only').checked=true;run();
};
el('reset').click();
