// Technician sign-up skill picker: premium skills stay private, public skills need consent
const {JSDOM}=require('jsdom'); const fs=require('fs'); const root=require('path').join(__dirname,'..')+'/';
let html=fs.readFileSync(root+'technicians.html','utf8').replace(/<script src="\/(skills-data|skill-picker)\.js"><\/script>/g,'');
const dom=new JSDOM(html,{url:'https://fixit.justservices.pro/technicians.html',runScripts:'outside-only'}); const w=dom.window,d=w.document;
w.eval(fs.readFileSync(root+'skills-data.js','utf8')); w.eval(fs.readFileSync(root+'skill-picker.js','utf8'));
const H=require('./helpers.js'); const ok=H.ok;
w.Element.prototype.scrollIntoView=()=>{}; const form=d.getElementById('expertForm'); let handled=0; form.addEventListener('submit',e=>{e.preventDefault();handled++;});
ok(d.querySelectorAll('.sp-cb').length===146,'146 skills rendered');
// no skills -> blocked
form.dispatchEvent(new w.Event('submit',{cancelable:true})); ok(handled===0 && !d.getElementById('spError').hidden,'submit blocked w/o skills (later handlers not reached)');
const pick=id=>{const c=d.querySelector('.sp-cb[value="'+id+'"]'); c.checked=true; c.dispatchEvent(new w.Event('change',{bubbles:true}));};
pick('elevator-and-lift-technician');
ok(d.getElementById('spListing').hidden,'premium only: listing panel hidden'); ok(d.getElementById('spListing').disabled,'listing fields disabled');
form.dispatchEvent(new w.Event('submit',{cancelable:true}));
let fd=new w.FormData(form);
ok(fd.get('Premium Skills')==='Elevator & Lift Technician' && fd.get('Listing Skill IDs')==='' && fd.get('Public Listing Consent')===null && fd.get('Fee From')===null,'premium-only payload: no listing ids/consent/fees');
pick('domestic-and-commercial-plumber'); pick('general-auto-mechanic');
ok(!d.getElementById('spListing').hidden && !d.getElementById('spListing').disabled,'public skill -> listing panel shown');
d.getElementById('spFeeFrom').value='N5,000'; d.getElementById('spFeeTo').value='20000';
d.querySelector('input[name="Public Listing Consent"]').checked=true;
d.querySelector('.sp-area[value="Kubwa"]').checked=true; d.querySelector('.sp-area[value="Wuse"]').checked=true;
form.dispatchEvent(new w.Event('submit',{cancelable:true})); fd=new w.FormData(form);
ok(fd.get('Listing Skill IDs')==='domestic-and-commercial-plumber|general-auto-mechanic','listing ids exclude premium'); ok(fd.get('Fee From')==='5000','fee digits only');
ok(/Elevator/.test(fd.get('Areas of Expertise')) && /Plumber/.test(fd.get('Areas of Expertise')),'private "Areas of Expertise" has ALL skills'); ok(fd.get('Areas Served')==='Kubwa|Wuse','areas served'); ok(fd.get('Public Listing Consent')==='Yes','consent sent'); ok(handled===2,'valid submits reach later handlers (2 valid dispatches)');
H.done();
