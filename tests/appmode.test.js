// Android app: each homepage section is its own page (app-mode.js)
const {JSDOM}=require('jsdom'); const fs=require('fs');
const R=require('path').join(__dirname,'..'); const jsPath=R+'/android/app/src/main/assets/app-mode.js'; if(!fs.existsSync(jsPath)){console.log('SKIP: android/ not in this checkout'); process.exit(0);} const html=fs.readFileSync(R+'/index.html','utf8'); const js=fs.readFileSync(jsPath,'utf8');
let fails=0; const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m); if(!c)fails++;};
function run(q){const dom=new JSDOM(html,{url:'https://fixit.justservices.pro/'+q,runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;let ready=0;w.FixItApp={ready:()=>ready++};w.scrollTo=()=>{};w.eval(js);return new Promise(r=>setTimeout(()=>r({w,ready}),60));}
(async()=>{
 for (const [sec,expectId] of [['services','services'],['faq','faq'],['we-buy','we-buy'],['contact','contact'],['find','find']]){
   const {w,ready}=await run('?section='+sec); const d=w.document;
   const visible=[...d.querySelectorAll('main>[data-app-group]')].filter(e=>w.getComputedStyle(e).display!=='none'&&e.tagName==='SECTION'||(e.tagName==='SECTION'&&w.getComputedStyle(e).display!=='none'));
   const groups=new Set(visible.map(e=>e.getAttribute('data-app-group')));
   ok(groups.size===1&&groups.has(expectId),'section='+sec+' shows only '+expectId+' (got '+[...groups]+')');
 }
 let r=await run('?section=services'); const secs=[...r.w.document.querySelectorAll('main>section')].filter(e=>r.w.getComputedStyle(e).display!=='none'); ok(secs.length===2,'services page = call-outs + more-repairs ('+secs.length+' sections)');
 r=await run('?section=home'); const hv=[...r.w.document.querySelectorAll('main>section')].filter(e=>r.w.getComputedStyle(e).display!=='none'); ok(hv.length===2&&hv[0].classList.contains('hero')&&hv[1].id==='blog-teaser','home = hero + latest guides');
 ok(r.ready===1,'ready() signalled once'); 
 const hdr=r.w.document.querySelector('header.site'); ok(r.w.getComputedStyle(hdr).display==='none','site header hidden');
 const a=r.w.document.createElement('a'); a.setAttribute('href','/#faq'); r.w.document.body.appendChild(a); let nav=''; 
 r=await run('?section=home'); const a2=r.w.document.createElement('a'); a2.setAttribute('href','#services'); r.w.document.body.appendChild(a2);
 let prevented=false; a2.addEventListener('click',()=>{},false); const ev=new r.w.MouseEvent('click',{bubbles:true,cancelable:true}); a2.dispatchEvent(ev); ok(ev.defaultPrevented,'#services anchor intercepted -> section page');
 console.log(fails?fails+' FAILED':'ALL PASSED'); process.exit(fails?1:0);})();
