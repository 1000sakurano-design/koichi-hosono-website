import test from 'node:test';
import assert from 'node:assert/strict';
import {cacheFeed, eventRows, workRows, splitEvents} from '../lib/sheet-data.ts';

test('Only boolean true is public, extra columns stay private',()=>{
  const header=['TITLE','PUBLISH','CATEGORY','DATE','NOTES'];
  const rows=[false,'TRUE','true',1,'1',null,undefined,'YES',{},true].map((flag,i)=>['item'+i,flag,'Film',46343,'private note']);
  for(const parse of [eventRows,workRows]){
    assert.deepEqual(parse([header,...rows]).map(x=>x.TITLE),['item9']);
    assert.ok(!JSON.stringify(parse([header,...rows])).includes('private note'));
    assert.deepEqual(parse([header,...rows.slice(0,-1)]),[]);
    assert.throws(()=>parse([header.slice(2)]));
    assert.throws(()=>parse([[...header,'publish']]));
  }
});
test('Serial dates, JST rollover, cancellation and sorting',()=>{
  const rows=eventRows([['PUBLISH','TITLE','DATE','STATUS','START','OPEN'],
    [true,'later','2026/11/19'],[true,'today',46343,'',19/24,18.5/24],
    [true,'stop',46344,'Cancelled'],[true,'done',46344,'Finished'],
    [true,'invalid','2026/02/30'],[true,'unknown',46345,'TBD']]);
  const before=splitEvents(rows,new Date('2026-11-17T14:59:59Z'));
  assert.deepEqual(before.upcoming.map(e=>e.TITLE),['today','later']);
  assert.deepEqual([rows[0].OPEN,rows[0].START],['18:30','19:00']);
  assert.deepEqual(before.cancelled.map(e=>e.TITLE),['stop']);
  assert.equal(before.past.length,1);
  assert.equal(splitEvents(rows,new Date('2026-11-17T15:00:00Z')).past.length,2);
});
test('Categories, featured flags and safe links',()=>{
  const rows=workRows([['PUBLISH','TITLE','CATEGORY','FEATURED','OFFICIAL URL','IMAGE FILE'],
    [true,'a','Film / TV','YES','javascript:void(0)','/images/../secret.jpg'],
    [true,'b','Ensemble, Orchestra',true,'https://example.com','/images/demo.webp'],
    [true,'c','Other','NO'],[true,'d','Solo'],[true,'e','Album'],[true,'f','Anime']]);
  assert.deepEqual(rows.map(w=>w.category),['recording','orchestra','stage','performance','recording','recording']);
  assert.deepEqual(rows.filter(w=>w.featured).map(w=>w.TITLE),['a','b']);
  assert.equal(rows[0].official+rows[0].image,'');
  assert.equal(rows[1].image,'/images/demo.webp');
});
test('Coalesce requests, drop expired data on error, then accept an empty result',async()=>{
  let now=0, calls=0;
  const read=cacheFeed(async()=>{calls++;if(calls===2)throw Error();return calls===1?['formerly published']:[]},()=>now);
  await Promise.all([read(),read(),read()]);
  now=299999;
  assert.deepEqual(await read(),['formerly published']);
  assert.equal(calls,1);
  now=300000;
  assert.equal(await read(),null);
  assert.equal(await read(),null);
  assert.equal(calls,2);
  now+=15000;
  assert.deepEqual(await read(),[]);
  assert.equal(calls,3);
});
