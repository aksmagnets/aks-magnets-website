// Pure functions for the static site. No external services or storage.
const volume={cup:48,tbsp:3,tsp:1,mL:48/236.5882365};
const weight={oz:28.349523125,g:1};
const glyphs={'¼':'1/4','½':'1/2','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
export function amount(value){
  if(!['string','number'].includes(typeof value))return NaN;
  const s=String(value).replace(/[¼½¾⅓⅔⅛⅜⅝⅞]/g,c=>' '+glyphs[c]).trim().replace(/\s*\/\s*/g,'/');
  if(s.length>24)return NaN;
  if(/^(?:\d+\.?\d*|\.\d+)$/.test(s))return Number(s);
  const f=s.match(/^(?:(\d+)(?:\s+|-))?(\d+)\/(\d+)$/);
  return f&&+f[3]>0&&(!f[1]||+f[2]<+f[3])?Number(f[1]||0)+Number(f[2])/Number(f[3]):NaN;
}
const norm=s=>String(s).toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();
export function search(db,q,category){
  const key=norm(q);
  if(!key&&!category)return [];
  return db.ingredients.filter(i=>!category||i.category===category).map(i=>{
    const names=[i.name,...i.aliases].map(norm);
    const score=names.includes(key)?0:names.some(x=>x.startsWith(key))?1:names.some(x=>x.includes(key))?2:3;
    return {i,score};
  }).filter(x=>x.score<3).sort((a,b)=>a.score-b.score||a.i.name.localeCompare(b.i.name,'en')).map(x=>x.i);
}
export function units(i){
  if(Object.hasOwn(volume,i.basis.unit))return Object.keys(volume);
  if(Object.hasOwn(weight,i.basis.unit))return Object.keys(weight);
  return [i.basis.unit];
}
export const contexts=i=>[...new Set(i.options.flatMap(o=>o.uses))];
export function find(db,{id,use,value,unit,scope='kitchen'}={}){
  if(scope!=='kitchen')return {status:'excluded',message:db.scope};
  const i=db.ingredients.find(r=>r.id===id);
  if(!i)return {status:'not-found',message:'No reviewed match yet. Try another ingredient name.'};
  if(!use)return {status:'choose-use',choices:contexts(i),message:i.limit};
  const options=i.options.filter(o=>o.uses.includes(use));
  if(!options.length)return {status:'unsupported',message:i.limit};
  const n=amount(value);
  if(!units(i).includes(unit)||!Number.isFinite(n)||n<=0||n>1000000)return {status:'invalid',message:'Choose a listed unit and enter a positive amount up to 1,000,000.'};
  const count=['clove','egg'].includes(unit);
  if(count&&!Number.isInteger(n))return {status:'invalid',message:'Use a whole count.'};
  if(i.maxCount&&n>i.maxCount)return {status:'unsupported',message:i.limit};
  const scale=count? n/i.basis.amount : (()=>{const ratios=Object.hasOwn(volume,unit)?volume:weight;return n*ratios[unit]/ratios[i.basis.unit]/i.basis.amount})();
  const results=options.map(o=>({...o,parts:o.parts.map(p=>({...p,amount:p.amount*scale}))}));
  return {status:'ok',limit:i.limit,scope:db.scope,results};
}
// Preserve full precision until the display boundary. Never round a positive quantity to zero.
export function pretty(x){
  const n=Math.floor(x);
  for(const d of [1,2,3,4,6,8,12,16,24,32,48]){
    const k=Math.round((x-n)*d);
    if(Math.abs((x-n)*d-k)<1e-9 && (n||k)){
      if(k===d)return String(n+1);
      return k?(n?n+' ':'')+k+'/'+d:String(n);
    }
  }
  return '≈ '+Number(x.toPrecision(4));
}
export function describe(p){
  let {amount:n,unit:u}=p;
  if(Object.hasOwn(volume,u)){
    const t=n*volume[u];
    u=t>=12?'cup':t>=3?'tbsp':'tsp';
    n=t/volume[u];
    if(u==='cup'&&n>1)u='cups';
  }
  return p.action==='fillTo'?'Add '+p.name+' to reach '+pretty(n)+' '+u+' total':pretty(n)+' '+u+' '+p.name;
}
