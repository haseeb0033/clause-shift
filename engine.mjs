// Lexical features are fitted only to the two drafts in this session.
const aliases = new Map(Object.entries({
  fees:'fee', charges:'fee', cost:'fee', price:'fee', compensation:'fee',
  supplier:'vendor', contractor:'vendor', agency:'vendor', customer:'client',
  terminate:'cancel', cancellation:'cancel', termination:'cancel',
  payment:'pay', payments:'pay', paid:'pay', deliverables:'delivery',
  revisions:'revision', changes:'revision', edits:'revision',
  shall:'must', required:'must', approval:'approve', accepted:'approve'
}));
const words = s => s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}]+|\p{N}+/gu) || [];
function features(s) {
  const tokens = words(s).filter(t=>!['a','an','the','of','for','by','to','in','on','is'].includes(t))
    .map(t=>aliases.get(t) || t);
  const f = new Map();
  const add = (t,w)=>f.set(t,(f.get(t)||0)+w);
  tokens.forEach((t,i)=>{
    if (/^\p{N}/u.test(t)) { add('#',.12); return; }
    if (['usd','pkr','eur','gbp','rs'].includes(t)) { add('currency',.3); return; }
    add(t,1);
    if(i) add(tokens[i-1]+' '+t,.45);
    for(let j=0;j+3<=t.length;j++) add(':'+t.slice(j,j+3),.24);
  });
  return f;
}

export function matrix(a,b) {
  const docs = [...a,...b].map(features), df = new Map();
  for(const d of docs) for(const k of d.keys()) df.set(k,(df.get(k)||0)+1);
  for(const d of docs) {
    for(const [k,v] of d) d.set(k,v*(1+Math.log((1+docs.length)/(1+df.get(k)))));
    const norm = Math.sqrt([...d.values()].reduce((s,v)=>s+v*v,0));
    for(const [k,v] of d) d.set(k,v/norm);
  }
  return a.map((s,i)=>b.map((t,j)=>{
    if(s===t) return 1;
    let sum=0;
    for(const [k,v] of docs[i]) sum+=v*(docs[a.length+j].get(k)||0);
    return Math.min(1,sum);
  }));
}

// Rectangular Hungarian assignment with one no-match option per source.
export function assign(scores, floor) {
  const n=scores.length, m=scores[0].length+n;
  const zeros=()=>Array(m+1).fill(0);
  const u=zeros(),v=zeros(),p=zeros(),prev=zeros();
  for(let i=1;i<=n;i++){
    p[0]=i;
    const dist=zeros().fill(Infinity), seen=zeros();
    let j=0;
    do{
      seen[j]=1;
      const row=p[j];
      let step=Infinity,next=0;
      for(let k=1;k<=m;k++) if(!seen[k]){
        const cost=1-(scores[row-1][k-1]??floor)-u[row]-v[k];
        if(cost<dist[k]){dist[k]=cost;prev[k]=j;}
        if(dist[k]<step){step=dist[k];next=k;}
      }
      for(let k=0;k<=m;k++){
        if(seen[k]){u[p[k]]+=step;v[k]-=step;} else dist[k]-=step;
      }
      j=next;
    }while(p[j]);
    do{const k=prev[j];p[j]=p[k];j=k;}while(j);
  }
  const out=Array(n).fill(-1);
  for(let k=1;k<=m-n;k++) if(p[k]) out[p[k]-1]=k-1;
  return out;
}

export function align(a,b,floor=.38){
  const sim=matrix(a,b);
  const mapping=assign(sim,floor);
  return mapping.map((j,i)=>{
    const score=sim[i][j]??0;
    const rival=Math.max(0,...sim[i].filter((_,k)=>k!==j),
      ...sim.map((row,k)=>k===i?0:row[j]??0));
    return {i,j:score>floor?j:-1,score,uncertain:score>floor && (score-rival<.09 || score<.54)};
  });
}

function lines(s){
  const arr=s.split(/\r?\n/).map((t,k)=>({text:t.trim(),line:k+1})).filter(r=>r.text);
  if(!arr.length||arr.length>100||arr.some(r=>r.text.length>600))
    throw Error('Each draft needs 1–100 nonempty lines, up to 600 characters each.');
  return arr;
}

export function compare(oldText,newText) {
  const oldRows=lines(oldText), newRows=lines(newText);
  const a=oldRows.map(r=>r.text), b=newRows.map(r=>r.text), links=align(a,b);
  const used=new Set(links.map(l=>l.j));
  const rows=links.map(({i,j,score,uncertain})=>{
    const before=a[i],after=b[j]||'',flags=[];
    if(j<0) flags.push('Old only');
    else {
      if(uncertain) flags.push('Check pairing');
      if(links.some(l=>l.j>=0 && (l.i-i)*(l.j-j)<0)) flags.push('Reordered');
      for(const [name,re] of [
        ['Amount or quantity',/[-+]?\p{N}+(?:[.,]\p{N}+)*%?|\b(?:pkr|rs|usd|eur|gbp)\b|[$£€]/giu],
        ['Time',/\b(?:business|calendar|hours?|days?|weeks?|months?|years?|before|after)\b/gi],
        ['Obligation',/\b(?:may|must|shall|will|required|optional|can|should)\b/gi],
        ['Exception',/\b(?:no|not|never|unless|except|without|cannot|excluded|only)\b|n['’]t\b/gi]
      ]) if(String(before.match(re)).toLowerCase()!==String(after.match(re)).toLowerCase()) flags.push(name);
      if(before!==after && !flags.some(f=>!['Check pairing','Reordered'].includes(f))) flags.push('Edited');
    }
    return {i,j,oldLine:oldRows[i].line,newLine:j<0?null:newRows[j].line,before,after,score,flags};
  });
  b.forEach((after,j)=>{if(!used.has(j)) rows.push({i:-1,j,oldLine:null,newLine:newRows[j].line,before:'',after,flags:['New only']});});
  return rows;
}

// Word-level longest common subsequence with whitespace preserved.
export function diff(a,b){
  const split=s=>s.match(/\s+|[\p{L}\p{M}\p{N}]+|[^\s]/gu)||[];
  const x=split(a),y=split(b), d=Array.from({length:x.length+1},()=>new Uint16Array(y.length+1));
  for(let i=x.length-1;i>=0;i--) for(let j=y.length-1;j>=0;j--)
    d[i][j]=x[i]===y[j]?1+d[i+1][j+1]:Math.max(d[i+1][j],d[i][j+1]);
  let i=0,j=0;
  const out=[[],[]];
  while(i<x.length||j<y.length){
    if(x[i]===y[j]){out[0].push([x[i++],false]);out[1].push([y[j++],false]);}
    else if(j===y.length || (i<x.length && d[i+1][j]>=d[i][j+1])) out[0].push([x[i++],true]);
    else out[1].push([y[j++],true]);
  }
  return out;
}
