// The assembled website: landing page link, tabs sharing storage, and phones.
const {chromium}=require('playwright');
const {execSync}=require('node:child_process');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};
(async()=>{
  execSync('npm run -s site');
  const server=http.createServer((req,res)=>{
    let file=path.join('.build/site',new URL(req.url,'http://x').pathname);
    if(file.endsWith(path.sep)) file+='index.html';
    fs.readFile(file,(e,body)=>{
      res.writeHead(e?404:200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
      res.end(body);
    });
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch();
  try {
    const context=await browser.newContext({viewport:{width:1280,height:800}});
    const errors=[];
    context.on('page',p=>{
      p.setDefaultTimeout(4000);
      p.on('pageerror',e=>errors.push(e));
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    });
    const add=async(p,title)=>{
      await p.keyboard.press('n');
      await p.fill('#title',title);
      await p.click('#editForm [type=submit]');
    };
    const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('daymark.v1')).items.map(i=>i.title).sort());
    const a=await context.newPage();
    await a.goto(url);
    await a.click('.actions a[href="app/"]');
    await a.waitForSelector('.current');
    assert.equal(await a.isVisible('#getApp'),true);
    const b=await context.newPage();
    await b.goto(url+'app/');

    await add(a,'First tab');
    await b.locator('#dayList strong',{hasText:'First tab'}).waitFor();
    await add(b,'Second tab');
    await a.locator('#dayList strong',{hasText:'Second tab'}).waitFor();
    assert.deepEqual(await saved(a),['First tab','Second tab']);
    await a.fill('#pad','Shared note');
    await b.waitForFunction(()=>document.getElementById('pad').value==='Shared note');

    // Deleting an item that another tab has open must not remove a different one.
    await a.locator('#dayList .summary',{hasText:'First tab'}).click();
    await b.locator('#dayList .summary',{hasText:'First tab'}).click();
    await b.click('#remove');
    await a.waitForFunction(()=>document.getElementById('remove').hidden);
    await a.click('#editForm [type=submit]');
    assert.deepEqual(await saved(a),['First tab','Second tab']);

    for(const width of [360,390,600]) {
      const phone=await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true});
      phone.on('pageerror',e=>errors.push(e));
      await phone.goto(url+'app/');
      const wide=()=>phone.evaluate(()=>document.documentElement.scrollWidth);
      assert.equal(await wide(),width);
      await phone.tap('#add');
      await phone.fill('#title','On a phone');
      await phone.tap('#editForm [type=submit]');
      await phone.locator('#dayList strong',{hasText:'On a phone'}).waitFor();
      assert.equal(await phone.locator('.selected .chip').isVisible(),true);
      await phone.tap('#week');
      assert.equal(await wide(),width);
      await phone.goto(url);
      assert.equal(await wide(),width);
      await phone.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Passed website: links, shared tabs, edit conflicts and phone layout.');
  } finally { await browser.close(); server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
