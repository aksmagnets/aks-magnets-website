import {search,decide,questions,share,restore} from './finder.mjs?v=1';

const $=id=>document.getElementById(id);
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
const chip=(label,action)=>{
 const b=el('button',label);b.className='aft-chip';b.type='button';b.onclick=action;return b
};
const fields={
 exposure:['Exposure','Ordinary stain only','Fuel or solvent','Chemical spill or fumes','Possible contamination','Not sure'],
 care:['Care','Machine wash allowed','Hand wash only','Dry clean only','Do not wash','Professional care','Not sure'],
 fabric:['Fabric','Cotton','Polyester','Cotton/polyester only','Wool','Silk','Leather or suede','Other blend, finish or trim','Not sure'],
 previous:['Prior treatment','None','Washed and fully rinsed','Cleaner still present','Cleaners mixed','Not sure'],
 age:['Stain','Fresh','Dried naturally','Heat-dried','Not sure'],
 dairy:['Dairy','No milk or cream','Contains milk or cream','Not sure'],
 markerType:['Marker','Crayola Ultra-Clean Washable','Other marker','Not sure'],
 bloodType:['Blood','Small spot of my own blood','Other blood','Not sure'],
 oilAmount:['Oil','Small splash','Soaked or larger spill','Not sure'],
 sunscreenType:['Mark','Lotion residue','Orange or rust-like','Not sure'],
 compatible:['Directions','All allow this','A restriction applies','Not sure'],
 color:['Color','Colorfast for this method','Color or texture changed','Not tested','Not sure'],
 loosePollen:['Pollen','Loose pollen is gone','Some remains','Not sure']
};
const label=(key,value)=>fields[key][questions[key].indexOf(value)+1];
const headings={wash:'How to treat the stain',limited:'First steps only',stop:'Stop before treating',test:'Check the dye first',unknown:'No reviewed match',clarify:'Identify the oil first'};
const term=$('term'),group=$('group'),panel=$('panel'),warnings=$('warnings');
let db,row,answers=[],link='',matches=[];
function clear(){
 panel.replaceChildren();panel.className='';warnings.replaceChildren();$('answers').replaceChildren();
 $('copy').hidden=$('manual').hidden=true;$('manual').value='';$('feedback').textContent='';link='';
 $('back').hidden=!row;$('intro').hidden=$('pick').hidden=!!row;$('progress').hidden=!row;
}
function strip(){if(location.hash)history.replaceState(null,'',location.pathname+location.search)}
function warn(r){for(const w of r.warnings)warnings.append(el('p',w))}
function info(r){
 const d=document.createElement('details');d.append(el('summary','Sources'));
 for(const s of r.sources){
  const a=el('a',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';d.append(a)
 }
 panel.append(d);
}
function options(key){
 const box=el('div','');box.className='options';
 for(const value of questions[key])box.append(chip(label(key,value),()=>{answers.push([key,value]);show()}));
 panel.append(box)
}
function focusPanel(){
 const h=panel.querySelector('h3');h.tabIndex=-1;h.focus({preventScroll:true});
 const start=warnings.childElementCount?warnings:panel;
 if(start.getBoundingClientRect().top<110||panel.getBoundingClientRect().bottom>innerHeight)start.scrollIntoView({block:'start'})
}
function show(){
 clear();$('name').textContent=row.name;
 answers.forEach(([k,v],i)=>{
  const b=chip(fields[k][0]+' · '+label(k,v),()=>{answers.length=i;show()});
  b.setAttribute('aria-label','Change '+fields[k][0]+', '+label(k,v));$('answers').append(b)
 });
 const input={id:row.id,...Object.fromEntries(answers)};
 if(term.value.trim())input.query=term.value;
 const r=decide(db,input);warn(r);panel.className=r.status;
 panel.append(el('h3',r.status==='ask'?r.message:headings[r.status]));
 if(r.status==='ask'){
  if(r.field==='care'){
   const a=el('a','Check a laundry symbol ↗');a.href='../laundry-symbol-decoder/';a.target='_blank';a.rel='noopener noreferrer';const p=el('p','');p.append(a);panel.append(p)
  }
  if(r.field==='previous')panel.append(el('p','Choose “Washed and fully rinsed” only after a normal wash with no treatment left on the fabric.'));
  if(r.field==='color')panel.append(el('p','Colorfast means the dye stays in place. White garments can have sensitive trim. Choose “Not tested” if you have not verified this method.'));
  options(r.field)
 }else{
  if(r.status!=='wash'||row.id==='marker')panel.append(el('p',r.message));
  if(r.steps.length){const list=el('ol','');for(const step of r.steps)list.append(el('li',step));panel.append(list)}
  if(row.id==='pollen'&&r.status==='limited'){
   if(!input.loosePollen){panel.append(el('p','Is all loose pollen gone?'));options('loosePollen')}
   else panel.append(el('p','Pause here. Ask a professional cleaner before wetting this item.'))
  }
  if(r.status==='wash'){
   link=new URL(share(db,row.id),location.href);link.search='';
   $('copy').hidden=false;
   panel.append(el('p','The link shares only the stain. Your answers stay private.'))
  }
  info(r)
 }
 focusPanel()
}
function choose(item){strip();answers=[];row=item;show()}
function suggest(){
 row=null;answers=[];clear();strip();$('matches').replaceChildren();matches=[];
 const q=term.value.trim(),cat=group.value,featured=!q&&!cat;
 const r=q?search(db,q):null;
 if(r)warn(r);
 if(r&&!r.matches){
  $('count').textContent=headings[r.status];panel.className='stop';panel.append(el('p',r.message));
  if(r.status==='clarify')panel.append(chip('Confirmed cooking oil',()=>{term.value='Cooking oil';choose(db.stains.find(i=>i.id==='oil'))}));
  info(r);return
 }
 const byId=id=>db.stains.find(i=>i.id===id);
 const pool=featured?['coffee','blood','grass','oil','wine','mud','ink','sweat'].map(byId):r?r.matches.map(m=>byId(m.id)):[...db.stains].sort((a,b)=>a.name.localeCompare(b.name));
 matches=pool.filter(i=>!cat||cat==='*'||i.category===cat);
 $('count').textContent=featured?'Common stains':matches.length?'Choose a stain ('+matches.length+')':'No match in this category. Try all categories.';
 for(const i of matches)$('matches').append(chip(i.name,()=>choose(i)))
}
function reset(){term.value=group.value='';suggest();term.focus()}
function openLink(){
 const hash=location.hash;term.value=group.value='';
 const {id}=restore(db,hash);
 if(id)choose(db.stains.find(i=>i.id===id));
 else{suggest();if(hash)$('count').textContent='Unrecognized link. Choose a stain to start again.'}
}
function start(data){
 if(data.version!=='3D.2'||data.stains.length!==25||new Set(data.stains.map(s=>s.id)).size!==25||
 data.stains.some(s=>!s.first||!s.avoid||!s.sources.every(k=>data.sources[k]))||
 Object.values(data.sources).some(s=>new URL(s.url).protocol!=='https:'))throw Error('Invalid data');
 db=data;
 for(const c of new Set(db.stains.map(i=>i.category)))group.add(new Option(c,c));
 term.oninput=group.onchange=suggest;
 term.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();reset()}
  if(e.key==='Enter'){e.preventDefault();$('matches').firstElementChild?.focus()}
 };
 $('reset').onclick=reset;
 $('back').onclick=()=>{if(answers.length){answers.pop();show()}else{suggest();term.focus()}};
 $('copy').onclick=async()=>{
  const url=link.href;if(!url)return;
  try{await navigator.clipboard.writeText(url);if(link.href===url)$('feedback').textContent='Stain link copied.'}
  catch{if(link.href===url){$('manual').hidden=false;$('manual').value=url;$('manual').select();$('feedback').textContent='Copy the selected stain link.'}}
 };
 window.addEventListener('hashchange',openLink);
 $('loading').hidden=true;$('controls').hidden=false;openLink()
}
function failed(){
 $('controls').hidden=true;$('loading').hidden=false;
 $('loading').textContent='The finder could not load. Refresh the page. Check the safety guidance below before treating clothing.'
}
fetch('./stains.json?v=1').then(r=>{if(!r.ok)throw Error('Missing database');return r.json()}).then(start).catch(failed);
