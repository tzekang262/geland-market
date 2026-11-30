const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');

test('site icons: static links stay within Pages subdirectory and reference valid PNG/ICO sizes',()=>{
  const root=path.join(__dirname,'..'),base='https://tzekang262.github.io/geland-market/';
  const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:base});
  const links=[...dom.window.document.head.querySelectorAll('link[rel=icon],link[rel=apple-touch-icon]')];
  assert.equal(links.length,4);
  const pngSizes=[];
  for(const link of links){
    assert.ok(link.href.startsWith(base),'icon must resolve under repository Pages path');
    const relative=link.href.slice(base.length),bytes=fs.readFileSync(path.join(root,relative));
    if(relative.endsWith('.png')){
      assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
      const edge=bytes.readUInt32BE(16);assert.equal(bytes.readUInt32BE(20),edge);
      assert.equal(link.getAttribute('sizes'),`${edge}x${edge}`);pngSizes.push(edge);
    }else{
      assert.equal(relative,'favicon.ico');assert.equal(bytes.readUInt16LE(0),0);assert.equal(bytes.readUInt16LE(2),1);
      const count=bytes.readUInt16LE(4),sizes=[];assert.equal(count,3);
      for(let i=0;i<count;i++){
        const entry=6+i*16,edge=bytes[entry]||256;
        assert.equal(bytes[entry+1]||256,edge);sizes.push(edge);
        const length=bytes.readUInt32LE(entry+8),offset=bytes.readUInt32LE(entry+12);
        assert.ok(length>0&&offset>=6+count*16&&offset+length<=bytes.length);
      }
      assert.deepEqual(sizes.sort((a,b)=>a-b),[16,32,48]);
    }
  }
  assert.deepEqual(pngSizes.sort((a,b)=>a-b),[16,32,180]);dom.window.close();
});
