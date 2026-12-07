// Directory page behaviour (search, filters, premium vs general, contact buttons, seeds, DevTrac tip)
const {JSDOM}=require('jsdom'); const fs=require('fs');
const root=require('path').join(__dirname,'..')+'/';
const H=require('./helpers.js');

const sample={artisans:[
 {id:'L1',name:'Ibrahim S.',verified:true,skills:['domestic-and-commercial-plumber','drainage-and-leak-detection-technician'],area:'Kubwa',areasServed:['Kubwa','Gwarinpa'],years:'5 – 10 years',feeFrom:5000,feeTo:20000,feeBasis:'job',bio:'Plumber <b>x</b>',phone:'2348031234567',whatsapp:'2348031234567',joined:'2026-10-01'},
 {id:'L2',name:'Chidi O.',verified:false,skills:['domestic-and-commercial-plumber'],area:'Wuse',areasServed:[],years:'1 – 3 years',feeFrom:2000,feeTo:4000,feeBasis:'job',phone:'2348055550000',joined:'2026-09-01'},
 {id:'L3',name:'Premium Guy',skills:['elevator-and-lift-technician'],phone:'2348011111111',joined:'2026-10-02'},
 {id:'L4',name:'Musa K.',skills:['general-auto-mechanic'],area:'Garki',phone:'2348022222222',feeFrom:15000,feeTo:15000,feeBasis:'hour',joined:'2026-10-03'}
]};
const html=fs.readFileSync(root+'find-artisan.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const seeds=JSON.parse(fs.readFileSync(root+'artisans-data.json','utf8'));
function boot(search,api,seedData){
  const dom=new JSDOM(html,{url:'https://fixit.justservices.pro/find-artisan.html'+search,runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window; w.fetch=(u)=>Promise.resolve({ok:true,json:()=>Promise.resolve(u.includes('/api/artisans')?{artisans:api||[]}:(seedData||{artisans:[]}))});
  w.navigator.sendBeacon=()=>true; w.Element.prototype.scrollIntoView=()=>{};
  w.eval(fs.readFileSync(root+'skills-data.js','utf8')); w.eval(fs.readFileSync(root+'directory.js','utf8')); return w;
}
const tick=H.tick; const ok=H.ok;
(async()=>{
  // --- core behaviour with sample listings
  let w=boot('?q=plumber',sample.artisans); await tick(); let d=w.document;
  ok(d.querySelectorAll('.tier').length===3,'3 tier cards');
  ok(d.querySelectorAll('.acard').length===2,'plumber search -> 2 cards');
  ok(!/Premium Guy/.test(d.body.innerHTML),'premium artisan never rendered');
  ok(!d.querySelector('.abio b'),'bio HTML escaped');
  ok(d.querySelector('.acard h3').textContent.includes('Ibrahim'),'verified listed first');
  d.querySelector('[data-act=reveal]').click(); await tick();
  const wa=d.querySelector('a[data-act=wa]'); const href=decodeURIComponent(wa.href);
  ok(/wa\.me\/2348031234567/.test(wa.href),'whatsapp number'); ok(/I got your contact from FixIt Abuja \(https:\/\/fixit\.justservices\.pro\)/.test(href),'attribution + site url'); ok(/terms\.html/.test(href)&&/I need .*Plumber/i.test(href),'terms + skill in message');
  ok(d.querySelector('a[data-act=call]').href==='tel:+2348031234567','call link');
  ok(!d.querySelector('.dt-promo'),'no DevTrac tip on a plumber search');
  w.FixItDirectory.state.min='10000'; d.getElementById('fMin').value='10000'; d.getElementById('fMin').dispatchEvent(new w.Event('change')); await tick();
  ok(d.querySelectorAll('.acard').length===1,'min fee filter');
  w=boot('?q=plumber&area=Wuse',sample.artisans); await tick(); d=w.document; ok(d.querySelectorAll('.acard').length===1,'area filter');
  w=boot('?tier=premium',sample.artisans); await tick(); d=w.document;
  ok(d.querySelectorAll('.acard').length===0 && d.querySelectorAll('[data-act=book]').length===65,'premium tier: 65 Book rows, no artisan cards');
  ok(d.querySelector('.tier.tier-verified')&&/Verified/.test(d.querySelector('.premium-note').textContent),'premium is highlighted as Verified');
  w=boot('?tier=automotive',sample.artisans); await tick(); d=w.document; ok(d.querySelectorAll('.acard').length===1,'automotive tier lists the mechanic');
  w=boot('?tier=automotive&area=Wuse',sample.artisans); await tick(); d=w.document; ok(!!d.querySelector('.empty'),'empty state');
  ok(w.FixItDirectory.skillsMatching('ac').some(s=>/Air Conditioning/.test(s.name)),'synonym ac'); ok(w.FixItDirectory.skillsMatching('gen').some(s=>/Generator/.test(s.name)),'synonym gen');
  for (const q of ['truck','ecu','diagnostics','trailer','elevator']) { w=boot('?q='+q,sample.artisans); await tick(); d=w.document; ok(d.querySelectorAll('[data-act=book]').length>=1&&d.querySelectorAll('.acard').length===0,'"'+q+'" -> premium Book rows only'); }
  w=boot('?tier=premium'); await tick(); d=w.document; d.querySelector('[data-act=book]').click(); ok(d.getElementById('bookModal').classList.contains('show'),'book modal opens');
  let opened=''; w.open=(u)=>{opened=u;}; d.getElementById('bkDesc').value='Lift stuck'; d.getElementById('bkLoc').value='Maitama';
  d.getElementById('bookForm').dispatchEvent(new w.Event('submit',{cancelable:true})); ok(/wa\.me\/2348079926755/.test(opened)&&/premium%20service/.test(opened),'premium booking goes to FixIt WhatsApp');
  // --- seed listings (businesses)
  const prem=new Set(JSON.parse(fs.readFileSync(root+'skills-data.json','utf8')).tiers.filter(t=>t.id==='premium').flatMap(t=>t.groups.flatMap(g=>g.skills.map(s=>s.id))));
  ok(seeds.artisans.length>0&&seeds.artisans.every(a=>a.skills.length&&!a.verified&&a.business),'seeds: unverified businesses with skills');
  ok(!seeds.artisans.some(a=>a.skills.some(s=>prem.has(s))),'no seed carries a premium skill');
  w=boot('?q=solar&area=Wuse',[],seeds); await tick(); d=w.document; const cards=[...d.querySelectorAll('.acard')];
  ok(cards.length>=5,'seed solar listings in Wuse'); ok(/Your business\? Update or remove/.test(d.body.textContent),'update/remove link on listed businesses');
  const saks=cards.find(c=>/Saks/.test(c.textContent)); saks.querySelector('[data-act=reveal]').click(); await tick();
  const card=[...d.querySelectorAll('.acard')].find(c=>/Saks/.test(c.textContent)); const mail=card.querySelector('a[data-act=email]'); ok(!!mail,'Email button present'); const mh=decodeURIComponent(mail.href);
  ok(/^mailto:sakstech08@gmail\.com/.test(mh)&&/FixIt Abuja \(https:\/\/fixit\.justservices\.pro\)/.test(mh)&&/terms\.html/.test(mh),'mailto has attribution, url and terms');
  // --- DevTrac tip for phone searches
  w=boot('?q=phone',[],seeds); await tick(); d=w.document; ok(!!d.querySelector('.dt-promo a[href*="devtrac.justservices.pro"]'),'DevTrac tip on phone searches');
  H.done();
})();
