/* Poskladá web: content/ (texty a série) + media/ (fotky) + src/ (vzhľad) -> _site/
   Spúšťa sa samo na GitHube po každom uložení. Ručne: npm install && npm run build */
import fs from 'node:fs/promises';import path from 'node:path';import crypto from 'node:crypto';import os from 'node:os';
import sharp from 'sharp';import exifr from 'exifr';
const OUT='_site',CACHE='.cache/images',VER='1';
const BASE=(process.env.BASE_PATH||'').replace(/\/$/,''),URL_=(process.env.SITE_URL||'http://localhost:8080').replace(/\/$/,'').replace(/^http:(?!\/\/localhost)/,'https:')+'/';
const varuj=m=>console.log(`::warning::${m}`),json=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const html=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const pole=x=>(Array.isArray(x)?x:x?[x]:[]).filter(p=>typeof p=='string'&&p.trim());
const MES=['januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra'];
const datum=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(d||'');return m?`${+m[3]}. ${MES[m[2]-1]} ${m[1]}`:''};

await fs.rm(OUT,{recursive:true,force:true});await fs.mkdir(OUT+'/img',{recursive:true});await fs.mkdir(CACHE,{recursive:true});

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
    const l=await sharp(big.data).flatten({background:'#000'}).resize(60).blur(2.2).jpeg({quality:80}).toBuffer();
    const e=await exifr.parse(buf,{pick:['FocalLength','FNumber','ExposureTime','ISO']}).catch(()=>null)||{},t=e.ExposureTime;
    const info=[e.FocalLength&&`${Math.round(e.FocalLength)} mm`,e.FNumber&&`f/${+(+e.FNumber).toFixed(1)}`,t&&(t<1?`1/${Math.round(1/t)} s`:`${+t.toFixed(1)} s`),e.ISO&&`ISO ${e.ISO}`].filter(Boolean).join(', ');
    /* prevládajúci odtieň: farebné a svetlé body majú väčšiu váhu */
    const px=await sharp(big.data).flatten({background:'#000'}).resize(48,48,{fit:'fill'}).raw().toBuffer(),bin=Array(24).fill(0);
    for(let i=0;i<px.length;i+=3){const[r,g,b]=[px[i],px[i+1],px[i+2]],M=Math.max(r,g,b),d=M-Math.min(r,g,b);if(d<20)continue;
      const u=(M==r?((g-b)/d+6)%6:M==g?(b-r)/d+2:(r-g)/d+4)/6;bin[Math.floor(u*24)%24]+=(d/M)*M/255}
    const sum=bin.reduce((a,b)=>a+b),hue=sum>40?(bin.indexOf(Math.max(...bin))+.5)*15:null;
    m={w,h:hh,xl:+xl,m:info,l:'data:image/jpeg;base64,'+l.toString('base64'),hue};
    await fs.writeFile(meta,JSON.stringify(m));
  }
  await fs.copyFile(`${CACHE}/${h}.webp`,`${OUT}/img/${id}.webp`);if(m.xl)await fs.copyFile(`${CACHE}/${h}-xl.webp`,`${OUT}/img/${id}-xl.webp`);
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

const web=await json('content/web.json'),SERIE=[],FOTKY={},kluce=new Set();
const subory=(await fs.readdir('content/serie')).filter(f=>f.endsWith('.json')),zdroj=[];
for(const f of subory){try{zdroj.push({f,...await json('content/serie/'+f)})}catch(e){varuj(`Séria ${f} sa nedá prečítať, preskakujem ju`)}}
const cislo=x=>x===''||x==null||isNaN(x)?1e9:+x;
zdroj.sort((a,b)=>cislo(a.poradie)-cislo(b.poradie)||String(b.datum||'').localeCompare(String(a.datum||''))||a.f.localeCompare(b.f));
for(const s of zdroj){
  if(s.zobrazit===false)continue;
  if(!s.meno?.trim()){varuj(`Séria ${s.f} nemá meno, preskakujem ju`);continue}
  const f=await viac([...new Set(pole(s.fotky))]);let home=await viac(pole(s.uvod).slice(0,3));
  if(!f.length&&!home.length){varuj(`Séria ${s.meno} nemá žiadnu fotku, na webe nebude`);continue}
  if(!f.length)f.push(...home);if(!home.length)home=f.slice(0,2);
  for(const{id,hue,...x}of[...f,...home])FOTKY[id]=x;
  let k=slug(s.meno)||'seria';while(kluce.has(k))k+='-2';kluce.add(k);
  const[a,b]=farby(s.farba,home[0].hue);
  SERIE.push({k,t:napis(s.napis,s.meno),n:s.meno.trim().replace(/ (a|i|v|z|s|k|o|u|&) /gi,' $1\u00a0'),e:(s.akcia||'').trim(),d:datum(s.datum),a,b,home:home.map(x=>x.id),o:s.orez||'dole',v:Math.max(0,'abcd'.indexOf(s.rozlozenie||'abcd'[SERIE.length%4])),f:f.map(x=>x.id)});
}
if(!SERIE.length){console.log('::error::Na webe by nebola žiadna séria. Nechávam zverejnenú predošlú verziu.');process.exit(1)}

/* ---- písmo, texty, stránky ---- */
await fs.mkdir(OUT+'/fonts');let css='';
for(const w of[400,500,600])for(const[s,r]of[['latin-ext','U+0100-02FF,U+1E00-1EFF,U+20A0-20CF'],['latin','U+0000-00FF,U+2000-206F,U+2122']]){
  const n=`jost-${s}-${w}-normal.woff2`;await fs.copyFile('node_modules/@fontsource/jost/files/'+n,`${OUT}/fonts/${n}`);
  css+=`@font-face{font-family:Jost;font-weight:${w};font-display:swap;src:url(${n}) format("woff2");unicode-range:${r}}\n`}
await fs.writeFile(OUT+'/fonts/jost.css',css);
const data=`/* Vyrobené automaticky, neupravovať. */\nconst FOTKY=${JSON.stringify(FOTKY)};\nconst SERIE=${JSON.stringify(SERIE)};\n`;
await fs.writeFile(OUT+'/data.js',data);
const zd=pole(web.zdielanie)[0],og=(zd&&await daj(zd))||{id:SERIE[0].home[0]};
await sharp(`${OUT}/img/${og.id}.webp`).resize(1200,630,{fit:'cover',position:'attention'}).jpeg({quality:84}).toFile(OUT+'/zdielanie.jpg');
const v={...web,instagram:String(web.instagram||'').trim().replace(/^.*instagram\.com\//i,'').replace(/^@|\/.*$/g,'')},rok=new Date().getFullYear();
const T=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,html(x)]));
T.onas_nadpis=(T.onas_nadpis||'').replace(/ (zo|z|v|vo|na|a|s|so|k|o) /g,' $1&nbsp;');T.onas_text=(T.onas_text||'').trim().replace(/\n+/g,'<br>');
Object.assign(T,{email_wbr:(T.email||'').replace('@','<wbr>@'),url:URL_,obrazok:'zdielanie.jpg',rok,base:BASE,verzia:crypto.createHash('sha1').update(data).digest('hex').slice(0,8),
  zoznam:SERIE.map(s=>`<li>${html(s.n)}${s.e?', '+html(s.e):''}</li>`).join('')});
for(const f of['index.html','404.html'])await fs.writeFile(`${OUT}/${f}`,(await fs.readFile('src/'+f,'utf8')).replace(/\{\{(\w+)\}\}/g,(_,k)=>T[k]??''));
await fs.copyFile('src/favicon.svg',OUT+'/favicon.svg');
await fs.writeFile(OUT+'/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${URL_}sitemap.xml\n`);
await fs.writeFile(OUT+'/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${URL_}</loc></url></urlset>\n`);
await fs.writeFile(OUT+'/.nojekyll','');
console.log(`Hotovo: ${SERIE.length} sérií, ${Object.keys(FOTKY).length} fotiek`);for(const s of SERIE)console.log(` ${s.n}: ${s.f.length}, záblesk ${s.a}, úvod ${s.home.length}`);
