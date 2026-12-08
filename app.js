{
/* ---------- Bases ---------- */
const CDN='https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/';
const FILES={fr:'quran_fr.json',en:'quran_en.json',kab:'quran_kab.json',none:'quran.json',tl:'quran_transliteration.json'};
const RECITERS=[
 ['ar.alafasy','Mishary Rashid Alafasy',128,'Alafasy_128kbps'],['ar.abdulbasitmurattal','Abdul Basit (Murattal)',192,'Abdul_Basit_Murattal_192kbps'],
 ['ar.husary','Mahmoud Khalil Al-Husary',128,'Husary_128kbps'],['ar.minshawi','Mohamed Siddiq Al-Minshawi',128,'Minshawy_Murattal_128kbps'],
 ['ar.abdurrahmaansudais','Abdurrahman As-Sudais',192,'Abdurrahmaan_As-Sudais_192kbps'],['ar.mahermuaiqly','Maher Al-Muaiqly',128,'MaherAlMuaiqly128kbps'],
 ['ar.saoodshuraym','Saoud Ash-Shuraym',64,'Saood_ash-Shuraym_128kbps'],['ar.hudhaify','Ali Al-Hudhaify',128,'Hudhaify_128kbps'],['ar.shaatree','Abu Bakr Ash-Shaatree',128,'Abu_Bakr_Ash-Shaatree_128kbps'],
 ['surah:hassan','Hassan Mohamed Saleh (sourate entière)',0,'',['https://archive.org/download/hassan_mohaed_saleh/','https://ia903208.us.archive.org/21/items/hassan_mohaed_saleh/']]];
const isSurahRec=()=>String(S.reciter).startsWith('surah:');
const BASMALA='بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
const TOTAL=6236;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('coran.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('coran.'+k,JSON.stringify(v))}catch(e){}}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const hm=d=>d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});

const S={data:{},surahs:[],offsets:[],cur:null,ayahs:[],idx:-1,playing:false,repeat:false,audioBlocked:false,rep:0,
 reciter:store.get('reciter','ar.alafasy'),tr:store.get('tr2','fr'),tl:store.get('tl2','on'),wbOn:store.get('wb','on'),fs:store.get('fs','1'),speed:store.get('speed','1'),
 memo:store.get('memo',{on:false,reps:3,from:1,to:0,loop:true,hide:false}),
 favs:store.get('favs',[]),read:store.get('read',{}),days:store.get('days',[])};
if(!FILES[S.tr])S.tr='fr';
const audio=$('audio');let tzAudio=null;

$('reciterTop').innerHTML=RECITERS.map(r=>`<option value="${r[0]}">${esc(r[1])}</option>`).join('');
$('reciterTop').value=S.reciter;$('trSel').value=S.tr;$('tlSel').value=S.tl;$('fsSel').value=S.fs;$('spSel').value=S.speed;$('wbSel').value=S.wbOn;
document.documentElement.style.setProperty('--fs',S.fs);
const typeFr=t=>t==='meccan'?'Mecquoise':'Médinoise';

async function getFile(key){
 if(S.data[key])return S.data[key];
 const name=FILES[key];let lastErr;
 for(const url of [name,CDN+name]){
  try{const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(Array.isArray(j)&&j.length===114){S.data[key]=j;return j}}catch(e){lastErr=e}
 }
 throw lastErr||new Error('Données introuvables');
}

/* ---------- Navigation par onglets ---------- */
const VIEWS=['accueil','coran','salat','priere','ramadan','calendrier','zakat','recherche','favoris','khatma','adhkar','tasbih'];
let curView='';
function show(v){
 if(!VIEWS.includes(v))v='accueil';
 curView=v;
 document.querySelectorAll('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));
 document.querySelectorAll('#tabs a').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const t=document.querySelector(`#tabs a[data-v="${v}"]`);if(t)$('tabs').scrollLeft=Math.max(0,t.offsetLeft-40);
 document.querySelector('#v-'+v).scrollTop=0;
 if(v==='accueil')renderHome().then(()=>{showSadaqa();showInstall()}).catch(()=>{});
 if(v==='priere'){renderPrayer();diag();if(S.qibla!=null&&!DIAG.start&&!/iPhone|iPad|iPod/.test(navigator.userAgent))startCompass()}
 if(v==='favoris')renderFavs();
 if(v==='khatma')renderKhatma();
 if(v==='adhkar')renderAdhkar();
 if(v==='tasbih')renderTasbih();
 if(v==='calendrier')renderCal();
 if(v==='salat')renderGuide();
 if(v==='ramadan')renderRamadan();
 if(v==='zakat')renderZakat();
}
function go(v){if(location.hash==='#'+v)show(v);else location.hash=v}
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));

/* ---------- Liste des sourates ---------- */
async function loadList(){
 $('list').innerHTML='<li class="state">Chargement des sourates…</li>';
 try{const d=await getFile(S.tr);
  let acc=0;S.offsets=d.map(c=>{const o=acc;acc+=c.total_verses;return o});
  S.surahs=d.map(c=>({number:c.id,name:c.name,tname:c.transliteration,meaning:c.translation,type:c.type,count:c.total_verses}));
  renderList();
  if(curView==='accueil')renderHome().then(()=>{showSadaqa();showInstall()}).catch(()=>{});
  if(curView==='khatma')renderKhatma();
 }catch(e){$('list').innerHTML=`<li class="state">Impossible de charger le Coran. Vérifiez votre connexion Internet.<br><button class="chip" id="retry">Réessayer</button></li>`;$('retry').onclick=loadList}
}
function renderList(){
 const q=$('q').value.trim().toLowerCase();
 const items=S.surahs.filter(s=>!q||String(s.number)===q||s.tname.toLowerCase().includes(q)||String(s.meaning).toLowerCase().includes(q)||s.name.includes(q));
 $('list').innerHTML=items.length?items.map(s=>`<li><button data-n="${s.number}" aria-current="${!!(S.cur&&S.cur.number===s.number)}">
  <span class="num"><span>${s.number}</span></span>
  <span><span class="sname">${esc(s.tname)}${S.read[s.number]?' ✓':''}</span><br><span class="smeta">${esc(s.meaning)} · ${s.count} versets</span></span>
  <span class="sar">${esc(s.name)}</span></button></li>`).join(''):'<li class="state">Aucune sourate trouvée.</li>';
}
$('list').onclick=e=>{const b=e.target.closest('button[data-n]');if(b)openSurah(+b.dataset.n)};
$('q').oninput=renderList;

/* ---------- Lecteur de sourate ---------- */
function audioUrl(i,alt){
 const r=RECITERS.find(x=>x[0]===S.reciter)||RECITERS[0];
 const wv=!alt&&S.wb&&S.wb[S.ayahs[i].n];if(wv&&wv.url)return wv.url;
 if(alt){const p=n=>String(n).padStart(3,'0');return `https://everyayah.com/data/${r[3]}/${p(S.cur.number)}${p(S.ayahs[i].n)}.mp3`}
 const g=S.offsets[S.cur.number-1]+S.ayahs[i].n;
 return `https://cdn.islamic.network/quran/audio/${r[2]}/${r[0]}/${g}.mp3`;
}
let loadToken=0;
async function openSurah(n,startAyah){
 if(tzAudio){tzAudio.pause();tzAudio=null}
 const tok=++loadToken;stop();
 if(curView!=='coran')go('coran');
 document.body.classList.add('reading');
 $('reader').innerHTML='<div class="state">Chargement de la sourate…</div>';
 try{
  const d=await getFile(S.tr);const tl=S.tl==='on'?await getFile('tl'):null;
  if(!S.surahs.length)await loadList();
  if(tok!==loadToken)return;
  const c=d[n-1];
  S.cur=S.surahs[n-1];S.idx=-1;
  S.ayahs=c.verses.map((v,i)=>({n:v.id,ar:v.text,tr:v.translation,tl:tl?tl[n-1].verses[i].transliteration:null}));
  renderReader();renderList();
  S.wb=null;const rc=S.reciter;loadWords(n,w=>{if(tok!==loadToken||S.reciter!==rc)return;S.wb=w;applyWords();wbSwap()},startAyah);
  const li=$('list').querySelector(`[data-n="${n}"]`);if(li)li.scrollIntoView({block:'nearest'});
  $('pTitle').textContent=`${n}. ${S.cur.tname}`;$('pSub').textContent='Prêt à écouter';
  if(startAyah&&startAyah<=S.ayahs.length){S.idx=startAyah-1;highlight(true)}else $('main').scrollTop=0;
 }catch(e){if(tok!==loadToken)return;
  $('reader').innerHTML=`<div class="state">Impossible de charger cette sourate. Vérifiez votre connexion.<br><button class="chip" id="retry2">Réessayer</button></div>`;
  $('retry2').onclick=()=>openSurah(n,startAyah)}
}
const isFav=(s,a)=>S.favs.some(f=>f.s===s&&f.a===a);
function memoPanel(){
 const m=S.memo,n=S.cur.count;
 return `<div class="memo" id="memoPanel"${m.on?'':' hidden'}>
  <label>Répéter chaque verset <select id="mReps">${[1,2,3,5,7,10,20].map(x=>`<option${x===m.reps?' selected':''}>${x}</option>`).join('')}</select> fois</label>
  <label>Du verset <input type="number" id="mFrom" min="1" max="${n}" value="${Math.min(m.from||1,n)}"> au verset <input type="number" id="mTo" min="1" max="${n}" value="${m.to&&m.to<=n?m.to:n}"></label>
  <label class="ck"><input type="checkbox" id="mLoop"${m.loop?' checked':''}><span>Recommencer la plage en boucle</span></label>
  <label class="ck"><input type="checkbox" id="mHide"${m.hide?' checked':''}><span>Masquer le texte arabe (touchez un verset pour le voir)</span></label>
 </div>`;
}
function renderReader(){
 const s=S.cur;
 S.memo.hide=false; /* v43 : l'arabe est toujours net à l'ouverture d'une sourate */
 $('reader').innerHTML=`<section class="shead"><div class="sar">${esc(s.name)}</div>
  <h2>${s.number}. ${esc(s.tname)}</h2><p>${esc(s.meaning)} · ${typeFr(s.type)} · ${s.count} versets</p>
  <div class="tools"><button class="chip primary" id="playAll">Écouter la sourate</button>
  <button class="chip" id="memoBtn" aria-pressed="${S.memo.on}">${S.memo.on?'Mémorisation activée':'Mode mémorisation'}</button>
  <button class="chip" id="readBtn">${S.read[s.number]?'Lue ✓':'Marquer comme lue'}</button>
  ${isSurahRec()?'':`<button class="chip" id="dlBtn">${dlLabel(s.number)}</button>`}
  <button class="tzspecial" id="tzBtn" title="Écouter l’explication (tafsir) de cette sourate en tamazight"><span class="tzyaz" aria-hidden="true">ⵣ</span><span class="tzlbl"><b id="tzLbl">🎧 Tafsir en tamazight</b><small>Écoutez l’explication en kabyle</small></span><span class="tznew">Nouveau</span></button>
  ${s.number>1?'<button class="chip" id="prevS">‹ Précédente</button>':''}${s.number<114?'<button class="chip" id="nextS">Suivante ›</button>':''}</div>
  ${memoPanel()}</section>
  ${s.number!==1&&s.number!==9?`<div class="basmala">${BASMALA}</div>${S.tl==='on'?'<div class="tl" style="text-align:center">Bismi Allahi alrrahmani alrraheemi</div>':''}`:''}
  ${S.ayahs.map((a,i)=>`<article class="ayah" id="a${i}"><div class="ar">${arHtml(a)}</div>
   ${a.tl?`<div class="tl">${esc(a.tl)}</div>`:''}${a.tr?`<div class="tr"${S.tr==='kab'?' lang="kab"':''}>${a.n}. ${esc(a.tr)}</div>`:''}
   <div class="arow"><button data-play="${i}">▶ Écouter</button><button class="fav" data-fav="${i}" aria-pressed="${isFav(s.number,a.n)}">${isFav(s.number,a.n)?'★ Favori':'☆ Favori'}</button><button data-mark="${i}">Marque-page</button><button data-share="${i}">Partager</button><button class="tf" data-tf="${i}" aria-expanded="false">Explication</button></div><div class="tafsir" id="tf${i}" hidden></div></article>`).join('')}${S.tr==='kab'?'<p class="src" style="text-align:center;margin:18px 0">Tasuqilt s teqbaylit : Ramdane At Mansour · Source : Tanzil.net (usage non commercial)</p>':''}`;
 $('reader').classList.toggle('hidear',S.memo.on&&S.memo.hide);
 $('playAll').onclick=()=>playAt(S.memo.on?Math.max(0,(S.memo.from||1)-1):0);
 $('memoBtn').onclick=()=>{S.memo.on=!S.memo.on;saveMemo();$('memoBtn').setAttribute('aria-pressed',S.memo.on);$('memoBtn').textContent=S.memo.on?'Mémorisation activée':'Mode mémorisation';$('memoPanel').hidden=!S.memo.on;$('reader').classList.toggle('hidear',S.memo.on&&S.memo.hide)};
 $('readBtn').onclick=()=>{toggleRead(s.number);$('readBtn').textContent=S.read[s.number]?'Lue ✓':'Marquer comme lue'};
 if($('dlBtn'))$('dlBtn').onclick=()=>dlSurah(s.number);
 if($('tzBtn'))$('tzBtn').onclick=()=>tafsirTz(s.number);
 const upd=()=>{S.memo.reps=+$('mReps').value;S.memo.from=Math.max(1,Math.min(+$('mFrom').value||1,s.count));S.memo.to=Math.max(S.memo.from,Math.min(+$('mTo').value||s.count,s.count));S.memo.loop=$('mLoop').checked;S.memo.hide=$('mHide').checked;saveMemo();$('reader').classList.toggle('hidear',S.memo.on&&S.memo.hide)};
 ['mReps','mFrom','mTo','mLoop','mHide'].forEach(id=>$(id).onchange=upd);
 if($('prevS'))$('prevS').onclick=()=>openSurah(s.number-1);
 if($('nextS'))$('nextS').onclick=()=>openSurah(s.number+1);
}
function saveMemo(){store.set('memo',S.memo)}
$('reader').addEventListener('click',e=>{
 const p=e.target.closest('[data-play]');if(p){S.rep=0;return playAt(+p.dataset.play)}
 const t=e.target.closest('[data-tf]');if(t)return toggleTafsir(+t.dataset.tf,t);
 const f=e.target.closest('[data-fav]');if(f){const a=S.ayahs[+f.dataset.fav].n,on=toggleFav(S.cur.number,a);f.setAttribute('aria-pressed',on);f.textContent=on?'★ Favori':'☆ Favori';return}
 const sh=e.target.closest('[data-share]');if(sh){shareVerse(S.cur.number,S.ayahs[+sh.dataset.share].n);return}
 const m=e.target.closest('[data-mark]');if(m){store.set('last',{s:S.cur.number,a:+m.dataset.mark+1});m.textContent='✓ Enregistré';setTimeout(()=>{m.textContent='Marque-page'},1500);return}
 const ar=e.target.closest('.hidear .ayah .ar');if(ar)ar.classList.toggle('show');
});

/* ---------- Favoris ---------- */
function toggleFav(s,a){
 const i=S.favs.findIndex(f=>f.s===s&&f.a===a);
 if(i>=0)S.favs.splice(i,1);else S.favs.unshift({s,a,t:Date.now()});
 store.set('favs',S.favs);return i<0;
}
async function renderFavs(){
 const box=$('favList');
 if(!S.favs.length){box.innerHTML='<div class="card empty">Aucun favori pour l’instant. Appuyez sur « ☆ Favori » sous un verset pour l’ajouter ici.</div>';return}
 box.innerHTML='<p class="muted">Chargement…</p>';
 let d;try{d=await getFile(S.tr)}catch(e){box.innerHTML='<div class="card empty">Connexion nécessaire pour afficher les favoris.</div>';return}
 box.innerHTML=S.favs.map((f,i)=>{const c=d[f.s-1],v=c&&c.verses[f.a-1];if(!v)return'';
  return `<div class="card"><div class="ref">${esc(c.transliteration)} ${f.s}:${f.a}</div><div class="ar-txt">${esc(v.text)}</div>${v.translation?`<p class="muted">${esc(v.translation)}</p>`:''}
  <div class="row"><button class="btn green" data-open="${i}">Ouvrir</button><button class="btn" data-del="${i}">Retirer</button></div></div>`}).join('');
}
$('favList').onclick=e=>{
 const o=e.target.closest('[data-open]');if(o){const f=S.favs[+o.dataset.open];openSurah(f.s,f.a);return}
 const d=e.target.closest('[data-del]');if(d){S.favs.splice(+d.dataset.del,1);store.set('favs',S.favs);renderFavs()}
};

/* ---------- Khatma ---------- */
function toggleRead(n){
 if(S.read[n])delete S.read[n];else{S.read[n]=today();if(!S.days.includes(today())){S.days.push(today());store.set('days',S.days.slice(-400))}}
 store.set('read',S.read);renderList();
}
function streak(){
 const set=new Set(S.days);let n=0;const d=new Date();
 if(!set.has(today()))d.setDate(d.getDate()-1);
 for(;;){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(set.has(k)){n++;d.setDate(d.getDate()-1)}else break}
 return n;
}
function khatmaStats(){
 const done=S.surahs.reduce((t,s)=>t+(S.read[s.number]?s.count:0),0);
 const goal=store.get('goal',null);
 let perDay=null,left=null;
 if(goal){const end=new Date(goal.start);end.setDate(end.getDate()+goal.days);left=Math.max(1,Math.ceil((end-new Date())/864e5));perDay=Math.ceil((TOTAL-done)/left)}
 return{done,pct:Math.round(done/TOTAL*1000)/10,goal,perDay,left};
}
function renderKhatma(){
 const box=$('khatmaBox');
 if(!S.surahs.length){box.innerHTML='<p class="muted">Chargement…</p>';return}
 const k=khatmaStats();const next=S.surahs.find(s=>!S.read[s.number]);
 box.innerHTML=`<div class="card hero"><div class="row" style="justify-content:space-between"><div><div class="big">${k.pct.toLocaleString('fr-FR')} %</div><div class="muted">${k.done.toLocaleString('fr-FR')} versets lus sur 6 236</div></div>
  <div style="text-align:right"><div class="big">${streak()}</div><div class="muted">jour(s) de suite</div></div></div>
  <div class="bar" style="margin-top:14px;background:rgba(255,255,255,.2)"><i style="width:${k.pct}%"></i></div>
  ${k.goal?`<p style="margin:12px 0 0">Objectif : terminer en ${k.goal.days} jours. Il reste ${k.left} jour(s) : lisez environ <b>${Math.max(0,k.perDay)} versets par jour</b>.</p>`:'<p style="margin:12px 0 0">Choisissez un objectif ci-dessous pour savoir combien lire chaque jour.</p>'}
  ${next?`<div class="row" style="margin-top:12px"><button class="btn gold" id="kNext">Continuer : ${esc(next.tname)} (${next.number})</button></div>`:'<p><b>Machâ’Allah, khatma terminée !</b></p>'}</div>
  <div class="card"><h3>Mon objectif</h3><div class="row">${[7,15,30,60,90].map(d=>`<button class="btn${k.goal&&k.goal.days===d?' green':''}" data-goal="${d}">${d} jours</button>`).join('')}</div>
  <div class="row" style="margin-top:10px"><button class="btn" id="kReset">Recommencer une nouvelle khatma</button></div></div>
  <div class="card"><h3>Sourates lues</h3><p class="muted" style="margin-top:0">Touchez une sourate pour la marquer comme lue ou non lue.</p>
  <div class="sgrid">${S.surahs.map(s=>`<button class="${S.read[s.number]?'done':''}" data-r="${s.number}" title="${esc(s.tname)}">${s.number}</button>`).join('')}</div></div>`;
 if($('kNext'))$('kNext').onclick=()=>openSurah(next.number);
 box.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{store.set('goal',{days:+b.dataset.goal,start:Date.now()});renderKhatma()});
 $('kReset').onclick=()=>{showConfirm('Effacer la progression et recommencer ?',()=>{S.read={};store.set('read',S.read);const g=store.get('goal',null);if(g){g.start=Date.now();store.set('goal',g)}renderKhatma();renderList()})};
 box.querySelector('.sgrid').onclick=e=>{const b=e.target.closest('[data-r]');if(b){toggleRead(+b.dataset.r);renderKhatma()}};
}
function showConfirm(msg,ok){
 const t=$('toast');t.innerHTML=`<b>${esc(msg)}</b><span class="row" style="margin-top:8px"><button class="btn gold" id="cYes">Oui</button><button class="btn" id="cNo">Annuler</button></span>`;t.hidden=false;
 $('cYes').onclick=()=>{t.hidden=true;ok()};$('cNo').onclick=()=>{t.hidden=true};
}

/* ---------- Explication (tafsir) ---------- */
const TF={};
async function frTafsir(s){
 if(TF['fr'+s])return TF['fr'+s];
 const r=await fetch(`https://quranenc.com/api/v1/translation/sura/french_mokhtasar/${s}`);if(!r.ok)throw new Error(r.status);
 const j=await r.json();const m={};(j.result||[]).forEach(x=>{m[+x.aya]=x.translation});
 if(!Object.keys(m).length)throw new Error('vide');return TF['fr'+s]=m;
}
async function enTafsir(s,a){
 const r=await fetch(`https://api.quran.com/api/v4/tafsirs/169/by_ayah/${s}:${a}`);if(!r.ok)throw new Error(r.status);
 const j=await r.json();const html=j.tafsir&&j.tafsir.text;if(!html)throw new Error('vide');
 const doc=new DOMParser().parseFromString(html,'text/html');
 const parts=[...doc.body.querySelectorAll('p,h2,h3')].map(n=>n.textContent.trim()).filter(Boolean);
 return parts.length?parts:[doc.body.textContent.trim()];
}
const tfLinks=(s,a)=>`<p class="src">Lire aussi sur <a href="https://quranenc.com/fr/browse/french_mokhtasar/${s}#${a}" target="_blank" rel="noopener">QuranEnc (français)</a> ou <a href="https://quran.com/${s}:${a}/tafsirs" target="_blank" rel="noopener">quran.com</a>.</p>`;
async function toggleTafsir(i,btn){
 const box=$('tf'+i);
 if(!box.hidden){box.hidden=true;btn.setAttribute('aria-expanded','false');btn.textContent='Explication';return}
 box.hidden=false;btn.setAttribute('aria-expanded','true');btn.textContent='Masquer';
 if(box.dataset.done)return;
 const s=S.cur.number,a=S.ayahs[i].n;
 box.innerHTML='<p>Chargement de l’explication…</p>';
 try{const m=await frTafsir(s);const t=m[a];if(!t)throw new Error('absent');
  box.innerHTML=String(t).split(/\n+/).filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('')+`<p class="src">Source : Al-Mukhtasar, explication abrégée du Coran (Centre Tafsir), traduction française, via QuranEnc.</p>`;
  box.dataset.done=1;return;
 }catch(e){}
 try{const parts=await enTafsir(s,a);
  box.innerHTML=`<p class="src" style="margin-top:0">Explication française indisponible, voici le tafsir d'Ibn Kathir (abrégé, en anglais) :</p>`+parts.map(x=>`<p>${esc(x)}</p>`).join('')+`<p class="src">Source : Tafsir Ibn Kathir (abrégé), via quran.com.</p>`;
  box.dataset.done=1;return;
 }catch(e){}
 box.innerHTML='<p>Impossible de charger l’explication ici (connexion ou page qui bloque Internet).</p>'+tfLinks(s,a);
}

/* ---------- Audio ---------- */
function highlight(scroll){
 document.querySelectorAll('.ayah.playing').forEach(x=>x.classList.remove('playing'));
 const el=$('a'+S.idx);if(el){el.classList.add('playing');if(scroll)el.scrollIntoView({block:'center'})}
 if(S.cur&&S.idx>=0){$('pSub').textContent=`Verset ${S.idx+1} / ${S.ayahs.length}`+(S.memo.on&&S.memo.reps>1?` · ${S.rep+1}/${S.memo.reps}`:'');store.set('last',{s:S.cur.number,a:S.idx+1})}
}
function setIcon(){$('playIcon').innerHTML=S.playing?'<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>':'<path d="M8 5v14l11-7z"/>';$('playBtn').setAttribute('aria-label',S.playing?'Pause':'Lecture')}
function showToast(html){const t=$('toast');t.innerHTML=`<button id="toastX" aria-label="Fermer">×</button>${html}`;t.hidden=false;$('toastX').onclick=()=>{t.hidden=true}}
function audioFailed(){
 S.playing=false;setIcon();const n=S.cur?S.cur.number:1;
 showToast(`<b>Pas de son ici.</b> Vérifiez votre connexion. Vous pouvez aussi écouter sur <a href="https://quran.com/${n}" target="_blank" rel="noopener">quran.com/${n}</a>.`);
 $('pSub').textContent='Audio indisponible';
}
function playSurahFile(alt){
 const r=RECITERS.find(x=>x[0]===S.reciter);const n=S.cur.number;
 S.idx=0;document.querySelectorAll('.ayah.playing').forEach(x=>x.classList.remove('playing'));
 $('pSub').textContent='Sourate entière · '+r[1].replace(/ \(.*\)/,'');
 audio.src=r[4][alt?1:0]+String(n).padStart(3,'0')+'.mp3';audio.playbackRate=+S.speed;
 const p=audio.play();
 if(p&&p.then)p.then(()=>{S.playing=true;setIcon()}).catch(err=>{if(err&&err.name==='AbortError')return;if(err&&err.name==='NotAllowedError'){S.playing=false;setIcon();$('pSub').textContent='Appuyez sur ▶ pour écouter'}else if(!alt)playSurahFile(true);else audioFailed()});
}
function playAt(i,alt){
 if(!S.ayahs.length||i<0)return;
 if(isSurahRec()){if(i>=S.ayahs.length){stop();return}return playSurahFile(alt)}
 if(i>=S.ayahs.length){stop();$('pSub').textContent='Sourate terminée';if(!S.memo.on&&!S.read[S.cur.number]){toggleRead(S.cur.number);if($('readBtn'))$('readBtn').textContent='Lue ✓'}return}
 if(i!==S.idx)S.rep=0;
 S.idx=i;highlight(true);
 audio.src=audioUrl(i,alt);audio.playbackRate=+S.speed;
 const p=audio.play();
 if(p&&p.then)p.then(()=>{S.playing=true;setIcon()}).catch(err=>{if(err&&err.name==='AbortError')return;if(err&&err.name==='NotAllowedError'){S.playing=false;setIcon();$('pSub').textContent='Appuyez sur ▶ pour écouter'}else if(!alt)playAt(i,true);else audioFailed()});
}
/* ---------- Surlignage mot à mot (horaires de quran.com) ---------- */
const QC={'ar.alafasy':7,'ar.abdulbasitmurattal':2,'ar.husary':6,'ar.minshawi':9,'ar.abdurrahmaansudais':3,'ar.shaatree':4,'ar.saoodshuraym':10};
const WBC={};
const WBP=20; // versets par page : les grandes sourates arrivent par morceaux (plus rapide sur téléphone)
async function wbPage(n,id,page,out){
 for(let t=0;t<2;t++){
  try{
   const r=await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${n}?words=true&word_fields=text_uthmani&audio=${id}&per_page=${WBP}&page=${page}`);
   if(!r.ok)continue;const j=await r.json();if(!j||!Array.isArray(j.verses))continue;
   for(const v of j.verses){
    const num=+String(v.verse_key||'').split(':')[1];const au=v.audio||{};
    if(!num||!au.url||!Array.isArray(au.segments)||!au.segments.length||!Array.isArray(v.words))continue;
    const words=v.words.filter(w=>w.char_type_name==='word'&&w.text_uthmani).map(w=>({p:+w.position,t:w.text_uthmani}));
    let segs=au.segments.filter(x=>Array.isArray(x)&&x.length>=3).map(x=>[+x[x.length-3],+x[x.length-2],+x[x.length-1]]).filter(x=>x.every(isFinite));
    if(!words.length||!segs.length)continue;
    if(Math.min(...segs.map(x=>x[0]))===0)segs=segs.map(x=>[x[0]+1,x[1],x[2]]);
    const url=/^https?:/.test(au.url)?au.url:(au.url.startsWith('//')?'https:'+au.url:'https://verses.quran.com/'+au.url.replace(/^\//,''));
    out[num]={url,words,segs};
   }
   return true;
  }catch(e){}
 }
 return false;
}
/* onPart(out) est appelé dès qu'un morceau arrive, pour surligner sans attendre toute la sourate */
async function loadWords(n,onPart,first){
 const id=QC[S.reciter];if(!id||S.wbOn!=='on')return null;
 const key=id+':'+n;if(WBC[key]){if(onPart)onPart(WBC[key]);return WBC[key]}
 const total=(S.surahs[n-1]&&S.surahs[n-1].count)||286,pages=Math.ceil(total/WBP);
 const out={};
 const start=Math.min(pages,Math.max(1,Math.ceil((first||1)/WBP)));
 const order=[start,...Array.from({length:pages},(_,k)=>k+1).filter(k=>k!==start)];
 let k=0;const worker=async()=>{while(k<order.length){const pg=order[k++];await wbPage(n,id,pg,out);if(onPart&&Object.keys(out).length)onPart(out)}};
 await Promise.all([worker(),worker(),worker()]);
 if(!Object.keys(out).length)return null;
 if(Object.keys(out).length>=total)WBC[key]=out;
 return out;
}
function arHtml(a){
 const w=S.wb&&S.wb[a.n];
 const body=w?w.words.map(x=>`<span class="w" data-w="${x.p}">${esc(x.t)}</span>`).join(' '):esc(a.ar);
 return body+`<span class="marker">${a.n}</span>`;
}
function wbSwap(){
 if(!S.wb||S.idx<0||isSurahRec()||!S.playing)return;
 const a=S.ayahs[S.idx],w=a&&S.wb[a.n];
 if(w&&audio.src!==w.url&&audio.currentTime<3){audio.src=w.url;audio.playbackRate=+S.speed;audio.play().catch(()=>{})}
}
function applyWords(){S.ayahs.forEach((a,i)=>{const el=document.querySelector('#a'+i+' .ar');if(!el)return;const has=!!(S.wb&&S.wb[a.n]);if(el.dataset.wb===String(has))return;el.dataset.wb=String(has);el.innerHTML=arHtml(a)})}
let wbRaf=0,wbLast=null;
function wbTick(){
 wbRaf=0;if(!S.playing||!S.wb||S.idx<0||isSurahRec())return clearWord();
 const a=S.ayahs[S.idx];const w=a&&S.wb[a.n];
 if(!w||audio.src!==w.url){clearWord();return}
 const t=audio.currentTime*1000;const sg=w.segs.find(x=>t>=x[1]&&t<x[2]);
 const el=sg?document.querySelector(`#a${S.idx} .w[data-w="${sg[0]}"]`):null;
 if(el!==wbLast){if(wbLast)wbLast.classList.remove('on');if(el)el.classList.add('on');wbLast=el}
 wbRaf=requestAnimationFrame(wbTick);
}
function clearWord(){if(wbLast)wbLast.classList.remove('on');wbLast=null}
audio.addEventListener('play',()=>{if(!wbRaf)wbRaf=requestAnimationFrame(wbTick)});
audio.addEventListener('pause',clearWord);audio.addEventListener('ended',clearWord);
function stop(){audio.pause();S.playing=false;setIcon()}
audio.onended=()=>{
 if(isSurahRec()){if(S.repeat){audio.currentTime=0;audio.play().catch(()=>{});return}stop();$('pSub').textContent='Sourate terminée';if(!S.read[S.cur.number]){toggleRead(S.cur.number);if($('readBtn'))$('readBtn').textContent='Lue ✓'}return}
 if(S.repeat)return playAt(S.idx);
 if(S.memo.on){
  if(S.rep+1<S.memo.reps){S.rep++;highlight(false);audio.currentTime=0;audio.play().catch(()=>{});return}
  const from=Math.max(0,(S.memo.from||1)-1),to=Math.min(S.memo.to||S.ayahs.length,S.ayahs.length)-1;
  let nx=S.idx+1;if(nx>to){if(S.memo.loop)nx=from;else{stop();$('pSub').textContent='Plage terminée';return}}
  S.rep=0;return playAt(nx);
 }
 playAt(S.idx+1);
};
audio.onpause=()=>{S.playing=false;setIcon()};audio.onplay=()=>{S.playing=true;setIcon()};
$('playBtn').onclick=()=>{if(!S.ayahs.length){const l=store.get('last',null);if(l)openSurah(+l.s,+l.a);else openSurah(1);return}if(S.playing)audio.pause();else if(S.idx<0)playAt(0);else if(audio.src&&!audio.ended&&audio.currentTime>0)audio.play().catch(audioFailed);else playAt(S.idx)};
$('prevBtn').onclick=()=>{if(isSurahRec()){audio.currentTime=Math.max(0,audio.currentTime-10);return}playAt(Math.max(0,S.idx-1))};
$('nextBtn').onclick=()=>{if(isSurahRec()){audio.currentTime=Math.min(audio.duration||0,audio.currentTime+10);return}playAt(S.idx+1)};
$('repeatBtn').onclick=()=>{S.repeat=!S.repeat;$('repeatBtn').setAttribute('aria-pressed',S.repeat)};
$('reciterTop').onchange=e=>{S.reciter=e.target.value;store.set('reciter',S.reciter);S.wb=null;if(S.cur&&S.ayahs.length){applyWords();const cn=S.cur.number,tk=loadToken,rc=S.reciter;loadWords(cn,w=>{if(tk!==loadToken||!S.cur||S.cur.number!==cn||S.reciter!==rc)return;S.wb=w;applyWords()},S.idx>=0?S.ayahs[S.idx].n:1)}if(isSurahRec())showToast('<b>'+esc(e.target.selectedOptions[0].text)+'</b> : la sourate est lue en entier, sans surligner les versets. Les boutons ⏮ ⏭ reculent ou avancent de 10 secondes. Le mode mémorisation verset par verset utilise les autres récitateurs.');if(S.playing&&S.idx>=0)playAt(S.idx)};
$('backBtn').onclick=()=>{document.body.classList.remove('reading');if(curView!=='coran')go('coran');setTimeout(()=>{const c=document.querySelector('#list button[aria-current=true]');if(c)c.scrollIntoView({block:'center',behavior:'auto'})},60)};
$('settingsBtn').onclick=()=>{const d=$('settings');if(d.showModal)d.showModal();else d.setAttribute('open','')};
$('closeSet').onclick=()=>{const d=$('settings');if(d.close)d.close();else d.removeAttribute('open')};
$('fsSel').onchange=e=>{S.fs=e.target.value;store.set('fs',S.fs);document.documentElement.style.setProperty('--fs',S.fs)};
$('wbSel').onchange=e=>{S.wbOn=e.target.value;store.set('wb',S.wbOn);if(S.cur)openSurah(S.cur.number,S.idx>=0?S.idx+1:undefined)};
$('spSel').onchange=e=>{S.speed=e.target.value;store.set('speed',S.speed);audio.playbackRate=+S.speed};
const reload=()=>{if(S.cur)openSurah(S.cur.number,S.idx>=0?S.idx+1:undefined);else loadList()};
$('trSel').onchange=e=>{S.tr=e.target.value;store.set('tr2',S.tr);reload()};
$('tlSel').onchange=e=>{S.tl=e.target.value;store.set('tl2',S.tl);reload()};
document.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea'))return;if(curView!=='coran')return;if(e.code==='Space'){e.preventDefault();$('playBtn').click()}else if(e.key==='ArrowRight')$('nextBtn').click();else if(e.key==='ArrowLeft')$('prevBtn').click()});

/* ---------- Recherche ---------- */
const normAr=s=>s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
const normLat=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’`]/g,"'");
const normPh=s=>normLat(s).replace(/ee/g,'i').replace(/oo|ou/g,'u').replace(/aa/g,'a').replace(/[^a-z]/g,'').replace(/(.)\1+/g,'$1');
let scope='all';
$('sScope').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;scope=b.dataset.s;$('sScope').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
function markHit(text,q,isAr){
 if(isAr)return esc(text);
 const n=normLat(text),i=n.indexOf(q);if(i<0)return esc(text);
 return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length));
}
$('sForm').onsubmit=async e=>{
 e.preventDefault();const raw=$('sQ').value.trim();const box=$('sRes');
 if(raw.length<2){box.innerHTML='<p class="empty">Tapez au moins 2 lettres.</p>';return}
 box.innerHTML='<p class="empty">Recherche en cours…</p>';
 const isAr=/[؀-ۿ]/.test(raw);
 try{
  const fr=await getFile('fr');const en=(scope==='all'||scope==='en')&&!isAr?await getFile('en'):null;const tl=(scope==='all'||scope==='tl')&&!isAr?await getFile('tl'):null;
  const qa=normAr(raw),ql=normLat(raw),qp=normPh(raw);const hits=[];let total=0;
  for(let s=0;s<114;s++)for(let a=0;a<fr[s].verses.length;a++){
   const v=fr[s].verses[a];let where=null;
   if((scope==='all'||scope==='ar')&&isAr&&normAr(v.text).includes(qa))where='ar';
   else if(!isAr&&(scope==='all'||scope==='fr')&&normLat(v.translation).includes(ql))where='fr';
   else if(!isAr&&en&&(scope==='all'||scope==='en')&&normLat(en[s].verses[a].translation).includes(ql))where='en';
   else if(!isAr&&tl&&qp.length>=3&&normPh(tl[s].verses[a].transliteration).includes(qp))where='tl';
   if(where){total++;if(hits.length<150)hits.push({s:s+1,a:a+1,where,ar:v.text,tr:where==='en'?en[s].verses[a].translation:where==='tl'?tl[s].verses[a].transliteration:v.translation})}
  }
  if(!total){box.innerHTML=`<p class="empty">Aucun verset trouvé pour « ${esc(raw)} ».</p>`;return}
  box.innerHTML=`<p class="muted" style="margin-top:0">${total} verset(s) trouvé(s)${total>150?', 150 premiers affichés':''}.</p>`+hits.map(h=>`<div class="res" data-s="${h.s}" data-a="${h.a}" tabindex="0"><div class="ref">${esc(fr[h.s-1].transliteration)} ${h.s}:${h.a}</div><div class="ar-txt" style="font-size:22px">${esc(h.ar)}</div><div class="muted">${(h.where==='tl'?'<i>'+esc(h.tr)+'</i>':markHit(h.tr,ql,isAr))}</div></div>`).join('');
 }catch(err){box.innerHTML='<p class="empty">Connexion nécessaire pour la recherche.</p>'}
};
$('sRes').onclick=e=>{const r=e.target.closest('.res');if(r)openSurah(+r.dataset.s,+r.dataset.a)};
$('sRes').onkeydown=e=>{if(e.key==='Enter'){const r=e.target.closest('.res');if(r)openSurah(+r.dataset.s,+r.dataset.a)}};

/* ---------- Prière et Qibla ---------- */
const PRAYERS=[['fajr','Fajr'],['sunrise','Lever du soleil'],['dhuhr','Dhuhr'],['asr','Asr'],['maghrib','Maghrib'],['isha','Isha']];
/* méthode de calcul : « auto » choisit selon la position (zones approximatives) */
const METHOD_NAMES={uoif:'France (UOIF, 12°)',mwl:'Ligue islamique mondiale (18°/17°)',umm:'Umm al-Qura (La Mecque)',egypt:'Égypte',isna:'Amérique du Nord (ISNA)',turkey:'Turquie',dubai:'Dubaï',moon:'Moonsighting Committee'};
function autoMethod(loc){
 if(!loc)return'mwl';const la=loc.lat,lo=loc.lon,in_=(a,b,c,d)=>la>=a&&la<=b&&lo>=c&&lo<=d;
 if(in_(41.3,51.6,-5.5,9.6))return'uoif';           // France, Belgique, Suisse, Luxembourg
 if(in_(22,32,24.7,36))return'egypt';               // Égypte
 if(in_(22.5,26.5,51.5,56.5))return'dubai';         // Émirats
 if(in_(16,29.5,36,55))return'umm';                 // Arabie saoudite, Golfe
 if(in_(36,42.2,26.5,45))return'turkey';            // Turquie
 if(in_(15,72,-170,-50))return'isna';               // Amérique du Nord
 return'mwl';                                       // Algérie, Maghreb, reste du monde
}
function methodFor(loc){const m=store.get('method','auto');return m==='auto'?autoMethod(loc):m}
function params(){
 const A=window.adhan,m=methodFor(store.get('loc',null));let p;
 const C=A.CalculationMethod;
 if(m==='uoif'){p=C.Other();p.fajrAngle=12;p.ishaAngle=12}
 else p=({mwl:C.MuslimWorldLeague,umm:C.UmmAlQura,egypt:C.Egyptian,isna:C.NorthAmerica,turkey:C.Turkey,dubai:C.Dubai,moon:C.MoonsightingCommittee}[m]||C.MuslimWorldLeague)();
 p.madhab=store.get('madhab','shafi')==='hanafi'?A.Madhab.Hanafi:A.Madhab.Shafi;
 return p;
}
function times(date){
 const loc=store.get('loc',null);if(!loc||!window.adhan)return null;
 const A=window.adhan,c=new A.Coordinates(loc.lat,loc.lon),p=params();
 try{p.highLatitudeRule=A.HighLatitudeRule.recommended(c)}catch(e){}
 return new A.PrayerTimes(c,date||new Date(),p);
}
function nextPrayer(){
 const t=times();if(!t)return null;const now=new Date();
 for(const [k,n] of PRAYERS){if(k!=='sunrise'&&t[k]>now)return{k,n,at:t[k]}}
 const d=new Date();d.setDate(d.getDate()+1);const t2=times(d);return{k:'fajr',n:'Fajr',at:t2.fajr};
}
const until=d=>{const m=Math.max(0,Math.round((d-new Date())/6e4));return m>=60?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:`${m} min`};
const HMONTHS=['mouharram','safar','rabi‘ al-awwal','rabi‘ ath-thani','joumada al-oula','joumada ath-thania','rajab','cha‘bane','ramadan','chawwal','dhou al-qi‘da','dhou al-hijja'];
let HFMT;function hijri(){try{if(HFMT===undefined){HFMT=null;for(const c of['islamic-umalqura','islamic-civil','islamic']){try{const f=new Intl.DateTimeFormat('en-u-ca-'+c+'-nu-latn',{day:'numeric',month:'numeric',year:'numeric'});f.format(new Date());HFMT=f;break}catch(e){}}}if(!HFMT)return'';const p={};for(const x of HFMT.formatToParts(new Date()))p[x.type]=x.value;const d=parseInt(p.day,10),m=parseInt(p.month,10),y=parseInt(p.year,10);if(!(d&&m>=1&&m<=12&&y))return'';return `${d} ${HMONTHS[m-1]} ${y}`}catch(e){return''}}
function renderPrayer(){
 const loc=store.get('loc',null);
 $('methodSel').value=store.get('method','auto');{const mi=$('methodInfo');if(mi){const a=store.get('method','auto')==='auto';mi.textContent=a&&loc?'Selon votre position : '+METHOD_NAMES[methodFor(loc)]:'';mi.hidden=!mi.textContent}}$('madhabSel').value=store.get('madhab','shafi');
 $('pCity').textContent=loc?loc.name:'Choisissez votre ville';
 $('hijri').textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+(hijri()?' · '+hijri():'');
 const t=times();
 if(!t){$('times').innerHTML='<p class="muted">Choisissez une ville pour voir les horaires.</p>';$('qDeg').textContent='--°';return}
 const nx=nextPrayer();
 $('times').innerHTML=PRAYERS.map(([k,n])=>`<div class="${nx&&nx.k===k&&nx.at.toDateString()===new Date().toDateString()?'next':''}"><span>${n}</span><b>${hm(t[k])}</b></div>`).join('')+(nx?`<p class="muted" style="margin:6px 0 0">Prochaine prière : <b>${nx.n}</b> dans ${until(nx.at)}</p>`:'');
 const q=window.adhan.Qibla(new window.adhan.Coordinates(loc.lat,loc.lon));
 S.qibla=q;$('qDeg').textContent=Math.round(q)+'°';if(!gotOrient)$('qTxt').textContent=`depuis le Nord (${cardOf(q)}), dans le sens des aiguilles d’une montre`;
 if(!S.heading&&S.heading!==0)$('needle').style.transform=`rotate(${q}deg)`;
 $('notifBtn').textContent=store.get('notif',false)?'Rappels activés ✓':'Activer les rappels';
}
function setLoc(name,lat,lon){store.set('loc',{name,lat:+lat,lon:+lon});$('cityRes').innerHTML='';renderPrayer();scheduleReminders()}
$('geoBtn').onclick=()=>{
 if(!navigator.geolocation){$('cityRes').innerHTML='<p class="muted">La localisation n’est pas disponible, tapez votre ville.</p>';return}
 $('cityRes').innerHTML='<p class="muted">Recherche de votre position…</p>';
 navigator.geolocation.getCurrentPosition(p=>setLoc('Ma position',p.coords.latitude.toFixed(4),p.coords.longitude.toFixed(4)),
  ()=>{$('cityRes').innerHTML='<p class="muted">Position refusée ou introuvable. Tapez plutôt le nom de votre ville.</p>'},{timeout:15000});
};
$('cityForm').onsubmit=async e=>{
 e.preventDefault();const q=$('cityQ').value.trim();if(q.length<2)return;
 $('cityRes').innerHTML='<p class="muted">Recherche…</p>';
 try{const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=fr&format=json`);const j=await r.json();
  const list=j.results||[];
  if(!list.length){$('cityRes').innerHTML='<p class="muted">Ville introuvable.</p>';return}
  $('cityRes').innerHTML=list.map((c,i)=>`<div class="res" data-i="${i}" tabindex="0">${esc(c.name)} <span class="muted">${esc([c.admin1,c.country].filter(Boolean).join(', '))}</span></div>`).join('');
  $('cityRes').onclick=ev=>{const d=ev.target.closest('[data-i]');if(d){const c=list[+d.dataset.i];setLoc(c.name+(c.country?', '+c.country:''),c.latitude,c.longitude)}};
 }catch(err){$('cityRes').innerHTML='<p class="muted">Recherche impossible (connexion). Essayez « Utiliser ma position ».</p>'}
};
$('methodSel').onchange=e=>{store.set('method',e.target.value);renderPrayer();scheduleReminders()};
$('madhabSel').onchange=e=>{store.set('madhab',e.target.value);renderPrayer();scheduleReminders()};
const CARD=['Nord','Nord-Est','Est','Sud-Est','Sud','Sud-Ouest','Ouest','Nord-Ouest'];
const cardOf=d=>CARD[Math.round(((d%360)+360)%360/45)%8];
let gotOrient=false,orientTimer=null;
function screenAngle(){try{return (screen.orientation&&screen.orientation.angle)||window.orientation||0}catch(e){return 0}}
function onOrient(e){
 let h=null;
 if(typeof e.webkitCompassHeading==='number'&&!isNaN(e.webkitCompassHeading))h=e.webkitCompassHeading;
 else if(e.absolute&&typeof e.alpha==='number')h=360-e.alpha;
 if(h==null||S.qibla==null)return;
 h=(h+screenAngle()+360)%360;
 if(!gotOrient){gotOrient=true;clearTimeout(orientTimer);$('compassBtn').textContent='Boussole active'}
 S.heading=h;$('dial').style.transform=`rotate(${-h}deg)`;$('needle').style.transform=`rotate(${S.qibla-h}deg)`;
 const diff=Math.abs(((S.qibla-h)%360+540)%360-180);
 $('qTxt').textContent=diff<5?'Vous êtes face à la Qibla ✓':'Tournez-vous jusqu’à ce que la flèche dorée pointe vers le haut';
}
function compassFail(why){
 setTimeout(()=>{if(!qmap&&store.get('loc',null))$('mapBtn').click()},50);
 const q=Math.round(S.qibla);
 $('compassBtn').textContent='Réessayer la boussole';
 $('qTxt').innerHTML=`${esc(why)}<br><b>La Qibla est à ${q}° (${cardOf(q)})</b>. Ouvrez l’application Boussole de votre téléphone et tournez-vous jusqu’à lire ${q}°.`;
}
const DIAG={abs:0,rel:0,last:null,start:null};
function diag(){
 const el=$('diag');if(!el)return;
 const l=DIAG.last;
 el.textContent=[
  'Version : 10',
  'Navigateur : '+navigator.userAgent.replace(/\(.*?\)/,'').trim().slice(0,90),
  'Appareil : '+((navigator.userAgent.match(/\(([^)]*)\)/)||[])[1]||'?').slice(0,60),
  'Page sécurisée (https) : '+(window.isSecureContext?'oui':'non'),
  'Capteur Nord (absolute) proposé : '+('ondeviceorientationabsolute' in window?'oui':'non'),
  'Capteur orientation proposé : '+('ondeviceorientation' in window?'oui':'non'),
  'Boussole lancée : '+(DIAG.start?'oui':'non')+' · Permission : '+(DIAG.perm||'-'),
  'Mesures Nord reçues : '+DIAG.abs,
  'Mesures relatives reçues : '+DIAG.rel,
  'Dernière mesure : '+(l?`alpha=${l.alpha==null?'vide':Math.round(l.alpha)} absolute=${l.absolute} compass=${l.c==null?'vide':Math.round(l.c)}`:'aucune'),
  'Position choisie : '+(store.get('loc',null)?'oui':'non')+' · Qibla : '+(S.qibla==null?'?':Math.round(S.qibla)+'°')
 ].join('\n');
}
function onAny(e){
 if(e.type==='deviceorientationabsolute'||e.absolute)DIAG.abs++;else DIAG.rel++;
 DIAG.last={alpha:e.alpha,absolute:e.absolute,c:e.webkitCompassHeading};
 if(DIAG.abs+DIAG.rel<5||(DIAG.abs+DIAG.rel)%20===0)diag();
 onOrient(e);
}
$('diagCopy').onclick=async()=>{diag();try{await navigator.clipboard.writeText($('diag').textContent);$('diagCopy').textContent='Copié ✓ : collez-le dans le message'}catch(e){$('diagCopy').textContent='Copie impossible : faites une capture d’écran'}};
/* Carte de la Qibla (Leaflet + OpenStreetMap) */
const KAABA=[21.4225,39.8262];
let qmap=null;
function loadLeaflet(){
 if(window.L)return Promise.resolve();
 return new Promise((ok,ko)=>{
  const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.appendChild(c);
  const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=ok;s.onerror=ko;document.head.appendChild(s);
 });
}
function gcPath(a,b,n){
 const r=Math.PI/180,[la1,lo1]=[a[0]*r,a[1]*r],[la2,lo2]=[b[0]*r,b[1]*r];
 const d=2*Math.asin(Math.sqrt(Math.sin((la2-la1)/2)**2+Math.cos(la1)*Math.cos(la2)*Math.sin((lo2-lo1)/2)**2));
 if(d===0)return[a,b];const out=[];
 for(let i=0;i<=n;i++){const f=i/n,A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d);
  const x=A*Math.cos(la1)*Math.cos(lo1)+B*Math.cos(la2)*Math.cos(lo2),y=A*Math.cos(la1)*Math.sin(lo1)+B*Math.cos(la2)*Math.sin(lo2),z=A*Math.sin(la1)+B*Math.sin(la2);
  out.push([Math.atan2(z,Math.sqrt(x*x+y*y))/r,Math.atan2(y,x)/r])}
 return out;
}
$('mapBtn').onclick=async()=>{
 const loc=store.get('loc',null);
 if(!loc){$('mapBtn').textContent='Choisissez d’abord votre ville';return}
 $('mapBtn').textContent='Chargement de la carte…';
 try{await loadLeaflet()}catch(e){$('mapBtn').textContent='Carte indisponible (connexion)';return}
 const box=$('qmap');box.style.display='block';
 if(qmap){qmap.remove();qmap=null}
 qmap=window.L.map(box,{zoomControl:true}).setView([loc.lat,loc.lon],16);
 window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(qmap);
 const path=gcPath([loc.lat,loc.lon],KAABA,200);
 window.L.polyline(path,{color:'#c9952b',weight:5}).addTo(qmap);
 window.L.circleMarker([loc.lat,loc.lon],{radius:8,color:'#064e3b',fillColor:'#0b7a5f',fillOpacity:1}).addTo(qmap).bindPopup('Vous êtes ici');
 window.L.circleMarker(KAABA,{radius:8,color:'#3b2a05',fillColor:'#c9952b',fillOpacity:1}).addTo(qmap).bindPopup('La Kaaba, La Mecque');
 $('mapBtn').textContent='Recentrer sur ma position';$('mapAll').hidden=false;
 $('mapAll').onclick=()=>qmap.fitBounds(window.L.latLngBounds(path),{padding:[20,20]});
 setTimeout(()=>qmap.invalidateSize(),200);
};
async function startCompass(){
 if(S.qibla==null){$('qTxt').textContent='Choisissez d’abord votre ville ou votre position ci-dessus.';return}
 if(!window.isSecureContext)return compassFail('La boussole a besoin d’une page sécurisée (https).');
 if(typeof DeviceOrientationEvent==='undefined')return compassFail('Ce navigateur n’a pas accès au capteur de boussole.');
 const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(typeof DeviceOrientationEvent.requestPermission==='function'){
  try{DIAG.perm=await DeviceOrientationEvent.requestPermission()}catch(err){DIAG.perm='erreur ('+(err&&err.name||'?')+')'}
  if(iOS&&DIAG.perm!=='granted')return compassFail('Accès au capteur refusé. Sur iPhone : Réglages, Safari, « Mouvement et orientation », puis réessayez.');
 }else DIAG.perm='non demandée';
 window.removeEventListener('deviceorientationabsolute',onAny);window.removeEventListener('deviceorientation',onAny);
 window.addEventListener('deviceorientationabsolute',onAny);window.addEventListener('deviceorientation',onAny);DIAG.start=Date.now();diag();
 gotOrient=false;$('compassBtn').textContent='Recherche du capteur…';$('qTxt').textContent='Bougez le téléphone en forme de 8 pour calibrer.';
 clearTimeout(orientTimer);orientTimer=setTimeout(()=>{diag();if(!gotOrient)compassFail(DIAG.abs+DIAG.rel===0?'Aucune mesure du capteur. Sur Android : Chrome, menu ⋮, Paramètres, Paramètres des sites, « Capteurs de mouvement », choisissez Autoriser, puis réessayez.':'Votre téléphone ne donne pas la direction du Nord (pas de capteur magnétique). Utilisez la carte ci-dessous.')},5000);
}
$('compassBtn').onclick=startCompass;
/* Rappels */
let remTimers=[];
async function notify(title,body){
 try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg){reg.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'priere'});return}}catch(e){}
 try{new Notification(title,{body,icon:'icon-192.png'})}catch(e){}
 showToast(`<b>${esc(title)}</b> ${esc(body)}`);
}
function scheduleReminders(){
 remTimers.forEach(clearTimeout);remTimers=[];
 if(!store.get('notif',false))return;
 const t=times();if(!t)return;const now=Date.now();
 PRAYERS.filter(p=>p[0]!=='sunrise').forEach(([k,n])=>{const ms=t[k]-now;if(ms>0&&ms<864e5)remTimers.push(setTimeout(()=>{playAdhan(k);notify(`C'est l'heure de ${n}`,`${n} à ${hm(t[k])}${store.get('loc',{}).name?' · '+store.get('loc',{}).name:''}`);scheduleReminders()},ms))});
 const mid=new Date();mid.setHours(24,0,30,0);remTimers.push(setTimeout(scheduleReminders,mid-now));
}
$('notifBtn').onclick=async()=>{
 if(store.get('notif',false)){store.set('notif',false);scheduleReminders();renderPrayer();return}
 if(!store.get('loc',null)){$('notifNote').textContent='Choisissez d’abord votre ville.';return}
 let ok=false;try{if('Notification' in window)ok=(await Notification.requestPermission())==='granted'}catch(e){}
 store.set('notif',true);scheduleReminders();renderPrayer();
 $('notifNote').textContent=ok?'Rappels activés. Ils s’affichent à l’heure de chaque prière tant que l’application est ouverte.':'Notifications refusées par le téléphone : un message s’affichera dans l’application à l’heure de la prière.';
};

/* ---------- Accueil et verset du jour ---------- */
const VOTD=[[2,255],[2,286],[2,152],[2,186],[3,139],[3,173],[94,5],[94,6],[65,3],[13,28],[39,53],[2,153],[29,69],[3,8],[20,114],[21,87],[25,63],[49,13],[17,23],[31,17],[2,45],[8,46],[40,60],[50,16],[57,4],[64,11],[93,5],[2,201],[14,7],[16,97],[33,41],[59,22],[112,1],[1,2],[55,13],[67,2],[3,200],[4,28],[3,159],[11,115]];
function votd(){const d=new Date(),k=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);return VOTD[k%VOTD.length]}
/* ---------- Sadaqa jariya ---------- */
async function shareApp(btn){
 const url=location.origin+location.pathname,txt='L’Aube de l’Islam : lire et écouter le Coran, apprendre la prière, horaires, Qibla… Gratuit, sadaqa jariya. Partagez !';
 try{if(navigator.share){await navigator.share({title:'L’Aube de l’Islam',text:txt,url});return}}catch(e){return}
 try{await navigator.clipboard.writeText(txt+' '+url);btn.textContent='Lien copié ✓'}catch(e){btn.textContent=url}
}
function showSadaqa(){
 const old=$('sadaqaCard');if(old)old.remove();
 const c=document.createElement('p');c.id='sadaqaCard';c.className='src';c.style.cssText='text-align:center;margin:18px 8px 6px;line-height:1.5';
 c.innerHTML='🤲 Cette application est une <i>sadaqa jariya</i>. Partagez-la et faites une dou‘a pour nous et nos parents. <a href="#" id="sadaqaShare" style="color:inherit;text-decoration:underline">Partager</a>';
 $('home').appendChild(c);
 $('sadaqaShare').onclick=e=>{e.preventDefault();shareApp(e.currentTarget)};
}
/* ---------- Aide à l'installation (iPhone, Android) ---------- */
let instEvt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEvt=e;if(curView==='accueil')showInstall()});
window.addEventListener('appinstalled',()=>{store.set('instHide',true);const c=$('instCard');if(c)c.remove()});
function showInstall(){
 const old=$('instCard');if(old)old.remove();
 const ua=navigator.userAgent;
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 if(standalone||store.get('instHide',false))return;
 const iOS=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const inApp=/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|TikTok|musical_ly|Line\/|GSA\//.test(ua);
 let html='';
 if(iOS&&inApp)html=`Vous êtes dans le navigateur d’une autre application (Facebook, Instagram, WhatsApp…). Pour installer l’appli, ouvrez ce lien dans <b>Safari</b> : touchez <b>⋯</b> ou <b>⇪</b> puis « Ouvrir dans Safari ». Vous pouvez aussi copier le lien et le coller dans Safari.<div class="row" style="margin-top:8px"><button class="btn" id="instCopy">Copier le lien</button></div>`;
 else if(iOS&&/CriOS|FxiOS|EdgiOS/.test(ua))html=`Touchez le bouton <b>Partager ⇪</b> (en haut à droite), puis <b>« Sur l’écran d’accueil »</b>. Si vous ne le voyez pas, ouvrez ce lien dans <b>Safari</b>.<div class="row" style="margin-top:8px"><button class="btn" id="instCopy">Copier le lien</button></div>`;
 else if(iOS)html=`1. Touchez le bouton <b>Partager ⇪</b> en bas de Safari (ou à côté de l’adresse).<br>2. Faites défiler et touchez <b>« Sur l’écran d’accueil »</b>.<br>3. Touchez <b>Ajouter</b>. L’icône apparaît sur votre écran.`;
 else if(instEvt)html=`Ajoutez l’appli sur votre écran d’accueil pour l’ouvrir en un geste.<div class="row" style="margin-top:8px"><button class="btn gold" id="instGo">Installer l’appli</button></div>`;
 else return;
 const c=document.createElement('div');c.className='card';c.id='instCard';c.style.position='relative';
 c.innerHTML=`<button id="instX" aria-label="Fermer" style="position:absolute;top:8px;right:10px;border:0;background:none;font-size:22px;cursor:pointer">×</button><div class="ref">📲 Installer l’appli sur votre téléphone</div><p style="margin:6px 0 0;line-height:1.55">${html}</p>`;
 const hero=document.querySelector('#home .hero');if(hero)hero.after(c);else $('home').prepend(c);
 $('instX').onclick=()=>{store.set('instHide',true);c.remove()};
 if($('instGo'))$('instGo').onclick=async()=>{instEvt.prompt();try{await instEvt.userChoice}catch(e){}instEvt=null;c.remove()};
 if($('instCopy'))$('instCopy').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);$('instCopy').textContent='Lien copié ✓'}catch(e){$('instCopy').textContent=location.origin+location.pathname}};
}
async function renderHome(){
 const box=$('home');const last=store.get('last',null);const nx=nextPrayer();const h=new Date().getHours();
 const [vs,va]=votd();let vtxt='',vtr='',vname='';
 try{const d=await getFile(S.tr==='none'?'fr':S.tr);const v=d[vs-1].verses[va-1];vtxt=v.text;vtr=v.translation;vname=d[vs-1].transliteration}catch(e){}
 const k=S.surahs.length?khatmaStats():null;
 box.innerHTML=`<div class="card hero"><p class="muted" style="margin:0">${esc(new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}${hijri()?' · '+esc(hijri()):''}</p>
  <h2 style="font-size:28px;margin:6px 0 10px">Assalamou alaykoum<span class="arsub" lang="ar" dir="rtl">السلام عليكم</span></h2>
  ${nx?`<p style="margin:0">Prochaine prière : <b>${nx.n}</b> à ${hm(nx.at)}, dans ${until(nx.at)}</p>`:`<p style="margin:0"><a href="#priere" style="color:#f6d47a">Choisissez votre ville</a> pour voir les horaires de prière.</p>`}</div>
  <div class="card"><div class="ref">Verset du jour<span class="arsub" lang="ar" dir="rtl">آية اليوم</span>${vname?' · '+esc(vname)+' '+vs+':'+va:''}</div>
   ${vtxt?`<div class="ar-txt">${esc(vtxt)}</div><p>${esc(vtr||'')}</p>`:'<p class="muted">Chargement…</p>'}
   <div class="row"><button class="btn gold" id="hVotd">Lire et écouter</button><button class="btn" id="hVshare">Partager en image</button><button class="btn" id="hVfav">${isFav(vs,va)?'★ Dans les favoris':'☆ Ajouter aux favoris'}</button></div></div>
  <div class="grid2">
   <div class="card" style="grid-column:1/-1"><div class="ref">Hadith du jour<span class="arsub" lang="ar" dir="rtl">حديث اليوم</span></div><p style="font-size:18px;margin:6px 0">« ${esc(hadithOfDay()[0])} »</p><p class="src" style="margin:0">${esc(hadithOfDay()[1])} · traduction du sens</p></div>
   <div class="card"><h3>Prochains événements<span class="arsub" lang="ar" dir="rtl">المناسبات القادمة</span></h3>${hFmt?upcoming(3).map(e=>`<div class="evt" style="--c:${CATS[e.cat][1]}"><div><b>${esc(e.t)}</b><div class="muted">${esc(e.date.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}))}</div></div><span class="pill">${inDays(e.days)}</span></div>`).join(''):''}<button class="btn" id="hCal" style="margin-top:10px">Voir le calendrier</button></div>
   <div class="card"><h3>Reprendre la lecture<span class="arsub" lang="ar" dir="rtl">متابعة القراءة</span></h3>${last&&S.surahs[last.s-1]?`<p class="muted">${esc(S.surahs[last.s-1].tname)}, verset ${+last.a}</p><button class="btn green" id="hResume">Continuer</button>`:'<p class="muted">Commencez par Al-Fatiha.</p><button class="btn green" id="hStart">Ouvrir le Coran</button>'}</div>
   <div class="card"><h3>Ma khatma<span class="arsub" lang="ar" dir="rtl">ختمتي</span></h3>${k?`<div class="bar"><i style="width:${k.pct}%"></i></div><p class="muted">${k.pct.toLocaleString('fr-FR')} % lu${k.perDay?` · objectif : ${k.perDay} versets aujourd’hui`:''}</p>`:'<p class="muted">Chargement…</p>'}<button class="btn" id="hKhatma">Voir ma progression</button></div>
   <div class="card"><h3>${h<15?'Adhkar du matin<span class="arsub" lang="ar" dir="rtl">أذكار الصباح</span>':'Adhkar du soir<span class="arsub" lang="ar" dir="rtl">أذكار المساء</span>'}</h3><p class="muted">Les invocations authentiques, avec compteur.</p><button class="btn" id="hAdhkar">Commencer</button></div>
   <div class="card"><h3>Apprendre la prière<span class="arsub" lang="ar" dir="rtl">تعلّم الصلاة</span></h3><p class="muted">Ablutions, positions et paroles, étape par étape.</p><button class="btn" id="hSalat">Commencer</button></div>
   <div class="card"><h3>Mémoriser<span class="arsub" lang="ar" dir="rtl">الحفظ</span></h3><p class="muted">Répétez un verset plusieurs fois et masquez le texte pour réviser.</p><button class="btn" id="hMemo">Choisir une sourate</button></div>
  </div>`;
 $('hVotd').onclick=()=>openSurah(vs,va);
 $('hVshare').onclick=()=>shareVerse(vs,va);
 $('hVfav').onclick=()=>{const on=toggleFav(vs,va);$('hVfav').textContent=on?'★ Dans les favoris':'☆ Ajouter aux favoris'};
 if($('hResume'))$('hResume').onclick=()=>openSurah(+last.s,+last.a);
 if($('hStart'))$('hStart').onclick=()=>openSurah(1);
 $('hKhatma').onclick=()=>go('khatma');
 $('hCal').onclick=()=>go('calendrier');
 $('hSalat').onclick=()=>go('salat');
 $('hAdhkar').onclick=()=>{adhMode=h<15?'matin':'soir';go('adhkar')};
 $('hMemo').onclick=()=>{S.memo.on=true;saveMemo();document.body.classList.remove('reading');go('coran')};
}

/* ---------- Adhkar ---------- */
const Q=(s,a,b)=>({q:[s,a,b||a]});
const ADHKAR=[
 {when:'both',...Q(2,255),n:1,title:'Ayat al-Kursi',fr:'Celui qui la récite le matin est protégé jusqu’au soir, et celui qui la récite le soir est protégé jusqu’au matin.',src:'An-Nasa’i (Al-Kubra), Al-Hakim, authentifié par Al-Albani'},
 {when:'soir',...Q(2,285,286),n:1,title:'Les deux derniers versets de la sourate Al-Baqara',fr:'Celui qui les récite la nuit, ils lui suffisent.',src:'Al-Bukhari 5009, Muslim 808'},
 {when:'both',...Q(112,1,4),n:3,title:'Sourate Al-Ikhlas',fr:'Les trois dernières sourates, récitées trois fois matin et soir, vous suffisent contre toute chose.',src:'Abou Dawoud 5082, At-Tirmidhi 3575'},
 {when:'both',...Q(113,1,5),n:3,title:'Sourate Al-Falaq',src:'Abou Dawoud 5082, At-Tirmidhi 3575'},
 {when:'both',...Q(114,1,6),n:3,title:'Sourate An-Nas',src:'Abou Dawoud 5082, At-Tirmidhi 3575'},
 {when:'matin',ar:'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',n:1,fr:'Nous voici au matin et la royauté appartient à Allah. Louange à Allah. Il n’y a de divinité qu’Allah, Seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose. Seigneur, je Te demande le bien de ce jour et de ce qui le suit, et je cherche Ta protection contre le mal de ce jour et de ce qui le suit. Seigneur, je cherche Ta protection contre la paresse et les maux de la vieillesse. Seigneur, je cherche Ta protection contre un châtiment dans le Feu et un châtiment dans la tombe.',src:'Muslim 2723'},
 {when:'soir',ar:'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',n:1,fr:'Nous voici au soir et la royauté appartient à Allah. Louange à Allah. Il n’y a de divinité qu’Allah, Seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose. Seigneur, je Te demande le bien de cette nuit et de ce qui la suit, et je cherche Ta protection contre le mal de cette nuit et de ce qui la suit. Seigneur, je cherche Ta protection contre la paresse et les maux de la vieillesse. Seigneur, je cherche Ta protection contre un châtiment dans le Feu et un châtiment dans la tombe.',src:'Muslim 2723'},
 {when:'matin',ar:'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',n:1,fr:'Ô Allah, c’est par Toi que nous atteignons le matin et le soir, par Toi que nous vivons et mourons, et vers Toi est la résurrection.',src:'At-Tirmidhi 3391, Abou Dawoud 5068'},
 {when:'soir',ar:'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ',n:1,fr:'Ô Allah, c’est par Toi que nous atteignons le soir et le matin, par Toi que nous vivons et mourons, et vers Toi est le retour.',src:'At-Tirmidhi 3391, Abou Dawoud 5068'},
 {when:'both',ar:'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',n:1,title:'Sayyid al-Istighfar',fr:'Ô Allah, Tu es mon Seigneur, il n’y a de divinité que Toi. Tu m’as créé et je suis Ton serviteur. Je respecte Ton pacte et Ta promesse autant que je le peux. Je cherche Ta protection contre le mal que j’ai commis. Je reconnais Tes bienfaits envers moi et je reconnais mon péché : pardonne-moi, car nul ne pardonne les péchés en dehors de Toi.',src:'Al-Bukhari 6306'},
 {when:'both',ar:'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',n:3,fr:'Au nom d’Allah, avec le nom duquel rien ne peut nuire sur terre ni dans le ciel, et Il est Celui qui entend tout et sait tout.',src:'Abou Dawoud 5088, At-Tirmidhi 3388'},
 {when:'both',ar:'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا',n:3,fr:'J’agrée Allah comme Seigneur, l’islam comme religion et Muhammad ﷺ comme prophète.',src:'Abou Dawoud 5072'},
 {when:'both',ar:'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',n:1,fr:'Ô Toi le Vivant, Ô Toi Celui qui subsiste par Lui-même, j’implore Ta miséricorde : améliore toutes mes affaires et ne me confie pas à moi-même, ne serait-ce qu’un clin d’œil.',src:'An-Nasa’i (Al-Kubra), Al-Hakim'},
 {when:'soir',ar:'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',n:3,fr:'Je cherche protection par les paroles parfaites d’Allah contre le mal de ce qu’Il a créé.',src:'Muslim 2709, At-Tirmidhi 3604'},
 {when:'both',ar:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',n:100,fr:'Gloire et louange à Allah.',src:'Muslim 2692'},
 {when:'matin',ar:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',n:100,fr:'Il n’y a de divinité qu’Allah, Seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose. (100 fois dans la journée)',src:'Al-Bukhari 6403, Muslim 2691'},
];
/* phonétique (tl) et traduction anglaise (en) des adhkar, dans l'ordre de ADHKAR */
[
 {en:'Whoever recites it in the morning is protected until the evening, and whoever recites it in the evening is protected until the morning.'},
 {en:'Whoever recites them at night, they will suffice him.'},
 {en:'The last three surahs, recited three times morning and evening, will suffice you against everything.'},
 {},{},
 {tl:'Asbahnâ wa asbaha l-moulkou lillâh, wa l-hamdou lillâh, lâ ilâha illa llâhou wahdahou lâ charîka lah, lahou l-moulkou wa lahou l-hamdou wa houwa ‘alâ koulli chay’in qadîr. Rabbi as’alouka khayra mâ fî hâdhâ l-yawmi wa khayra mâ ba‘dah, wa a‘oûdhou bika min charri mâ fî hâdhâ l-yawmi wa charri mâ ba‘dah. Rabbi a‘oûdhou bika mina l-kasali wa soû’i l-kibar. Rabbi a‘oûdhou bika min ‘adhâbin fi n-nâri wa ‘adhâbin fi l-qabr.',
  en:'We have reached the morning and the dominion belongs to Allah. Praise be to Allah. There is no god but Allah alone, without partner; His is the dominion and His is the praise, and He is capable of all things. My Lord, I ask You for the good of this day and the good of what follows it, and I seek refuge in You from the evil of this day and the evil of what follows it. My Lord, I seek refuge in You from laziness and the miseries of old age. My Lord, I seek refuge in You from a punishment in the Fire and a punishment in the grave.'},
 {tl:'Amsaynâ wa amsâ l-moulkou lillâh, wa l-hamdou lillâh, lâ ilâha illa llâhou wahdahou lâ charîka lah, lahou l-moulkou wa lahou l-hamdou wa houwa ‘alâ koulli chay’in qadîr. Rabbi as’alouka khayra mâ fî hâdhihi l-laylati wa khayra mâ ba‘dahâ, wa a‘oûdhou bika min charri mâ fî hâdhihi l-laylati wa charri mâ ba‘dahâ. Rabbi a‘oûdhou bika mina l-kasali wa soû’i l-kibar. Rabbi a‘oûdhou bika min ‘adhâbin fi n-nâri wa ‘adhâbin fi l-qabr.',
  en:'We have reached the evening and the dominion belongs to Allah. Praise be to Allah. There is no god but Allah alone, without partner; His is the dominion and His is the praise, and He is capable of all things. My Lord, I ask You for the good of this night and the good of what follows it, and I seek refuge in You from the evil of this night and the evil of what follows it. My Lord, I seek refuge in You from laziness and the miseries of old age. My Lord, I seek refuge in You from a punishment in the Fire and a punishment in the grave.'},
 {tl:'Allâhoumma bika asbahnâ, wa bika amsaynâ, wa bika nahyâ, wa bika namoûtou, wa ilayka n-nouchoûr.',
  en:'O Allah, by You we reach the morning and by You we reach the evening, by You we live and by You we die, and to You is the resurrection.'},
 {tl:'Allâhoumma bika amsaynâ, wa bika asbahnâ, wa bika nahyâ, wa bika namoûtou, wa ilayka l-masîr.',
  en:'O Allah, by You we reach the evening and by You we reach the morning, by You we live and by You we die, and to You is the return.'},
 {tl:'Allâhoumma anta rabbî lâ ilâha illâ ant, khalaqtanî wa ana ‘abdouk, wa ana ‘alâ ‘ahdika wa wa‘dika ma stata‘t, a‘oûdhou bika min charri mâ sana‘t, aboû’ou laka bi ni‘matika ‘alayya, wa aboû’ou bi dhanbî fa ghfir lî, fa innahou lâ yaghfirou dh-dhounoûba illâ ant.',
  en:'O Allah, You are my Lord; there is no god but You. You created me and I am Your servant, and I keep Your covenant and Your promise as far as I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me, for none forgives sins but You.'},
 {tl:'Bismi llâhi lladhî lâ yadourrou ma‘a smihi chay’oun fi l-ardi wa lâ fi s-samâ’, wa houwa s-samî‘ou l-‘alîm.',
  en:'In the name of Allah, with whose name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.'},
 {tl:'Radîtou billâhi rabbâ, wa bil-islâmi dînâ, wa bi Mouhammadin ﷺ nabiyyâ.',
  en:'I am pleased with Allah as my Lord, with Islam as my religion and with Muhammad ﷺ as my Prophet.'},
 {tl:'Yâ hayyou yâ qayyoûmou bi rahmatika astaghîth, aslih lî cha’nî koullah, wa lâ takilnî ilâ nafsî tarfata ‘ayn.',
  en:'O Ever-Living, O Sustainer of all, by Your mercy I seek help: set right all my affairs and do not leave me to myself even for the blink of an eye.'},
 {tl:'A‘oûdhou bi kalimâti llâhi t-tâmmâti min charri mâ khalaq.',
  en:'I seek refuge in the perfect words of Allah from the evil of what He has created.'},
 {tl:'Soubhâna llâhi wa bi hamdih.',en:'Glory and praise be to Allah.'},
 {tl:'Lâ ilâha illa llâhou wahdahou lâ charîka lah, lahou l-moulkou wa lahou l-hamd, wa houwa ‘alâ koulli chay’in qadîr.',
  en:'There is no god but Allah alone, without partner; His is the dominion and His is the praise, and He is capable of all things. (100 times a day)'},
].forEach((x,i)=>Object.assign(ADHKAR[i],x));
let adhMode=new Date().getHours()<15?'matin':'soir';
$('adhSeg').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;adhMode=b.dataset.a;renderAdhkar()};
$('adhReset').onclick=()=>{store.set('adh-'+adhMode+'-'+today(),{});renderAdhkar()};
async function renderAdhkar(){
 $('adhSeg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.a===adhMode));
 const key='adh-'+adhMode+'-'+today();const cnt=store.get(key,{});
 const showTl=S.tl!=='off',lang=S.tr;
 let d=null,dt=null;try{d=await getFile(lang==='none'?'fr':lang)}catch(e){}
 if(showTl){try{dt=await getFile('tl')}catch(e){}}
 const items=ADHKAR.map((x,i)=>({...x,i})).filter(x=>x.when==='both'||x.when===adhMode);
 const kab=lang==='kab'?' lang="kab"':'';
 $('adhList').innerHTML=items.map(x=>{
  let ar=x.ar,tl=x.tl||'',tr=lang==='en'&&x.en?x.en:x.fr,note='';
  if(x.q){if(!d)return'';const [s,a,b]=x.q;const vs=d[s-1].verses.slice(a-1,b);ar=(s>=112?BASMALA+' ':'')+vs.map(v=>v.text).join(' ۝ ');
   note=tr||'';tr=lang==='none'?'':vs.map((v,k)=>`${a+k}. ${v.translation}`).join('\n');
   tl=dt?(s>=112?'Bismi Allahi alrrahmani alrraheemi. ':'')+dt[s-1].verses.slice(a-1,b).map(v=>v.transliteration).join(' · '):''}
  const c=cnt[x.i]||0,done=c>=x.n;
  return `<div class="card dhikr${done?' done':''}"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap;gap:12px"><div style="flex:1">${x.title?`<h3>${esc(x.title)}</h3>`:''}<div class="ar-txt">${esc(ar)}</div></div>
   <button class="count" data-c="${x.i}" aria-label="Compter">${done?'✓':(x.n-c)}</button></div>
   ${showTl&&tl?`<p class="tl">${esc(tl)}</p>`:''}${tr?`<p class="fr"${x.q?kab:''}>${esc(tr).replace(/\n/g,'<br>')}</p>`:''}${note?`<p class="fr" style="font-style:italic;opacity:.85">${esc(note)}</p>`:''}<p class="src">${x.n>1?`À dire ${x.n} fois · `:''}Source : ${esc(x.src)}</p></div>`}).join('')+'<p class="src">Traductions du sens. Phonétique et traduction suivent vos Réglages. Touchez le cercle doré à chaque répétition.</p>';
}
$('adhList').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;const key='adh-'+adhMode+'-'+today();const cnt=store.get(key,{});const i=+b.dataset.c,x=ADHKAR[i];
 cnt[i]=Math.min(x.n,(cnt[i]||0)+1);store.set(key,cnt);
 try{if(navigator.vibrate)navigator.vibrate(15)}catch(err){}
 const card=b.closest('.dhikr');if(cnt[i]>=x.n){b.textContent='✓';card.classList.add('done')}else b.textContent=x.n-cnt[i];
};


/* ---------- Calendrier hégirien ---------- */
const HM=['Mouharram','Safar','Rabi‘ al-awwal','Rabi‘ ath-thani','Joumada al-oula','Joumada ath-thania','Rajab','Cha‘bane','Ramadan','Chawwal','Dhou al-Qi‘da','Dhou al-Hijja'];
const CATS={fete:['Fête','#c9952b'],ramadan:['Ramadan','#0b7a5f'],hajj:['Hajj','#b4415a'],jeune:['Jeûne recommandé','#2f7fc1'],occ:['Occasion','#7a5bc4']};
const EVENTS=[
 [1,1,1,'occ','Nouvel an hégirien',true],[1,9,9,'jeune','Tasu‘a (jeûne recommandé avec Achoura)'],[1,10,10,'jeune','Achoura, jeûne recommandé',true],
 [3,12,12,'occ','Mawlid, naissance du Prophète ﷺ (date traditionnelle, célébrée selon les traditions)',true],
 [7,27,27,'occ','Isra wal Mi‘raj (date traditionnelle)',true],
 [8,15,15,'occ','Mi-Cha‘bane (nuit du 14 au 15)',true],
 [9,1,1,'ramadan','Début du Ramadan',true],[9,2,30,'ramadan','Ramadan'],
 [9,27,27,'ramadan','Nuit du 27 : Laylat al-Qadr est recherchée dans les nuits impaires des 10 derniers jours',true],
 [10,1,1,'fete','Aïd al-Fitr',true],[10,2,7,'jeune','Six jours de Chawwal (jeûne recommandé)'],
 [12,1,7,'hajj','Les dix premiers jours de Dhou al-Hijja',false],[12,1,1,'hajj','Début des dix jours de Dhou al-Hijja',true],
 [12,8,8,'hajj','Yawm at-Tarwiya, début du Hajj',true],[12,9,9,'hajj','Jour de ‘Arafat, jeûne recommandé (hors pèlerins)',true],
 [12,10,10,'fete','Aïd al-Adha',true],[12,11,13,'fete','Jours de Tachriq (pas de jeûne)'],
];
const hFmt=(()=>{for(const c of['islamic-umalqura','islamic-civil','islamic']){try{const f=new Intl.DateTimeFormat('en-u-ca-'+c+'-nu-latn',{day:'numeric',month:'numeric',year:'numeric'});f.format(new Date());return f}catch(e){}}return null})();
function hOf(d){
 if(!hFmt)return null;const o={};hFmt.formatToParts(d).forEach(p=>{if(p.type==='day'||p.type==='month'||p.type==='year')o[p.type]=parseInt(p.value,10)});
 return{y:o.year,m:o.month,d:o.day};
}
const noon=d=>{const x=new Date(d);x.setHours(12,0,0,0);return x};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
function eventsOf(h){
 const out=EVENTS.filter(e=>e[0]===h.m&&h.d>=e[1]&&h.d<=e[2]).map(e=>({cat:e[3],t:e[4],key:e[5]}));
 if([13,14,15].includes(h.d)&&!(h.m===12&&h.d===13)&&h.m!==9)out.push({cat:'jeune',t:'Jours blancs (13, 14, 15) : jeûne recommandé'});
 if(h.m===9&&h.d>=21&&h.d%2===1&&h.d!==27)out.push({cat:'ramadan',t:'Nuit impaire des 10 derniers jours (Laylat al-Qadr possible)'});
 return out;
}
function monthStart(hy,hm){
 let d=noon(new Date(Date.UTC(622,6,16)+Math.round((hy-1)*354.367+(hm-1)*29.53)*864e5));
 for(let i=0;i<30;i++){const h=hOf(d);const delta=((hy-h.y)*12+(hm-h.m))*29.53-(h.d-1);if(Math.abs(delta)<0.5)return d;d=addD(d,Math.round(delta)||(delta>0?1:-1))}
 return d;
}
let calY=null,calM=null,calSel=null;
function upcoming(n){
 const res=[];let d=noon(new Date());
 for(let i=0;i<400&&res.length<n;i++){const h=hOf(d);eventsOf(h).filter(e=>e.key).forEach(e=>res.push({...e,date:new Date(d),h,days:i}));d=addD(d,1)}
 return res.slice(0,n);
}
const inDays=n=>n===0?'aujourd’hui':n===1?'demain':`dans ${n} jours`;
function renderCal(){
 const box=$('calBox');if(!hFmt){box.innerHTML='<div class="card empty">Le calendrier hégirien n’est pas pris en charge par ce navigateur.</div>';return}
 const th=hOf(noon(new Date()));if(calY==null){calY=th.y;calM=th.m}
 const start=monthStart(calY,calM);const days=[];let d=start;
 while(true){const h=hOf(d);if(h.m!==calM)break;days.push({g:new Date(d),h});d=addD(d,1);if(days.length>31)break}
 const lead=(start.getDay()+6)%7;const todayStr=new Date().toDateString();
 const gRange=days[0].g.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})+(days[0].g.getMonth()!==days[days.length-1].g.getMonth()?' – '+days[days.length-1].g.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'');
 const cell=x=>{const ev=eventsOf(x.h);const main=ev[0];const col=main?CATS[main.cat][1]:'';
  return `<button class="cday${x.g.toDateString()===todayStr?' today':''}${calSel===x.g.toDateString()?' sel':''}" data-g="${x.g.toDateString()}" style="${col?`--c:${col}`:''}" ${main?'data-ev="1"':''}><b>${x.h.d}</b><small>${x.g.getDate()}${x.g.getDate()===1||x===days[0]?' '+x.g.toLocaleDateString('fr-FR',{month:'short'}):''}</small>${ev.length>1?'<i></i>':''}</button>`};
 const up=upcoming(8);
 const selDay=days.find(x=>x.g.toDateString()===calSel)||days.find(x=>x.g.toDateString()===todayStr)||null;
 box.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="btn" id="calPrev" aria-label="Mois précédent">‹</button>
  <div style="text-align:center;flex:1"><div style="font-size:clamp(18px,5vw,22px);font-weight:600">${HM[calM-1]} ${calY}</div><div class="muted">${esc(gRange)}</div></div>
  <button class="btn" id="calNext" aria-label="Mois suivant">›</button></div>
  <div class="cgrid" style="margin-top:12px">${['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(x=>`<span class="dow">${x}</span>`).join('')}${'<span></span>'.repeat(lead)}${days.map(cell).join('')}</div>
  <div class="row" style="margin-top:12px;justify-content:space-between"><div class="legend">${Object.values(CATS).map(c=>`<span><i style="background:${c[1]}"></i>${c[0]}</span>`).join('')}</div><button class="btn" id="calToday">Aujourd’hui</button></div>
  <div id="calDay">${selDay?dayInfo(selDay):''}</div></div>
  <div class="card"><h3>Prochains événements<span class="arsub" lang="ar" dir="rtl">المناسبات القادمة</span></h3>${up.map(e=>`<div class="evt" style="--c:${CATS[e.cat][1]}"><div><b>${esc(e.t)}</b><div class="muted">${e.h.d} ${HM[e.h.m-1]} ${e.h.y} · ${esc(e.date.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</div></div><span class="pill">${inDays(e.days)}</span></div>`).join('')}</div>
  <p class="src">Calendrier Umm al-Qura. Le début des mois (Ramadan, Aïd…) peut varier d’un jour selon l’observation de la lune et votre pays : suivez l’annonce de votre mosquée.</p>`;
 $('calPrev').onclick=()=>{calM--;if(calM<1){calM=12;calY--}calSel=null;renderCal()};
 $('calNext').onclick=()=>{calM++;if(calM>12){calM=1;calY++}calSel=null;renderCal()};
 $('calToday').onclick=()=>{calY=th.y;calM=th.m;calSel=null;renderCal()};
 box.querySelector('.cgrid').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;calSel=b.dataset.g;renderCal()};
}
function dayInfo(x){
 const ev=eventsOf(x.h);
 return `<div class="dayinfo"><b>${x.h.d} ${HM[x.h.m-1]} ${x.h.y}</b> · ${esc(x.g.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}
 ${ev.length?ev.map(e=>`<div class="evt" style="--c:${CATS[e.cat][1]}"><div>${esc(e.t)}</div></div>`).join(''):'<div class="muted">Aucun événement particulier.</div>'}</div>`;
}
function eventReminder(){
 if(!hFmt)return;const up=upcoming(3).filter(e=>e.days<=1);if(!up.length)return;
 const k='evrem-'+today();if(store.get(k,false))return;store.set(k,true);
 const txt=up.map(e=>`${e.t} : ${inDays(e.days)}`).join(' · ');
 showToast(`<b>Rappel</b> ${esc(txt)}`);
 if(store.get('notif',false))notify('Rappel du calendrier',txt);
}


/* ---------- Apprendre la prière ---------- */
// Silhouettes réalistes : homme en haut à manches longues et pantalon, calotte, de profil, tourné vers la qibla (à droite), sur un tapis de prière.
const PC={pants:'url(#pzPt)',pantsS:'#2a3444',robe:'url(#pzRb)',robeS:'#a99d86',fold:'#d8d0bf',skin:'url(#pzSk)',skinS:'#8d5f3c',cap:'#ffffff',hair:'#2b211a',mat:'url(#pzMt)',matB:'#d4a53a',foot:'url(#pzSk)'};
const limb=(d,w)=>`<path d="${d}" fill="none" stroke="${PC.robeS}" stroke-width="${w+2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${PC.robe}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand=(x,y,r=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${PC.skin}" stroke="${PC.skinS}" stroke-width=".8"/>`;
const foot=(x,y)=>`<path d="M${x} ${y}c.5-2.4 6-2.8 8.5-.2V${y}z" fill="${PC.foot}" stroke="${PC.skinS}" stroke-width=".8"/>`;
// tête : profil tourné vers la droite (rot = angle), calotte blanche, barbe courte
const head=(x,y,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-6.2 1.5a6.4 6.8 0 1 1 12.6 .6l1.6 2.2-1.8.5c-.2 2.5-1.6 4.4-4 5.2-3 .9-6.2-.4-7.6-3.1z" fill="${PC.skin}" stroke="${PC.skinS}" stroke-width=".8"/><path d="M-1.2 7.6c2.6 1.8 5.6 1.4 7.2-.8l.2-2.5c-1.8 1-4.2 1.3-6.4.6z" fill="${PC.hair}" opacity=".85"/><path d="M-6.6 -.6a6.6 5.8 0 0 1 13 -.6z" fill="${PC.cap}" stroke="${PC.robeS}" stroke-width=".8"/></g>`;
const palm=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="2.2" ry="3.8" fill="${PC.skin}" stroke="${PC.skinS}" stroke-width=".8"/>`;
const mat=`<rect x="6" y="91" width="88" height="5" rx="1.5" fill="${PC.mat}" stroke="${PC.matB}" stroke-width="1"/><path d="M8 93.5h84" stroke="${PC.matB}" stroke-width=".5" stroke-dasharray="2 2"/>`;
const pants=d=>`<path d="${d}" fill="${PC.pants}" stroke="${PC.pantsS}" stroke-width="1" stroke-linejoin="round"/>`;
const robe=d=>`<path d="${d}" fill="${PC.robe}" stroke="${PC.robeS}" stroke-width="1" stroke-linejoin="round"/>`;
const fold=d=>`<path d="${d}" fill="none" stroke="${PC.fold}" stroke-width="1" stroke-linecap="round"/>`;
const POSE={
 // debout, mains posées sur la poitrine
 stand:mat+foot(47,91)+foot(53,91)
  +pants('M44 55h16.5l.6 35.5h-7.4l-1.6-27-1.8 27h-7.4z')+fold('M57 66l.6 23M47 66l-.6 23')
  +robe('M45 24c4-2 10-2 14 0l1.5 10 1.2 24c-6 1.2-12 1.2-18.4 0l1.2-24z')
  +fold('M50 38v19')
  +head(52,15)
  +hand(58.5,38.6)+limb('M55.5 27.5c1 5 1 10 0 13.5l5-3.5',4.8)+hand(61,37.2),
 // takbir : mains levées à hauteur des oreilles
 takbir:mat+foot(47,91)+foot(53,91)
  +pants('M44 55h16.5l.6 35.5h-7.4l-1.6-27-1.8 27h-7.4z')+fold('M57 66l.6 23M47 66l-.6 23')
  +robe('M45 24c4-2 10-2 14 0l1.5 10 1.2 24c-6 1.2-12 1.2-18.4 0l1.2-24z')
  +fold('M50 38v19')
  +head(52,15)
  +limb('M55 27c3 2 5 4 5.5 6.5L58.5 19',4.6)+palm(58.4,15.5),
 // inclinaison (rukû‘) : dos droit à l'horizontale, mains sur les genoux
 ruku:mat+foot(60,91)+foot(66,91)
  +pants('M56.6 54h12.8l.5 36.5h-6.2l-1.3-26-1.2 26h-6.2z')
  +robe('M30 45.5c10-1.5 24-1.8 34-.6 3 .6 4.6 2.6 4.8 5.5l.4 7.6c-4 .8-8.5 .8-12.6 0l-.2-2.8c-8 .6-19 .7-27 .3z')
  +fold('M36 50h22')
  +head(26.5,49,90)
  +limb('M38 49c3 8 9 14 18 20',4.4)+hand(57.5,70),
 // prosternation (sujûd) : front, nez, mains, genoux et orteils au sol, coudes décollés
 sujud:mat
  +`<path d="M73 91c3-1.5 7-1.5 9.5 0z" fill="${PC.foot}" stroke="${PC.skinS}" stroke-width=".8"/>`
  +pants('M57.5 71.5l11-6c1.6 3 3.6 9 5.2 15.2 1 3.6 1.6 7 1.8 10.3H55.5l1.6-8z')+fold('M60 85h11')
  +robe('M33 76c8-6 18-11 28-14.5 4-1.3 6.6.2 7.8 3l1 2.5-11.4 6.4c-6 2.4-13.6 4-20.4 4.4z')
  +fold('M44 77l13-8')
  +head(27,83.5,145)
  +limb('M38 78c-.5 5 0 8 .5 9.5l-6.5 2',4.2)+hand(31.5,89.6,2.4),
 // assis (jalsa / tashahhud) : assis sur le pied gauche, mains sur les cuisses
 sit:mat
  +`<path d="M36 91c1-2.5 5-3 8-2v2z" fill="${PC.foot}" stroke="${PC.skinS}" stroke-width=".8"/>`
  +pants('M39.4 74h13.8c6 .8 14 2.2 19.6 5 3.2 1.6 3.8 5.6 3.6 11.5H38c-.6-6 0-12 1.4-16.5z')+fold('M52 84l20 3')
  +robe('M39 47c3-2.5 9-2.5 12-.5l1.5 12c.6 6 .8 12 .8 18.5-4.6 1-9.6 1-14 0 .4-9 .2-19-1-30z')
  +fold('M45 60v16')
  +head(46,37.5)
  +limb('M49 50c2 8 4 15 6 20l12 6',4.4)+hand(68,77),
 // salutation finale : assis, la tête tournée vers la droite puis la gauche
 salam:mat
  +`<path d="M36 91c1-2.5 5-3 8-2v2z" fill="${PC.foot}" stroke="${PC.skinS}" stroke-width=".8"/>`
  +pants('M39.4 74h13.8c6 .8 14 2.2 19.6 5 3.2 1.6 3.8 5.6 3.6 11.5H38c-.6-6 0-12 1.4-16.5z')+fold('M52 84l20 3')
  +robe('M39 47c3-2.5 9-2.5 12-.5l1.5 12c.6 6 .8 12 .8 18.5-4.6 1-9.6 1-14 0 .4-9 .2-19-1-30z')
  +fold('M45 60v16')
  +head(46,37.5,-25)
  +limb('M49 50c2 8 4 15 6 20l12 6',4.4)+hand(68,77)
  +`<path d="M58 24c6-4 13-3 17 2" fill="none" stroke="${PC.matB}" stroke-width="1.8" stroke-linecap="round"/><path d="M76.5 21.5l-1 5-4.6-1.6" fill="none" stroke="${PC.matB}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 24c-6-4-13-3-17 2" fill="none" stroke="${PC.matB}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2.5 2.5"/>`
};
const svgPose=k=>`<svg class="pose" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pzPt" x1="0" x2="1"><stop offset="0" stop-color="#56657c"/><stop offset="1" stop-color="#36425a"/></linearGradient><linearGradient id="pzRb" x1="0" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1ede3"/><stop offset="1" stop-color="#d9d1bf"/></linearGradient><radialGradient id="pzSk" cx=".35" cy=".35"><stop offset="0" stop-color="#e0b089"/><stop offset="1" stop-color="#b07c52"/></radialGradient><linearGradient id="pzMt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9b1c2e"/><stop offset="1" stop-color="#6e1220"/></linearGradient><linearGradient id="pzBg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fdf8ee"/><stop offset="1" stop-color="#eadfc8"/></linearGradient></defs><rect width="100" height="100" fill="url(#pzBg)"/><ellipse cx="52" cy="92" rx="30" ry="2.5" fill="#000" opacity=".15"/>${POSE[k]}</svg>`;
const SAY={
 takbir:{ar:'اللَّهُ أَكْبَرُ',tl:'Allâhou akbar',fr:'Allah est le plus grand.'},
 istiftah:{ar:'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ',tl:'Soubhânaka Allâhoumma wa bi hamdika, wa tabâraka smouka, wa ta‘âlâ jaddouka, wa lâ ilâha ghayrouk',fr:'Gloire et louange à Toi, ô Allah. Béni soit Ton nom, élevée soit Ta majesté, il n’y a pas de divinité en dehors de Toi.',src:'Abou Dawoud 775, At-Tirmidhi 243 (facultatif)'},
 taawwudh:{ar:'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',tl:'A‘oûdhou billâhi mina ch-chaytâni r-rajîm',fr:'Je cherche la protection d’Allah contre Satan le maudit.'},
 amin:{ar:'آمِين',tl:'Âmîn',fr:'Exauce-nous.'},
 ruku:{ar:'سُبْحَانَ رَبِّيَ الْعَظِيمِ',tl:'Soubhâna rabbiya l-‘adhîm',fr:'Gloire à mon Seigneur, le Très Grand.',n:'3 fois',src:'Muslim 772, Abou Dawoud 869'},
 rise:{ar:'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ',tl:'Sami‘a llâhou liman hamidah',fr:'Allah entend celui qui Le loue.',src:'Al-Bukhari 789'},
 rabbana:{ar:'رَبَّنَا وَلَكَ الْحَمْدُ',tl:'Rabbanâ wa laka l-hamd',fr:'Notre Seigneur, à Toi la louange.',src:'Al-Bukhari 789'},
 sujud:{ar:'سُبْحَانَ رَبِّيَ الْأَعْلَى',tl:'Soubhâna rabbiya l-a‘lâ',fr:'Gloire à mon Seigneur, le Très Haut.',n:'3 fois',src:'Muslim 772, Abou Dawoud 869'},
 jalsa:{ar:'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي',tl:'Rabbi ghfir lî, rabbi ghfir lî',fr:'Seigneur, pardonne-moi. Seigneur, pardonne-moi.',src:'Abou Dawoud 874, Ibn Mâjah 897'},
 tashahhud:{ar:'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',tl:'At-tahiyyâtou lillâhi wa s-salawâtou wa t-tayyibât. As-salâmou ‘alayka ayyouha n-nabiyyou wa rahmatou llâhi wa barakâtouh. As-salâmou ‘alaynâ wa ‘alâ ‘ibâdi llâhi s-sâlihîn. Ach-hadou an lâ ilâha illa llâh, wa ach-hadou anna Mouhammadan ‘abdouhou wa rasoûlouh',fr:'Les salutations sont à Allah, ainsi que les prières et les bonnes œuvres. Que la paix soit sur toi, ô Prophète, ainsi que la miséricorde d’Allah et Ses bénédictions. Que la paix soit sur nous et sur les pieux serviteurs d’Allah. J’atteste qu’il n’y a de divinité qu’Allah et j’atteste que Muhammad est Son serviteur et Son messager.',src:'Al-Bukhari 831, Muslim 402 (rapporté par Ibn Mas‘oud)'},
 ibrahim:{ar:'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',tl:'Allâhoumma salli ‘alâ Mouhammadin wa ‘alâ âli Mouhammad, kamâ sallayta ‘alâ Ibrâhîma wa ‘alâ âli Ibrâhîm, innaka hamîdoun majîd. Allâhoumma bârik ‘alâ Mouhammadin wa ‘alâ âli Mouhammad, kamâ bârakta ‘alâ Ibrâhîma wa ‘alâ âli Ibrâhîm, innaka hamîdoun majîd',fr:'Ô Allah, prie sur Muhammad et sur la famille de Muhammad, comme Tu as prié sur Abraham et sur la famille d’Abraham, Tu es certes Digne de louange et de gloire. Ô Allah, bénis Muhammad et la famille de Muhammad, comme Tu as béni Abraham et la famille d’Abraham, Tu es certes Digne de louange et de gloire.',src:'Al-Bukhari 3370'},
 salam:{ar:'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',tl:'As-salâmou ‘alaykoum wa rahmatou llâh',fr:'Que la paix et la miséricorde d’Allah soient sur vous.',n:'à droite puis à gauche',src:'Muslim 582, Abou Dawoud 996'},
 wudu:{ar:'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',tl:'Ach-hadou an lâ ilâha illa llâhou wahdahou lâ charîka lah, wa ach-hadou anna Mouhammadan ‘abdouhou wa rasoûlouh',fr:'J’atteste qu’il n’y a de divinité qu’Allah, Seul, sans associé, et j’atteste que Muhammad est Son serviteur et Son messager.',src:'Muslim 234'},
 istighfar:{ar:'أَسْتَغْفِرُ اللَّهَ',tl:'Astaghfirou llâh',fr:'Je demande pardon à Allah.',n:'3 fois',src:'Muslim 591'},
 tasbih:{ar:'سُبْحَانَ اللَّهِ ، الْحَمْدُ لِلَّهِ ، اللَّهُ أَكْبَرُ',tl:'Soubhâna llâh (33 fois), al-hamdou lillâh (33 fois), Allâhou akbar (33 fois)',fr:'Gloire à Allah, louange à Allah, Allah est le plus grand.',src:'Muslim 597'}
};
const PRAY=[['Fajr',2,'à voix haute'],['Dhuhr',4,'à voix basse'],['Asr',4,'à voix basse'],['Maghrib',3,'les 2 premières à voix haute'],['Isha',4,'les 2 premières à voix haute']];
function sayBox(k,extra){
 const s=SAY[k];if(!s)return'';
 return `<div class="say"><div class="ar-txt">${esc(s.ar)}</div>${gLang==='ar'?'':`<div class="tlx">${esc(s.tl)}</div><div>${esc(gLang==='fr'?s.fr:((SAYTR[k]||{})[gLang]||s.fr))}</div>`}
 <div class="row" style="margin-top:6px"><button class="btn sm" data-speak="${k}">▶ ${L('listen')}</button>${s.n?`<span class="pill" style="--c:var(--teal)">${esc(s.n==='3 fois'?L('x3'):s.n==='à droite puis à gauche'?L('rl'):s.n)}</span>`:''}${s.src?`<span class="src">${L('src')} : ${esc(s.src)}</span>`:''}</div>${extra||''}</div>`;
}
function quranBox(s,from,to,label){
 return `<div class="say"><div class="ref">${esc(label)}</div><div class="ar-txt" data-qtext="${s}:${from}:${to}">…</div><div class="row" style="margin-top:6px"><button class="btn sm" data-qplay="${s}:${from}:${to}">▶ ${L('listenq')}</button></div></div>`;
}
const LANGS=[['fr','Français'],['ar','العربية'],['en','English'],['es','Español'],['tr','Türkçe'],['id','Indonesia']];
const I={
 intent_t:{fr:'L’intention',ar:'النية',en:'The intention',es:'La intención',tr:'Niyet',id:'Niat'},
 intent_d:{fr:'Debout face à la Qibla, formulez dans votre cœur l’intention de prier {name} ({n} rak‘a). Elle ne se prononce pas à voix haute.',ar:'قف مستقبلاً القبلة، وانوِ بقلبك صلاة {name} ({n}). محل النية القلب ولا يُتلفظ بها.',en:'Standing facing the Qibla, make the intention in your heart to pray {name} ({n} rak‘a). It is not said out loud.',es:'De pie frente a la Qibla, haz en tu corazón la intención de rezar {name} ({n} rak‘a). No se pronuncia en voz alta.',tr:'Kıbleye dönerek ayakta durun ve kalbinizle {name} namazını ({n} rekât) kılmaya niyet edin. Niyet yüksek sesle söylenmez.',id:'Berdiri menghadap kiblat, niatkan dalam hati untuk shalat {name} ({n} rakaat). Niat tidak perlu diucapkan keras.'},
 takbir_t:{fr:'Takbîr d’ouverture',ar:'تكبيرة الإحرام',en:'Opening takbir',es:'Takbir de apertura',tr:'İftitah tekbiri',id:'Takbiratul ihram'},
 takbir_d:{fr:'Levez les mains à hauteur des épaules ou des oreilles et dites :',ar:'ارفع يديك حذو منكبيك أو أذنيك وقل:',en:'Raise your hands to the level of your shoulders or ears and say:',es:'Levanta las manos a la altura de los hombros o de las orejas y di:',tr:'Ellerinizi omuz veya kulak hizasına kaldırın ve şöyle deyin:',id:'Angkat kedua tangan sejajar bahu atau telinga, lalu ucapkan:'},
 rise_t:{fr:'Se relever',ar:'القيام إلى الركعة التالية',en:'Standing up again',es:'Levantarse',tr:'Ayağa kalkmak',id:'Berdiri kembali'},
 rise_d:{fr:'Relevez-vous en disant « Allâhou akbar » et posez les mains sur la poitrine.',ar:'قم قائلاً «الله أكبر» وضع يديك على صدرك.',en:'Stand up saying “Allahu akbar” and place your hands on your chest.',es:'Levántate diciendo «Allahu akbar» y pon las manos sobre el pecho.',tr:'“Allâhu ekber” diyerek kalkın ve ellerinizi göğsünüze koyun.',id:'Berdirilah sambil mengucapkan “Allahu akbar” dan letakkan tangan di dada.'},
 fat_t:{fr:'Debout : la Fâtiha',ar:'القيام: قراءة الفاتحة',en:'Standing: Al-Fatiha',es:'De pie: Al-Fatiha',tr:'Kıyam: Fâtiha',id:'Berdiri: Al-Fatihah'},
 fat_d1:{fr:'Main droite sur la main gauche, sur la poitrine. Vous pouvez dire l’invocation d’ouverture, puis demandez protection et récitez Al-Fâtiha.',ar:'ضع اليد اليمنى على اليسرى على الصدر. يمكنك أن تقول دعاء الاستفتاح، ثم استعذ واقرأ سورة الفاتحة.',en:'Right hand over the left hand, on the chest. You may say the opening supplication, then seek refuge and recite Al-Fatiha.',es:'Mano derecha sobre la izquierda, sobre el pecho. Puedes decir la súplica de apertura, luego pide refugio y recita Al-Fatiha.',tr:'Sağ el sol elin üzerinde, göğüste. Sübhâneke duasını okuyabilir, ardından eûzü çekip Fâtiha’yı okuyun.',id:'Tangan kanan di atas tangan kiri di dada. Anda boleh membaca doa iftitah, lalu ta‘awwudz dan membaca Al-Fatihah.'},
 fat_d:{fr:'Récitez Al-Fâtiha.',ar:'اقرأ سورة الفاتحة.',en:'Recite Al-Fatiha.',es:'Recita Al-Fatiha.',tr:'Fâtiha’yı okuyun.',id:'Bacalah Al-Fatihah.'},
 fat_q:{fr:'Sourate Al-Fâtiha (obligatoire à chaque rak‘a)',ar:'سورة الفاتحة (ركن في كل ركعة)',en:'Surah Al-Fatiha (required in every rak‘a)',es:'Sura Al-Fatiha (obligatoria en cada rak‘a)',tr:'Fâtiha suresi (her rekâtta farz)',id:'Surat Al-Fatihah (wajib di setiap rakaat)'},
 sura_t:{fr:'Une sourate courte',ar:'قراءة سورة قصيرة',en:'A short surah',es:'Una sura corta',tr:'Kısa bir sure',id:'Surat pendek'},
 sura_d:{fr:'Dans les deux premières rak‘a, récitez ensuite une sourate ou quelques versets, par exemple Al-Ikhlas.',ar:'في الركعتين الأوليين اقرأ بعد الفاتحة سورة أو آيات، مثل سورة الإخلاص.',en:'In the first two rak‘a, then recite a surah or a few verses, for example Al-Ikhlas.',es:'En las dos primeras rak‘a, recita después una sura o algunos versículos, por ejemplo Al-Ijlas.',tr:'İlk iki rekâtta Fâtiha’dan sonra bir sure veya birkaç ayet okuyun, örneğin İhlâs suresi.',id:'Pada dua rakaat pertama, bacalah setelahnya satu surat atau beberapa ayat, misalnya Al-Ikhlas.'},
 sura_q:{fr:'Sourate Al-Ikhlas',ar:'سورة الإخلاص',en:'Surah Al-Ikhlas',es:'Sura Al-Ijlas',tr:'İhlâs suresi',id:'Surat Al-Ikhlas'},
 ruku_t:{fr:'L’inclinaison (rukû‘)',ar:'الركوع',en:'Bowing (ruku‘)',es:'La inclinación (ruku‘)',tr:'Rükû',id:'Rukuk'},
 ruku_d:{fr:'Dites « Allâhou akbar », penchez-vous, mains sur les genoux, dos bien droit, et dites :',ar:'قل «الله أكبر» واركع، ضع يديك على ركبتيك واجعل ظهرك مستوياً، وقل:',en:'Say “Allahu akbar”, bow with your hands on your knees and your back straight, and say:',es:'Di «Allahu akbar», inclínate con las manos en las rodillas y la espalda recta, y di:',tr:'“Allâhu ekber” deyip eğilin, elleriniz dizlerinizde ve sırtınız düz olsun, ve şöyle deyin:',id:'Ucapkan “Allahu akbar”, membungkuk dengan tangan di lutut dan punggung lurus, lalu ucapkan:'},
 itidal_t:{fr:'Le redressement',ar:'الرفع من الركوع',en:'Rising from bowing',es:'Incorporarse',tr:'Rükûdan doğrulma',id:'I‘tidal'},
 itidal_d:{fr:'Relevez-vous en disant la première phrase, puis, une fois droit, la seconde :',ar:'ارفع قائلاً الجملة الأولى، فإذا استويت قائماً فقل الثانية:',en:'Rise saying the first phrase, then, once upright, the second:',es:'Incorpórate diciendo la primera frase y, una vez de pie, la segunda:',tr:'Birinci cümleyi söyleyerek doğrulun, dik durunca ikincisini söyleyin:',id:'Bangkitlah sambil mengucapkan kalimat pertama, lalu setelah tegak ucapkan yang kedua:'},
 suj1_t:{fr:'Première prosternation (sujûd)',ar:'السجدة الأولى',en:'First prostration (sujud)',es:'Primera postración (suyud)',tr:'Birinci secde',id:'Sujud pertama'},
 suj1_d:{fr:'Dites « Allâhou akbar » et prosternez-vous sur 7 parties : le front avec le nez, les deux mains, les deux genoux et les orteils des deux pieds (Al-Bukhari 812). Dites :',ar:'قل «الله أكبر» واسجد على سبعة أعظم: الجبهة مع الأنف، واليدين، والركبتين، وأطراف القدمين (البخاري 812). وقل:',en:'Say “Allahu akbar” and prostrate on 7 parts: the forehead with the nose, both hands, both knees and the toes of both feet (Al-Bukhari 812). Say:',es:'Di «Allahu akbar» y prostérnate sobre 7 partes: la frente con la nariz, las dos manos, las dos rodillas y los dedos de los dos pies (Al-Bujari 812). Di:',tr:'“Allâhu ekber” deyip 7 uzuv üzerine secde edin: burunla birlikte alın, iki el, iki diz ve iki ayağın parmakları (Buhârî 812). Şöyle deyin:',id:'Ucapkan “Allahu akbar” dan sujud di atas 7 anggota: dahi beserta hidung, kedua tangan, kedua lutut dan ujung jari kedua kaki (Al-Bukhari 812). Ucapkan:'},
 jalsa_t:{fr:'Assis entre les deux prosternations',ar:'الجلوس بين السجدتين',en:'Sitting between the two prostrations',es:'Sentado entre las dos postraciones',tr:'İki secde arası oturuş',id:'Duduk di antara dua sujud'},
 jalsa_d:{fr:'Relevez-vous en disant « Allâhou akbar » et asseyez-vous calmement. Dites :',ar:'ارفع رأسك قائلاً «الله أكبر» واجلس مطمئناً، وقل:',en:'Rise saying “Allahu akbar” and sit calmly. Say:',es:'Levántate diciendo «Allahu akbar» y siéntate con calma. Di:',tr:'“Allâhu ekber” diyerek kalkın ve sakince oturun. Şöyle deyin:',id:'Bangkit sambil mengucapkan “Allahu akbar” dan duduklah dengan tenang. Ucapkan:'},
 suj2_t:{fr:'Deuxième prosternation',ar:'السجدة الثانية',en:'Second prostration',es:'Segunda postración',tr:'İkinci secde',id:'Sujud kedua'},
 suj2_d:{fr:'Dites « Allâhou akbar » et prosternez-vous de nouveau, comme la première fois :',ar:'قل «الله أكبر» واسجد مرة ثانية كالأولى، وقل:',en:'Say “Allahu akbar” and prostrate again, like the first time:',es:'Di «Allahu akbar» y prostérnate otra vez, como la primera:',tr:'“Allâhu ekber” deyip ilk secde gibi tekrar secde edin:',id:'Ucapkan “Allahu akbar” dan sujud lagi seperti sujud pertama:'},
 tash1_t:{fr:'Premier tachahhoud',ar:'التشهد الأول',en:'First tashahhud',es:'Primer tashahhud',tr:'İlk oturuş (Tahiyyât)',id:'Tasyahud awal'},
 tash1_d:{fr:'Après la 2e rak‘a, restez assis et récitez le tachahhoud, puis relevez-vous pour la rak‘a suivante.',ar:'بعد الركعة الثانية اجلس واقرأ التشهد، ثم قم إلى الركعة التالية.',en:'After the 2nd rak‘a, remain seated and recite the tashahhud, then stand up for the next rak‘a.',es:'Después de la 2.ª rak‘a, quédate sentado y recita el tashahhud, luego levántate para la siguiente rak‘a.',tr:'İkinci rekâttan sonra oturup Tahiyyât’ı okuyun, sonra bir sonraki rekât için kalkın.',id:'Setelah rakaat ke-2, tetap duduk dan baca tasyahud, lalu berdiri untuk rakaat berikutnya.'},
 tashF_t:{fr:'Dernier tachahhoud',ar:'التشهد الأخير',en:'Final tashahhud',es:'Último tashahhud',tr:'Son oturuş (Tahiyyât)',id:'Tasyahud akhir'},
 tashF_d:{fr:'À la dernière rak‘a, restez assis et récitez le tachahhoud :',ar:'في الركعة الأخيرة اجلس واقرأ التشهد:',en:'In the last rak‘a, remain seated and recite the tashahhud:',es:'En la última rak‘a, quédate sentado y recita el tashahhud:',tr:'Son rekâtta oturun ve Tahiyyât’ı okuyun:',id:'Pada rakaat terakhir, duduklah dan baca tasyahud:'},
 ibr_t:{fr:'Prière sur le Prophète ﷺ',ar:'الصلاة على النبي ﷺ',en:'Blessings on the Prophet ﷺ',es:'Bendiciones sobre el Profeta ﷺ',tr:'Salli-Bârik duaları',id:'Shalawat atas Nabi ﷺ'},
 ibr_d:{fr:'Puis la prière sur le Prophète (As-salât al-ibrâhîmiyya) :',ar:'ثم صلِّ على النبي ﷺ بالصلاة الإبراهيمية:',en:'Then the blessings on the Prophet (as-salat al-ibrahimiyya):',es:'Luego las bendiciones sobre el Profeta (as-salat al-ibrahimiyya):',tr:'Ardından Peygamber’e salavat (Salli ve Bârik) okuyun:',id:'Kemudian bershalawat atas Nabi (shalawat Ibrahimiyah):'},
 salam_t:{fr:'Le salut final (taslîm)',ar:'التسليم',en:'Final salutation (taslim)',es:'El saludo final (taslim)',tr:'Selâm',id:'Salam'},
 salam_d:{fr:'Tournez la tête à droite en disant le salut, puis à gauche en le répétant. La prière est terminée.',ar:'التفت إلى اليمين قائلاً السلام، ثم إلى اليسار. وبهذا تنتهي الصلاة.',en:'Turn your head to the right saying the salutation, then to the left repeating it. The prayer is complete.',es:'Gira la cabeza a la derecha diciendo el saludo y luego a la izquierda repitiéndolo. La oración ha terminado.',tr:'Selâm vererek başınızı önce sağa, sonra tekrar ederek sola çevirin. Namaz tamamlandı.',id:'Tolehkan kepala ke kanan sambil mengucapkan salam, lalu ke kiri. Shalat selesai.'},
 after_t:{fr:'Après la prière',ar:'بعد الصلاة',en:'After the prayer',es:'Después de la oración',tr:'Namazdan sonra',id:'Setelah shalat'},
 after_d:{fr:'Il est recommandé de dire :',ar:'يُستحب أن تقول:',en:'It is recommended to say:',es:'Se recomienda decir:',tr:'Şunları söylemek müstehaptır:',id:'Dianjurkan untuk mengucapkan:'},
 rak:{fr:'Rak‘a {r} sur {n}',ar:'الركعة {r} من {n}',en:'Rak‘a {r} of {n}',es:'Rak‘a {r} de {n}',tr:'{r}. rekât / {n}',id:'Rakaat {r} dari {n}'},
 step:{fr:'Étape',ar:'الخطوة',en:'Step',es:'Paso',tr:'Adım',id:'Langkah'},
 prev:{fr:'‹ Précédent',ar:'السابق',en:'‹ Previous',es:'‹ Anterior',tr:'‹ Önceki',id:'‹ Sebelumnya'},
 next:{fr:'Suivant ›',ar:'التالي',en:'Next ›',es:'Siguiente ›',tr:'Sonraki ›',id:'Berikutnya ›'},
 again:{fr:'Recommencer',ar:'من جديد',en:'Start again',es:'Empezar de nuevo',tr:'Baştan başla',id:'Ulangi'},
 listen:{fr:'Écouter',ar:'استمع',en:'Listen',es:'Escuchar',tr:'Dinle',id:'Dengarkan'},
 listenq:{fr:'Écouter la récitation',ar:'استمع إلى التلاوة',en:'Listen to the recitation',es:'Escuchar la recitación',tr:'Kıraati dinle',id:'Dengarkan bacaan'},
 x3:{fr:'3 fois',ar:'3 مرات',en:'3 times',es:'3 veces',tr:'3 kez',id:'3 kali'},
 rl:{fr:'à droite puis à gauche',ar:'يميناً ثم يساراً',en:'right, then left',es:'derecha y luego izquierda',tr:'önce sağa, sonra sola',id:'kanan lalu kiri'},
 src:{fr:'Source',ar:'المصدر',en:'Source',es:'Fuente',tr:'Kaynak',id:'Sumber'}
};
const SAYTR={
 takbir:{en:'Allah is the Greatest.',es:'Allah es el más grande.',tr:'Allah en büyüktür.',id:'Allah Maha Besar.'},
 istiftah:{en:'Glory and praise be to You, O Allah. Blessed is Your name, exalted is Your majesty, and there is no god but You.',es:'Gloria y alabanza a Ti, oh Allah. Bendito sea Tu nombre, exaltada Tu majestad, y no hay más dios que Tú.',tr:'Allah’ım! Seni her türlü noksanlıktan tenzih ederim ve Sana hamd ederim. Adın mübarektir, şanın yücedir, Senden başka ilah yoktur.',id:'Maha Suci Engkau ya Allah, dan dengan memuji-Mu. Maha Berkah nama-Mu, Maha Tinggi keagungan-Mu, dan tiada tuhan selain Engkau.'},
 taawwudh:{en:'I seek refuge with Allah from the accursed Satan.',es:'Me refugio en Allah de Satanás el maldito.',tr:'Kovulmuş şeytandan Allah’a sığınırım.',id:'Aku berlindung kepada Allah dari setan yang terkutuk.'},
 amin:{en:'Accept our prayer.',es:'Acepta nuestra súplica.',tr:'Duamızı kabul eyle.',id:'Kabulkanlah doa kami.'},
 ruku:{en:'Glory be to my Lord, the Most Great.',es:'Gloria a mi Señor, el Grandioso.',tr:'Yüce Rabbimi tüm noksanlıklardan tenzih ederim.',id:'Maha Suci Tuhanku Yang Maha Agung.'},
 rise:{en:'Allah hears whoever praises Him.',es:'Allah escucha a quien Le alaba.',tr:'Allah, Kendisine hamd edeni işitir.',id:'Allah mendengar orang yang memuji-Nya.'},
 rabbana:{en:'Our Lord, to You belongs all praise.',es:'Señor nuestro, a Ti la alabanza.',tr:'Rabbimiz, hamd Sana mahsustur.',id:'Wahai Tuhan kami, bagi-Mu segala puji.'},
 sujud:{en:'Glory be to my Lord, the Most High.',es:'Gloria a mi Señor, el Altísimo.',tr:'En yüce Rabbimi tüm noksanlıklardan tenzih ederim.',id:'Maha Suci Tuhanku Yang Maha Tinggi.'},
 jalsa:{en:'My Lord, forgive me. My Lord, forgive me.',es:'Señor, perdóname. Señor, perdóname.',tr:'Rabbim beni bağışla, Rabbim beni bağışla.',id:'Ya Tuhanku, ampunilah aku. Ya Tuhanku, ampunilah aku.'},
 tashahhud:{en:'All greetings, prayers and good deeds belong to Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness that there is no god but Allah, and I bear witness that Muhammad is His servant and messenger.',es:'Los saludos, las oraciones y las buenas obras son para Allah. La paz sea contigo, oh Profeta, y la misericordia de Allah y Sus bendiciones. La paz sea con nosotros y con los siervos justos de Allah. Atestiguo que no hay más dios que Allah y atestiguo que Muhammad es Su siervo y Su mensajero.',tr:'Bütün tahiyyeler, dualar ve güzel sözler Allah’a mahsustur. Ey Peygamber! Allah’ın selâmı, rahmeti ve bereketi senin üzerine olsun. Selâm bizim üzerimize ve Allah’ın salih kulları üzerine olsun. Şahitlik ederim ki Allah’tan başka ilah yoktur ve yine şahitlik ederim ki Muhammed O’nun kulu ve elçisidir.',id:'Segala penghormatan, shalawat dan kebaikan hanya milik Allah. Semoga keselamatan tercurah kepadamu wahai Nabi, beserta rahmat Allah dan berkah-Nya. Semoga keselamatan tercurah kepada kami dan hamba-hamba Allah yang saleh. Aku bersaksi bahwa tiada tuhan selain Allah, dan aku bersaksi bahwa Muhammad adalah hamba dan utusan-Nya.'},
 ibrahim:{en:'O Allah, send prayers upon Muhammad and the family of Muhammad, as You sent prayers upon Abraham and the family of Abraham; You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Abraham and the family of Abraham; You are Praiseworthy, Glorious.',es:'Oh Allah, bendice a Muhammad y a la familia de Muhammad, como bendijiste a Abraham y a la familia de Abraham; Tú eres Digno de alabanza y Glorioso. Oh Allah, colma de bendiciones a Muhammad y a la familia de Muhammad, como lo hiciste con Abraham y la familia de Abraham; Tú eres Digno de alabanza y Glorioso.',tr:'Allah’ım! İbrâhim’e ve âline rahmet ettiğin gibi Muhammed’e ve âline de rahmet et; şüphesiz Sen övülmeye layıksın, şanı yücesin. Allah’ım! İbrâhim’e ve âline bereket verdiğin gibi Muhammed’e ve âline de bereket ver; şüphesiz Sen övülmeye layıksın, şanı yücesin.',id:'Ya Allah, limpahkanlah shalawat kepada Muhammad dan keluarga Muhammad, sebagaimana Engkau limpahkan kepada Ibrahim dan keluarga Ibrahim; sungguh Engkau Maha Terpuji lagi Maha Mulia. Ya Allah, berkahilah Muhammad dan keluarga Muhammad, sebagaimana Engkau berkahi Ibrahim dan keluarga Ibrahim; sungguh Engkau Maha Terpuji lagi Maha Mulia.'},
 salam:{en:'Peace and the mercy of Allah be upon you.',es:'La paz y la misericordia de Allah sean con vosotros.',tr:'Allah’ın selâmı ve rahmeti üzerinize olsun.',id:'Semoga keselamatan dan rahmat Allah tercurah kepada kalian.'},
 wudu:{en:'I bear witness that there is no god but Allah alone, without partner, and I bear witness that Muhammad is His servant and messenger.',es:'Atestiguo que no hay más dios que Allah, Único, sin asociado, y atestiguo que Muhammad es Su siervo y Su mensajero.',tr:'Şahitlik ederim ki Allah’tan başka ilah yoktur, O tektir, ortağı yoktur. Ve şahitlik ederim ki Muhammed O’nun kulu ve elçisidir.',id:'Aku bersaksi bahwa tiada tuhan selain Allah semata, tiada sekutu bagi-Nya, dan aku bersaksi bahwa Muhammad adalah hamba dan utusan-Nya.'},
 istighfar:{en:'I ask Allah for forgiveness.',es:'Pido perdón a Allah.',tr:'Allah’tan bağışlanma dilerim.',id:'Aku memohon ampun kepada Allah.'},
 tasbih:{en:'Glory be to Allah (33 times), praise be to Allah (33 times), Allah is the Greatest (33 times).',es:'Gloria a Allah (33 veces), alabado sea Allah (33 veces), Allah es el más grande (33 veces).',tr:'Sübhânallah (33 kez), elhamdülillah (33 kez), Allâhu ekber (33 kez).',id:'Maha Suci Allah (33 kali), segala puji bagi Allah (33 kali), Allah Maha Besar (33 kali).'}
};
const L=(k,v)=>{let s=(I[k]&&(I[k][gLang]||I[k].fr))||k;if(v)for(const x in v)s=s.split('{'+x+'}').join(v[x]);return s};
let gLang=store.get('glang','fr');
const T=(f,a)=>gLang==='ar'?a:f;
const PRAY_AR=['الفجر','الظهر','العصر','المغرب','العشاء'];
const rakAr=n=>n===2?'ركعتان':n+' ركعات';
function buildSteps(n,name,ni){
 const st=[],nm=gLang==='ar'?PRAY_AR[ni]:name,nn=gLang==='ar'?rakAr(n):n;
 st.push({pose:'stand',t:L('intent_t'),d:L('intent_d',{name:nm,n:nn})});
 for(let r=1;r<=n;r++){
  const R=L('rak',{r,n});
  if(r===1)st.push({pose:'takbir',r:R,t:L('takbir_t'),d:L('takbir_d'),say:['takbir']});
  else st.push({pose:'stand',r:R,t:L('rise_t'),d:L('rise_d'),say:['takbir']});
  st.push({pose:'stand',r:R,t:L('fat_t'),d:r===1?L('fat_d1'):L('fat_d'),say:r===1?['istiftah','taawwudh']:[],q:[1,1,7,L('fat_q')],after:['amin']});
  if(r<=2)st.push({pose:'stand',r:R,t:L('sura_t'),d:L('sura_d'),q:[112,1,4,L('sura_q')]});
  st.push({pose:'ruku',r:R,t:L('ruku_t'),d:L('ruku_d'),say:['ruku']});
  st.push({pose:'stand',r:R,t:L('itidal_t'),d:L('itidal_d'),say:['rise','rabbana']});
  st.push({pose:'sujud',r:R,t:L('suj1_t'),d:L('suj1_d'),say:['sujud']});
  st.push({pose:'sit',r:R,t:L('jalsa_t'),d:L('jalsa_d'),say:['jalsa']});
  st.push({pose:'sujud',r:R,t:L('suj2_t'),d:L('suj2_d'),say:['sujud']});
  if(r===2&&n>2)st.push({pose:'sit',r:R,t:L('tash1_t'),d:L('tash1_d'),say:['tashahhud']});
  if(r===n){
   st.push({pose:'sit',r:R,t:L('tashF_t'),d:L('tashF_d'),say:['tashahhud']});
   st.push({pose:'sit',r:R,t:L('ibr_t'),d:L('ibr_d'),say:['ibrahim']});
   st.push({pose:'salam',r:R,t:L('salam_t'),d:L('salam_d'),say:['salam']});
  }
 }
 st.push({pose:'sit',t:L('after_t'),d:L('after_d'),say:['istighfar','tasbih']});
 return st;
}
const LEARN=[['takbir','Allâhou akbar'],['istiftah','Invocation d’ouverture'],['taawwudh','Demande de protection'],['q','Sourate Al-Fâtiha'],['ruku','Parole du rukû‘'],['rise','Sami‘a llâhou liman hamidah'],['rabbana','Rabbanâ wa laka l-hamd'],['sujud','Parole du sujûd'],['jalsa','Entre les deux prosternations'],['tashahhud','Le tachahhoud'],['ibrahim','La prière sur le Prophète ﷺ'],['salam','Le salut final'],['wudu','Invocation après les ablutions']];
let lrnLvl=0;
async function renderLearn(){
 const l=LEARN[+$('lrnSel').value];let ar,tl='',fr='';
 if(l[0]==='q'){try{const d=await getFile('fr');ar=d[0].verses.map(v=>v.text).join(' ۝ ');fr=''}catch(e){ar=''}}else{const s=SAY[l[0]];ar=s.ar;tl=s.tl;fr=s.fr}
 $('lrnLvl').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.v===lrnLvl));
 const words=ar.split(/\s+/).filter(Boolean);
 $('lrnBox').innerHTML=`<div class="words" dir="rtl">${words.map((w,i)=>{const hide=w==='۝'?false:lrnLvl===2||(lrnLvl===1&&i%3===1);return `<span class="w${hide?' hid':''}">${esc(w)}</span>`}).join(' ')}</div>${tl&&lrnLvl===0?`<p class="tlx" style="font-style:italic;color:var(--teal)">${esc(tl)}</p>`:''}${fr?`<p class="muted">${esc(fr)}</p>`:''}`;
}
document.addEventListener('click',e=>{const w=e.target.closest('#lrnBox .w.hid');if(w)w.classList.add('shown')});
let gPray=0,gStep=0;
function renderGuide(){
 const box=$('guideBox');
 box.innerHTML=`
 <div class="card hero"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Mode guidé</h3><select class="field" id="gLangSel" style="width:auto;background:#fff;color:#14302a" aria-label="Langue du guide">${LANGS.map(l=>`<option value="${l[0]}"${l[0]===gLang?' selected':''}>${l[1]}</option>`).join('')}</select></div><p class="muted">Choisissez une prière et suivez chaque étape avec les positions et les paroles. Choisissez la langue du guide : français, arabe, anglais, espagnol, turc ou indonésien.</p>
  <div class="row">${PRAY.map((p,i)=>`<button class="btn${i===gPray?' gold':''}" data-gp="${i}">${p[0]} · ${p[1]}</button>`).join('')}</div></div>
 <div class="card" id="gStep"></div>
 <div class="card"><h3>Apprendre les paroles par cœur</h3><p class="muted" style="margin-top:0">Choisissez une parole, écoutez-la, puis masquez des mots pour vous entraîner à la réciter de mémoire. Touchez un mot caché pour le voir.</p>
  <select class="field" id="lrnSel" style="margin-bottom:10px">${LEARN.map((l,i)=>`<option value="${i}">${esc(l[1])}</option>`).join('')}</select>
  <div class="row" style="margin-bottom:10px"><div class="seg" id="lrnLvl"><button type="button" data-v="0" aria-pressed="true">Tout voir</button><button type="button" data-v="1" aria-pressed="false">Cacher un peu</button><button type="button" data-v="2" aria-pressed="false">Tout cacher</button></div><button class="btn sm" id="lrnPlay">▶ Écouter</button></div>
  <div id="lrnBox"></div></div>
 <details class="card"><summary><b>1. Avant de prier : les conditions</b></summary>
  <ul><li>Être en état de pureté : avoir fait les ablutions (woudou), ou le bain rituel (ghousl) après les rapports intimes, les menstrues ou les lochies.</li>
  <li>Avoir le corps, les vêtements et le lieu de prière propres.</li>
  <li>Couvrir le corps : pour l’homme, au minimum du nombril aux genoux ; pour la femme, tout le corps sauf le visage et les mains.</li>
  <li>Que l’heure de la prière soit entrée (voir l’onglet Prière et Qibla).</li>
  <li>Se tourner vers la Qibla (direction de la Kaaba).</li>
  <li>Avoir l’intention, dans le cœur, de faire cette prière précise.</li></ul></details>
 <details class="card"><summary><b>2. Les ablutions (woudou) étape par étape</b></summary>
  <ol class="steps">
   <li>Avoir l’intention de faire les ablutions, puis dire « Bismillâh » (au nom d’Allah).</li>
   <li>Laver les deux mains jusqu’aux poignets, 3 fois.</li>
   <li>Se rincer la bouche, 3 fois.</li>
   <li>Aspirer de l’eau par le nez puis la rejeter, 3 fois.</li>
   <li>Laver le visage, du haut du front au menton et d’une oreille à l’autre, 3 fois.</li>
   <li>Laver le bras droit jusqu’au coude inclus, puis le gauche, 3 fois chacun.</li>
   <li>Passer les mains mouillées sur la tête, du front vers la nuque puis retour, 1 fois.</li>
   <li>Essuyer les oreilles : l’intérieur avec les index, l’arrière avec les pouces, 1 fois.</li>
   <li>Laver le pied droit jusqu’aux chevilles incluses, puis le gauche, 3 fois chacun, en passant entre les orteils.</li>
  </ol>
  <p>Après les ablutions, il est recommandé de dire :</p>${sayBox('wudu')}
  <p class="src">Description des ablutions du Prophète ﷺ : Al-Bukhari 159, Muslim 226. Laver une fois chaque membre est valide, trois fois est la sunna.</p>
  <p><b>Ce qui annule les ablutions :</b> passer les besoins naturels, les gaz, un sommeil profond, la perte de conscience.</p></details>
 <details class="card"><summary><b>3. Les 5 prières et leurs rak‘a</b></summary>
  <table style="width:100%;border-collapse:collapse;margin-top:8px"><thead><tr><th style="text-align:left">Prière</th><th style="text-align:right">Rak‘a</th><th style="text-align:left;padding-left:12px">Récitation</th></tr></thead><tbody>
  ${PRAY.map(p=>`<tr style="border-top:1px solid var(--line)"><td style="padding:8px 0">${p[0]}</td><td style="text-align:right">${p[1]}</td><td style="padding-left:12px">${p[2]}</td></tr>`).join('')}</tbody></table>
  <p class="src">« À voix haute » concerne la Fâtiha et la sourate, surtout quand on dirige la prière. Les paroles du rukû‘, du sujûd et du tachahhoud se disent toujours à voix basse.</p></details>
 <details class="card"><summary><b>4. Toutes les paroles de la prière</b></summary>
  <h4>Takbîr</h4>${sayBox('takbir')}<h4>Invocation d’ouverture</h4>${sayBox('istiftah')}<h4>Demande de protection</h4>${sayBox('taawwudh')}
  ${quranBox(1,1,7,'Sourate Al-Fâtiha')}<h4>Rukû‘</h4>${sayBox('ruku')}<h4>Redressement</h4>${sayBox('rise')}${sayBox('rabbana')}
  <h4>Sujûd</h4>${sayBox('sujud')}<h4>Assis entre les prosternations</h4>${sayBox('jalsa')}<h4>Tachahhoud</h4>${sayBox('tashahhud')}
  <h4>Prière sur le Prophète ﷺ</h4>${sayBox('ibrahim')}<h4>Salut final</h4>${sayBox('salam')}</details>
 <details class="card"><summary><b>5. Bon à savoir</b></summary>
  <ul><li>Certains gestes varient selon les écoles (par exemple les malikites gardent souvent les bras le long du corps, et la façon de lever les mains diffère). Toutes ces façons s’appuient sur des preuves ; suivez ce qu’on vous a enseigné.</li>
  <li>Si vous ne connaissez pas encore la Fâtiha par cœur, apprenez-la en priorité avec le mode mémorisation de l’onglet Coran.</li>
  <li>En cas d’oubli (une prosternation, le premier tachahhoud…), on fait deux prosternations de l’oubli (soujoûd as-sahw) avant ou après le salut.</li>
  <li>Le meilleur moyen d’apprendre reste de prier à la mosquée et de demander à l’imam de vous corriger.</li></ul></details>`;
 box.querySelectorAll('[data-gp]').forEach(b=>b.onclick=()=>{gPray=+b.dataset.gp;gStep=0;renderGuide()});
 $('gLangSel').onchange=e=>{gLang=e.target.value;store.set('glang',gLang);renderStep()};
 $('lrnSel').onchange=()=>{lrnLvl=0;renderLearn()};
 $('lrnLvl').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;lrnLvl=+b.dataset.v;renderLearn()};
 $('lrnPlay').onclick=()=>{const l=LEARN[+$('lrnSel').value];if(l[0]==='q')playQuranRange(1,1,7,$('lrnPlay'));else speakAr(SAY[l[0]].ar,$('lrnPlay'))};
 renderLearn();
 renderStep();fillQuran(box);
}
function renderStep(){
 const p=PRAY[gPray],steps=buildSteps(p[1],p[0],gPray);gStep=Math.max(0,Math.min(gStep,steps.length-1));const s=steps[gStep];
 const el=$('gStep');el.dir=gLang==='ar'?'rtl':'ltr';el.classList.toggle('arui',gLang==='ar');
 el.innerHTML=`<div class="row" style="justify-content:space-between"><span class="ref">${esc(gLang==='ar'?PRAY_AR[gPray]:p[0])}${s.r?' · '+esc(s.r):''}</span><span class="muted">${L('step')} ${gStep+1} / ${steps.length}</span></div>
  <div class="bar" style="margin:8px 0 12px"><i style="width:${(gStep+1)/steps.length*100}%"></i></div>
  <div class="stepgrid">${svgPose(s.pose)}<div><h3 style="margin:0 0 6px">${esc(s.t)}</h3><p style="margin:0">${esc(s.d)}</p></div></div>
  ${(s.say||[]).map(k=>sayBox(k)).join('')}${s.q?quranBox(s.q[0],s.q[1],s.q[2],s.q[3]):''}${(s.after||[]).map(k=>sayBox(k)).join('')}
  <div class="row" style="justify-content:space-between;margin-top:12px"><button class="btn" id="gPrev"${gStep===0?' disabled':''}>${L('prev')}</button><button class="btn gold" id="gNext">${gStep===steps.length-1?L('again'):L('next')}</button></div>`;
 $('gPrev').onclick=()=>{gStep--;renderStep();el.scrollIntoView({block:'start'})};
 $('gNext').onclick=()=>{gStep=gStep===steps.length-1?0:gStep+1;renderStep();el.scrollIntoView({block:'start'})};
 fillQuran(el);
}
async function fillQuran(root){
 const els=root.querySelectorAll('[data-qtext]');if(!els.length)return;
 let d;try{d=await getFile('fr')}catch(e){return}
 els.forEach(x=>{const [s,a,b]=x.dataset.qtext.split(':').map(Number);x.textContent=(s!==1?BASMALA+' ':'')+d[s-1].verses.slice(a-1,b).map((v,i)=>v.text+' ﴿'+(a+i)+'﴾').join(' ')});
}
/* Audio du guide : récitation pour le Coran, voix du téléphone pour les invocations */
let gAudio=null;
function speakAr(text,btn){
 if(!('speechSynthesis' in window)){btn.textContent='Audio indisponible';return}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ar-SA';u.rate=.8;
 const v=speechSynthesis.getVoices().find(v=>/^ar/i.test(v.lang));if(v)u.voice=v;else{btn.textContent='Pas de voix arabe sur ce téléphone';return}
 speechSynthesis.speak(u);
}
function playQuranRange(s,a,b,btn){
 stop();if(gAudio){gAudio.pause();gAudio=null}
 const r=(!isSurahRec()&&RECITERS.find(x=>x[0]===S.reciter))||RECITERS[0];const off=S.offsets[s-1]||0;let i=a;
 const p3=n=>String(n).padStart(3,'0');
 const el=new Audio();gAudio=el;el.playbackRate=+S.speed;
 const next=alt=>{if(i>b||gAudio!==el){btn.textContent='▶ Écouter la récitation';return}btn.textContent='■ Verset '+i;
  el.src=alt?`https://everyayah.com/data/${r[3]}/${p3(s)}${p3(i)}.mp3`:`https://cdn.islamic.network/quran/audio/${r[2]}/${r[0]}/${off+i}.mp3`;
  el.play().catch(()=>{if(!alt)next(true);else btn.textContent='Audio indisponible'})};
 el.onended=()=>{i++;next()};next();
}
$('guideBox').addEventListener('click',e=>{
 const sp=e.target.closest('[data-speak]');if(sp){speakAr(SAY[sp.dataset.speak].ar,sp);return}
 const qp=e.target.closest('[data-qplay]');if(qp){if(gAudio&&qp.textContent.startsWith('■')){gAudio.pause();gAudio=null;qp.textContent='▶ Écouter la récitation';return}const [s,a,b]=qp.dataset.qplay.split(':').map(Number);playQuranRange(s,a,b,qp)}
});
try{speechSynthesis.getVoices()}catch(e){}

const RBG=[['bleu','Bleu clair','#e6effa','#13213a'],['gris','Gris clair','#eceef1','#1c1f24'],['creme','Crème','#f8efdc','#2f2418'],['vert','Vert pâle','#e5f3ea','#14302a'],['rose','Rose pâle','#f9e9ee','#33161f'],['blanc','Blanc','#ffffff','#1a1a1a'],['sombre','Sombre','#1b2230','#eef1f6']];
function setRead(r){document.documentElement.dataset.read=r;store.set('readbg',r);$('rbg').innerHTML=RBG.map(x=>`<button type="button" data-r="${x[0]}" aria-pressed="${x[0]===r}" style="background:${x[2]};color:${x[3]}">${x[1]}</button>`).join('')}
$('rbg').onclick=e=>{const b=e.target.closest('[data-r]');if(b)setRead(b.dataset.r)};
setRead(store.get('readbg','bleu'));
const MOTIFS=[['arabesque','Arabesque','url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'60\' height=\'60\' viewBox=\'0 0 60 60\'%3E%3Cg fill=\'none\' stroke=\'%23f6d47a\' stroke-opacity=\'.22\' stroke-width=\'1\'%3E%3Cpath d=\'M0 30C15 0 45 0 60 30M0 30C15 60 45 60 60 30M30 0C0 15 0 45 30 60M30 0C60 15 60 45 30 60\'/%3E%3C/g%3E%3C/svg%3E")'+' center/30px'],['mosquee','Mosquée','url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 200 80\'%3E%3Cg fill=\'%23f6d47a\' fill-opacity=\'.2\'%3E%3Crect x=\'20\' y=\'22\' width=\'8\' height=\'58\'/%3E%3Cpath d=\'M19 22L24 6L29 22Z\'/%3E%3Crect x=\'172\' y=\'22\' width=\'8\' height=\'58\'/%3E%3Cpath d=\'M171 22L176 6L181 22Z\'/%3E%3Cpath d=\'M60 80V50Q60 24 100 18Q140 24 140 50V80Z\'/%3E%3Crect x=\'99\' y=\'6\' width=\'2\' height=\'12\'/%3E%3Ccircle cx=\'100\' cy=\'5\' r=\'3\'/%3E%3Cpath d=\'M36 80V64Q36 52 48 50Q60 52 60 64V80Z\'/%3E%3Cpath d=\'M140 80V64Q140 52 152 50Q164 52 164 64V80Z\'/%3E%3C/g%3E%3C/svg%3E")'+' center bottom/90% no-repeat'],['etoiles','Étoiles',"var(--star-old)"],['aucun','Aucun','none']];
function setMotif(m){document.documentElement.dataset.motif=m;store.set('motif',m);$('motifs').innerHTML=MOTIFS.map(x=>`<button type="button" data-m="${x[0]}" aria-pressed="${x[0]===m}" style="${esc('background:'+(x[2]==='var(--star-old)'?'var(--star-old) center/28px':x[2])+',var(--grad)')}">${x[1]}</button>`).join('')}
$('motifs').onclick=e=>{const b=e.target.closest('[data-m]');if(b)setMotif(b.dataset.m)};
setMotif(store.get('motif','arabesque'));

/* ---------- Adhan sonore ---------- */
const AR='https://archive.org/download/';
const MUEZZINS=[
 ['makkah','Masjid al-Haram, La Mecque',AR+'AdhanAl-asr5-12-1435/AdhanAlasr5121435.mp3',AR+'MakkahFajrAdhan6913SheikhAliMullah/Makkah%20Fajr%20Adhan%206-9-13%20Sheikh%20Ali%20Mullah.mp3'],
 ['madina','Masjid an-Nabawi, Médine',AR+'adhan_madina/adhan_madina.mp3'],
 ['hessian','Mohamed Al-Hessian',AR+'SawtoAlAdhan/SawtuAlAdhan.mp3'],
 ['bip','Bip court (sans adhan)',null],
 ['aucun','Aucun son (notification seule)',null]
];
let adhanAudio=null;
function stopAdhan(){if(adhanAudio){adhanAudio.pause();adhanAudio=null}const b=$('adhanTest');if(b)b.textContent='▶ Écouter l’adhan'}
function beep(){try{const c=new (window.AudioContext||window.webkitAudioContext)();[0,.35,.7].forEach(t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.25,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.3);o.start(c.currentTime+t);o.stop(c.currentTime+t+.3)})}catch(e){}}
function playAdhan(prayer){
 const m=MUEZZINS.find(x=>x[0]===store.get('muezzin','makkah'))||MUEZZINS[0];
 stopAdhan();
 if(m[0]==='bip'){beep();return}
 if(!m[2])return;
 const url=prayer==='fajr'&&m[3]?m[3]:m[2];
 adhanAudio=new Audio(url);adhanAudio.play().catch(()=>{});
 adhanAudio.onended=stopAdhan;
 const b=$('adhanTest');if(b)b.textContent='■ Arrêter l’adhan';
 showToast(`<b>Adhan</b> <button class="btn sm" id="adhStop">Arrêter</button>`);setTimeout(()=>{const s=$('adhStop');if(s)s.onclick=()=>{stopAdhan();$('toast').hidden=true}},0);
}

/* ---------- Hadith du jour ---------- */
const HADITHS=[
 ['Les actes ne valent que par les intentions, et chacun n’aura que ce qu’il a eu l’intention de faire.','Al-Bukhari 1, Muslim 1907 · 40 Nawawi n°1'],
 ['La religion, c’est le bon conseil (an-nasîha).','Muslim 55 · 40 Nawawi n°7'],
 ['Allah est bon et n’accepte que ce qui est bon.','Muslim 1015 · 40 Nawawi n°10'],
 ['Laisse ce qui te fait douter pour ce qui ne te fait pas douter.','At-Tirmidhi 2518, An-Nasa’i 5711 · 40 Nawawi n°11'],
 ['Fait partie du bon islam de l’homme le fait de délaisser ce qui ne le concerne pas.','At-Tirmidhi 2317 · 40 Nawawi n°12'],
 ['Aucun de vous ne croit vraiment tant qu’il n’aime pas pour son frère ce qu’il aime pour lui-même.','Al-Bukhari 13, Muslim 45 · 40 Nawawi n°13'],
 ['Que celui qui croit en Allah et au Jour dernier dise du bien ou se taise.','Al-Bukhari 6018, Muslim 47 · 40 Nawawi n°15'],
 ['Un homme demanda au Prophète ﷺ de le conseiller. Il dit : « Ne te mets pas en colère », et le répéta plusieurs fois.','Al-Bukhari 6116 · 40 Nawawi n°16'],
 ['Allah a prescrit l’excellence (al-ihsân) en toute chose.','Muslim 1955 · 40 Nawawi n°17'],
 ['Crains Allah où que tu sois, fais suivre la mauvaise action par une bonne qui l’effacera, et comporte-toi avec les gens d’une belle manière.','At-Tirmidhi 1987 · 40 Nawawi n°18'],
 ['Dis : « Je crois en Allah », puis sois droit.','Muslim 38 · 40 Nawawi n°21'],
 ['La purification est la moitié de la foi.','Muslim 223 · 40 Nawawi n°23'],
 ['Chaque bonne parole est une aumône.','Al-Bukhari 2989, Muslim 1009 · 40 Nawawi n°26'],
 ['La piété, c’est le bon comportement.','Muslim 2553 · 40 Nawawi n°27'],
 ['Pas de préjudice, ni de préjudice en retour.','Ibn Mâjah 2341 · 40 Nawawi n°32'],
 ['Ne vous enviez pas, ne vous haïssez pas, ne vous tournez pas le dos, et soyez, ô serviteurs d’Allah, des frères.','Muslim 2564 · 40 Nawawi n°35'],
 ['Quiconque soulage un croyant d’une détresse de ce monde, Allah le soulagera d’une détresse du Jour de la Résurrection.','Muslim 2699 · 40 Nawawi n°36'],
 ['Sois dans ce monde comme un étranger ou un voyageur de passage.','Al-Bukhari 6416 · 40 Nawawi n°40'],
 ['Le musulman est celui dont les musulmans sont à l’abri de sa langue et de sa main.','Al-Bukhari 10, Muslim 40 · Riyad as-Salihin'],
 ['Ton sourire à ton frère est une aumône.','At-Tirmidhi 1956 · Riyad as-Salihin'],
 ['Deux paroles légères sur la langue, lourdes dans la balance et aimées du Tout Miséricordieux : Subhâna llâhi wa bihamdih, Subhâna llâhi l-‘adhîm.','Al-Bukhari 6406, Muslim 2694 · Riyad as-Salihin'],
 ['Le meilleur d’entre vous est celui qui apprend le Coran et l’enseigne.','Al-Bukhari 5027 · Riyad as-Salihin'],
 ['Le fort n’est pas celui qui terrasse les gens, mais celui qui se maîtrise au moment de la colère.','Al-Bukhari 6114, Muslim 2609 · Riyad as-Salihin'],
 ['Les œuvres les plus aimées d’Allah sont les plus régulières, même si elles sont peu nombreuses.','Al-Bukhari 6464, Muslim 783 · Riyad as-Salihin'],
 ['Facilitez et ne rendez pas les choses difficiles, annoncez la bonne nouvelle et ne faites pas fuir.','Al-Bukhari 69, Muslim 1734 · Riyad as-Salihin'],
 ['Celui qui emprunte un chemin pour y rechercher une science, Allah lui facilite par là un chemin vers le Paradis.','Muslim 2699 · Riyad as-Salihin'],
 ['La miséricorde n’est retirée que du cœur du malheureux.','Abou Dawoud 4942, At-Tirmidhi 1923 · Riyad as-Salihin'],
 ['Le plus parfait des croyants en foi est celui qui a le meilleur comportement.','Abou Dawoud 4682, At-Tirmidhi 1162 · Riyad as-Salihin'],
 ['Allah ne regarde ni vos corps ni vos apparences, mais Il regarde vos cœurs et vos actes.','Muslim 2564 · Riyad as-Salihin n°7'],
 ['La pudeur n’apporte que du bien.','Al-Bukhari 6117, Muslim 37 · Riyad as-Salihin']
];
function hadithOfDay(){const d=new Date(),k=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);return HADITHS[(k*7)%HADITHS.length]}

/* ---------- Ramadan ---------- */
const IFTAR={ar:'ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',tl:'Dhahaba dh-dhama’ou, wabtallati l-‘ouroûqou, wa thabata l-ajrou in châ’a llâh',fr:'La soif est partie, les veines sont humectées et la récompense est acquise, si Allah le veut.',src:'Abou Dawoud 2357'};
function renderRamadan(){
 const box=$('ramBox');if(!hFmt){box.innerHTML='<div class="card empty">Calendrier hégirien indisponible sur ce navigateur.</div>';return}
 const th=hOf(noon(new Date()));const y=th.m<=9?th.y:th.y+1;const inRam=th.m===9;
 const start=monthStart(y,9);const days=[];let d=start;while(days.length<30){const h=hOf(d);if(h.m!==9)break;days.push(new Date(d));d=addD(d,1)}
 const key='ram-'+y,st=store.get(key,{});const loc=store.get('loc',null);
 const fasted=Object.values(st).filter(v=>v==='f').length,missed=Object.values(st).filter(v=>v==='m').length;
 const t=loc?times():null;const nowD=new Date();
 const tdTimes=d0=>{const x=loc?times(d0):null;return x?[hm(x.fajr),hm(x.maghrib)]:['--','--']};
 let head;
 if(inRam&&t){const ift=t.maghrib>nowD;head=`<div class="big">${ift?'Iftar à '+hm(t.maghrib):'Suhur demain avant '+hm(times(addD(new Date(),1)).fajr)}</div><p class="muted" style="margin:6px 0 0">${ift?`dans ${until(t.maghrib)} · Suhur avant ${hm(t.fajr)} (Fajr)`:'Que ton jeûne soit accepté.'}</p>`}
 else if(inRam)head='<div class="big">Ramadan Moubarak</div><p class="muted">Choisissez votre ville dans l’onglet Prière pour voir les heures du suhur et de l’iftar.</p>';
 else{const n=Math.round((start-noon(new Date()))/864e5);head=`<div class="big">Ramadan ${y} dans ${n} jours</div><p class="muted" style="margin:6px 0 0">Début prévu le ${start.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (selon l’observation de la lune).</p>`}
 box.innerHTML=`<div class="card hero">${head}</div>
 <div class="card"><h3>Doua de la rupture du jeûne</h3><div class="ar-txt">${IFTAR.ar}</div><p class="tlx" style="font-style:italic;color:var(--teal)">${IFTAR.tl}</p><p>${IFTAR.fr}</p><p class="src">Source : ${IFTAR.src}</p></div>
 <div class="card"><h3>Mes jours de jeûne · Ramadan ${y}</h3><p class="muted" style="margin-top:0">Touchez un jour : une fois = jeûné ✓, deux fois = manqué (à rattraper), trois fois = effacer.</p>
  <p><b>${fasted}</b> jour(s) jeûné(s) · <b>${missed}</b> à rattraper</p>
  <div class="sgrid">${days.map((x,i)=>`<button class="ram ${st[i]==='f'?'done':st[i]==='m'?'miss':''}" data-rd="${i}" title="${x.toLocaleDateString('fr-FR')}">${i+1}${st[i]==='f'?' ✓':st[i]==='m'?' ✗':''}</button>`).join('')}</div></div>
 <div class="card"><h3>Horaires du Ramadan ${y}</h3>${loc?`<p class="muted" style="margin-top:0">${esc(loc.name)} · Suhur = fin à l’heure du Fajr · Iftar = Maghrib</p>`:'<p class="muted">Choisissez votre ville dans l’onglet Prière.</p>'}
  <table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left">Jour</th><th style="text-align:left">Date</th><th style="text-align:right">Suhur</th><th style="text-align:right">Iftar</th></tr></thead><tbody>
  ${days.map((x,i)=>{const [f,m]=tdTimes(x);return `<tr style="border-top:1px solid var(--line)${x.toDateString()===nowD.toDateString()?';background:var(--hi)':''}"><td style="padding:6px 0">${i+1}</td><td>${x.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})}</td><td style="text-align:right">${f}</td><td style="text-align:right">${m}</td></tr>`}).join('')}</tbody></table></div>`;
 box.querySelector('.sgrid').onclick=e=>{const b=e.target.closest('[data-rd]');if(!b)return;const i=b.dataset.rd;st[i]=!st[i]?'f':st[i]==='f'?'m':undefined;if(!st[i])delete st[i];store.set(key,st);renderRamadan()};
}

/* ---------- Zakat ---------- */
const ZT={
 fr:{h1:'1. Le seuil (nisab)',p1:'La zakat est due si vos biens atteignent le nisab, la valeur de <b>85 g d’or</b> (ou 595 g d’argent), et que vous les possédez depuis une année lunaire complète (hawl).',
  gold:['Prix d’1 gramme d’or','Regardez le cours du jour'],silver:['Prix d’1 gramme d’argent','Facultatif'],base:'Calculer le nisab avec',bg:'L’or (85 g)',bs:'L’argent (595 g)',
  h2:'2. Vos biens',cash:['Argent liquide'],bank:['Comptes et épargne'],goldv:['Or et argent possédés (valeur)'],invest:['Actions, placements'],goods:['Marchandises à vendre'],loans:['Argent qu’on vous doit','Si vous êtes sûr d’être remboursé'],
  h3:'3. À déduire',debts:['Dettes à payer maintenant'],
  note:'Calcul simplifié à 2,5 %. Pour les cas particuliers (bijoux portés, retraite, entreprise, agriculture, bétail), demandez conseil à un imam ou à une personne de science.',
  need:'Indiquez le prix du gramme d’or (ou d’argent) pour connaître le nisab.',total:'Total de vos biens',nisab:'Nisab',zakat:'Zakat',due:'2,5 % de vos biens, à donner si vous les possédez depuis une année lunaire (hawl).',no:'Pas de zakat due',below:'Vos biens sont en dessous du nisab.',loc:'fr-FR'},
 ar:{h1:'1. النِّصاب',p1:'تجب الزكاة إذا بلغت أموالك النصاب، وهو قيمة <b>85 غرامًا من الذهب</b> (أو 595 غرامًا من الفضة)، وحال عليها الحَوْل (سنة قمرية كاملة).',
  gold:['سعر غرام الذهب','انظر سعر اليوم'],silver:['سعر غرام الفضة','اختياري'],base:'احسب النصاب على أساس',bg:'الذهب (85 غ)',bs:'الفضة (595 غ)',
  h2:'2. أموالك',cash:['النقود'],bank:['الحسابات البنكية والمدخرات'],goldv:['قيمة ما تملكه من ذهب وفضة'],invest:['الأسهم والاستثمارات'],goods:['عروض التجارة (بضائع للبيع)'],loans:['ديونك عند الناس','إذا كنت متأكدًا من استردادها'],
  h3:'3. ما يُخصم',debts:['الديون الحالّة عليك'],
  note:'حساب مبسّط بنسبة 2.5٪. في الحالات الخاصة (الحُلي المستعملة، التقاعد، الشركات، الزروع، الأنعام) استشر إمامًا أو أهل العلم.',
  need:'أدخل سعر غرام الذهب (أو الفضة) لمعرفة النصاب.',total:'مجموع أموالك',nisab:'النصاب',zakat:'الزكاة',due:'2.5٪ من أموالك، تُخرج إذا حال عليها الحول.',no:'لا زكاة عليك',below:'أموالك أقل من النصاب.',loc:'ar-u-nu-latn'},
 en:{h1:'1. The threshold (nisab)',p1:'Zakat is due if your wealth reaches the nisab, the value of <b>85 g of gold</b> (or 595 g of silver), and you have owned it for a full lunar year (hawl).',
  gold:['Price of 1 gram of gold','Check today’s rate'],silver:['Price of 1 gram of silver','Optional'],base:'Calculate the nisab with',bg:'Gold (85 g)',bs:'Silver (595 g)',
  h2:'2. Your wealth',cash:['Cash'],bank:['Bank accounts and savings'],goldv:['Gold and silver owned (value)'],invest:['Shares, investments'],goods:['Goods for sale'],loans:['Money owed to you','If you are sure to be repaid'],
  h3:'3. To deduct',debts:['Debts due now'],
  note:'Simplified calculation at 2.5%. For special cases (jewellery worn, pensions, business, agriculture, livestock), ask an imam or a person of knowledge.',
  need:'Enter the price of a gram of gold (or silver) to know the nisab.',total:'Total of your wealth',nisab:'Nisab',zakat:'Zakat',due:'2.5% of your wealth, to be given once you have owned it for a lunar year (hawl).',no:'No zakat due',below:'Your wealth is below the nisab.',loc:'en-GB'}
};
function zLang(){const z=store.get('zlang',null);if(ZT[z])return z;const g=store.get('glang','fr');return ZT[g]?g:'fr'}
function renderZakat(){
 const v=store.get('zakat',{});const lg=zLang(),T=ZT[lg];
 const f=(id,h)=>{const [l,hint]=T[id];return `<label class="zf"><span>${l}${hint?`<small class="muted">${hint}</small>`:''}</span><input class="field" type="number" inputmode="decimal" min="0" step="any" id="z_${id}" value="${v[id]??''}" placeholder="0" dir="ltr"></label>`};
 const box=$('zakBox');box.dir=lg==='ar'?'rtl':'ltr';box.lang=lg;box.classList.toggle('zar',lg==='ar');
 box.innerHTML=`<div class="seg" id="zLangSeg" style="margin-bottom:12px" dir="ltr">${[['fr','Français'],['ar','العربية'],['en','English']].map(([k,n])=>`<button type="button" data-zl="${k}" aria-pressed="${k===lg}">${n}</button>`).join('')}</div>
 <div class="card"><h3>${T.h1}</h3><p class="muted" style="margin-top:0">${T.p1}</p>
  <div class="grid2">${f('gold')}${f('silver')}</div>
  <label class="zf"><span>${T.base}</span><select class="field" id="z_base"><option value="gold"${v.base!=='silver'?' selected':''}>${T.bg}</option><option value="silver"${v.base==='silver'?' selected':''}>${T.bs}</option></select></label></div>
 <div class="card"><h3>${T.h2}</h3><div class="grid2">${f('cash')}${f('bank')}${f('goldv')}${f('invest')}${f('goods')}${f('loans')}</div></div>
 <div class="card"><h3>${T.h3}</h3>${f('debts')}</div>
 <div class="card hero" id="zRes"></div>
 <p class="src">${T.note}</p>`;
 $('zLangSeg').onclick=e=>{const b=e.target.closest('[data-zl]');if(!b)return;store.set('zlang',b.dataset.zl);renderZakat()};
 const calc=()=>{const n=id=>Math.max(0,parseFloat(($('z_'+id)||{}).value)||0);const o={};['gold','silver','cash','bank','goldv','invest','goods','loans','debts'].forEach(k=>o[k]=n(k));o.base=$('z_base').value;store.set('zakat',o);
  const nisab=o.base==='silver'?o.silver*595:o.gold*85;const total=o.cash+o.bank+o.goldv+o.invest+o.goods+o.loans-o.debts;const fmt=x=>x.toLocaleString(T.loc,{maximumFractionDigits:2});const C=lg==='fr'?' : ':': ';
  $('zRes').innerHTML=!nisab?`<b>${T.need}</b>`:`<p style="margin:0">${T.total}${C}<b>${fmt(total)}</b> · ${T.nisab}${C}<b>${fmt(nisab)}</b></p>`+(total>=nisab&&total>0?`<div class="big" style="margin-top:8px">${T.zakat}${C}${fmt(total*.025)}</div><p class="muted" style="margin:4px 0 0">${T.due}</p>`:`<div class="big" style="margin-top:8px">${T.no}</div><p class="muted" style="margin:4px 0 0">${T.below}</p>`)};
 box.oninput=calc;box.onchange=calc;calc();
}

/* ---------- Mosquées proches ---------- */
let mosqMap=null;
const distKm=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
async function findMosques(){
 const loc=store.get('loc',null),box=$('mosqList');
 if(!loc){box.innerHTML='<p class="muted">Choisissez d’abord votre ville ou votre position ci-dessus.</p>';return}
 box.innerHTML='<p class="muted">Recherche des mosquées autour de vous…</p>';
 const R=+$('mosqR').value||3000;
 const q=`[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${R},${loc.lat},${loc.lon});way["amenity"="place_of_worship"]["religion"="muslim"](around:${R},${loc.lat},${loc.lon}););out center 60;`;
 let list;
 try{const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}});const j=await r.json();
  list=(j.elements||[]).map(e=>{const la=e.lat??(e.center&&e.center.lat),lo=e.lon??(e.center&&e.center.lon);return{name:(e.tags&&(e.tags['name:fr']||e.tags.name))||'Mosquée',addr:e.tags?[e.tags['addr:housenumber'],e.tags['addr:street'],e.tags['addr:city']].filter(Boolean).join(' '):'',la,lo,d:distKm(loc.lat,loc.lon,la,lo)}}).filter(x=>x.la!=null).sort((a,b)=>a.d-b.d);
 }catch(e){box.innerHTML='<p class="muted">Recherche impossible (connexion). Réessayez plus tard.</p>';return}
 if(!list.length){box.innerHTML='<p class="muted">Aucune mosquée trouvée dans ce rayon. Essayez un rayon plus grand.</p>';return}
 box.innerHTML=list.slice(0,30).map(m=>`<div class="evt" style="--c:var(--gold)"><div><b>${esc(m.name)}</b><div class="muted">${m.d<1?Math.round(m.d*1000)+' m':m.d.toFixed(1).replace('.',',')+' km'}${m.addr?' · '+esc(m.addr):''}</div></div><a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${m.la},${m.lo}" target="_blank" rel="noopener">Itinéraire</a></div>`).join('')+'<p class="src">Données © contributeurs OpenStreetMap. Certaines salles de prière peuvent manquer.</p>';
 try{await loadLeaflet();const el=$('mosqMap');el.style.display='block';if(mosqMap){mosqMap.remove();mosqMap=null}
  mosqMap=window.L.map(el).setView([loc.lat,loc.lon],14);window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(mosqMap);
  window.L.circleMarker([loc.lat,loc.lon],{radius:8,color:'#0a1a30',fillColor:'#1f4e89',fillOpacity:1}).addTo(mosqMap).bindPopup('Vous êtes ici');
  const pts=[[loc.lat,loc.lon]];list.slice(0,30).forEach(m=>{pts.push([m.la,m.lo]);window.L.circleMarker([m.la,m.lo],{radius:8,color:'#3b2a05',fillColor:'#c9952b',fillOpacity:1}).addTo(mosqMap).bindPopup(esc(m.name))});
  mosqMap.fitBounds(window.L.latLngBounds(pts),{padding:[24,24]});setTimeout(()=>mosqMap.invalidateSize(),200);
 }catch(e){}
}

/* ---------- Partager un verset en image ---------- */
const SITE='aidfarida00-star.github.io/islam-guid';
async function drawSignature(x,W,H){
 try{await document.fonts.load("900 52px 'Cinzel Decorative'")}catch(e){}
 const bx=90,by=H-250,bw=W-180,bh=170;
 x.save();x.fillStyle='rgba(0,0,0,.28)';x.strokeStyle='#e8be5a';x.lineWidth=2.5;
 x.beginPath();if(x.roundRect)x.roundRect(bx,by,bw,bh,28);else x.rect(bx,by,bw,bh);x.fill();x.stroke();
 let logo=null;try{logo=new Image();logo.src='icon-192.png';await logo.decode()}catch(e){logo=null}
 const lx=bx+30,ly=by+(bh-110)/2;
 if(logo){x.save();x.beginPath();if(x.roundRect)x.roundRect(lx,ly,110,110,24);else x.rect(lx,ly,110,110);x.clip();x.drawImage(logo,lx,ly,110,110);x.restore()}
 const tx=lx+(logo?135:0);x.textAlign='left';x.direction='ltr';
 const gr=x.createLinearGradient(0,by+20,0,by+80);gr.addColorStop(0,'#fff3c4');gr.addColorStop(.5,'#f6d47a');gr.addColorStop(1,'#c9952b');
 x.fillStyle=gr;x.font="900 50px 'Cinzel Decorative', Amiri, serif";x.fillText('L’Aube de l’Islam',tx,by+72);
 x.fillStyle='rgba(255,255,255,.92)';x.font='500 27px Inter, sans-serif';x.fillText('Coran · Prière · Qibla · Application gratuite',tx,by+112);
 x.fillStyle='#e8be5a';x.font='600 26px Inter, sans-serif';x.fillText(SITE,tx,by+147);
 const sig=(store.get('sig','')||'').trim();
 if(sig){x.textAlign='center';x.fillStyle='rgba(255,255,255,.75)';x.font='italic 26px Inter, sans-serif';x.fillText(sig.slice(0,60),W/2,H-50)}
 x.restore();
}
async function shareVerse(s,a){
 let d;try{d=await getFile(S.tr==='none'?'fr':S.tr)}catch(e){return}
 const c=d[s-1],v=c.verses[a-1];if(!v)return;
 try{await document.fonts.load('48px Amiri',v.text);await document.fonts.load('600 30px Inter',(v.translation||'')+c.transliteration)}catch(e){}
 const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const cs=getComputedStyle(document.documentElement);const deep=(cs.getPropertyValue('--deep')||'#0a1a30').trim()||'#0a1a30',mid=(cs.getPropertyValue('--teal')||'#1f4e89').trim()||'#1f4e89';
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,deep);g.addColorStop(1,mid);x.fillStyle=g;x.fillRect(0,0,W,H);
 x.strokeStyle='#e8be5a';x.lineWidth=4;x.strokeRect(40,40,W-80,H-80);x.lineWidth=1.5;x.strokeRect(56,56,W-112,H-112);
 const wrap=(txt,maxW,font)=>{x.font=font;const ws=txt.split(' '),lines=[];let l='';ws.forEach(w=>{const t=l?l+' '+w:w;if(x.measureText(t).width>maxW&&l){lines.push(l);l=w}else l=t});if(l)lines.push(l);return lines};
 let size=64,arL;do{arL=wrap(v.text,W-200,`${size}px Amiri, serif`);size-=4}while(arL.length*size*1.9>560&&size>30);size+=4;
 const trSize=v.translation&&v.translation.length>260?28:34;const trL=v.translation?wrap(v.translation,W-220,`${trSize}px Inter, sans-serif`):[];
 const total=arL.length*size*1.9+40+trL.length*trSize*1.45;let y=Math.max(110,(H-280-total)/2)+size;
 x.fillStyle='#ffffff';x.textAlign='center';x.direction='rtl';x.font=`${size}px Amiri, serif`;arL.forEach(l=>{x.fillText(l,W/2,y);y+=size*1.9});
 x.direction='ltr';x.fillStyle='rgba(255,255,255,.85)';x.font=`${trSize}px Inter, sans-serif`;y+=10;trL.forEach(l=>{x.fillText(l,W/2,y);y+=trSize*1.45});
 x.fillStyle='#e8be5a';x.font='600 30px Inter, sans-serif';x.fillText(`${c.transliteration} · ${s}:${a}`,W/2,H-300);
 await drawSignature(x,W,H);
 cv.toBlob(async b=>{
  const file=new File([b],`verset-${s}-${a}.png`,{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Verset du Coran',text:`${c.transliteration} ${s}:${a} · L’Aube de l’Islam, application gratuite : https://${SITE}`});return}}catch(e){if(e&&e.name==='AbortError')return}
  const url=URL.createObjectURL(b);
  showToast(`<b>Image du verset</b><br><img src="${url}" alt="" style="width:100%;border-radius:10px;margin:8px 0"><a class="btn gold" href="${url}" download="verset-${s}-${a}.png">Télécharger l’image</a>`);
 },'image/png');
}

/* ---------- Tasbih (chapelet électronique) ---------- */
const TASB=[['subhan','سُبْحَانَ اللَّهِ','Soubhâna llâh','Gloire à Allah'],['hamd','الْحَمْدُ لِلَّهِ','Al-hamdou lillâh','Louange à Allah'],['akbar','اللَّهُ أَكْبَرُ','Allâhou akbar','Allah est le plus grand'],['tahlil','لَا إِلَهَ إِلَّا اللَّهُ','Lâ ilâha illa llâh','Il n’y a de divinité qu’Allah'],['istighfar','أَسْتَغْفِرُ اللَّهَ','Astaghfirou llâh','Je demande pardon à Allah'],['salat','اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ','Allâhoumma salli ‘alâ Mouhammad','Ô Allah, prie sur Muhammad'],['hawqala','لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ','Lâ hawla wa lâ qouwwata illâ billâh','Il n’y a de force ni de puissance qu’en Allah']];
function tasbState(){return store.get('tasb',{k:'subhan',goal:33,c:{},tot:{}})}
function renderTasbih(){
 const st=tasbState();const d=TASB.find(x=>x[0]===st.k)||TASB[0];const c=st.c[d[0]]||0,tot=st.tot[d[0]]||0;
 $('tbSel').innerHTML=TASB.map(x=>`<button type="button" data-k="${x[0]}" aria-pressed="${x[0]===d[0]}">${esc(x[2])}</button>`).join('');
 $('tbGoal').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.g===st.goal));
 $('tbAr').textContent=d[1];$('tbTl').textContent=d[2];$('tbFr').textContent=d[3];
 $('tbCount').textContent=c;$('tbOf').textContent=st.goal?`sur ${st.goal}`:'sans limite';
 $('tbTot').textContent=`Total pour ce dhikr : ${tot}`;
 const pct=st.goal?Math.min(1,c/st.goal):0;$('tbBtn').style.setProperty('--p',(pct*360)+'deg');
 $('tbBtn').classList.toggle('done',!!st.goal&&c>=st.goal);
}
function vib(p){try{if(store.get('tbVib',true)&&navigator.vibrate)navigator.vibrate(p)}catch(e){}}
$('tbBtn').onclick=()=>{const st=tasbState();const k=st.k;st.c[k]=(st.c[k]||0)+1;st.tot[k]=(st.tot[k]||0)+1;
 if(st.goal&&st.c[k]===st.goal)vib([80,60,80,60,200]);else if(st.goal&&st.c[k]>st.goal&&st.c[k]%st.goal===0)vib([80,60,200]);else vib(18);
 store.set('tasb',st);renderTasbih()};
$('tbSel').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const st=tasbState();st.k=b.dataset.k;store.set('tasb',st);renderTasbih()};
$('tbGoal').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;const st=tasbState();st.goal=+b.dataset.g;store.set('tasb',st);renderTasbih()};
$('tbReset').onclick=()=>{const st=tasbState();st.c[st.k]=0;store.set('tasb',st);vib(40);renderTasbih()};
$('tbVib').checked=store.get('tbVib',true);$('tbVib').onchange=e=>{store.set('tbVib',e.target.checked)};

/* ---------- Écoute hors ligne : télécharger une sourate ---------- */
const AUD_CACHE='coran-audio';
const dlKey=n=>S.reciter+':'+n;
function dlLabel(n){const d=store.get('dl',{})[dlKey(n)];return d?`⬇ Hors ligne ✓${d.mb?' ('+d.mb+' Mo)':''}`:'⬇ Télécharger (hors ligne)'}
let dlBusy=false;
async function dlSurah(n){
 const btn=$('dlBtn');if(!btn||dlBusy)return;
 const all=store.get('dl',{});const key=dlKey(n);
 if(!('caches' in window)){showToast('Ce téléphone ne permet pas le téléchargement.');return}
 if(all[key]){
  if(!confirmInline(btn,'Supprimer le téléchargement ?'))return;
  try{const c=await caches.open(AUD_CACHE);for(const u of all[key].urls||[])await c.delete(u)}catch(e){}
  delete all[key];store.set('dl',all);btn.textContent=dlLabel(n);return;
 }
 if(!navigator.onLine){showToast('Connectez-vous à Internet pour télécharger.');return}
 dlBusy=true;
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
 {const w=await loadWords(n);if(w&&S.cur&&S.cur.number===n){S.wb=w;applyWords()}}
 const urls=S.ayahs.map((a,i)=>audioUrl(i,false));const c=await caches.open(AUD_CACHE);let bytes=0,ok=0,known=true;
 for(let i=0;i<urls.length;i++){
  btn.textContent=`Téléchargement… ${i+1}/${urls.length}`;
  try{
   let r;try{r=await fetch(urls[i],{mode:'cors'})}catch(e){r=null}
   if(!r||!(r.ok)){r=await fetch(urls[i],{mode:'no-cors'});known=false}
   if(r.ok){const b=await r.clone().blob();bytes+=b.size;await c.put(urls[i],r);ok++}
   else if(r.type==='opaque'){await c.put(urls[i],r);ok++}
  }catch(e){}
 }
 dlBusy=false;
 if(ok<urls.length){showToast(`Téléchargement incomplet (${ok}/${urls.length}). Réessayez avec une bonne connexion.`);btn.textContent=dlLabel(n);if(!ok)return}
 all[key]={urls,mb:known&&bytes?Math.round(bytes/1048576*10)/10:0};store.set('dl',all);btn.textContent=dlLabel(n);
 if(ok===urls.length)showToast(`<b>Sourate téléchargée.</b> Vous pouvez l’écouter sans Internet avec ce récitateur.${all[key].mb?' Taille : '+String(all[key].mb).replace('.',',')+' Mo.':''}`);
}
/* ---------- Tafsir audio en tamazight (qurantranslations.net, EDC : libre de diffusion) ---------- */
function tafsirTz(n){
 const b=$('tzBtn');if(!b)return;
 let box=$('tzBox');
 if(box&&box.dataset.n==n){ // 2e appui : pause / reprise
  if(tzAudio.paused){audio.pause();tzAudio.play().catch(()=>{})}else tzAudio.pause();return}
 if(box)box.remove();
 const p=String(n).padStart(3,'0'),page=`https://www.qurantranslations.net/tamazight/?file=${n-1}#player`;
 box=document.createElement('div');box.id='tzBox';box.dataset.n=n;box.style.cssText='margin:10px auto 0;max-width:520px;text-align:center';
 box.innerHTML=`<audio controls preload="auto" style="width:100%" src="https://www.qurantranslations.net/sound/Tamazight/Holy_Quran_in_the_Tamazight_Language/${p}.mp3"></audio><p class="src" style="margin:4px 0 0">Tafsir en tamazight, Si El Hadj Mohand Tayeb · <a href="${page}" target="_blank" rel="noopener" style="color:inherit">qurantranslations.net</a></p>`;
 b.parentNode.after(box);
 tzAudio=box.querySelector('audio');
 tzAudio.onplay=()=>{audio.pause();$('tzLbl').textContent='⏸ Tafsir en tamazight';b.classList.add('on')};
 tzAudio.onpause=tzAudio.onended=()=>{$('tzLbl').textContent='🎧 Tafsir en tamazight';b.classList.remove('on')};
 tzAudio.onerror=()=>{box.querySelector('p').innerHTML=`Lecture impossible ici. <a href="${page}" target="_blank" rel="noopener" style="color:inherit">Écouter sur qurantranslations.net</a>`};
 audio.pause();tzAudio.play().catch(()=>{});
}
audio.addEventListener('play',()=>{if(tzAudio&&!tzAudio.paused)tzAudio.pause()});
function confirmInline(btn,txt){if(btn.dataset.ask==='1'){btn.dataset.ask='';return true}btn.dataset.ask='1';btn.textContent=txt+' (touchez encore)';setTimeout(()=>{if(btn.dataset.ask==='1'){btn.dataset.ask='';btn.textContent=dlLabel(S.cur?S.cur.number:0)}},3500);return false}
const DON_URL='https://paypal.me/faridaaid';/* lien de don (PayPal.me, Ko-fi ou Tipeee) */
if(DON_URL){$('donBtn').href=DON_URL;$('donBox').hidden=false}
$('sigIn').value=store.get('sig','');$('sigIn').onchange=e=>store.set('sig',e.target.value.trim());

/* ---------- Palettes ---------- */
const PALS=[['nuit','Bleu nuit','#16365f'],['bordeaux','Bordeaux','#7a1c33'],['violet','Violet','#4b2c91'],['sable','Sable','#8f6a3e'],['noir','Noir et or','#1f2024'],['emeraude','Émeraude','#0b7a5f']];
function setPal(p){document.documentElement.dataset.pal=p;store.set('pal',p);const m=document.querySelector('meta[name=theme-color]');const c=PALS.find(x=>x[0]===p);if(m&&c)m.content=c[2];renderPals()}
function renderPals(){const cur=document.documentElement.dataset.pal||'nuit';$('pals').innerHTML=PALS.map(p=>`<button type="button" data-p="${p[0]}" aria-pressed="${p[0]===cur}"><i style="background:linear-gradient(135deg,${p[2]},${p[2]}cc);box-shadow:inset 0 -6px 0 #c9952b"></i>${p[1]}</button>`).join('')}
$('pals').onclick=e=>{const b=e.target.closest('[data-p]');if(b)setPal(b.dataset.p)};
setPal(store.get('pal','nuit'));

$('muezSel').innerHTML=MUEZZINS.map(m=>`<option value="${m[0]}">${esc(m[1])}</option>`).join('');$('muezSel').value=store.get('muezzin','makkah');
$('muezSel').onchange=e=>{store.set('muezzin',e.target.value);stopAdhan()};
$('adhanTest').onclick=()=>{if(adhanAudio){stopAdhan();return}playAdhan('dhuhr')};
$('mosqBtn').onclick=findMosques;
/* ---------- Démarrage ---------- */
show(location.hash.slice(1)||'accueil');
loadList();
scheduleReminders();
try{eventReminder()}catch(e){}
setInterval(()=>{if(curView==='priere')renderPrayer()},60000);
setInterval(()=>{if(curView==='priere')diag()},1000);
/* service worker + mise à jour automatique : vérifie à chaque retour dans l'appli et recharge une fois la nouvelle version prête */
if('serviceWorker' in navigator&&location.protocol==='https:'){try{
 const hadCtrl=!!navigator.serviceWorker.controller;let reloaded=false,pending=false;
 const doReload=()=>{if(reloaded)return;if(!audio.paused){pending=true;return}reloaded=true;location.reload()};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtrl)doReload()});
 audio.addEventListener('pause',()=>{if(pending)doReload()});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
  const chk=()=>{try{reg.update().catch(()=>{})}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chk()});
  setInterval(chk,30*60*1000);
 }).catch(()=>{});
}catch(e){}}
}
