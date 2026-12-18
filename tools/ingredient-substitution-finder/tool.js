import {search,units,contexts,find,pretty,describe,amount} from './finder.js?v=1';

const $=id=>document.getElementById(id);
const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
const popular=['eggs','butter','whole-milk','buttermilk','baking-powder','cornstarch'];
const unitLabel={cup:'US cups',tbsp:'US tbsp',tsp:'US tsp',mL:'mL',oz:'oz (weight)',g:'grams',egg:'whole eggs',clove:'small cloves'};
const sourceLabel={UNL:'University of Nebraska–Lincoln',CSU:'Colorado State University Extension'};
const query=$('query'),category=$('category'),quantity=$('quantity'),unit=$('unit'),use=$('use');
let db,selected,share='',matches=[];

function clearAnswer(){
  share='';
  for(const id of ['results','copy','manual'])$(id).hidden=true;
  for(const id of ['error','status'])$(id).textContent='';
  for(const field of [quantity,use])field.removeAttribute('aria-invalid');
  $('choices').replaceChildren();
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
}
function error(message,field){
  $('error').textContent=message;
  if(field){field.setAttribute('aria-invalid','true');field.focus()}
}
function suggest(){
  clearAnswer();
  selected=null;
  $('recipe').hidden=true;
  $('suggestions').hidden=false;
  const term=query.value.trim(), featured=!term&&!category.value;
  matches=featured?popular.map(id=>db.ingredients.find(i=>i.id===id)).filter(Boolean)
    :category.value==='*'&&!term?[...db.ingredients].sort((a,b)=>a.name.localeCompare(b.name,'en'))
    :search(db,term,category.value==='*'?'':category.value);
  $('match-count').textContent=featured?'Popular searches':matches.length?
    'Choose an ingredient ('+matches.length+')':category.value?'No match in this category. Try all categories or a different name.':'No reviewed match yet. Try a different ingredient name.';
  $('matches').replaceChildren();
  for(const item of matches){
    const button=make('button',item.name);
    button.type='button';button.className='aft-chip';
    button.onclick=()=>choose(item);
    $('matches').append(button);
  }
}
function choose(item,focus=true){
  clearAnswer();
  selected=item;
  $('role').textContent=item.name+' · '+item.role;
  query.value=item.name;
  category.value='';
  $('suggestions').hidden=true;
  $('recipe').hidden=false;
  quantity.value=pretty(item.basis.amount);
  unit.replaceChildren(...units(item).map(u=>new Option(unitLabel[u],u)));
  unit.value=item.basis.unit;
  use.replaceChildren(new Option('Choose a use…',''),...contexts(item).map(c=>new Option(c,c)),new Option('Other / not listed','other'));
  use.value='';
  $('help').textContent=item.basis.unit==='egg'?'Enter 1 or 2 whole eggs.':item.basis.unit==='clove'?'Count small garlic cloves only.':'Enter a decimal or fraction such as 1.5 or 1 1/2. Use US measures.';
  $('limit').textContent=item.limit;
  if(focus){quantity.focus();quantity.select()}
}
function sourceLinks(option){
  const details=document.createElement('details');
  details.append(make('summary',option.sources.length===1?'Source':'Sources'));
  for(const key of option.sources){
    const ref=db.sources[key];
    const a=make('a',sourceLabel[key]||ref.title);
    a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';
    details.append(a);
  }
  return details;
}
function render(option){
  const card=document.createElement('article');card.className='swap';
  const label=option.parts.map(p=>p.name).join(' + ');
  card.append(make('h3',label.charAt(0).toUpperCase()+label.slice(1)));
  const list=document.createElement('ul');
  for(const p of option.parts)list.append(make('li',describe(p)));
  card.append(list,make('p',option.note),sourceLinks(option));
  return card;
}
function calculate(focus=true){
  clearAnswer();
  if(!selected)return;
  const input={id:selected.id,value:quantity.value.trim(),unit:unit.value,use:use.value};
  const result=find(db,input);
  if(result.status==='choose-use')return error('Choose what you’re making to see suitable options.',use);
  if(result.status==='invalid')return error(result.message,quantity);
  if(result.status!=='ok'){
    if(input.use==='other')return error('No reviewed substitute for this use. Choose a listed use only if it matches your recipe.');
    return error(result.message||'No reviewed substitute for this use.',quantity);
  }
  const n=amount(input.value);
  const name=unit.value==='clove'?'small clove'+(n===1?'':'s'):unit.value==='egg'?'whole egg'+(n===1?'':'s'):unit.value==='cup'?'US cup'+(n>1?'s':''):unit.value;
  $('result-heading').textContent=selected.name+' · '+pretty(n)+' '+name+' · '+use.value;
  $('choices').replaceChildren(...result.results.map(render));
  $('results').hidden=$('copy').hidden=false;
  const url=new URL(location.href);
  url.search='';
  url.hash=new URLSearchParams(input).toString();
  share=url.href;
  history.replaceState(null,'',url.hash);
  if(focus){
    $('result-heading').focus({preventScroll:true});
    const bounds=$('results').getBoundingClientRect();
    if(bounds.top<110||bounds.bottom>innerHeight)$('results').scrollIntoView({block:'start'});
  }
}
function restore(){
  const hash=location.hash.slice(1);
  query.value=category.value='';
  suggest();
  if(!hash)return;
  const p=new URLSearchParams(hash);
  const item=db.ingredients.find(i=>i.id===p.get('id'));
  const value=p.get('value');
  if(hash.length>450||p.size!==4||!item||!value||value.length>24||!units(item).includes(p.get('unit'))||!contexts(item).includes(p.get('use'))||
    find(db,{id:item.id,value,unit:p.get('unit'),use:p.get('use')}).status!=='ok'){
    return error('This link does not match a reviewed substitution. Choose an ingredient to start again.');
  }
  choose(item,false);quantity.value=value;unit.value=p.get('unit');use.value=p.get('use');calculate(true);
}
function start(data){
  db=data;
  category.add(new Option('Browse all ingredients','*'));
  for(const cat of [...new Set(db.ingredients.map(i=>i.category))].sort())category.add(new Option(cat,cat));
  $('loading').hidden=true;$('controls').hidden=false;
  query.oninput=suggest;
  query.onfocus=()=>{if(selected)query.select()};
  query.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();query.value='';suggest()}
    if(e.key==='Enter'){
      e.preventDefault();
      if(selected){quantity.focus();return}
      if(!query.value.trim())return;
      if(matches.length===1)choose(matches[0]);
      else $('matches').firstElementChild?.focus();
    }
  };
  category.onchange=()=>{if(selected)query.value='';suggest()};
  quantity.oninput=unit.onchange=use.onchange=clearAnswer;
  $('recipe').onsubmit=e=>{e.preventDefault();calculate()};
  $('reset').onclick=()=>{query.value=category.value='';suggest();query.focus()};
  $('copy').onclick=async()=>{
    const current=share;if(!current)return;
    try{
      await navigator.clipboard.writeText(current);
      if(share===current)$('status').textContent='Result link copied.';
    }catch{
      if(share!==current)return;
      $('manual').hidden=false;$('manual').value=current;$('manual').select();
      $('status').textContent='Copy the selected link.';
    }
  };
  window.addEventListener('hashchange',restore);
  restore();
}
fetch('./substitutions.json?v=3').then(r=>{
  if(!r.ok)throw Error('Data unavailable');
  return r.json();
}).then(start).catch(()=>{
  $('controls').hidden=true;$('loading').hidden=false;
  $('loading').textContent='The finder could not load. Refresh this page or use the examples below.';
});
