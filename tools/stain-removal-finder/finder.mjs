// AKS 3D.2. Supply the reviewed JSON from the same release. No storage or requests.
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim():'';
const names=r=>[r.name,...r.aliases].map(norm);
export const banner='Never mix cleaners. Keep cooking oil out of dryers and fuel or solvent contamination out of both washers and dryers. Report hazardous contact first.';
const oilAlert='Cooking oil is a dryer fire hazard. Never tumble dry the item, even after washing or if it looks clean.';
const fireAlert='Keep the item out of the washer and dryer and away from heat and ignition sources. Seek local fire or hazardous-material guidance before handling.';
const fumes='If fumes are present, move to fresh air immediately. In the US, call 911 for trouble breathing, collapse, seizure or inability to wake. For possible exposure call Poison Control at 1-800-222-1222. Elsewhere use local emergency or poison services.';
const risks=[
 ['chemical',/bleach|ammonia|clorox|chlorox|pool shock|lye\b|detergent capsule|cleaner|chemical|disinfect|fume|chlorine|peroxide|acid|caustic|pesticide|insecticide|herbicide|poison|unknown liquid|drain opener|detergent pod/],
 ['fuel',/gasoline|petrol|diesel|kerosene|solvent|flammable|fuel|thinner|turpentine|acetone|lighter fluid|motor oil|engine oil|machine oil|linseed|paint|degreaser|alcohol|sanitizer|nail polish|dry cleaning fluid|drycleaning fluid|mineral spirit|white spirit|naphtha|lamp oil|torch oil|turpentin|gasolene|gasolin|benzin|thinner|lacquer|propane|camp stove|butane|acetona|\bgas\b|wd 40/],
 ['bio',/sewage|flood|infectious|biohazard|vomit|feces|faeces|disinfection|contaminated|bodily fluid/]
];
function output(db,status,message,refs=[],warnings=[],field=null,steps=[]){
 const keys=[...new Set(['care','mix',...refs,...(warnings.includes(oilAlert)||warnings.includes(fireAlert)?['fire']:[])])];
 return {status,message,field,warnings:[...new Set(warnings)],steps,sources:keys.map(k=>db.sources[k])};
}
export function search(db,query){
 const q=norm(query);
 const hits=risks.filter(([,rx])=>rx.test(q)).map(([key])=>key);
 const oily=/oil|grease/.test(q.replace(/\bsoil\b/g,''));
 const warnings=oily?[oilAlert]:[];
 if(hits.length){
   if(hits.includes('chemical'))warnings.unshift(fumes);
   if(hits.includes('fuel'))warnings.unshift(fireAlert);
   return output(db,'stop','Stop laundry treatment. Identify the exposure and obtain appropriate specialist guidance. Do not add products.',['poison','fire'],warnings);
 }
 if(oily&&!names(db.stains.find(r=>r.id==='oil')).includes(q))return output(db,'clarify','What kind of oil? Choose cooking oil only if confirmed. For motor oil, fuel or unknown grease, stop and get specialist guidance.',['fire'],[fireAlert,...warnings]);
 if(!q||q.length>80)return output(db,'unknown','Choose a listed clothing stain. Do not guess the substance.',[],warnings);
 const matches=db.stains.filter(r=>names(r).some(n=>n.includes(q))).sort((a,b)=>Number(names(b).includes(q))-Number(names(a).includes(q)));
 if(!matches.length)return output(db,'unknown','No reviewed match. Identify the substance before treating. Avoid adding cleaners.',[],warnings);
 return {...output(db,'matches','Confirm the exact stain before continuing.',[],warnings),matches:matches.map(({id,name})=>({id,name}))};
}
export const questions={
 exposure:['ordinary','fuel','chemical','bio','unknown'],
 care:['machine','hand','dry-only','no-wash','professional','unknown'],
 fabric:['cotton','polyester','cotton-poly','wool','silk','leather','special','unknown'],
 previous:['none','washed-only','cleaner','mixed','unknown'],
 age:['fresh','dried','heat-dried','unknown'],
 loosePollen:['cleared','remains','unknown'],dairy:['plain','milk','unknown'],markerType:['ultra-clean','other','unknown'],
 bloodType:['small-own','other','unknown'],oilAmount:['small','soaked','unknown'],
 sunscreenType:['lotion','rust','unknown'],
 compatible:['yes','no','unknown'],color:['passed','failed','untested','unknown']
};
export function decide(db,input={}){
 const x=input&&typeof input==='object'?input:{};
 const r=db.stains.find(i=>i.id===x.id);
 const refs=['test',...(r?.sources||[])],warnings=r?.mode==='oil'?[oilAlert]:[];
 const end=(status,msg,field=null,steps=[])=>output(db,status,msg,refs,warnings,field,steps);
 const stop=msg=>end('stop',msg);
 const ask=(field,msg)=>end('ask',msg,field);
 const valid=k=>typeof x[k]==='string'&&questions[k].includes(x[k]);
 if(x.exposure==='fuel')warnings.unshift(fireAlert);
 if(x.exposure==='chemical'||x.previous==='mixed'){warnings.unshift(fumes);refs.push('poison')}
 if(x.exposure==='unknown')warnings.push(fireAlert);
 if(x.query!==undefined){
   const q=search(db,x.query);warnings.push(...q.warnings);
   if(q.status==='stop'){refs.push('poison','fire');return stop(q.message)}
   if(q.status==='clarify')return stop(q.message);
   if(!q.matches?.some(m=>m.id===r?.id))return stop('The selection no longer matches the search. Start again.');
 }
 if(x.previous==='mixed'||['chemical','fuel','bio','unknown'].includes(x.exposure)){
   refs.push('fire','poison');
   return stop('No home treatment. Keep out of both machines. Do not add products. Seek appropriate exposure or contamination guidance.');
 }
 if(x.previous==='cleaner'||x.previous==='unknown')return stop('Do not layer cleaners. Check what was used and consult its manufacturer before proceeding.');
 if(!r)return end('unknown','Select a reviewed clothing stain first.');
 if(!valid('exposure'))return ask('exposure','Confirm an ordinary clothing stain with no hazardous exposure.');
 if(r.variant==='bloodType'&&x.bloodType!=='small-own')return valid('bloodType')?stop('Only a small personal spot is covered. Seek appropriate exposure guidance for other blood.'):ask('bloodType','Is this a small spot of your own blood?');
 if(r.mode==='oil'&&x.oilAmount!=='small')return valid('oilAmount')?stop('Keep out of both machines. Contact local fire safety services for handling advice.'):ask('oilAmount','Is this only a small splash of known cooking oil?');
 if(!valid('care'))return ask('care','What cleaning method does the label allow?');
 if(x.care!=='machine')return stop(x.care==='hand'?'Hand wash only. Skip the machine. Ask the garment maker for a compatible hand treatment.':'Do not wet or spot treat. Check the care label with the decoder or consult a professional cleaner.');
 if(!valid('fabric'))return ask('fabric','Choose the complete fabric composition, including finishes and trims.');
 if(!['cotton','polyester','cotton-poly'].includes(x.fabric)){
   if(x.fabric==='wool'){refs.push('wool');return stop('Use wool-specific care. Avoid bleach and enzyme detergents. Ask a wool specialist.')}
   return stop('No reviewed method for this fabric, finish or trim. Consult the garment maker or a specialist.');
 }
 if(!valid('previous'))return ask('previous','Has a cleaner, pretreatment or unknown product already been applied?');
 if(!valid('age'))return ask('age','Is this fresh, dried or already heat-dried?');
 if(x.age==='dried'&&['chocolate','ketchup','tomato','mustard','egg','ice-cream','mud','berries'].includes(r.id))warnings.push('Lift loose dried residue only if it releases easily. Avoid grinding it into the fibers.');
 if(x.age==='heat-dried'||x.age==='unknown')warnings.push('Heat may have set the mark. Do not increase heat or product strength.');
 refs.push('wash');
 if(r.variant&&!valid(r.variant))return ask(r.variant,({dairy:'Does this drink contain milk or cream?',markerType:'Which marker made the mark?',sunscreenType:'Is this lotion residue or an orange, rust-like mark?'})[r.variant]);
 if(r.mode==='marker'&&x.markerType!=='ultra-clean')return stop('Check the exact marker manufacturer’s instructions. The reviewed method covers only Crayola Ultra-Clean Washable Markers.');
 if(r.variant==='sunscreenType'&&x.sunscreenType!=='lotion')return stop('Ask a cleaner to identify the mark. Avoid bleach and rust-removal chemicals.');
 const method= r.mode==='oil'?'cold hand rinse and hand treatment with dishwashing liquid':r.mode==='ink'?'gentle dry blotting only':r.mode==='marker'?'direct cold machine wash with laundry detergent, without prewash':r.mode==='pollen'?'dry removal followed by label-approved machine washing':'cold water and machine washing with a compatible laundry detergent';
 if(x.color==='failed')return stop('Color or texture changed. Stop and consult a professional cleaner.');
 if(!valid('compatible'))return ask('compatible','Do the garment, product and appliance instructions allow '+method+'? Check special restrictions.');
 if(x.compatible!=='yes')return stop('Pause. Check the garment and product directions. Do not override a restriction.');
 if(!valid('color'))return ask('color','Is the item colorfast for this method?');
 if(x.color!=='passed'&&['ink','pollen'].includes(r.mode))return stop('Consult a professional cleaner before treating this mark on an uncertain dye.');
 if(x.color!=='passed')return end('test',r.mode==='marker'?'Confirm colorfastness with the garment maker. Do not prewash or spot treat this marker.':'Follow the product directions for a hidden-area test. Stop if dye transfers or texture changes. If testing is unsuitable, ask a cleaner.');
 if(r.mode==='ink')return end('limited','Blot only. Ask a cleaner about persistent ink before washing.',null,[r.first,r.avoid]);
 if(r.mode==='oil')return end('limited','Hand treatment only. Consult the appliance maker before any machine washing.',null,[r.first,r.avoid]);
 if(r.mode==='marker')return end('wash','Confirmed Crayola Ultra-Clean Washable Marker only.',null,[r.first,r.avoid,'If needed, repeat the permitted wash without heat drying between attempts.']);
 const dairy=r.variant==='dairy'&&x.dairy!=='plain';
 const first=dairy?'Blot gently and rinse in cold water. Treat possible milk residue as dairy.':r.first;
 const steps=[first,r.avoid];
 if(r.mode==='pollen'&&x.loosePollen!=='cleared')return end('limited','Dry step only. Confirm all loose pollen is gone before washing.',null,steps);
 if(r.id==='blood')steps.push('Use only compatible laundry detergent for this personal spot. This is not a decontamination procedure.');
 if(r.mode!=='pollen'&&r.id!=='blood')steps.push('If the liquid laundry detergent allows pretreatment, follow its spot directions and timing. Skip this step otherwise.');
 steps.push((r.mode==='cold'||dairy?'Wash cold only if permitted.':'Wash within the care label’s temperature limit.')+' Use the specified cycle and the detergent label dose. If directions conflict, stop.');
 steps.push('Inspect before drying. If a mark remains, avoid heat and ask a cleaner. Otherwise follow the drying label.');
 return end('wash',r.name+' · '+x.fabric+' · '+x.age,null,steps);
}
// Only a known stain ID can be shared. The UI must discard old answers on link changes.
export function share(db,id){return db.stains.some(r=>r.id===id)?'#stain='+id:''}
export function restore(db,hash){
 const row=db.stains.find(r=>share(db,r.id)===hash);
 return row?{id:row.id}:{};
}
