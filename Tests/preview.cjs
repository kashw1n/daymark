const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
const page=await browser.newPage();
page.on("pageerror",e=>console.error(e));
await page.clock.setFixedTime(new Date(2026,11,23,10));
await page.goto(pathToFileURL("Web/index.html").toString());
await page.setViewportSize({width:1440,height:900});
await page.waitForTimeout(300);
await page.screenshot({path:'.build/empty.png'});
await page.evaluate(()=>{
  const sample=[
  [1,'event','Team standup','09:00'],[3,'note','Gift ideas'],[4,'deadline','Send proposal'],[6,'event','Picnic','11:30'],[8,'event','Dentist','10:00'],[11,'deadline','Project review'],[12,'event','Film night','19:00'],[14,'note','Reading list'],[16,'event','Coffee with Mia','09:00'],[18,'deadline','Submit brief'],[20,'event','Beach walk'],[21,'note','Packing list'],[23,'event','Design review','10:30'],[23,'deadline','Send invoice','16:00'],[24,'event','Family dinner','18:30'],[26,'note','Check ferries'],[27,'event','Coastal walk','08:30'],[29,'deadline','Portfolio update','17:00'],[31,'event','Rooftop party','20:00']];
  localStorage.setItem('daymark.v1',JSON.stringify({items:sample.map(([day,kind,title,time=''])=>({date:'2026-12-'+String(day).padStart(2,'0'),kind,title,time,details:'',done:kind==='deadline'&&day<23})),notes:{'2026-12':'Book train tickets for January\nPick up prints from the studio\nCall Sam about the trip'}}));
});
await page.reload();
for(const [width,height] of [[1440,900],[1080,1920],[1280,720],[850,820],[2560,1440]]) {
  await page.evaluate(()=>document.activeElement.blur());
  await page.setViewportSize({width,height}); await page.waitForTimeout(300);
  await page.screenshot({path:'.build/screen'+width+'.png'});
  await page.selectOption('#appearance','dark');
  await page.screenshot({path:'.build/dark'+width+'.png'});
  if (width===1440) {
    await page.click('#expand');
    const grips=page.locator('#bigNote .grip');
    const a=await grips.last().boundingBox(), b=await grips.first().boundingBox();
    await page.mouse.move(a.x+5,a.y+12);
    await page.mouse.down();
    await page.mouse.move(b.x+8,b.y+b.height*.8,{steps:8});
    await page.locator('#bigNote').screenshot({path:'.build/reorder.png'});
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.keyboard.press('Escape');
    await page.click('#holidays');
    await page.screenshot({path:'.build/year-list.png'});
    await page.keyboard.press('Escape');
    await page.click('#add');
    await page.screenshot({path:'.build/dark-edit.png'});
    await page.keyboard.press('Escape');
  }
  await page.selectOption('#appearance','light');
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
