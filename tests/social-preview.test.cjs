const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');

test('social preview: static metadata and public PNG agree without executing JavaScript',()=>{
  const root=path.join(__dirname,'..');
  const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
  const doc=dom.window.document;
  assert.equal(dom.window.GE_CATALOG,undefined);
  const value=(attribute,key)=>{
    const nodes=doc.head.querySelectorAll(`meta[${attribute}="${key}"]`);
    assert.equal(nodes.length,1,key+' must be unique and static');
    assert.ok(nodes[0].content.trim());return nodes[0].content;
  };
  const og=key=>value('property',key),twitter=key=>value('name',key);
  const canonical='https://tzekang262.github.io/geland-market/';
  assert.equal(og('og:type'),'website');assert.equal(og('og:url'),canonical);
  assert.equal(doc.querySelector('link[rel=canonical]').href,canonical);
  assert.equal(og('og:title'),doc.title);assert.equal(twitter('twitter:title'),doc.title);
  assert.equal(og('og:description'),value('name','description'));
  assert.equal(twitter('twitter:description'),og('og:description'));
  assert.equal(og('og:locale'),'zh_TW');assert.ok(og('og:site_name'));
  assert.equal(twitter('twitter:card'),'summary_large_image');
  const image=og('og:image');assert.equal(image,canonical+'assets/geland-social-v1.png');
  assert.equal(og('og:image:secure_url'),image);assert.equal(twitter('twitter:image'),image);
  assert.equal(og('og:image:type'),'image/png');assert.ok(og('og:image:alt'));assert.ok(twitter('twitter:image:alt'));
  const png=fs.readFileSync(path.join(root,'assets','geland-social-v1.png'));
  assert.ok(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
  assert.equal(png.toString('ascii',12,16),'IHDR');
  assert.equal(png.readUInt32BE(16),Number(og('og:image:width')));
  assert.equal(png.readUInt32BE(20),Number(og('og:image:height')));
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
  assert.ok(png.length<500*1024,'card should remain lightweight');dom.window.close();
});
