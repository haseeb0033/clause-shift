import test from 'node:test';
import assert from 'node:assert/strict';
import {assign,compare,diff} from './engine.mjs';
test('global optimum over greedy',()=>assert.deepEqual(assign([[.92,.81],[.85,.1]],.38),[1,0]));
test('no forced match',()=>assert.deepEqual(assign([[.12]],.38),[-1]));
test('insertion alone does not imply reordering',()=>{
 const r=compare('tea\ncoffee','bread\ntea\ncoffee');
 assert.equal(r.filter(x=>x.flags.includes('Reordered')).length,0);
});
test('relocation',()=>assert.ok(compare('tea\ncoffee','coffee\ntea').every(r=>r.flags.includes('Reordered'))));
test('ambiguity',()=>assert.ok(compare('tax fee\ntax fee','tax fee')[0].flags.includes('Check pairing')));
test('negation',()=>assert.ok(compare('Vendor must not distribute data','Vendor must distribute data')[0].flags.includes('Exception')));
test('currency',()=>assert.ok(compare('Pay PKR 100','Pay USD 100')[0].flags.includes('Amount or quantity')));
test('unicode evidence',()=>{const pair=['رقم ۵۰۰!','رقم ۷۰۰!'];assert.deepEqual(diff(...pair).map(xs=>xs.map(x=>x[0]).join('')),pair)});
test('input limits',()=>{for(const x of ['', 'x'.repeat(601),'x\n'.repeat(101)])assert.throws(()=>compare(x,'a'))});

test('pasted line locations preserve blank lines and pairing ordinals',()=>{
 const r=compare('Design review.\n\nClient pays PKR 100.','Design review.\n\nClient pays PKR 200.').find(x=>x.i===1);
 assert.deepEqual([r.i,r.j,r.oldLine,r.newLine],[1,1,3,3]);
 const s=compare('Design review.\n\nClient pays PKR 100.','Design review.\nClient pays PKR 200.').find(x=>x.i===1);
 assert.deepEqual([s.i,s.j,s.oldLine,s.newLine],[1,1,3,2]);
});
test('unmatched source locations are explicit',()=>{
 const r=compare('tea\n\ncoffee','tea\n\nbread');
 assert.ok(r.some(x=>x.before==='coffee'&&x.newLine===null&&x.oldLine===3));
 assert.ok(r.some(x=>x.after==='bread'&&x.oldLine===null&&x.newLine===3));
});
test('same modal words with swapped targets still expose both changes',()=>{
 const r=compare('Vendor must not publish previews but may share source files.','Vendor must not share source files but may publish previews.')[0];
 assert.deepEqual(r.flags,['Edited']);
 assert.ok(diff(r.before,r.after).every(parts=>parts.some(x=>x[1])));
});
