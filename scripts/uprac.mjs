/* Uprace fotky: čo je nahraté voľne v media/ a patrí k akcii, presunie do media/<akcia>-<rok>/ a opraví odkazy v content/.
   Vďaka tomu pri výbere titulných fotiek v Pages CMS vidno v jednom priečinku všetky fotky z akcie.
   Spúšťa sa samo na GitHube pred zostavením webu. */
import fs from 'node:fs/promises';import path from 'node:path';
const slug=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pole=x=>(Array.isArray(x)?x:x?[x]:[]).filter(p=>typeof p=='string'&&p.trim());
const subory=[];
for(const d of['akcie','interpreti'])for(const f of(await fs.readdir('content/'+d).catch(()=>[])).filter(f=>f.endsWith('.json')))
  try{subory.push({d,f:f.slice(0,-5),p:`content/${d}/${f}`,j:JSON.parse(await fs.readFile(`content/${d}/${f}`,'utf8'))})}catch{}
try{subory.push({d:'',p:'content/web.json',j:JSON.parse(await fs.readFile('content/web.json','utf8'))})}catch{}
const volna=p=>/^\/media\/[^/]+$/.test(p),kam=new Map(),existuje=f=>fs.access(f).then(()=>true,()=>false);
/* priečinok akcie: ten, kde už väčšinu fotiek má, inak názov a rok */
function priecinok(j,vsetky){const n={};for(const p of vsetky){const m=/^\/media\/([^/]+)\/[^/]+$/.exec(p);if(m)n[m[1]]=(n[m[1]]||0)+1}
  return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||[slug(j.nazov||j.meno)||'akcia',String(j.datum||'').slice(0,4)].filter(Boolean).join('-')}
for(const s of subory){if(!s.d||(s.d=='akcie'?!s.j.nazov:!s.j.meno))continue;
  const sk=s.d=='akcie'?[...(Array.isArray(s.j.interpreti)?s.j.interpreti:[]).map(r=>[slug(path.parse(String(r?.interpret||'')).name),pole(r?.fotky)]),['atmosfera',pole(s.j.ostatne)],['',pole(s.j.uvod)]]
    :[[s.f,pole(s.j.ostatne)]];
  const dir=priecinok(s.j,sk.flatMap(x=>x[1]));
  for(const[kto,l]of sk)for(const p of l){if(!volna(p)||kam.has(p))continue;
    const src=decodeURI(p).slice(1);
    if(!await existuje(src)){ // formulár si pamätal starú cestu, fotka už je uprataná: nájdi ju v priečinku akcie
      const b=path.basename(src),v=await fs.readdir('media/'+dir).catch(()=>[]),n=[`${kto}-${b}`,b].find(x=>v.includes(x))||v.find(x=>x.endsWith('-'+b));
      if(n)kam.set(p,`/media/${dir}/${n}`);continue}
    const{name,ext}=path.parse(src),zak=kto&&!slug(name).startsWith(kto)?`${kto}-${name}`:name;let c=`media/${dir}/${zak}${ext}`;
    for(let i=2;await existuje(c);i++)c=`media/${dir}/${zak}-${i}${ext}`;
    await fs.mkdir('media/'+dir,{recursive:true});await fs.rename(src,c);kam.set(p,'/'+c);console.log(`${src} -> ${c}`)}}
if(kam.size)for(const s of subory){let zm=false;
  const prejdi=x=>typeof x=='string'?kam.has(x)?(zm=true,kam.get(x)):x:Array.isArray(x)?x.map(prejdi):x&&typeof x=='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,prejdi(v)])):x;
  const j=prejdi(s.j);if(zm)await fs.writeFile(s.p,JSON.stringify(j,null,2)+'\n')}
console.log(kam.size?`Upratané odkazy: ${kam.size}`:'Nie je čo upratovať');
