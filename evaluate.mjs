import {align,matrix} from './engine.mjs';
// Synthetic draft pairs. Each target index is zero-based, -1 means removed.
const cases=[
 [['Design fee PKR 15000','Hosting fee PKR 900','Support ends after 90 days','Free onboarding'],
 ['Setup deposit required','Support ends after 30 days','Design fee USD 200','Hosting fee PKR 1200'],[2,3,1,-1]],
 [['Vendor shall deliver designs','Vendor shall deliver designs in June','Client pays tax'],
 ['Vendor shall deliver designs in June','Vendor must deliver final designs','Customer pays tax'],[1,0,2]],
 [['Keep all records confidential','Client may cancel after seven days','Export PDF and SVG'],
 ['Export PDF only','Never disclose documents','Customer may terminate after 14 days'],[1,2,0]],
 [['Insurance included','Pay within 15 days','Training included'],
 ['Insurance excluded','Travel included','Pay within 15 days'],[0,2,-1]],
 [['Agency must not share files','Send monthly reports','Send weekly reports','No overtime'],
 ['Send weekly progress reports','Agency may share files','No overtime','Send monthly reports'],[1,3,0,2]],
 [['Delivery via courier','Fee includes three edits','Net 30'],
 ['Delivery via courier','Price includes two revisions','Net 60'],[0,1,2]]
];
const results={};
for(const mode of ['position','greedy','global']){
 let correct=0,proposed=0,expected=0;
 for(const [a,b,gold] of cases){
   const used=new Set();
   const guess=mode==='global'?align(a,b).map(x=>x.j):matrix(a,b).map((row,i)=>{
     if(mode==='position')return i<b.length?i:-1;
     let best=-1;
     row.forEach((s,j)=>{if(!used.has(j)&&s>(row[best]??.38))best=j});
     used.add(best);return best;
   });
   gold.forEach((j,i)=>{
     expected+=Number(j>=0);proposed+=Number(guess[i]>=0);
     correct+=Number(j>=0&&guess[i]===j);
   });
 }
 results[mode]={correct,proposed,expected,precision:correct/proposed,recall:correct/expected,f1:2*correct/(expected+proposed)};
}
console.log(JSON.stringify(results,null,2));
