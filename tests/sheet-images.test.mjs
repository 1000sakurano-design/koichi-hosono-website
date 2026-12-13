import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {imageSources} from '../lib/image-input.ts';
import {collectImages} from '../lib/published-images.ts';
import {eventRows,workRows} from '../lib/sheet-data.ts';
import {publicAddress,raster} from '../lib/image-delivery.ts';

test('separators, duplicate Drive formats, resource keys, local paths, and empty cells',()=>{
 const id='drive_0123456789';
 const value='https://drive.google.com/open?id='+id+'\nhttps://drive.google.com/file/d/'+id+'/view, /images/test.webp;https://covers.example.org/a,b.jpg';
 assert.deepEqual(imageSources(value),['drive:'+id,'/images/test.webp','https://covers.example.org/a,b.jpg']);
 assert.deepEqual(imageSources('https://drive.google.com/uc?id='+id+'&resourcekey=ab-c'),['drive:'+id+'/ab-c']);
 assert.deepEqual(imageSources(' /images/../no.jpg http://covers.example.org/a https://localhost/a https://user:pass@images.example.org/a https://images.example.org/file.pdf'),[]);
});
test('only accepted published rows register retrievable images and raw URLs stay on server',()=>{
 const source='https://art.example.org/cover?token=hidden';
 const h=['TITLE','DATE','IMAGE','IMAGE FILE','PUBLISH','STATUS'];
 const build=(value,flag,status='Upcoming')=>collectImages('events',project=>eventRows([h,['A',46343,'/images/old.webp',value,flag,status]],project));
 const feed=build(source,true);
 assert.equal(feed.sources.size,1);
 assert.ok(!JSON.stringify(feed.items).includes('hidden'));
 assert.equal(feed.sources.get(feed.items[0].image),source);
 for (const data of [build(source,false),build(source,'TRUE'),build(source,true,'invalid'),build('',true)])assert.equal(data.sources.size,0);
 assert.deepEqual(build('',true).items[0].images,[]);
 assert.deepEqual(eventRows([['TITLE','DATE','IMAGE','PUBLISH'],['A',46343,'/images/old.webp',true]])[0].images,['/images/old.webp']);
 assert.deepEqual(workRows([['TITLE','CATEGORY','IMAGE FILE','FEATURED','PUBLISH'],['B','Film','/images/film.jpg',true,true]])[0].images,['/images/film.jpg']);
});
test('image delivery accepts public IPv4 and excludes local and reserved destinations',()=>{
 assert.equal(publicAddress('8.8.8.8'),true);
 for(const address of ['127.0.0.1','10.0.0.1','169.254.169.254','192.168.1.3','172.18.0.1','100.64.0.1','::1','203.0.113.2','0.0.0.0'])assert.equal(publicAddress(address),false);
});
test('raster output preserves orientation ratios and rejects non-image contents',async()=>{
 for(const [w,h] of [[800,400],[400,800],[800,800]]) {
  const src=await sharp({create:{width:w,height:h,channels:3,background:'#164'}}).png().toBuffer();
  const out=await sharp(await raster(src,400)).metadata();
  assert.equal(out.format,'webp');assert.equal(out.width/out.height,w/h);assert.equal(Math.max(out.width,out.height),400);
 }
 await assert.rejects(raster(Buffer.from('<html>not an image</html>'),400));
});
