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
