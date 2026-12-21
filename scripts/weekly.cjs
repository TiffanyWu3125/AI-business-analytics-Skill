const fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url')
let playwright
for(const p of ['playwright',path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright')]){
 try{playwright=require(p);break}catch{}
}
async function main(){
 const [src,target,when]=process.argv.slice(2)
 if(!src||!target)throw Error('请指定输入文件夹和输出文件夹，可选第三个参数为周一日期。')
 const dir=path.resolve(src),out=path.resolve(target)
 const files=(fs.statSync(dir).isDirectory()?fs.readdirSync(dir).filter(n=>/\.(csv|xlsx)$/i.test(n)&&!n.startsWith('~$')).map(n=>path.join(dir,n)):[dir])
 if(!files.length)throw Error('请先把每周订单文件放入“每周数据”文件夹。')
 if(!playwright)throw Error('缺少Playwright。可用周报HTML直接导入文件。')
 let browser
 try{browser=await playwright.chromium.launch({channel:'msedge',headless:true})}catch{browser=await playwright.chromium.launch({headless:true})}
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 await page.context().setOffline(true)
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/weekly.html')).href)
 await page.setInputFiles('#files',files)
 await page.waitForFunction(()=>!q('pick').disabled&&(q('error').textContent||q('report').innerHTML),null,{timeout:180000})
 let error=await page.locator('#error').innerText()
 if(error)throw Error(error)
 let stat=await page.evaluate(when=>{
 if(when){const d=parseDay(when);if(!data.weeks.includes(d))throw Error('该日期不是有订单记录的周一周起点');q('week').value=d;paint()}
 const w=+q('week').value,v=data.data[w].views[0]
 return {date:date(w),orders:v.cur.orders,amount:v.cur.amount/100,members:v.cur.people,duplicates:data.repeats,warning:document.querySelector('.warn')?.textContent||'',days:data.data[w].days}
 },when||null)
 const html=await page.evaluate(()=>snapshot())
 const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
 fs.mkdirSync(out,{recursive:true})
 let base=path.join(out,'funny idea会员周报_'+stat.date),suffix=1
 while(['.pdf','.html'].some(x=>fs.existsSync(base+x)))base=path.join(out,'funny idea会员周报_'+stat.date+'_V'+(++suffix))
 fs.writeFileSync(base+'.html',html,{flag:'wx'})
 fs.writeFileSync(base+'.pdf',pdf,{flag:'wx'})
 console.log(JSON.stringify(stat),base)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})