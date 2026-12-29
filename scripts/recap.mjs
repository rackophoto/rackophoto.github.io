/* Recap roka: content/recapy/<rok>.json -> údaje pre stránku a zmenšené fotky v _site/r/
   Masky postáv (postava pred nápisom) sú v content/masky/, vyrába ich scripts/vyrez.py. */
import fs from 'node:fs/promises';import path from 'node:path';import crypto from 'node:crypto';
import sharp from 'sharp';import exifr from 'exifr';
const VER='1',OREZ={stred:'50% 40%',hore:'50% 22%',dole:'50% 78%',vlavo:'35% 40%',vpravo:'63% 38%'};
const txt=x=>String(x??'').trim(),foto1=x=>txt(Array.isArray(x)?x[0]:x),den=d=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(txt(d));return m?[+m[2],+m[3]]:null};
export async function recapy({OUT,CACHE,varuj,farby,odtien,slug}){
  const out=[];await fs.mkdir(OUT+'/r',{recursive:true});
  const nacitaj=async p=>{const src=path.normalize(decodeURI(p).replace(/^\/+/,''));if(!src.startsWith('media'+path.sep))throw Error('mimo priečinka media');
    const buf=await fs.readFile(src);return{src,buf,h:crypto.createHash('sha1').update(buf).digest('hex').slice(0,12)}};
  /* hotový obrázok si pamätá medzi zostaveniami */
  const uloz=async(f,meno,rob)=>{const kl=`r${VER}-${meno}`,c=`${CACHE}/${kl}`;if(!await fs.access(c).then(()=>true,()=>false))await rob(c);
    const u=`r/${slug(path.parse(f.src).name)||'foto'}-${meno}`;await fs.copyFile(c,`${OUT}/${u}`);return u};
  const velka=async(p,cela,tma,postava)=>{const f=await nacitaj(p),[w,h]=cela?[2200,2212]:[1600,1800],k=`${f.h}-${cela?'c':'m'}${tma?'t':''}`;
    const zaklad=async()=>{let a=await sharp(f.buf,{failOn:'none'}).rotate().toColorspace('srgb').flatten({background:'#000'}).resize(w,h,{fit:'inside',withoutEnlargement:true}).raw().toBuffer({resolveWithObject:true});
      const raw={width:a.info.width,height:a.info.height,channels:a.info.channels};
      if(tma){const H=raw.height>>1;for(let y=0;y<H;y++){const q=.5+.5*Math.pow(y/H,1.5);for(let i=y*raw.width*raw.channels,e=i+raw.width*raw.channels;i<e;i++)a.data[i]*=q}}
      return[a.data,raw]};
    const u=await uloz(f,k+'.webp',async c=>{const[d,raw]=await zaklad();await sharp(d,{raw}).webp({quality:82}).toFile(c)}),m=await sharp(`${OUT}/${u}`).metadata();let v='';
    if(postava){const maska=`content/masky/${f.h}.jpg`;
      if(await fs.access(maska).then(()=>true,()=>false))v=await uloz(f,k+'-p.webp',async c=>{const[d,raw]=await zaklad();
        const al=await sharp(maska).greyscale().resize(raw.width,raw.height,{fit:'fill'}).extractChannel(0).raw().toBuffer(),q=Buffer.alloc(raw.width*raw.height*4);
        for(let i=0;i<al.length;i++){const z=al[i];if(!z)continue;for(let j=0;j<3;j++)q[i*4+j]=d[i*raw.channels+j];q[i*4+3]=z}
        await sharp(q,{raw:{width:raw.width,height:raw.height,channels:4}}).webp({quality:80,alphaQuality:80}).toFile(c)});
      else varuj(`Recap: k fotke ${p} sa nepodarilo vyrobiť výrez postavy, nápis bude pred ňou`)}
    return{f:u,...v&&{v},r:+(m.width/m.height).toFixed(4),buf:f.buf}};
  const pol=async(p,popis,d)=>{const f=await nacitaj(p),u=await uloz(f,f.h+'-s.webp',c=>sharp(f.buf,{failOn:'none'}).rotate().toColorspace('srgb').resize(620,620,{fit:'inside'}).webp({quality:82}).toFile(c)),m=await sharp(`${OUT}/${u}`).metadata();
    if(!popis){const t=(await exifr.parse(f.buf,{pick:['DateTimeOriginal'],reviveValues:false}).catch(()=>null))?.DateTimeOriginal,x=/^\d{4}:(\d\d):(\d\d) (\d\d:\d\d)/.exec(t||'');popis=x?`${+x[2]}. ${+x[1]}., ${x[3]}`:d?`${d[1]}. ${d[0]}.`:''}
    return{f:u,w:m.width,h:m.height,c:popis}};
  for(const f of(await fs.readdir('content/recapy').catch(()=>[])).filter(f=>f.endsWith('.json'))){try{
    const j=JSON.parse(await fs.readFile('content/recapy/'+f,'utf8')),rok=+(/20\d\d/.exec(txt(j.rok))||/20\d\d/.exec(f)||[])[0];if(!rok){varuj(`Recap ${f} nemá vyplnený rok, preskakujem ho`);continue}
    const z=[],pasy=[];let d=[1,1];
    for(const s of Array.isArray(j.zastavky)?j.zastavky:[]){const p=foto1(s?.fotka);if(!p)continue;
      try{d=den(s.datum)||d;const cela=s.velkost=='cela'||s.velkost=='vyska',napis=txt(s.napis).toLocaleUpperCase('sk'),{buf,...o}=await velka(p,cela,!!s.stmavit,!!s.postava&&!!napis);
        const k=/^#[0-9a-f]{6}$/i.test(txt(s.farba))?txt(s.farba):farby('',await odtien(buf))[1],pf=foto1(s.polaroid);
        const q={...o,d,k,...cela&&{c:s.velkost=='vyska'?2:1},...OREZ[s.orez]&&{o:OREZ[s.orez]},...napis&&{t:napis},...txt(s.kto)&&{m:txt(s.kto)},...txt(s.stitok)&&{s:txt(s.stitok)},...txt(s.text)&&{x:txt(s.text)}};
        if(pf)try{q.p=await pol(pf,txt(s.polaroid_popis),d)}catch(e){varuj(`Recap ${rok}: polaroid ${pf} sa nepodarilo načítať (${e.message})`)}
        z.push(q);pasy.push(await sharp(buf,{failOn:'none'}).rotate().toColorspace('srgb').flatten({background:'#000'}).resize(40,120,{fit:'fill'}).removeAlpha().png().toBuffer())}
      catch(e){varuj(`Recap ${rok}: fotku ${p} sa nepodarilo načítať, zastávku preskakujem (${e.message})`)}}
    if(!z.length){varuj(`Recap ${rok} zatiaľ nemá žiadnu fotku, na webe nebude`);continue}
    /* svetlo do nápisu: farby fotiek z celého roka zľava doprava, úplne rozmazané a zosvetlené */
    const W=40*pasy.length,sv=await sharp(await sharp({create:{width:W,height:120,channels:3,background:'#000'}}).composite(pasy.map((input,i)=>({input,left:i*40,top:0}))).png().toBuffer()).blur(17).modulate({saturation:1.7}).raw().toBuffer({resolveWithObject:true}),b=sv.data,ch=sv.info.channels;
    for(let i=0;i<b.length;i+=ch){const q=Math.max(1,219/Math.max(3,b[i],b[i+1],b[i+2]));for(let n=0;n<3;n++)b[i+n]=Math.min(255,b[i+n]*q+14)}
    const svb=await sharp(b,{raw:{width:W,height:120,channels:ch}}).blur(8).resize(160,60,{fit:'fill'}).webp({quality:90}).toBuffer(),svn=`r/svetlo-${rok}-${crypto.createHash('sha1').update(svb).digest('hex').slice(0,6)}.webp`;await fs.writeFile(`${OUT}/${svn}`,svb);
    const kf=foto1(j.koniec_fotka);let kp=null;if(kf)try{kp=await pol(kf,txt(j.koniec_popis),null)}catch(e){varuj(`Recap ${rok}: poslednú fotku sa nepodarilo načítať (${e.message})`)}
    out.push({rok,v:j.zobrazit===true?1:0,od:txt(j.zobrazit_od).slice(0,10),do:txt(j.zobrazit_do).slice(0,10),u:txt(j.uvod),sv:svn,z,k:{t:(txt(j.koniec_slovo)||'Ďakujem').toLocaleUpperCase('sk'),s:txt(j.koniec_stitok)||`Vidíme sa v roku ${rok+1}`,x:txt(j.koniec_text),...kp&&{p:kp}}});
    console.log(`Recap ${rok}: ${z.length} zastávok, ${j.zobrazit===true?'zapnutý':'vypnutý'}${j.zobrazit_do?', do '+j.zobrazit_do:''}`)
  }catch(e){varuj(`Recap ${f} sa nepodarilo pripraviť, preskakujem ho (${e.message})`)}}
  return out.sort((a,b)=>b.rok-a.rok)}
