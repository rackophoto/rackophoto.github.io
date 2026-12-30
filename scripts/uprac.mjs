/* Doplní, čo sa pri vypĺňaní formulárov dá spraviť samo:
   1. „Nový interpret“ napísaný pri akcii: vytvorí ho v časti Interpreti (alebo nájde existujúceho s tým menom) a prepojí.
   2. Interpret pridaný k akcii bez fotiek: presunú sa k nej fotky, ktoré má nahraté u seba v „Fotky bez akcie“.
   3. Uprace fotky: čo je nahraté voľne v media/ a patrí k akcii, presunie do media/<akcia>-<rok>/ a opraví odkazy v content/.
   Fotky nahraté pri recape idú do media/recap-<rok>/.
   4. Recap so zapnutou voľbou „Postava pred nápisom“: vyrobí výrez postavy (scripts/vyrez.py) do content/masky/.
   Vďaka tomu pri výbere titulných fotiek v Pages CMS vidno v jednom priečinku všetky fotky z akcie.
   Spúšťa sa samo na GitHube pred zostavením webu. */
import fs from 'node:fs/promises';import path from 'node:path';import crypto from 'node:crypto';import{spawnSync}from'node:child_process';
const slug=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pole=x=>(Array.isArray(x)?x:x?[x]:[]).filter(p=>typeof p=='string'&&p.trim());
const subory=[];
for(const d of['akcie','interpreti','recapy'])for(const f of(await fs.readdir('content/'+d).catch(()=>[])).filter(f=>f.endsWith('.json')))
  try{subory.push({d,f:f.slice(0,-5),p:`content/${d}/${f}`,j:JSON.parse(await fs.readFile(`content/${d}/${f}`,'utf8'))})}catch{}
for(const p of['content/web.json','content/portfolio.json'])try{subory.push({d:'',p,j:JSON.parse(await fs.readFile(p,'utf8'))})}catch{}
const pisem=new Set(),presun=new Set();
const umelci=subory.filter(s=>s.d=='interpreti'),akcie=subory.filter(s=>s.d=='akcie'),riadky=s=>(Array.isArray(s.j.interpreti)?s.j.interpreti:[]).filter(Boolean);
const najdi=x=>{const v=slug(x);return v&&(umelci.find(i=>slug(i.f)==v)||umelci.find(i=>slug(i.j.meno)==v))};
for(const a of akcie)for(const r of riadky(a)){
  const meno=typeof r.novy=='string'?r.novy.trim().replace(/\s+/g,' '):'';
  if(meno){if(!r.interpret){let i=najdi(meno);
      if(!i&&slug(meno)){i={d:'interpreti',f:slug(meno),p:`content/interpreti/${slug(meno)}.json`,j:{meno,zobrazit:true,poradie:Math.max(0,...umelci.map(x=>+x.j.poradie||0))+10,uvod:[],ostatne:[],farba:'',napis:''}};
        umelci.push(i);subory.push(i);pisem.add(i);console.log('Nový interpret: '+meno)}
      if(i)r.interpret=i.f}
    if(r.interpret){r.novy='';pisem.add(a)}}
  const i=r.interpret&&najdi(path.parse(String(r.interpret)).name),f=i?pole(i.j.ostatne):[];
  if(i&&!pole(r.fotky).length&&f.length){r.fotky=f;i.j.ostatne=[];f.forEach(p=>presun.add(p));pisem.add(a).add(i);console.log(`${i.j.meno}: ${f.length} fotiek presunutých k akcii ${a.j.nazov}`)}}
const volna=p=>/^\/media\/[^/]+$/.test(p)||presun.has(p),kam=new Map(),existuje=f=>fs.access(f).then(()=>true,()=>false);
/* priečinok akcie: ten, kde už väčšinu fotiek má, inak názov a rok */
function priecinok(j,vsetky){const n={};for(const p of vsetky){if(presun.has(p))continue;const m=/^\/media\/([^/]+)\/[^/]+$/.exec(p);if(m)n[m[1]]=(n[m[1]]||0)+1}
  return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||[slug(j.nazov||j.meno)||'akcia',String(j.datum||'').slice(0,4)].filter(Boolean).join('-')}
const rokR=s=>(/20\d\d/.exec(String(s.j.rok??''))||/20\d\d/.exec(s.f)||[''])[0];
for(const s of subory){if(!s.d||(s.d=='recapy'?!rokR(s):s.d=='akcie'?!s.j.nazov:!s.j.meno))continue;
  const sk=s.d=='recapy'?[['',[...(Array.isArray(s.j.zastavky)?s.j.zastavky:[]).flatMap(z=>[...pole(z?.fotka),...pole(z?.polaroid)]),...pole(s.j.koniec_fotka)]]]:s.d=='akcie'?[...(Array.isArray(s.j.interpreti)?s.j.interpreti:[]).map(r=>[slug(path.parse(String(r?.interpret||'')).name),pole(r?.fotky)]),['atmosfera',pole(s.j.ostatne)],['',pole(s.j.uvod)]]
    :[[s.f,pole(s.j.ostatne)]];
  const dir=s.d=='recapy'?'recap-'+rokR(s):priecinok(s.j,sk.flatMap(x=>x[1]));
  for(const[kto,l]of sk)for(const p of l){if(!volna(p)||kam.has(p))continue;
    const src=decodeURI(p).slice(1);
    if(!await existuje(src)){ // formulár si pamätal starú cestu, fotka už je uprataná: nájdi ju v priečinku akcie
      const b=path.basename(src),v=await fs.readdir('media/'+dir).catch(()=>[]),n=[`${kto}-${b}`,b].find(x=>v.includes(x))||v.find(x=>x.endsWith('-'+b));
      if(n)kam.set(p,`/media/${dir}/${n}`);continue}
    const{name,ext}=path.parse(src);if(path.dirname(src)=='media/'+dir)continue;const zak=kto&&!slug(name).startsWith(kto)?`${kto}-${name}`:name;let c=`media/${dir}/${zak}${ext}`;
    for(let i=2;await existuje(c);i++)c=`media/${dir}/${zak}-${i}${ext}`;
    await fs.mkdir('media/'+dir,{recursive:true});await fs.rename(src,c);kam.set(p,'/'+c);console.log(`${src} -> ${c}`)}}
for(const s of subory){let zm=pisem.has(s);
  const prejdi=x=>typeof x=='string'?kam.has(x)?(zm=true,kam.get(x)):x:Array.isArray(x)?x.map(prejdi):x&&typeof x=='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,prejdi(v)])):x;
  const j=prejdi(s.j);if(zm)await fs.writeFile(s.p,JSON.stringify(j,null,2)+'\n')}
if(kam.size||!pisem.size)console.log(kam.size?`Upratané odkazy: ${kam.size}`:'Nie je čo upratovať');
/* výrezy postáv pre recap: len pre fotky, ktoré ho ešte nemajú. Keď sa to nepodarí, nápis bude pred postavou */
{const chyba=[];
  for(const f of(await fs.readdir('content/recapy').catch(()=>[])).filter(f=>f.endsWith('.json')))try{
    for(const z of JSON.parse(await fs.readFile('content/recapy/'+f,'utf8')).zastavky||[]){const p=pole(z?.fotka)[0];if(!z?.postava||!String(z.napis||'').trim()||!p)continue;
      const src=decodeURI(p).slice(1),m=`content/masky/${crypto.createHash('sha1').update(await fs.readFile(src)).digest('hex').slice(0,12)}.jpg`;
      if(!await existuje(m)&&!chyba.includes(m))chyba.push(src,m)}}catch(e){console.log(`::warning::Recap ${f}: ${e.message}`)}
  if(chyba.length&&spawnSync('python3',['scripts/vyrez.py',...chyba],{stdio:'inherit',timeout:480000}).status!==0)console.log('::warning::Výrez postavy sa nepodaril, nápis v recape bude pred ňou. Skúsi sa znova pri ďalšom uložení.')}
