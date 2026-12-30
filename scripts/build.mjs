/* Poskladá web: content/ (akcie, interpreti, texty) + media/ (fotky) + src/ (vzhľad) -> _site/
   Spúšťa sa samo na GitHube po každom uložení. Ručne: npm install && npm run build */
import fs from 'node:fs/promises';import path from 'node:path';import crypto from 'node:crypto';import os from 'node:os';
import sharp from 'sharp';import exifr from 'exifr';import{recapy}from'./recap.mjs';
const OUT='_site',CACHE='.cache/images',VER='2';
const BASE=(process.env.BASE_PATH||'').replace(/\/$/,''),URL_=(process.env.SITE_URL||'http://localhost:8080').replace(/\/$/,'').replace(/^http:(?!\/\/localhost)/,'https:')+'/';
const varuj=m=>console.log(`::warning::${m}`),json=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const html=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pole=x=>(Array.isArray(x)?x:x?[x]:[]).filter(p=>typeof p=='string'&&p.trim());
const MES=['januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra'];
const datum=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(d||'');return m?`${+m[3]}. ${MES[m[2]-1]} ${m[1]}`:''};

await fs.rm(OUT,{recursive:true,force:true});await fs.mkdir(OUT+'/img',{recursive:true});await fs.mkdir(CACHE,{recursive:true});

/* prevládajúci odtieň: farebné a svetlé body majú väčšiu váhu */
async function odtien(buf){
  const px=await sharp(buf,{failOn:'none'}).flatten({background:'#000'}).resize(48,48,{fit:'fill'}).raw().toBuffer(),bin=Array(24).fill(0);
  for(let i=0;i<px.length;i+=3){const[r,g,b]=[px[i],px[i+1],px[i+2]],M=Math.max(r,g,b),d=M-Math.min(r,g,b);if(d<20)continue;
    const u=(M==r?((g-b)/d+6)%6:M==g?(b-r)/d+2:(r-g)/d+4)/6;bin[Math.floor(u*24)%24]+=(d/M)*M/255}
  const sum=bin.reduce((a,b)=>a+b);return sum>40?(bin.indexOf(Math.max(...bin))+.5)*15:null}
/* ---- fotky: menšia na web, väčšia na zväčšenie, maličká rozostrená pre svetlo, údaje z foťáka, farba záblesku ---- */
const hotove=new Map();
async function fotka(p){
  const src=path.normalize(decodeURI(p).replace(/^\/+/,''));if(!src.startsWith('media'+path.sep))throw Error('mimo priečinka media');
  const buf=await fs.readFile(src),h=crypto.createHash('sha1').update(VER).update(buf).digest('hex').slice(0,10);
  const id=`${slug(path.parse(src).name)||'foto'}-${h}`,meta=`${CACHE}/${h}.json`;let m;
  try{m=await json(meta)}catch{
    const big=await sharp(buf,{failOn:'none'}).rotate().toColorspace('srgb').resize(2400,2400,{fit:'inside',withoutEnlargement:true}).png({compressionLevel:1}).toBuffer({resolveWithObject:true});
    const{width:w,height:hh}=big.info,xl=Math.max(w,hh)>1700;
    await sharp(big.data).resize(1600,1600,{fit:'inside',withoutEnlargement:true}).webp({quality:82}).toFile(`${CACHE}/${h}.webp`);
    if(xl)await sharp(big.data).webp({quality:84}).toFile(`${CACHE}/${h}-xl.webp`);
    await sharp(big.data).resize(900,900,{fit:'inside',withoutEnlargement:true}).webp({quality:82}).toFile(`${CACHE}/${h}-m.webp`);
    /* podklad pre rozmazanie: rozmery sú mocniny dvoch, zvládne ich každá grafika */
    await sharp(big.data).flatten({background:'#000'}).resize(w>hh?1024:512,w>hh?512:1024,{fit:'fill'}).webp({quality:80}).toFile(`${CACHE}/${h}-t.webp`);
    const l=await sharp(big.data).flatten({background:'#000'}).resize(60).blur(2.2).jpeg({quality:80}).toBuffer();
    const e=await exifr.parse(buf,{pick:['FocalLength','FNumber','ExposureTime','ISO']}).catch(()=>null)||{},t=e.ExposureTime;
    const info=[e.FocalLength&&`${Math.round(e.FocalLength)} mm`,e.FNumber&&`f/${+(+e.FNumber).toFixed(1)}`,t&&(t<1?`1/${Math.round(1/t)} s`:`${+t.toFixed(1)} s`),e.ISO&&`ISO ${e.ISO}`].filter(Boolean).join(', ');
    const hue=await odtien(big.data);
    m={w,h:hh,xl:+xl,m:info,l:'data:image/jpeg;base64,'+l.toString('base64'),hue};
    await fs.writeFile(meta,JSON.stringify(m));
  }
  for(const x of['','-m','-t'])await fs.copyFile(`${CACHE}/${h}${x}.webp`,`${OUT}/img/${id}${x}.webp`);if(m.xl)await fs.copyFile(`${CACHE}/${h}-xl.webp`,`${OUT}/img/${id}-xl.webp`);
  return{id,...m};
}
const daj=p=>{if(!hotove.has(p))hotove.set(p,fotka(p).catch(e=>{varuj(`Fotku ${p} sa nepodarilo načítať, preskakujem ju (${e.message})`);return null}));return hotove.get(p)};
async function viac(list){const out=Array(list.length);let i=0;await Promise.all(Array.from({length:Math.max(2,os.cpus().length)},async()=>{while(i<list.length){const n=i++;out[n]=await daj(list[n])}}));return out.filter(Boolean)}

/* ---- farby záblesku ---- */
const hsl=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
const hueOf=x=>{const[r,g,b]=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),M=Math.max(r,g,b),d=M-Math.min(r,g,b);return d?60*(M==r?((g-b)/d+6)%6:M==g?(b-r)/d+2:(r-g)/d+4):null};
const farby=(f,hue)=>{const a=/^#[0-9a-f]{6}$/i.test((f||'').trim())?f.trim():null,h=a?hueOf(a):hue;return h==null?[a||'#7d7a74','#f3e6d2']:[a||hsl(h,.62,.42),hsl(h,.9,.86)]};

/* ---- nápis: ručne cez |, inak do dvoch čo najkratších riadkov ---- */
const napis=(rucne,meno)=>{const u=s=>s.trim().toLocaleUpperCase('sk');if(rucne?.trim())return rucne.split('|').map(u).filter(Boolean).slice(0,3);
  const s=meno.trim().split(/\s+/);if(s.length<2)return[u(meno)];
  return s.slice(1).map((_,i)=>[s.slice(0,i+1).join(' '),s.slice(i+1).join(' ')]).sort((a,b)=>Math.max(...a.map(x=>x.length))-Math.max(...b.map(x=>x.length)))[0].map(u)};

const web=await json('content/web.json'),FOTKY={};
const cislo=x=>x===''||x==null||isNaN(x)?1e9:+x;
async function zlozka(d,meno){const out=[];
  for(const f of(await fs.readdir('content/'+d).catch(()=>[])).filter(f=>f.endsWith('.json'))){
    try{const z={f:f.slice(0,-5),...await json(`content/${d}/${f}`)};if(!z[meno]?.trim()){varuj(`Záznam ${d}/${f} nemá vyplnený názov, preskakujem ho`);continue}out.push(z)}
    catch{varuj(`Záznam ${d}/${f} sa nedá prečítať, preskakujem ho`)}}
  return out.sort((a,b)=>cislo(a.poradie)-cislo(b.poradie)||String(b.datum||'').localeCompare(String(a.datum||''))||a.f.localeCompare(b.f))}
/* 10. – 11. júla 2026 */
const rozsah=(a,b)=>{const x=datum(a),y=datum(b);if(!x||!y||b<=a)return x;const[p,q]=[x.split(' '),y.split(' ')];
  return(p[2]!=q[2]?x:p[1]!=q[1]?`${p[0]} ${p[1]}`:p[0])+' – '+y};
const spoj=s=>s.trim().replace(/ (a|i|v|z|s|k|o|u|&) /gi,' $1\u00a0'),uniq=a=>[...new Set(a)];
const zI=await zlozka('interpreti','meno'),zA=(await zlozka('akcie','nazov')).filter(a=>a.zobrazit!==false);
const klucuj=(z,meno)=>{const n={},kl=new Set();for(const s of z)n[slug(s[meno])]=(n[slug(s[meno])]||0)+1;
  for(const s of z){let k=slug(s[meno])||'bez-nazvu';if(n[k]>1&&s.datum)k+='-'+s.datum.slice(0,4);while(kl.has(k))k+='-2';kl.add(k);s.k=k}};
klucuj(zI,'meno');klucuj(zA,'nazov');
/* ten istý festival viac rokov: pri interpretovi ho odlíši rok */
for(const a of zA){const r=(a.datum||'').slice(0,4);a.nz=a.nazov.trim()+(r&&!a.nazov.includes(r)&&zA.filter(b=>slug(b.nazov)==slug(a.nazov)).length>1?' '+r:'')}
/* odkaz na interpreta: podľa názvu súboru, pre istotu aj podľa cesty alebo mena */
const najdi=x=>{const v=slug(path.parse(String(x||'')).name);return v&&zI.find(i=>i.f==v||i.k==v||slug(i.f)==v)};
const idcka=async l=>uniq((await viac(uniq(pole(l)))).map(({id,hue,...x})=>{FOTKY[id]=x;HUE[id]=hue;return id})),HUE={};
for(const a of zA){a.s=[];
  for(const r of Array.isArray(a.interpreti)?a.interpreti:[]){const i=najdi(r?.interpret);
    if(!r?.interpret&&!pole(r?.fotky).length)continue;
    if(!i)varuj(`Akcia ${a.nazov}: interpret „${r?.interpret||'nevybraný'}“ neexistuje, jeho fotky dávam do Atmosféry`);
    if(i?.zobrazit===false)continue;const f=await idcka(r?.fotky);if(!f.length)continue;
    const g=i&&a.s.find(g=>g.i==i);if(g)g.f=uniq([...g.f,...f]);else a.s.push({i,f})}
  const o=await idcka(a.ostatne),bez=a.s.filter(g=>!g.i).flatMap(g=>g.f);a.s=a.s.filter(g=>g.i);
  if(o.length+bez.length)a.s.push({f:uniq([...o,...bez])})}
/* spoločný tvar pre akciu aj interpreta. g = skupiny fotiek (záložky): pri akcii interpreti, pri interpretovi akcie */
async function karta(s,meno,poradie,skup,x){
  let f=uniq(skup.flatMap(g=>g.f)),home=await idcka(pole(s.uvod).slice(0,5));if(!f.length)return null;
  if(!home.length)home=uniq([...skup.map(g=>g.f[0]),...f]).slice(0,2);
  if(meno=='nazov')f=uniq([...home.filter(id=>f.includes(id)),...f]);   // celá akcia začína fotkami z úvodu
  const[a,b]=farby(s.farba,HUE[home[0]]);
  return{k:s.k,t:napis(s.napis,s[meno]),n:spoj(s[meno]),...x,a,b,home,o:s.orez||'dole',v:Math.max(0,'abcd'.indexOf(s.rozlozenie||'abcd'[poradie%4])),g:skup.map(g=>({n:g.n,k:g.k,f:g.f})),f}}
const AKCIE=[],INTERPRETI=[];
for(const a of zA){const kt=await karta(a,'nazov',AKCIE.length,a.s.map(g=>({n:g.i?spoj(g.i.meno):'Atmosféra',k:g.i?.k||'',f:g.f})),{e:(a.miesto||'').trim(),d:rozsah(a.datum,a.datum_do)});
  if(kt)AKCIE.push(kt);else varuj(`Akcia ${a.nazov} nemá žiadnu fotku, na webe zatiaľ nebude`)}
for(const i of zI){if(i.zobrazit===false)continue;
  const na=zA.filter(a=>a.s.some(g=>g.i==i)).sort((a,b)=>String(b.datum||'').localeCompare(String(a.datum||''))),o=await idcka(i.ostatne);
  const sk=na.map(a=>({n:spoj(a.nz),k:a.k,f:a.s.find(g=>g.i==i).f}));if(o.length)sk.push({n:sk.length?'Mimo akcií':'',k:'',f:o});
  const kt=await karta(i,'meno',INTERPRETI.length,sk,na.length==1?{e:[na[0].nz,na[0].miesto].map(x=>(x||'').trim()).filter(Boolean).join(', '),d:rozsah(na[0].datum,na[0].datum_do)}:{e:na.map(a=>a.nz).join(', '),d:''});
  if(kt)INTERPRETI.push(kt);else varuj(`Interpret ${i.meno} zatiaľ nemá žiadnu fotku, na webe ešte nebude`)}
if(!AKCIE.length||!INTERPRETI.length){console.log('::error::Na webe by nebola žiadna akcia alebo žiadny interpret. Nechávam zverejnenú predošlú verziu.');process.exit(1)}
const PRVE=web.prve=='interpreti'?'interpreti':'akcie';

/* ---- recap roka: keby sa čokoľvek pokazilo, web sa zostaví bez neho ---- */
const RECAPY=await recapy({OUT,CACHE,varuj,farby,odtien,slug}).catch(e=>{varuj('Recap sa nepodarilo pripraviť: '+e.message);return[]});

/* ---- portfólio pre organizátorov: vybrané akcie a fotky, vlastná stránka /portfolio/ ---- */
async function portfolio(){const pf=await json('content/portfolio.json'),akcie=[],fotky={},pat=(id,l)=>{const f=FOTKY[id];if(!fotky[id]||l)fotky[id]=l?[f.w,f.h,f.l]:[f.w,f.h]};
  for(const x of Array.isArray(pf.akcie)?pf.akcie:[]){const v=slug(path.parse(String(x?.akcia||'')).name),z=v&&zA.find(a=>slug(a.f)==v||a.k==v),a=z&&AKCIE.find(a=>a.k==z.k);if(!a){if(x?.akcia)varuj(`Portfólio: akcia „${x.akcia}“ na webe nie je, preskakujem ju`);continue}
    let vyb=await idcka(x.fotky);if(!vyb.length)vyb=a.f.slice(0,8);const vs=a.g.flatMap((g,k)=>g.f.map(id=>[id,k])),mam=new Set(vs.map(q=>q[0]));for(const id of vyb)if(!mam.has(id))vs.push([id,-1]);
    /* fotka na šírku má celý riadok, na výšku idú po troch */
    const r=[];let na=[];for(const id of vyb){if(FOTKY[id].w>FOTKY[id].h)r.push([id]);else if(na.push(id)==3){r.push(na);na=[]}}
    const posl=r.findLast(q=>q.length==3);if(na.length==1&&posl)posl.push(na[0]);else if(na.length)r.push(na);
    vs.forEach(q=>pat(q[0]));vyb.forEach(id=>pat(id,1));
    akcie.push({n:a.n,e:a.e,d:a.d,i:a.g.map(g=>g.n),h:vyb.map(id=>HUE[id]).find(q=>q!=null)??null,r,v:vs})}
  return akcie.length&&{akcie,fotky,nadpis:String(pf.nadpis||'').trim()||'Tomáš Račko, fotograf koncertov a festivalov',kontakt:String(pf.kontakt_nadpis||'').trim()||String(web.kontakt_nadpis||'')}}
const PORT=await portfolio().catch(e=>{varuj('Portfólio sa nepodarilo pripraviť: '+e.message);return null});

/* ---- písmo, texty, stránky ---- */
await fs.mkdir(OUT+'/fonts');let css='';
for(const w of[400,500,600])for(const[s,r]of[['latin-ext','U+0100-02FF,U+1E00-1EFF,U+20A0-20CF'],['latin','U+0000-00FF,U+2000-206F,U+2122']]){
  const n=`jost-${s}-${w}-normal.woff2`;await fs.copyFile('node_modules/@fontsource/jost/files/'+n,`${OUT}/fonts/${n}`);
  css+=`@font-face{font-family:Jost;font-weight:${w};font-display:swap;src:url(${n}) format("woff2");unicode-range:${r}}\n`}
if(RECAPY.length)await fs.copyFile('src/ruka.woff2',OUT+'/fonts/ruka.woff2');
await fs.writeFile(OUT+'/fonts/jost.css',css);
const data=`/* Vyrobené automaticky, neupravovať. */\nconst FOTKY=${JSON.stringify(FOTKY)};\nconst AKCIE=${JSON.stringify(AKCIE)};\nconst INTERPRETI=${JSON.stringify(INTERPRETI)};\nconst PRVE='${PRVE}';\nconst RECAPY=${JSON.stringify(RECAPY)};\n`;
await fs.writeFile(OUT+'/data.js',data);
const zd=pole(web.zdielanie)[0],og=(zd&&await daj(zd))||{id:(PRVE=='akcie'?AKCIE:INTERPRETI)[0].home[0]};
await sharp(`${OUT}/img/${og.id}.webp`).resize(1200,630,{fit:'cover',position:'attention'}).jpeg({quality:84}).toFile(OUT+'/zdielanie.jpg');
const v={...web,instagram:String(web.instagram||'').trim().replace(/^.*instagram\.com\//i,'').replace(/^@|\/.*$/g,'')},rok=new Date().getFullYear();
const T=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,html(x)]));
T.onas_nadpis=(T.onas_nadpis||'').replace(/ (zo|z|v|vo|na|a|s|so|k|o) /g,' $1&nbsp;');T.onas_text=(T.onas_text||'').trim().replace(/\n+/g,'<br>');
T.spravy_adresa=(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(web.spravy_adresa||'')||[''])[0];if(!T.spravy_adresa)varuj('Kolónky v kontakte nemajú adresu na odosielanie, otvárajú návštevníkovi jeho e-mail');
Object.assign(T,{email_wbr:(T.email||'').replace('@','<wbr>@'),url:URL_,obrazok:'zdielanie.jpg',rok,base:BASE,verzia:crypto.createHash('sha1').update(data).digest('hex').slice(0,8),
  zoznam:[...AKCIE,...INTERPRETI].map(s=>`<li>${html(s.n)}${s.e?', '+html(s.e):''}</li>`).join('')});
const dopln=(s,t=T)=>s.replace(/\{\{(\w+)\}\}/g,(_,k)=>t[k]??'');T.formular=dopln(await fs.readFile('src/formular.html','utf8'));
for(const f of['index.html','404.html'])await fs.writeFile(`${OUT}/${f}`,dopln(await fs.readFile('src/'+f,'utf8')));
const doJs=x=>JSON.stringify(x).replace(/</g,'\\u003c');
if(PORT){await fs.mkdir(OUT+'/portfolio');await fs.writeFile(OUT+'/portfolio/index.html',dopln(await fs.readFile('src/portfolio.html','utf8'),{...T,p_nadpis:html(PORT.nadpis),p_kontakt:html(PORT.kontakt),p_akcie:doJs(PORT.akcie),p_fotky:doJs(PORT.fotky)}));console.log(`Portfólio: ${PORT.akcie.map(a=>a.n+' '+a.r.flat().length).join(', ')}`)}
await fs.copyFile('src/favicon.svg',OUT+'/favicon.svg');
await fs.cp('src/mail',OUT+'/mail',{recursive:true}); /* obrázky do mailov z kolóniek, používa ich google/spravy.gs */
await fs.writeFile(OUT+'/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${URL_}sitemap.xml\n`);
await fs.writeFile(OUT+'/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${URL_}</loc></url></urlset>\n`);
await fs.writeFile(OUT+'/.nojekyll','');
console.log(`Hotovo: ${AKCIE.length} akcií, ${INTERPRETI.length} interpretov, ${Object.keys(FOTKY).length} fotiek`);for(const s of[...AKCIE,...INTERPRETI])console.log(` ${s.n} (${s.e}; ${s.d}): ${s.f.length} = ${s.g.map(g=>g.n+' '+g.f.length).join(', ')}`);
