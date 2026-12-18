(() => {
'use strict';
const $ = id => document.getElementById(id);
const ids = ['from','to'];
const presets = {
  in: {rect:[[13,9],[11,7],[15,10],[18,13]],square:[[8],[9],[10]],round:[[6],[7],[8],[9],[10],[12]]},
  cm: {rect:[[33,23],[30,20],[35,25],[40,30]],square:[[18],[20],[23],[25]],round:[[15],[18],[20],[22],[23],[24],[25],[26]]}
};
const defaults = [['rect','in','13','9','1'],['square','in','8','','1']];
const unicode = {'¼':'1/4','½':'1/2','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
function quantity(raw) {
  let s = raw.trim().replace(/[¼½¾⅓⅔⅛⅜⅝⅞]/g,c=>' '+unicode[c]).trim().replace(/\s*\/\s*/g,'/');
  if (/^(?:\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
  const f = s.match(/^(?:(\d+)(?:\s+|-))?(\d+)\/(\d+)$/);
  return f && +f[3] && (!f[1] || +f[2]<+f[3]) ? Number(f[1]||0)+Number(f[2])/Number(f[3]) : NaN;
}
const cm = u => u==='in' ? 2.54 : 1;
function area([shape,unit,a,b,n]) {
  const width = quantity(a)*cm(unit);
  return n*(shape==='round' ? Math.PI*(width/2)**2 : width*(shape==='square' ? width : quantity(b)*cm(unit)));
}
function display(n,places=2) {
  if (n>0 && n<0.01) return String(Number(n.toPrecision(3)));
  return n.toLocaleString('en-US',{maximumFractionDigits:places});
}
function percent(n) {
  if (Math.abs(n-1)<1e-10) return '100%';
  const result = display(100*n,1);
  return result==='100' ? (n<1?'Just under 100%':'Just over 100%') : result+'%';
}
function read(id) {
  const v = key => $(id+key).value;
  return [v('Shape'),v('Unit'),v('A'),v('Shape')==='rect'?v('B'):'',v('Count')];
}
function sync(id) {
  const [shape,u,a,b] = read(id);
  $(id+'Label').textContent = {rect:'Length',square:'Side',round:'Diameter'}[shape];
  $(id+'Width').hidden = shape!=='rect';
  const select = $(id+'Preset');
  select.options.length=1;
  for (const [kind,list] of Object.entries(presets[u])) {
    for (const dims of list) {
      const name = dims.join(' × ')+' '+u+(kind==='rect'?'':' '+kind);
      const opt = new Option(name,[kind,...dims].join(':'));
      select.add(opt);
      if (kind===shape && quantity(a)===dims[0] && (kind!=='rect'||quantity(b)===dims[1])) opt.selected=true;
    }
  }
}
function write(id,values) {
  ['Shape','Unit','A','B','Count'].forEach((k,i)=>$(id+k).value=values[i]);
  sync(id);
}
function invalid(values) {
  const [s,u,a,b,n]=values;
  if (!Object.hasOwn(presets,u)||!Object.hasOwn(presets[u],s)) return ['Shape','Choose a pan shape and unit.'];
  for (const key of s==='rect'?['A','B']:['A']) {
    const v = quantity(key==='A'?a:b)*cm(u);
    if (!(v>=0.1-1e-9 && v<=1000+1e-9)) return [key,'Enter a positive dimension from 0.1 to 1,000 cm (about 0.04 to 393.7 inches). Try 8 or 8 1/2.'];
  }
  if (!/^[1-9]\d?$/.test(n)) return ['Count','Enter a whole number of pans from 1 to 99.'];
}
let factor=0, share='', memory={};
function clearResult() {
  factor=0; share='';
  for (const k of ['answer','copy','notice','manual']) $(k).hidden=true;
  $('status').textContent='';
  document.querySelectorAll('#pans [aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
  if(location.hash) history.replaceState(null,'',location.pathname+location.search);
}
function ingredient() {
  const amount=quantity($('amount').value),u=$('measure').value;
  const valid=amount>0 && amount<=1000000;
  $('ingredientError').textContent=valid?'':'Enter an amount above zero and up to 1,000,000. Use digits without commas, or a fraction like 1/2.';
  $('amount').setAttribute('aria-invalid',String(!valid));
  const value=amount*factor;
  const rounded = display(value,(u==='g'||u==='mL')&&value>=10?0:2);
  const label = u==='other'?'':(rounded==='1' && ['eggs','cups'].includes(u)?u.slice(0,-1):u);
  $('adjusted').textContent=valid && factor?'Adjusted amount ≈ '+rounded+' '+label:'';
  $('eggTip').hidden=!(valid && u==='eggs' && Math.abs(value-Math.round(value))>1e-9);
}
function calculate(push=true,scroll=false) {
  clearResult();
  const pair=ids.map(read);
  for(const [i,pan] of pair.entries()) {
    const error=invalid(pan);
    if(error) {
      const field=$(ids[i]+error[0]);
      $('notice').hidden=false;
      $('notice').textContent=(i?'Your baking pan. ':'Original recipe pan. ')+error[1];
      field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','notice');field.focus();
      return;
    }
  }
  const [original,target]=pair.map(area);
  factor=target/original;
  const equal=Math.abs(factor-1)<1e-10;
  if(equal) factor=1;
  const difference = n => Math.abs(n-1)*100 < 0.1 ? '<0.1' : display(Math.abs(n-1)*100,1);
  const change=difference(factor);
  const depth=1/factor;
  $('factor').textContent=(!equal && Math.abs(factor-1)<0.00005?'≈1':display(factor,Math.abs(factor-1)<0.005?4:2))+'×';
  $('percent').textContent=percent(factor);
  $('change').textContent=equal?'No change':change+'% '+(factor>1?'more':'less');
  $('advice').textContent=equal?'Use the full recipe for the same starting depth.':
    'Use about '+percent(factor)+' of the original recipe for a similar starting depth.'+
    (Math.abs(1-factor)<0.01?' That’s close enough to use the full recipe for most bakes.':'');
  if(+pair[1][4]>1) $('advice').textContent+=' Divide the adjusted batter evenly among '+pair[1][4]+' pans.';
  $('depth').classList.toggle('warn',depth>1.01);
  $('depth').textContent='Already mixed the batter? '+(equal?'The original batch gives the same depth.':
    'The full batch would be about '+difference(depth)+'% '+(depth>1?'deeper':'shallower')+'.')+
    (depth>1.01?' Leave room for rising. Bake any excess separately.':' Check that the pan has room for rising.');
  $('answer').hidden=$('copy').hidden=false;
  ingredient();
  const params=new URLSearchParams();
  ids.forEach((id,i)=>params.set(id,pair[i].join('|')));
  const url=new URL(location.href);
  url.search='';url.hash=params.toString();share=url.href;
  if(push) history.replaceState(null,'',url.hash);
  if(scroll && $('answer').getBoundingClientRect().bottom>innerHeight) $('answer').scrollIntoView({block:'start'});
}
for(const id of ids) {
  $(id+'Preset').onchange=e=>{
    const [shape,a,b='']=e.target.value.split(':');
    if(!shape){$(id+'A').focus();$(id+'A').select();return}
    delete memory[id];
    write(id,[shape,$(id+'Unit').value,a,b,$(id+'Count').value]);clearResult();
  };
  $(id+'Shape').onchange=()=>{
    delete memory[id];$(id+'B').value='';sync(id);clearResult();
  };
  $(id+'Unit').onchange=()=>{
    const values=read(id),u=values[1],old=u==='in'?'cm':'in';
    const visible=!!factor;
    if(!memory[id]) memory[id]={unit:old,values:values.slice(2,4)};
    const saved=memory[id];
    for(const [i,raw] of saved.values.entries()){
      const v=quantity(raw);
      values[2+i]=u===saved.unit?raw:(!raw||!(v>0&&v<=1000000)?'':String(+(v*cm(saved.unit)/cm(u)).toFixed(10)));
    }
    write(id,values);clearResult();if(visible)calculate();
  };
  for(const k of ['A','B','Count']) $(id+k).oninput=()=>{
    if(k!=='Count'){delete memory[id];$(id+'Preset').value=''}
    clearResult();
  };
}
$('pans').onsubmit=e=>{e.preventDefault();calculate(true,true)};
$('swap').onclick=()=>{
  const a=read('from'),b=read('to');memory={from:memory.to,to:memory.from};
  write('to',a);write('from',b);calculate(true,true);
};
$('amount').oninput=$('measure').onchange=ingredient;
$('copy').onclick=async()=>{
  const current=share;
  if(!current)return;
  try{
    await navigator.clipboard.writeText(current);
    if(current===share)$('status').textContent='Pan comparison link copied. Ingredient amounts stay private.';
  }catch{
    if(current!==share)return;
    $('manual').hidden=false;$('manual').value=current;$('manual').select();$('status').textContent='Copy the selected pan comparison link.';
  }
};
function restore(hash) {
  memory={};$('adjust').open=false;$('amount').value='200';$('measure').value='g';
  let pair=defaults;
  if(hash){
    const params=new URLSearchParams(hash.slice(1));
    const candidate=ids.map(id=>(params.get(id)||'').split('|'));
    if(params.size!==2||candidate.some(p=>p.length!==5||p.some(v=>v.length>24)||invalid(p)||(p[0]!=='rect'&&p[3]))){
      ids.forEach((id,i)=>write(id,defaults[i]));clearResult();$('notice').hidden=false;
      $('notice').textContent='This comparison link is invalid. Check the pan sizes and convert again.';return;
    }
    pair=candidate;
  }
  ids.forEach((id,i)=>write(id,pair[i]));calculate(!!hash);
}
$('reset').onclick=()=>{restore('');$('fromPreset').focus()};
window.addEventListener('hashchange',()=>restore(location.hash));
restore(location.hash);
})();
