
/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-unused-expressions */
/* Moteur de l'interface « Renouvellement ASMAR 2027 » (ARECIE · Mutuelle Mu2S).
   Rendu par gabarits HTML échappés ; données dans Supabase (RLS + RPC rnv_action). */
import { STEPS, CANAL, CATS, CATL, GROWS, sousOf, piecesFor, primeFrom, empreinteSource, DEF_PARAMS } from '@/lib/renouvellement/shared';
export function mount(sb){
if(window.__rnvMounted)return;window.__rnvMounted=true;
new MutationObserver(()=>{for(const c of document.querySelectorAll('.rnv .stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document.body,{childList:true,subtree:true});
const APP_URL=location.origin+'/renouvellement';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const LOGO_ARECIE='/images/logo-arecie.png';
const LOGO_MU2S='/images/logo-mu2s.jpg';
const DEF=DEF_PARAMS;
const S={uid:null,role:null,me:'',canEdit:false,pub:{},cpl:null,next:'',mode:'chargement',dossiers:new Map(),bordereaux:new Map(),params:JSON.parse(JSON.stringify(DEF)),names:{},view:'deposer',arg:'',arg2:'',vw:null,ko:null,checks:{},filt:'todo',q:'',arch:{q:'',from:'',to:'',st:'all',n:100},selV:new Set(),selT:new Set(),suivi:null,modal:null,pending:false};
const MOTIFS=['Numéro WTW absent du reçu','Montant de cotisation non conforme à la grille','Pièce floue / illisible','Pièce non fournie','Certificat de vie expiré ou au mauvais nom','Carte CMU manquante','Récépissé CMU manquant','Photo manquante pour un ayant droit','Photo non conforme (fond, cadrage, netteté)','Pièce au nom d’une autre personne','Autre (préciser)'];
const QS={recu:['Le numéro de carte WTW est lisible et inscrit sur le reçu','Le montant correspond à la grille familiale déclarée'],certif:['Le certificat de vie CNPS (ou récépissé) est valide et au nom de l’adhérent'],photo:['Les 2 photos sont conformes et associées au bon bénéficiaire'],cmu:['Le justificatif CMU est présent et lisible pour ce profil']};
const NAV=[{r:'assure',l:'Assuré',v:[['deposer','Déposer mon dossier'],['suivi','Suivre mon dossier']]},{r:'guichet',l:'Guichet',v:[['guichet','Saisie assistée'],['jour','Dépôts du jour']]},{r:'gestion',l:'Vérification',v:[['verification','File de contrôle']]},{r:'admin',l:'Administration',v:[['pilotage','Tableau de bord'],['transmission','Transmission & cartes'],['archives','Archives & exports'],['parametres','Paramètres']]}];
const ROLEOF={ar:'guichet',controle:'gestion',complement:'assure',verif:'assure',connexion:'assure'};
NAV.forEach(n=>n.v.forEach(([v])=>ROLEOF[v]=n.r));
const prime=(cat,n)=>primeFrom(S.params.grille,cat,n);
const ROLELBL={assure:'Assuré',guichet:'Agent de guichet',gestion:'Gestionnaire',admin:'Administrateur'};
const ROLE_TABS={agent:['assure','guichet'],gestionnaire:['assure','guichet','gestion'],admin:['assure','guichet','gestion','admin']};
const tabsAllowed=()=>S.role?ROLE_TABS[S.role]||['assure']:['assure'];

/* ---------- utilitaires ---------- */
const now=()=>new Date();
const deadline=()=>new Date(S.params.dateLimite||DEF.dateLimite);
const isLate=()=>now()>deadline();
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const fmtLong=d=>`${d.getDate()===1?'1er':d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
const fmtD=iso=>{if(!iso)return '';const d=new Date(iso);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`};
const fmtDT=iso=>{if(!iso)return '';const d=new Date(iso);return `${fmtD(iso)} à ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const dayKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const daysSince=iso=>Math.floor((now()-new Date(iso))/864e5);
const fcfa=n=>Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g,' ')+' FCFA';
const rand=(n,abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789')=>{const a=crypto.getRandomValues(new Uint32Array(n));return [...a].map(x=>abc[x%abc.length]).join('')};
const safe=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,'');
const extOf=f=>{const m=/\.([a-z0-9]{2,4})$/i.exec(f.name||'');if(m)return m[1].toLowerCase();const t=f.type||'';return t.includes('pdf')?'pdf':t.includes('png')?'png':t.includes('webp')?'webp':'jpg'};
const clone=o=>JSON.parse(JSON.stringify(o));
const merge=(a,b)=>{const o=clone(a);for(const[k,v]of Object.entries(b)){o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])?merge(o[k],v):clone(v)}return o};
const wtwTxt=d=>d.adherent.wtw||'En attente (nouvelle adhésion)';
const fullName=d=>`${d.adherent.nom} ${d.adherent.prenoms}`.trim();
const mName=(x,m)=>m.id==='m0'?(`${x.adherent.nom} ${x.adherent.prenoms}`.trim()||'Adhérent principal'):(`${m.nom} ${m.prenoms}`.trim()||m.lien);
const compo=d=>{const c=d.membres.filter(m=>m.lien==='Conjoint').length,e=d.membres.filter(m=>m.lien==='Enfant').length;return ['Adhérent',c?`${c} conjoint${c>1?'s':''}`:'',e?`${e} enfant${e>1?'s':''}`:''].filter(Boolean).join(' + ')};
const nm=uid=>!uid?'Dépôt en ligne':S.names[uid]||(uid==='demo'?'Agent (démo)':'Agent');
const wtwOk=v=>{v=String(v||'').trim();try{return new RegExp(S.params.wtwRegex).test(v)}catch{return v.length>=4}};
const idHash=id=>id.toLowerCase();
const all=()=>[...S.dossiers.values()].sort((a,b)=>a.createdAt<b.createdAt?1:-1);
const byStat=n=>all().filter(d=>d.statut===n);
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',4200)}
function busy(t){const e=$('#busy');e.textContent=t||'';e.style.display=t?'grid':'none'}
function go(h){if(location.hash.slice(1)===h)route();else location.hash=h}



async function empreinte(d){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(empreinteSource(d)));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()}
const codeAuth=e=>e?e.slice(0,5)+'-'+e.slice(5,10):'';
const verifUrl=d=>APP_URL+'#verif-'+idHash(d.id)+'-'+(d.empreinte||'').slice(0,10).toLowerCase();
const complementUrl=d=>APP_URL+'#complement-'+idHash(d.id)+'-'+String(d.token||'').toLowerCase();

/* ---------- bibliothèques à la demande ---------- */
const LIBS={jspdf:()=>import('jspdf').then(m=>({jsPDF:m.jsPDF||(m.default&&m.default.jsPDF)})),qr:()=>import('qrcode-generator').then(m=>m.default||m),zip:()=>import('jszip').then(m=>m.default||m),xlsx:()=>import('xlsx')};
const libP={};
function lib(n){return libP[n]||(libP[n]=LIBS[n]().catch(e=>{delete libP[n];throw e}))}
async function qrCanvas(text,size){const q=(await lib('qr'))(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=3,px=Math.max(3,Math.floor(size/(n+2*m))),c=document.createElement('canvas');c.width=c.height=px*(n+2*m);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.width);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*px,(r+m)*px,px,px);return c}
async function saveFile(name,data){try{const blob=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return true}catch{toast('Téléchargement impossible.');return false}}
async function toPng(url){return new Promise(ok=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,400/Math.max(i.naturalWidth,i.naturalHeight));c.width=Math.max(1,i.naturalWidth*k);c.height=Math.max(1,i.naturalHeight*k);const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);cx.drawImage(i,0,0,c.width,c.height);try{ok({data:c.toDataURL('image/jpeg',.9),w:c.width,h:c.height})}catch{ok(null)}};i.onerror=()=>ok(null);i.src=url})}
async function prep(file){if(!file.type.startsWith('image/')||file.type==='image/gif'||file.size<350e3)return file;
 try{const b=await createImageBitmap(file),k=Math.min(1,1800/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));return o&&o.size<file.size?new File([o],(file.name||'image').replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file}catch{return file}}
/* fichiers du stockage privé : URL signées temporaires (1 h) */
const urlCache=new Map();
function furl(f){if(!f)return '';if(f.url)return f.url;const c=urlCache.get(f.path);return c&&c.exp>Date.now()?c.url:''}
async function ensureUrls(files){const paths=[...new Set(files.filter(f=>f&&f.path&&!furl(f)).map(f=>f.path))];if(!paths.length)return false;const {data,error}=await sb.storage.from('rnv-pieces').createSignedUrls(paths,3600);if(error||!data)return false;data.forEach(x=>{if(x.signedUrl)urlCache.set(x.path,{url:x.signedUrl,exp:Date.now()+55*60e3})});return true}
async function blobOfPath(path){const {data,error}=await sb.storage.from('rnv-pieces').download(path);if(error)throw error;return data}
async function uploadStaff(path,blob,type){const {error}=await sb.storage.from('rnv-pieces').upload(path,blob,{contentType:type,upsert:false});if(error)throw error;return path}
async function sigUrl(s){if(!s)return '';if(typeof s==='string')return s;await ensureUrls([s]);return furl(s)}
async function api(url,body,auth){const h={'Content-Type':'application/json'};if(auth){const {data}=await sb.auth.getSession();if(data.session)h.Authorization='Bearer '+data.session.access_token}
 const r=await fetch(url,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{}
 if(!r.ok){const e=new Error((j.errors||[j.error||'Service indisponible'])[0]);e.list=j.errors;throw e}return j}
async function sendSlots(slots,blobs){const tot=Object.values(slots).reduce((n,x)=>n+x.length,0);let k=0;
 for(const [key,arr] of Object.entries(slots))for(let i=0;i<arr.length;i++){busy(`Envoi des pièces ${++k}/${tot}…`);const b=blobs[key][i];const {error}=await sb.storage.from('rnv-pieces').uploadToSignedUrl(arr[i].path,arr[i].token,b,{contentType:b.type||'image/jpeg'});if(error)throw new Error('Envoi d’un fichier impossible. Vérifiez votre connexion et réessayez.')}}

/* ---------- persistance ---------- */
const queues={};
function enqueue(key,fn){queues[key]=(queues[key]||Promise.resolve()).then(fn).catch(e=>{toast('Enregistrement impossible'+(e&&e.code?` (${e.code})`:'')+'. Réessayez.');})}
function entry(action,st){return {at:now().toISOString(),uid:S.uid||'',nom:S.me||'',role:ROLELBL[ROLEOF[S.view]]||'',action,...(st?{st}:{})}}
function save(id,patch,action){const d=S.dossiers.get(id);if(!d)return;const e=entry(action,patch.statut);const p={...patch,historique:[...(d.historique||[]),e],updatedAt:e.at};if(patch.statut)p.statutAt=e.at;
 S.dossiers.set(id,merge(d,p));render();
 enqueue('d/'+id,async()=>{const {data,error}=await sb.rpc('rnv_action',{p_id:id,p_patch:patch,p_action:action});if(error){toast('Enregistrement refusé : '+(error.message||'erreur'));await reloadOne(id);return}if(data){S.dossiers.set(id,data);onData()}})}

/* ---------- formulaire de dépôt ---------- */
function newForm(agent){return {agent,adherent:{nom:'',prenoms:'',matricule:'',tel:'',email:'',wtw:'',categorie:''},membres:[{id:'m0',lien:'Adhérent',nom:'',prenoms:'',cmu:'',enrolCMU:false,ad:''}],nouvel2026:false,confirmWtw:false,sansWtw:false,pieces:{},seq:1,errors:[]}}
const FORMS={a:newForm(false),g:newForm(true)};
const curForm=()=>S.view==='guichet'?FORMS.g:FORMS.a;
function ensurePieces(F){piecesFor(F).forEach(p=>{if(!F.pieces[p.k])F.pieces[p.k]={canal:F.agent?'physique':'numerique',files:[],sous:(sousOf(p.k)||[''])[0]}})}
const fld=(path,label,val,o={})=>`<div class="fld"><label for="f-${path}">${label}${o.req?' <span class="req" aria-hidden="true">*</span>':''}</label><input id="f-${path}" type="${o.type||'text'}" data-f="${path}" value="${esc(val)}" ${o.ph?`placeholder="${esc(o.ph)}"`:''} ${o.ac?`autocomplete="${o.ac}"`:''} ${o.im?`inputmode="${o.im}"`:''}>${o.hint?`<p class="hint">${o.hint}</p>`:''}</div>`;
function formView(agent){const F=agent?FORMS.g:FORMS.a;ensurePieces(F);const list=piecesFor(F);const a=F.adherent;
 return `<section class="head"><div><h1>${agent?'Saisie assistée au guichet':'Déposer mon dossier de renouvellement'}</h1><p class="lead">${agent?'Enregistrez le dossier apporté sur place ou reçu via WhatsApp. L’accusé de réception est prêt à imprimer dès la validation.':'Quatre étapes. Dès l’envoi, vous recevez un accusé de réception avec votre numéro de dossier.'}</p></div></section>
 ${isLate()?`<div class="note warn"><b>Dépôt hors délai.</b> La date limite du ${fmtLong(deadline())} est passée : ce dossier sera enregistré avec la mention « Hors délai / Dérogation ».</div>`:''}
 <form id="depot" novalidate>
 <fieldset class="card"><legend><span class="n">1</span>Adhérent principal</legend><div class="grid2">
 ${fld('a.nom','Nom',a.nom,{req:1,ac:'family-name',ph:'Flan'})}${fld('a.prenoms','Prénoms',a.prenoms,{req:1,ac:'given-name',ph:'Roger'})}
 ${fld('a.matricule','Matricule ASMAR (facultatif)',a.matricule,{})}${F.sansWtw?`<div class="fld"><span class="lbl">N° de carte de santé WTW</span><p class="note warn" style="margin:0">Pas encore de carte WTW : le numéro sera ajouté par la Mutuelle Mu2S.</p></div>`:fld('a.wtw','N° de carte de santé WTW',a.wtw,{req:1,ph:S.params.wtwExemple||'',hint:'Tel qu’il figure sur la carte WTW'+(S.params.wtwExemple?`, au format ${esc(S.params.wtwExemple)}`:'')+'.'})}
 ${fld('a.tel','Téléphone WhatsApp',a.tel,{req:1,type:'tel',ph:'07 00 00 00 00',ac:'tel',im:'tel'})}${fld('a.email','Email (facultatif)',a.email,{type:'email',ac:'email'})}
 </div>
 <label class="chk"><input type="checkbox" data-f="sansWtw" ${F.sansWtw?'checked':''}><span>${agent?'L’assuré n’a':'Je n’ai'} pas encore de carte de santé WTW (nouvelle adhésion)</span></label>
 <p class="lbl" style="margin:16px 0 0">Catégorie professionnelle au départ à la retraite <span style="color:var(--ko)">*</span></p><div class="seg" role="radiogroup" aria-label="Catégorie professionnelle">${CATS.map(([v,l])=>`<label><input type="radio" name="cat" data-f="a.categorie" value="${v}" ${a.categorie===v?'checked':''}>${l}</label>`).join('')}</div><p class="hint" style="margin:0">Elle détermine le montant de la prime ASMAR (grille Mu2S).</p></fieldset>
 <fieldset class="card"><legend><span class="n">2</span>Situation</legend>
 <label class="chk"><input type="checkbox" data-f="nouvel2026" ${F.nouvel2026?'checked':''}><span><b>${agent?'L’assuré a':'J’ai'} adhéré à l’ASMAR au cours de l’année 2026</b><br><span class="hint">Le numéro de carte CMU de chaque bénéficiaire et un justificatif seront demandés.</span></span></label>
 </fieldset>
 <fieldset class="card"><legend><span class="n">3</span>Composition de la famille</legend>
 <p class="hint" style="margin:0 0 12px">Déclarez chaque bénéficiaire. Cochez « enrôlement CMU récent » pour toute personne qui vient de s’enrôler à la CMU.</p>
 ${F.membres.map(m=>memberCard(F,m)).join('')}
 <div class="row"><button type="button" class="btn ghost" data-act="addm" data-lien="Conjoint">+ Ajouter un conjoint</button><button type="button" class="btn ghost" data-act="addm" data-lien="Enfant">+ Ajouter un enfant</button></div>
 ${primeNote(a.categorie,F.membres.length,agent)}
 </fieldset>
 <fieldset class="card"><legend><span class="n">4</span>Pièces à fournir <span class="badge">${list.length}</span></legend>
 ${agent?`<div class="row" style="margin:0 0 14px"><span class="hint" style="margin:0">Pour toutes les pièces :</span><button type="button" class="btn ghost sm" data-act="allcanal" data-c="physique">Remises au guichet</button><button type="button" class="btn ghost sm" data-act="allcanal" data-c="whatsapp">Reçues via WhatsApp</button><button type="button" class="btn ghost sm" data-act="allcanal" data-c="numerique">À numériser ici</button></div>`:''}
 ${list.map(p=>pieceCard(F,p)).join('')}
 </fieldset>
 <div class="card submit">${F.errors.length?`<div class="note ko"><b>Avant d’envoyer, corrigez :</b><ul>${F.errors.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:''}
 <button class="btn big" type="submit">Valider le dépôt et obtenir l’accusé de réception</button>
 <p class="hint">Une pièce marquée « plus tard » figure « En attente » sur l’accusé de réception.</p></div>
 </form>`}
function primeNote(cat,n,agent){if(!cat)return `<div class="note" style="margin:16px 0 0">Choisissez la catégorie professionnelle (étape 1) pour afficher le montant de la prime ASMAR.</div>`;const p=prime(cat,n);if(!p)return '';if(p.hors)return `<div class="note warn" style="margin:16px 0 0"><b>Famille de ${n} personnes : au-delà de la grille Mu2S</b> (4 personnes au maximum). Le montant de la prime est à confirmer auprès de la Mutuelle Mu2S.</div>`;return `<div class="note ok" style="margin:16px 0 0"><b>Prime ASMAR ${agent?'due':'à verser'} : ${fcfa(p.v)}</b><br><span>${CATL[cat]} · ${GROWS[p.i]} · grille Mu2S en vigueur depuis le 01/01/2021</span></div>`}
function adPh(F,m){const w=(F.adherent.wtw||'').trim().toUpperCase()||'G1532-00XXX';const n=F.membres.filter(x=>x.lien===m.lien).indexOf(m)+1;return `${w}-${m.lien==='Conjoint'?'C':'E'}${n||1}`}
function memberCard(F,m){const p=`m.${m.id}.`;const main=m.id==='m0';
 return `<div class="member"><header><b>${main?'Adhérent principal':esc(m.lien)}${main?` · ${esc(mName(F,m))}`:''}</b>${main?'':`<button type="button" class="btn ko sm" data-act="delm" data-id="${m.id}">Retirer</button>`}</header>
 ${main?'':`<div class="grid2">${fld(p+'nom','Nom',m.nom,{req:1})}${fld(p+'prenoms','Prénoms',m.prenoms,{req:1})}</div>`}
 ${main||F.sansWtw?'':`<div class="grid2" style="margin-top:10px">${fld(p+'ad','N° d’ayant droit (facultatif)',m.ad||'',{ph:adPh(F,m),hint:'Inscrit sur la carte santé WTW du bénéficiaire.'})}</div>`}
 ${F.nouvel2026?`<div class="grid2" style="margin-top:10px">${fld(p+'cmu','N° de carte CMU',m.cmu,{req:!m.enrolCMU,hint:m.enrolCMU?'Facultatif si la carte n’est pas encore délivrée.':''})}</div>`:''}
 <label class="chk"><input type="checkbox" data-f="${p}enrolCMU" ${m.enrolCMU?'checked':''}><span>Enrôlement CMU récent</span></label></div>`}
function pieceCard(F,p){const st=F.pieces[p.k];const opts=F.agent?[['numerique','Numérisée ici'],['physique','Remise au guichet'],['whatsapp','Reçue via WhatsApp'],['attente','Manquante']]:[['numerique','Je la téléverse'],['whatsapp','Envoyée via WhatsApp'],['physique','Déposée à Mu2S'],['attente','Je la fournirai plus tard']];
 const sous=sousOf(p.k);const max=p.t==='photo'?2:5;
 return `<div class="piece" id="p-${p.k}"><header><h3>${esc(p.label)}</h3>${st.canal==='numerique'?`<span class="badge">${st.files.length}/${p.t==='photo'?2:'1+'} fichier${st.files.length>1?'s':''}</span>`:`<span class="badge grey">${CANAL[st.canal]}</span>`}</header>
 ${p.hint?`<p class="hint" style="margin:0">${esc(p.hint)}</p>`:''}
 ${sous?`<div class="seg" role="radiogroup" aria-label="Type de justificatif">${sous.map(s=>`<label><input type="radio" name="sous-${p.k}" data-sous="${p.k}" value="${esc(s)}" ${st.sous===s?'checked':''}>${esc(s)}</label>`).join('')}</div>`:''}
 <div class="seg" role="radiogroup" aria-label="Mode de remise">${opts.map(([v,l])=>`<label><input type="radio" name="canal-${p.k}" data-canal="${p.k}" value="${v}" ${st.canal===v?'checked':''}>${l}</label>`).join('')}</div>
 ${st.canal==='numerique'?`<div class="row">${st.files.length<max?`<label class="btn ghost sm file">Prendre une photo<input type="file" accept="image/*" capture="environment" data-up="${p.k}"></label><label class="btn ghost sm file">Choisir un fichier<input type="file" accept="image/*,application/pdf" ${max>1?'multiple':''} data-up="${p.k}"></label>`:''}</div>
 <div class="thumbs">${st.files.map((f,i)=>`<div class="th">${f.type.startsWith('image/')?`<img src="${f.prev}" alt="">`:'PDF'}<button type="button" class="x" data-act="rmf" data-k="${p.k}" data-i="${i}" aria-label="Retirer ce fichier">×</button></div>`).join('')}</div>`:''}
 ${p.k==='recu'&&st.canal!=='attente'&&!F.sansWtw?`<label class="chk"><input type="checkbox" data-f="confirmWtw" ${F.confirmWtw?'checked':''}><span><b>Je confirme que le numéro de carte WTW figure visiblement sur le reçu.</b></span></label>`:''}
 </div>`}
function setField(F,path,val){const s=path.split('.');if(s[0]==='a')F.adherent[s[1]]=val;else if(s[0]==='m'){const m=F.membres.find(x=>x.id===s[1]);if(m)m[s[2]]=val}else F[path]=val}
function validate(F){const e=[],a=F.adherent;ensurePieces(F);
 if(!a.nom.trim())e.push('Indiquez le nom de l’adhérent.');if(!a.prenoms.trim())e.push('Indiquez les prénoms de l’adhérent.');
if(!a.categorie)e.push('Choisissez la catégorie professionnelle : cadre, maîtrise ou employé-ouvrier.');
 if(!F.sansWtw&&!wtwOk(a.wtw))e.push('Le numéro de carte WTW est manquant ou ne respecte pas le format attendu'+(S.params.wtwExemple?` (ex. ${S.params.wtwExemple})`:'')+'.');
 if((a.tel.replace(/\D/g,'')).length<8)e.push('Indiquez un numéro de téléphone valide.');
 if(a.email.trim()&&!/^\S+@\S+\.\S+$/.test(a.email.trim()))e.push('L’adresse email semble incorrecte.');
 F.membres.forEach((m,i)=>{if(i&&(!m.nom.trim()||!m.prenoms.trim()))e.push(`Complétez le nom et les prénoms du bénéficiaire n° ${i+1} (${m.lien.toLowerCase()}).`);if(F.nouvel2026&&!m.enrolCMU&&!m.cmu.trim())e.push(`Numéro CMU manquant pour ${mName(F,m)}.`)});
 piecesFor(F).forEach(p=>{const s=F.pieces[p.k];if(s.canal!=='numerique')return;if(!s.files.length)e.push(`${p.label} : ajoutez le fichier ou choisissez un autre mode de remise.`);else if(p.t==='photo'&&s.files.length<2)e.push(`${p.label} : deux photos sont demandées.`)});
 if(!F.sansWtw&&F.pieces.recu&&F.pieces.recu.canal!=='attente'&&!F.confirmWtw)e.push('Cochez la confirmation : le numéro WTW figure sur le reçu de versement.');
 return e}
async function submitForm(){const F=curForm();F.errors=validate(F);if(F.errors.length){render();$('.submit')?.scrollIntoView({block:'end'});return}
 try{busy('Préparation des pièces…');const pieces={},blobs={};
  for(const p of piecesFor(F)){const s=F.pieces[p.k];const bl=[];if(s.canal==='numerique')for(const f of s.files)bl.push(await prep(f.file));blobs[p.k]=bl;pieces[p.k]={canal:s.canal,sous:s.sous||'',files:bl.map(b=>({name:b.name||'piece.jpg',type:b.type||'image/jpeg',size:b.size}))}}
  const payload={agent:F.agent,adherent:{...F.adherent},membres:F.membres.map(m=>({...m,ad:F.sansWtw?'':(m.ad||'').replace(/\s+/g,'').toUpperCase()})),nouvel2026:F.nouvel2026,confirmWtw:F.confirmWtw,sansWtw:F.sansWtw,pieces};
  busy('Création du dossier…');const ini=await api('/api/renouvellement/depot',{step:'init',payload},F.agent);
  await sendSlots(ini.slots,blobs);
  busy('Enregistrement…');const fin=await api('/api/renouvellement/depot',{step:'final',payload,ticket:ini.ticket},F.agent);
  const d=fin.dossier;S.dossiers.set(d.id,d);if(d.saisiNom&&d.saisiPar)S.names[d.saisiPar]=d.saisiNom;
  Object.values(F.pieces).forEach(s=>s.files.forEach(f=>URL.revokeObjectURL(f.prev)));
  if(F.agent)FORMS.g=newForm(true);else FORMS.a=newForm(false);
  busy('');go('ar-'+idHash(d.id))}
 catch(e){busy('');if(e.list&&e.list.length){F.errors=e.list;render()}toast(e.message||'Le dépôt n’a pas pu être enregistré. Réessayez.')}}

/* ---------- PDF : accusé de réception & fiche de traçabilité ---------- */
const P=s=>String(s??'').replace(/[‘’ʼ]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').replace(/œ/g,'oe').replace(/Œ/g,'OE').replace(/[  ]/g,' ').replace(/[^\x00-\xff]/g,'?');
let logoCache=null;
async function logos(){if(logoCache)return logoCache;const L=S.params.logos||{};const D={arecie:LOGO_ARECIE,mu2s:LOGO_MU2S};const out=[];for(const k of ['arecie','mu2s','asmar']){const u=L[k]&&L[k].url||D[k];if(u){const p=await toPng(u);if(p)out.push(p)}}return logoCache=out}
async function pdfHead(doc,title){const W=210,M=16;doc.setFillColor(46,125,50);doc.rect(0,0,W,26,'F');let x=M;
 for(const l of await logos()){const h=16,w=Math.min(36,h*l.w/l.h);doc.setFillColor(255,255,255);doc.roundedRect(x-1,4,w+2,h+2,2,2,'F');doc.addImage(l.data,'JPEG',x,5,w,h);x+=w+5}
 doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(12.5);doc.text(P(x===M?'ARECIE  ·  Mutuelle Mu2S  ·  ASMAR':'Campagne Renouvellement 2027'),x,12);doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.text(P(x===M?'Campagne de renouvellement de la couverture santé 2027':'ARECIE · Mutuelle Mu2S · ASMAR'),x,18.5);
 doc.setTextColor(17,26,39);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(P(title),M,37)}
function pdfFoot(doc,txt){const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(90,100,115);doc.text(doc.splitTextToSize(P(txt),150),16,286);doc.text(`Page ${i}/${n}`,194,286,{align:'right'})}}
function pTable(doc,y,cols,head,rows){const x0=16,tw=cols.reduce((a,b)=>a+b,0);
 const draw=(cells,bold,fill)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(9.5);doc.setTextColor(17,26,39);const ls=cells.map((c,i)=>doc.splitTextToSize(P(c),cols[i]-3));const h=Math.max(...ls.map(l=>l.length))*4.4+3.4;if(y+h>278){doc.addPage();y=18}if(fill){doc.setFillColor(...fill);doc.rect(x0,y,tw,h,'F')}let x=x0;ls.forEach((l,i)=>{doc.text(l,x+1.5,y+5);x+=cols[i]});doc.setDrawColor(215,208,192);doc.line(x0,y+h,x0+tw,y+h);y+=h};
 draw(head,true,[214,237,215]);rows.forEach(r=>draw(r,false));return y+8}
function pSection(doc,y,t){if(y>262){doc.addPage();y=18}doc.setFont('helvetica','bold');doc.setFontSize(11.5);doc.setTextColor(46,125,50);doc.text(P(t),16,y);return y+5}
function pKV(doc,y,k,v,w=100){doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(90,100,115);doc.text(P(k),16,y);doc.setTextColor(17,26,39);doc.setFont('helvetica','bold');const l=doc.splitTextToSize(P(v||'-'),w);doc.text(l,62,y);return y+5.4*l.length}
async function arPDF(d){const {jsPDF}=await lib('jspdf');const doc=new jsPDF({unit:'mm',format:'a4'});await pdfHead(doc,'ACCUSÉ DE RÉCEPTION');
 const qr=await qrCanvas(verifUrl(d),200);doc.addImage(qr.toDataURL('image/png'),'PNG',160,30,34,34,undefined,'FAST');
 doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(90,100,115);doc.text('Numéro de dossier',16,46);doc.setFont('helvetica','bold');doc.setFontSize(22);doc.setTextColor(46,125,50);doc.text(d.id,16,55);
 let y=64;y=pKV(doc,y,'Déposé le',fmtDT(d.createdAt));y=pKV(doc,y,'Mode de dépôt',d.canalDepot==='guichet'?`Guichet ARECIE / Mu2S · agent : ${nm(d.saisiPar)}`:'En ligne, par l’assuré');y=pKV(doc,y,'Code d’authenticité',codeAuth(d.empreinte));
 if(d.horsDelai){y+=1;doc.setFillColor(255,236,214);doc.rect(16,y-4,178,8,'F');doc.setTextColor(150,60,0);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text(P(`HORS DÉLAI / DÉROGATION · dépôt postérieur à la date limite du ${fmtLong(deadline())}`),18,y+1.4);y+=9}
 y+=3;y=pSection(doc,y,'Adhérent principal');y=pKV(doc,y,'Nom et prénoms',fullName(d),130);y=pKV(doc,y,'Matricule ASMAR',d.adherent.matricule);y=pKV(doc,y,'N° carte santé WTW',wtwTxt(d));if(d.adherent.categorie){const pr=prime(d.adherent.categorie,d.membres.length);y=pKV(doc,y,'Catégorie',CATL[d.adherent.categorie]);y=pKV(doc,y,'Prime ASMAR (grille)',pr?(pr.hors?`Hors grille (${pr.n} personnes) - à confirmer`:`${fcfa(pr.v)} · ${GROWS[pr.i]}`):'-',130)}y=pKV(doc,y,'Téléphone',d.adherent.tel);if(d.adherent.email)y=pKV(doc,y,'Email',d.adherent.email);
 y+=3;y=pSection(doc,y,'Bénéficiaires rattachés');y=pTable(doc,y,[30,72,42,34],['Lien','Nom et prénoms','N° ayant droit','N° CMU'],d.membres.map(m=>[m.lien+(m.enrolCMU?' (enrôlement CMU récent)':''),`${m.nom} ${m.prenoms}`,m.id==='m0'?(d.adherent.wtw||'-'):(m.ad||'-'),m.cmu||'-']));
 y=pSection(doc,y,'Inventaire des pièces reçues');y=pTable(doc,y,[120,58],['Pièce attendue','Statut au dépôt'],piecesFor(d).map(p=>{const pc=d.pieces[p.k]||{};const c=(d.piecesDepot||{})[p.k]||'attente';return [p.label+(pc.sous?` (${pc.sous})`:''),CANAL[c]+(c==='numerique'&&pc.files?` · ${pc.files.length} fichier${pc.files.length>1?'s':''}`:'')]}));
 if(y>250){doc.addPage();y=18}doc.setFont('helvetica','italic');doc.setFontSize(9.5);doc.setTextColor(60,68,80);const ml=doc.splitTextToSize(P('Mention légale : le présent accusé atteste uniquement du dépôt matériel des pièces listées ci-dessus, sous réserve de leur validation administrative par la Mutuelle Mu2S. Il ne vaut ni validation du dossier, ni renouvellement de la couverture santé ASMAR 2027.'),178);doc.text(ml,16,y);
 pdfFoot(doc,`Vérification : scannez le QR code ou présentez le n° ${d.id} et le code ${codeAuth(d.empreinte)} au guichet. Document généré le ${fmtDT(now().toISOString())}.`);return doc}
async function fichePDF(d){const {jsPDF}=await lib('jspdf');const doc=new jsPDF({unit:'mm',format:'a4'});await pdfHead(doc,'FICHE DE TRAÇABILITÉ ET D’AUDIT');await resolveNames(d);
 let y=46;y=pKV(doc,y,'Dossier',d.id);y=pKV(doc,y,'Adhérent',`${fullName(d)} · WTW ${wtwTxt(d)}`,130);y=pKV(doc,y,'Statut actuel',`${d.statut}. ${STEPS[d.statut]}`);y=pKV(doc,y,'Bordereau WTW',d.bordereau||'-');y=pKV(doc,y,'Empreinte du dépôt',d.empreinte||'-',130);
 y+=3;y=pSection(doc,y,'Historique complet');y=pTable(doc,y,[34,48,96],['Date','Intervenant','Action'],(d.historique||[]).map(h=>[fmtDT(h.at),`${h.nom||nm(h.uid)}${h.role?` (${h.role})`:''}`,h.action]));
 y=pSection(doc,y,'Contrôle des pièces');y=pTable(doc,y,[64,24,52,38],['Pièce','Résultat','Motif / commentaire','Contrôlé par'],piecesFor(d).map(p=>{const c=d.pieces[p.k]||{};return [p.label,c.verif==='ok'?'Conforme':c.verif==='ko'?'Non conforme':'Non contrôlée',[c.motif,c.commentaire].filter(Boolean).join(' · ')||'-',c.verifAt?`${nm(c.verifPar)}, ${fmtDT(c.verifAt)}`:'-']}));
 if(d.remise){y=pSection(doc,y,'Remise de la carte (émargement)');y=pKV(doc,y,'Remise le',fmtDT(d.remise.at));y=pKV(doc,y,'Retirée par',`${d.remise.nom} (${d.remise.qualite})`);y=pKV(doc,y,'Agent',nm(d.remise.par));
  if(d.remise.sig){const s=await toPng(await sigUrl(d.remise.sig));if(s){if(y>250){doc.addPage();y=18}doc.addImage(s.data,'JPEG',62,y,60,60*s.h/s.w)}}}
 pdfFoot(doc,`Fiche générée le ${fmtDT(now().toISOString())} · ${d.id}`);return doc}
async function dlAR(id){const d=S.dossiers.get(id);if(!d)return;busy('Préparation de l’accusé de réception…');try{await resolveNames(d);const doc=await arPDF(d);busy('');await saveFile(`Accuse_Reception_${d.id}.pdf`,doc.output('arraybuffer'))}catch(e){busy('');toast('Génération du PDF impossible (bibliothèque non chargée ?).')}}
async function dlFiche(id){const d=S.dossiers.get(id);if(!d)return;busy('Préparation de la fiche…');try{const doc=await fichePDF(d);busy('');await saveFile(`Fiche_Tracabilite_${d.id}.pdf`,doc.output('arraybuffer'))}catch{busy('');toast('Génération du PDF impossible.')}}

/* ---------- vues ---------- */
const V={};
V.deposer=()=>formView(false);V.guichet=()=>formView(true);
function statutBadge(d){const c={1:'',2:'',3:'ko',4:'ok',5:'',6:'ok',7:'grey'}[d.statut];return `<span class="badge ${c}">${d.statut}. ${STEPS[d.statut]}</span>`}
function msgAR(d){return `Bonjour ${d.adherent.prenoms} ${d.adherent.nom},\nVotre dossier de renouvellement ASMAR 2027 est bien enregistré.\nN° de dossier : ${d.id}\nDéposé le : ${fmtDT(d.createdAt)}\nCode d’authenticité : ${codeAuth(d.empreinte)}\n\nPièces :\n${piecesFor(d).map(p=>`• ${p.label} : ${CANAL[(d.piecesDepot||{})[p.k]||'attente']}`).join('\n')}\n\nCet accusé atteste du dépôt sous réserve de validation administrative.\nARECIE · Mutuelle Mu2S`}
const waNum=t=>{let n=String(t||'').replace(/\D/g,'');if(n.length===10)n='225'+n;return n};
V.ar=()=>{const d=S.dossiers.get(S.arg);if(!d)return notFound();const list=piecesFor(d);
 return `<section class="head"><div><p class="crumb"><a href="#${d.canalDepot==='guichet'?'guichet':'deposer'}">← Nouveau dépôt</a></p><h1>Dossier enregistré</h1><p class="lead">L’accusé de réception est généré. Conservez le numéro de dossier : il permet de suivre l’avancement.</p></div></section>
 <div class="card"><div class="arbox"><div><p class="hint" style="margin:0">Numéro de dossier</p><div class="arid">${esc(d.id)}</div>
 <div class="stamps" style="margin:8px 0 14px">${statutBadge(d)}${d.horsDelai?'<span class="badge warn">Hors délai / Dérogation</span>':''}</div>
 <dl class="kv"><dt>Déposé le</dt><dd>${fmtDT(d.createdAt)}</dd><dt>Adhérent</dt><dd>${esc(fullName(d))}</dd><dt>N° carte WTW</dt><dd>${esc(wtwTxt(d))}</dd><dt>Bénéficiaires</dt><dd>${d.membres.map(m=>esc(`${m.nom} ${m.prenoms}`)+` <span class="hint">(${esc(m.lien)}${m.ad?` · ${esc(m.ad)}`:''})</span>`).join('<br>')}</dd><dt>Code d’authenticité</dt><dd>${codeAuth(d.empreinte)}</dd></dl></div>
 <div class="qrbox" id="qr" aria-label="QR code de vérification"></div></div>
 <h3 style="margin:22px 0 8px">Inventaire des pièces au dépôt</h3><table class="stack"><thead><tr><th>Pièce attendue</th><th>Statut au dépôt</th></tr></thead><tbody>${list.map(p=>{const c=(d.piecesDepot||{})[p.k]||'attente';return `<tr><td>${esc(p.label)}</td><td><span class="badge ${c==='attente'?'warn':c==='numerique'?'ok':''}">${CANAL[c]}</span></td></tr>`}).join('')}</tbody></table>
 <p class="hint">Cet accusé atteste du dépôt matériel des pièces, sous réserve de leur validation administrative.</p>
 <div class="row"><button class="btn" data-act="dlar" data-id="${d.id}">Télécharger l’accusé (PDF)</button>${d.adherent.tel?`<a class="btn ghost" href="https://wa.me/${waNum(d.adherent.tel)}?text=${encodeURIComponent(msgAR(d))}" target="_blank" rel="noopener">Envoyer par WhatsApp</a>`:''}<button class="btn ghost" data-act="copy" data-t="ar" data-id="${d.id}">Copier le récapitulatif</button></div>
 ${d.adherent.email?`<p class="hint">Email de l’assuré : ${esc(d.adherent.email)}</p>`:''}</div>`};
V.jour=()=>{const t=dayKey(now());const L=all().filter(d=>dayKey(new Date(d.createdAt))===t);
 return `<section class="head"><div><h1>Dépôts du jour</h1><p class="lead">${L.length} dossier${L.length>1?'s':''} enregistré${L.length>1?'s':''} aujourd’hui, ${fmtLong(now())}.</p></div><a class="btn" href="#guichet">+ Nouveau dossier</a></section>
 <div class="card">${L.length?`<table class="stack"><thead><tr><th>Heure</th><th>Dossier</th><th>Adhérent</th><th>Canal</th><th></th></tr></thead><tbody>${L.map(d=>`<tr><td>${fmtDT(d.createdAt).slice(-5)}</td><td><b>${esc(d.id)}</b></td><td>${esc(fullName(d))}</td><td>${d.canalDepot==='guichet'?'Guichet':'En ligne'}</td><td><button class="btn ghost sm" data-act="dlar" data-id="${d.id}">Accusé PDF</button></td></tr>`).join('')}</tbody></table>`:`<p class="empty">Aucun dépôt aujourd’hui pour l’instant.</p>`}</div>`};
function statusDates(d){const o={};(d.historique||[]).forEach(h=>{if(h.st)o[h.st]=h.at});return o}
function stepsHTML(d){const dt=statusDates(d);return `<div class="pbar" aria-hidden="true"><i style="width:${Math.round((d.statut-1)/6*100)}%"></i></div><ol class="steps">${[1,2,3,4,5,6,7].map(n=>{const opt=n===3&&!dt[3]&&d.statut!==3;const cls=d.statut===n?(n===3?'alert':'cur'):(d.statut>n&&!opt?'done':'')+(opt?' opt':'');return `<li class="${cls}"><span class="dot">${d.statut>n&&!opt?'✓':n}</span><div><b>${STEPS[n]}</b>${dt[n]?`<small>${fmtDT(dt[n])}</small>`:opt?'<small>Seulement si des pièces manquent ou sont à refaire</small>':''}</div></li>`}).join('')}</ol>`}
function piecesState(d){return piecesFor(d).map(p=>{const c=d.pieces[p.k]||{};const s=c.verif==='ok'?['ok','Validée']:c.verif==='ko'?['ko','À compléter : '+(c.motif||'')]:c.canal==='attente'?['warn','En attente de dépôt']:['','Reçue, contrôle en cours'];return `<tr><td>${esc(p.label)}</td><td><span class="badge ${s[0]}">${esc(s[1])}</span></td></tr>`}).join('')}
function suiviCard(d,auth){return `<div class="card"><div class="head" style="margin:0"><div><p class="hint" style="margin:0">Dossier</p><h2>${esc(d.id)}</h2><p class="lead">${esc(fullName(d))} · déposé le ${fmtD(d.createdAt)}</p></div><div class="stamps">${statutBadge(d)}${d.horsDelai?'<span class="badge warn">Hors délai / Dérogation</span>':''}</div></div>
 ${auth||''}${stepsHTML(d)}
 ${d.statut===3&&d.token?`<div class="note warn"><b>Des pièces sont à compléter.</b> Vous n’avez pas à tout recommencer. <a class="btn sm" style="margin-left:8px" href="#complement-${idHash(d.id)}-${String(d.token).toLowerCase()}">Compléter mon dossier</a></div>`:''}
 ${d.statut===6?'<div class="note ok"><b>Votre carte 2027 est disponible.</b> Présentez-vous à la Mutuelle Mu2S avec votre accusé de réception.</div>':''}
 <table class="stack"><thead><tr><th>Pièce</th><th>État</th></tr></thead><tbody>${piecesState(d)}</tbody></table></div>`}
V.suivi=()=>{const r=S.suivi;return `<section class="head"><div><h1>Suivre mon dossier</h1><p class="lead">Saisissez votre numéro de dossier (sur l’accusé de réception) et votre numéro de carte WTW (ou votre téléphone si vous n’avez pas encore de carte), ou scannez le QR code de l’accusé.</p></div></section>
 <form class="card" id="fsuivi" novalidate><div class="grid2"><div class="fld"><label for="s-id">Numéro de dossier</label><input id="s-id" type="text" placeholder="ASMAR-2027-XXXX" value="${esc(r?.id||'')}" autocapitalize="characters"></div><div class="fld"><label for="s-wtw">N° de carte WTW ou téléphone</label><input id="s-wtw" type="text" value="${esc(r?.wtw||'')}" autocapitalize="characters"></div></div><div class="row"><button class="btn" type="submit">Afficher l’avancement</button></div></form>
 ${r?(r.wait?'<p class="hint">Recherche en cours…</p>':r.d?suiviCard(r.d):`<div class="note ko">Aucun dossier ne correspond à ce numéro de dossier et à cette carte WTW ou ce téléphone. Vérifiez les deux numéros ou contactez le guichet ARECIE / Mu2S.</div>`):''}`};
V.verif=()=>{const k='v|'+S.arg+'|'+S.arg2,r=S.pub[k];const W='<p class="hint">Vérification en cours…</p>';
 if(!r){S.pub[k]={wait:true};api(`/api/renouvellement/public?op=verif&id=${encodeURIComponent(S.arg)}&code=${encodeURIComponent(S.arg2)}`).then(j=>S.pub[k]=j).catch(()=>S.pub[k]={ok:false}).finally(render);return W}
 if(r.wait)return W;const d=r.dossier;
 const auth=r.ok?`<div class="note ok"><b>Accusé de réception authentique.</b> Code ${codeAuth(d.empreinte)} conforme à l’enregistrement du ${fmtDT(d.createdAt)}.${r.intact===false?' <b>Attention : les données du dépôt ont été modifiées depuis l’émission.</b>':''}</div>`:`<div class="note ko"><b>Code d’authenticité non reconnu.</b> Cet accusé n’est pas conforme à l’enregistrement. Signalez-le au guichet.</div>`;
 return `<section class="head"><div><h1>Vérification d’un accusé de réception</h1></div></section>${r.ok?suiviCard(d,auth):auth}`};
V.complement=()=>{const k='c|'+S.arg+'|'+S.arg2,r=S.pub[k];const W='<p class="hint">Chargement…</p>';
 if(!r){S.pub[k]={wait:true};api(`/api/renouvellement/public?op=complement&id=${encodeURIComponent(S.arg)}&t=${encodeURIComponent(S.arg2)}`).then(j=>S.pub[k]=j).catch(()=>S.pub[k]={}).finally(render);return W}
 if(r.wait)return W;const d=r.dossier;if(!d)return `<div class="note ko">Ce lien de complément n’est pas valide. Demandez un nouveau lien au guichet ARECIE / Mu2S.</div>`;
 const ko=piecesFor(d).filter(p=>(d.pieces[p.k]||{}).verif==='ko');S.cpl=S.cpl&&S.cpl.id===d.id?S.cpl:{id:d.id,p:{}};
 if(d.statut!==3||!ko.length)return `<section class="head"><div><h1>Compléter mon dossier</h1></div></section><div class="note ok">Aucune pièce n’est à compléter pour le dossier ${esc(d.id)}. <a href="#verif-${idHash(d.id)}-${(d.empreinte||'').slice(0,10).toLowerCase()}">Voir l’avancement</a></div>`;
 return `<section class="head"><div><h1>Compléter mon dossier</h1><p class="lead">${esc(d.id)} · ${esc(fullName(d))}. Seules les pièces ci-dessous sont à fournir à nouveau.</p></div></section>
 ${ko.map(p=>{const c=d.pieces[p.k];const s=S.cpl.p[p.k]||(S.cpl.p[p.k]={canal:'numerique',files:[],sous:c.sous||(sousOf(p.k)||[''])[0]});const max=p.t==='photo'?2:5;
 return `<div class="piece ko"><header><h3>${esc(p.label)}</h3><span class="badge ko">${esc(c.motif)}</span></header>${c.commentaire?`<p class="hint" style="margin:0">${esc(c.commentaire)}</p>`:''}
 <div class="seg">${[['numerique','Je la téléverse'],['whatsapp','Envoyée via WhatsApp'],['physique','Déposée à Mu2S']].map(([v,l])=>`<label><input type="radio" name="cc-${p.k}" data-ccanal="${p.k}" value="${v}" ${s.canal===v?'checked':''}>${l}</label>`).join('')}</div>
 ${s.canal==='numerique'?`<div class="row">${s.files.length<max?`<label class="btn ghost sm file">Prendre une photo<input type="file" accept="image/*" capture="environment" data-cup="${p.k}"></label><label class="btn ghost sm file">Choisir un fichier<input type="file" accept="image/*,application/pdf" data-cup="${p.k}"></label>`:''}</div><div class="thumbs">${s.files.map((f,i)=>`<div class="th">${f.type.startsWith('image/')?`<img src="${f.prev}" alt="">`:'PDF'}<button type="button" class="x" data-act="crmf" data-k="${p.k}" data-i="${i}" aria-label="Retirer">×</button></div>`).join('')}</div>`:''}</div>`}).join('')}
 <div class="card submit"><button class="btn big" data-act="cplsend">Envoyer les compléments</button></div>`};
function notFound(){return `<div class="note ko">Dossier introuvable${S.mode==='chargement'?' (chargement des données en cours…)':''}. <a href="#suivi">Rechercher un dossier</a></div>`}

/* vérification */
V.verification=()=>{const L=all().filter(d=>d.statut<=3);const F={todo:d=>d.statut===1,cours:d=>d.statut===2,cpl:d=>d.statut===3,late:d=>d.horsDelai,all:()=>true};const q=S.q.trim().toLowerCase();
 const R=L.filter(F[S.filt]).filter(d=>!q||[d.id,d.adherent.nom,d.adherent.prenoms,d.adherent.wtw,d.adherent.matricule,...d.membres.map(m=>m.ad||'')].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.createdAt<b.createdAt?-1:1);
 const c=k=>L.filter(F[k]).length;
 return `<section class="head"><div><h1>File de contrôle de conformité</h1><p class="lead">Les plus anciens dépôts en premier. Ouvrez un dossier pour contrôler chaque pièce.</p></div></section>
 <div class="pills" role="group" aria-label="Filtrer">${[['todo','À prendre en charge'],['cours','En vérification'],['cpl','Complément attendu'],['late','Hors délai'],['all','Tous']].map(([k,l])=>`<button class="pill" data-act="filt" data-k="${k}" aria-pressed="${S.filt===k}">${l} · ${c(k)}</button>`).join('')}</div>
 <div class="filters"><div class="fld"><label for="vq">Rechercher</label><input id="vq" type="search" data-q="1" value="${esc(S.q)}" placeholder="Nom, n° WTW, n° de dossier, matricule"></div></div>
 <div class="card">${R.length?`<table class="stack"><thead><tr><th>Dossier</th><th>Adhérent</th><th>Déposé</th><th>Pièces</th><th>Statut</th></tr></thead><tbody>${R.map(d=>{const ps=piecesFor(d),ok=ps.filter(p=>(d.pieces[p.k]||{}).verif==='ok').length;return `<tr class="clk" data-act="open" data-id="${d.id}"><td><b>${esc(d.id)}</b>${d.demo?' <span class="badge grey">Démo</span>':''}</td><td>${esc(fullName(d))}<br><span class="hint">WTW ${esc(d.adherent.wtw)}</span></td><td>${fmtD(d.createdAt)}${d.horsDelai?'<br><span class="badge warn">Hors délai</span>':''}</td><td>${ok}/${ps.length} conformes</td><td>${statutBadge(d)}</td></tr>`}).join('')}</tbody></table>`:`<p class="empty">Aucun dossier dans cette file.</p>`}</div>`};
function viewerHTML(d){const vw=S.vw;const p=piecesFor(d).find(x=>x.k===vw.k);const c=d.pieces[vw.k]||{canal:'attente',files:[]};const f=c.files&&c.files[vw.i];
 let body;if(f&&f.type&&f.type.startsWith('image/'))body=`<img id="vimg" src="${esc(furl(f))}" alt="${esc(p?p.label:'Pièce')}" style="transform:scale(${S.zoom||1}) rotate(${S.rot||0}deg)">`;
 else if(f)body=`<div style="width:100%"><iframe src="${esc(furl(f))}" title="Pièce PDF"></iframe></div>`;
 else body=`<p class="empty">${c.canal==='physique'?'Pièce remise physiquement à Mu2S : contrôlez l’original au guichet.':c.canal==='whatsapp'?'Pièce transmise via WhatsApp : contrôlez-la dans la conversation de l’assuré.':'Aucun fichier : pièce en attente de dépôt.'}</p>`;
 return `<div class="row" style="margin:0;justify-content:space-between"><b>${esc(p?p.label:'')}</b>${f?`<span class="row" style="margin:0">${f.type.startsWith('image/')?`<button class="btn ghost sm" data-act="zoom" data-z="-1" aria-label="Réduire">−</button><button class="btn ghost sm" data-act="zoom" data-z="1" aria-label="Agrandir">+</button><button class="btn ghost sm" data-act="rot">Pivoter</button>`:''}<a class="btn ghost sm" href="${esc(furl(f))}" target="_blank" rel="noopener">Ouvrir</a></span>`:''}</div><div class="vstage">${body}</div>`}
function montantNote(d){const cat=d.adherent.categorie,n=d.membres.length;if(!cat)return '<div class="note warn">Catégorie professionnelle non renseignée : vérifiez le montant du reçu avec la grille Mu2S.</div>';const p=prime(cat,n);if(!p)return '';if(p.hors)return `<div class="note warn"><b>${n} personnes : hors grille Mu2S</b> (4 au maximum). Montant à confirmer avec Mu2S.</div>`;return `<div class="note"><b>Montant attendu sur le reçu : ${fcfa(p.v)}</b><br><span class="hint">${CATL[cat]} · ${GROWS[p.i]}</span></div>`}
function ctrlRow(d,p){const c=d.pieces[p.k]||{canal:'attente',files:[]};const qs=QS[p.t];const ck=S.checks[d.id+p.k]||c.checks||[];const on=S.vw&&S.vw.k===p.k;
 return `<article class="piece ${c.verif||''}"><header><h3>${esc(p.label)}${c.sous?` <span class="hint">· ${esc(c.sous)}</span>`:''}</h3><span class="stamps"><span class="badge ${c.canal==='attente'?'warn':'grey'}">${CANAL[c.canal]}</span>${c.verif==='ok'?'<span class="badge ok">Conforme</span>':c.verif==='ko'?'<span class="badge ko">Non conforme</span>':''}</span></header>
 <div class="thumbs" style="margin:0 0 6px">${(c.files||[]).map((f,i)=>`<button class="th ${on&&S.vw.i===i?'on':''}" data-act="view" data-k="${p.k}" data-i="${i}" aria-label="Afficher le fichier ${i+1}">${f.type&&f.type.startsWith('image/')?`<img src="${esc(furl(f))}" alt="">`:'PDF'}</button>`).join('')}${!(c.files||[]).length?`<button class="btn ghost sm" data-act="view" data-k="${p.k}" data-i="0">Voir la consigne</button>`:''}</div>
 <ul class="qs">${qs.map((q,i)=>`<li><label class="chk"><input type="checkbox" data-act="q" data-k="${p.k}" data-i="${i}" ${ck[i]?'checked':''}><span>${q}</span></label></li>`).join('')}</ul>
 ${c.verif==='ko'&&S.ko!==p.k?`<p class="motif">Motif : ${esc(c.motif)}${c.commentaire?` · ${esc(c.commentaire)}`:''}</p>`:''}
 ${S.ko===p.k?`<div class="fld"><label for="kom">Motif du rejet</label><select id="kom">${MOTIFS.map(m=>`<option ${m===c.motif?'selected':''}>${m}</option>`).join('')}</select></div><div class="fld" style="margin-top:10px"><label for="koc">Commentaire (facultatif)</label><textarea id="koc">${esc(c.commentaire||'')}</textarea></div><div class="row"><button class="btn ko" data-act="kosave" data-k="${p.k}">Enregistrer le rejet</button><button class="btn ghost" data-act="kocancel">Annuler</button></div>`
 :`<div class="row"><button class="btn ok sm" data-act="okp" data-k="${p.k}">Conforme</button><button class="btn ko sm" data-act="kop" data-k="${p.k}">Non conforme</button></div>`}
 ${c.verifAt?`<p class="by">Contrôlé par ${esc(nm(c.verifPar))} le ${fmtDT(c.verifAt)}</p>`:''}</article>`}
const histHTML=d=>`<details class="card"><summary><b>Journal de traçabilité</b> (${(d.historique||[]).length})</summary><ul class="hist">${[...(d.historique||[])].reverse().map(h=>`<li>${fmtDT(h.at)} · <b>${esc(h.nom||nm(h.uid))}</b>${h.role?` (${esc(h.role)})`:''} · ${esc(h.action)}</li>`).join('')}</ul></details>`;
V.controle=()=>{const d=S.dossiers.get(S.arg);if(!d)return notFound();const list=piecesFor(d);if(!S.vw||S.vw.id!==d.id){S.vw={id:d.id,k:list[0].k,i:0};S.zoom=1;S.rot=0;S.ko=null}
 const ok=list.filter(p=>(d.pieces[p.k]||{}).verif==='ok').length,ko=list.filter(p=>(d.pieces[p.k]||{}).verif==='ko').length;
 return `<section class="head"><div><p class="crumb"><a href="#verification">← File de contrôle</a></p><h1>${esc(d.id)}</h1><p class="lead">${esc(fullName(d))} · WTW ${esc(wtwTxt(d))} · ${CATL[d.adherent.categorie]||'catégorie ?'} · ${compo(d)} · ${esc(d.adherent.tel)}</p></div><div class="stamps">${statutBadge(d)}${d.horsDelai?'<span class="badge warn">Hors délai / Dérogation</span>':''}${d.nouvel2026?'<span class="badge">Nouvel adhérent 2026</span>':''}${d.demo?'<span class="badge grey">Démo</span>':''}</div></section>
 <div class="split"><div class="viewer card">${viewerHTML(d)}</div><div>
 ${d.statut===1?`<div class="note"><b>Dossier non attribué.</b><div class="row"><button class="btn" data-act="take">Prendre en charge</button></div></div>`:d.gestionnaire?`<p class="hint" style="margin:0 0 12px">Pris en charge par ${esc(nm(d.gestionnaire))}</p>`:''}
 ${montantNote(d)}${d.membres.some(m=>m.ad)?`<div class="note"><b>N° d’ayant droit déclarés :</b> ${d.membres.filter(m=>m.ad).map(m=>esc(`${m.nom} ${m.prenoms} : ${m.ad}`)).join(' · ')}</div>`:''}${d.membres.some(m=>m.cmu)?`<div class="note"><b>N° CMU déclarés :</b> ${d.membres.filter(m=>m.cmu).map(m=>esc(`${m.nom} ${m.prenoms} : ${m.cmu}`)).join(' · ')}</div>`:''}
 ${list.map(p=>ctrlRow(d,p)).join('')}
 <div class="card"><p style="margin:0 0 10px"><b>${ok}</b> conforme${ok>1?'s':''} · <b>${ko}</b> non conforme${ko>1?'s':''} · <b>${list.length-ok-ko}</b> à contrôler</p>
 ${!d.adherent.wtw?'<div class="note warn">Assuré sans carte WTW (nouvelle adhésion) : le reçu ne peut pas porter de numéro WTW.</div>':''}${d.statut<=3?`<button class="btn big" data-act="conclude">Conclure la vérification</button>`:'<p class="note ok" style="margin:0">Vérification terminée : dossier validé.</p>'}${d.statut===3?`<div class="row"><button class="btn ghost" data-act="msg">Message de relance</button></div>`:''}</div>
 ${histHTML(d)}</div></div>`};

/* pilotage */
V.pilotage=()=>{const L=all();const n=L.length,att=+S.params.attendus||0;const val=L.filter(d=>d.statut>=4).length,blk=L.filter(d=>d.statut===3).length,late=L.filter(d=>d.horsDelai).length;
 let pOk=0,pKo=0;const mot={};L.forEach(d=>Object.values(d.pieces||{}).forEach(c=>{if(c.verif==='ok')pOk++;if(c.verif==='ko'){pKo++;mot[c.motif]=(mot[c.motif]||0)+1}}));
 const rate=pOk+pKo?Math.round(pOk/(pOk+pKo)*100):null;
 const alerts=L.filter(d=>(d.statut===1&&daysSince(d.createdAt)>=(+S.params.seuilPriseEnCharge||3))||(d.statut===3&&daysSince(d.statutAt||d.createdAt)>=(+S.params.seuilComplement||10)));
 const byS=[1,2,3,4,5,6,7].map(s=>[s,L.filter(d=>d.statut===s).length]);const mx=Math.max(1,...byS.map(x=>x[1]));
 const days=[];for(let i=20;i>=0;i--){const t=new Date();t.setDate(t.getDate()-i);days.push([dayKey(t),t])}const cnt=days.map(([k])=>L.filter(d=>dayKey(new Date(d.createdAt))===k).length);const mxd=Math.max(1,...cnt);
 const top=Object.entries(mot).sort((a,b)=>b[1]-a[1]).slice(0,5);const mxm=Math.max(1,...top.map(x=>x[1]));
 const gui=L.filter(d=>d.canalDepot==='guichet').length;
 return `<section class="head"><div><h1>${n?`${n} dossier${n>1?'s':''} déposé${n>1?'s':''}${att?` sur ${att.toLocaleString('fr-FR')} attendus`:''}`:'Aucun dossier déposé pour l’instant'}</h1><p class="lead">${isLate()?`Date limite du ${fmtLong(deadline())} dépassée depuis ${daysSince(deadline().toISOString())} jour(s) : ${late} dossier(s) hors délai.`:`J-${Math.ceil((deadline()-now())/864e5)} avant la date limite du ${fmtLong(deadline())}.`} Renouvellement des cartes prévu en mars 2027.</p></div></section>
 <div class="kpis"><div class="kpi"><span>Taux de dépôt</span><b>${att?Math.round(n/att*100):0} %</b><span>${n} déposés / ${att||'?'} attendus</span></div><div class="kpi"><span>Dossiers validés complets</span><b>${val}</b><span>${n?Math.round(val/n*100):0} % des dépôts</span></div><div class="kpi"><span>Conformité des pièces contrôlées</span><b>${rate===null?'–':rate+' %'}</b><span>${pOk} conformes · ${pKo} rejetées</span></div><div class="kpi"><span>Dossiers bloqués</span><b style="color:var(--ko)">${blk}</b><span>en attente de compléments</span></div></div>
 <div class="cols2"><section class="card"><h2>Répartition par étape</h2><div class="bars" style="margin-top:12px">${byS.map(([s,c])=>`<div class="r"><span>${s}. ${STEPS[s]}</span><div class="t"><i style="width:${c/mx*100}%;${s===3?'background:var(--accent)':s>=4?'background:var(--ok)':''}"></i></div><b>${c}</b></div>`).join('')}</div></section>
 <section class="card"><h2>Alertes retards <span class="badge ${alerts.length?'ko':'ok'}">${alerts.length}</span></h2><p class="hint">Non pris en charge depuis ${S.params.seuilPriseEnCharge} jours ou plus, ou compléments attendus depuis ${S.params.seuilComplement} jours ou plus.</p>${alerts.length?`<table class="stack" style="margin-top:8px"><thead><tr><th>Dossier</th><th>Situation</th><th>Depuis</th></tr></thead><tbody>${alerts.slice(0,12).map(d=>`<tr class="clk" data-act="open" data-id="${d.id}"><td><b>${esc(d.id)}</b><br><span class="hint">${esc(fullName(d))}</span></td><td>${d.statut===1?'Non pris en charge':'Compléments non reçus'}</td><td class="num">${daysSince(d.statut===1?d.createdAt:d.statutAt||d.createdAt)} j</td></tr>`).join('')}</tbody></table>`:'<p class="empty">Aucun retard.</p>'}</section></div>
 <div class="cols2"><section class="card"><h2>Dépôts par jour</h2><p class="hint">21 derniers jours · aujourd’hui en orange · ${gui} au guichet, ${n-gui} en ligne</p><div class="days" role="img" aria-label="Dépôts quotidiens">${cnt.map((c,i)=>`<div class="${i===20?'today':''}" style="height:${c/mxd*100}%" title="${fmtD(days[i][1].toISOString())} : ${c}"></div>`).join('')}</div><div class="daylbl"><span>${fmtD(days[0][1].toISOString())}</span><span>Aujourd’hui</span></div></section>
 <section class="card"><h2>Motifs de rejet les plus fréquents</h2>${top.length?`<div class="bars" style="margin-top:12px">${top.map(([m,c])=>`<div class="r"><span>${esc(m)}</span><div class="t"><i style="width:${c/mxm*100}%;background:var(--accent)"></i></div><b>${c}</b></div>`).join('')}</div>`:'<p class="empty">Aucun rejet enregistré.</p>'}</section></div>`};

/* transmission */
function selTable(L,set,key,extra){if(!L.length)return '<p class="empty">Aucun dossier à cette étape.</p>';const allOn=L.every(d=>set.has(d.id));
 return `<table class="stack"><thead><tr><th><label class="chk" style="padding:0"><input type="checkbox" data-act="selall" data-s="${key}" ${allOn?'checked':''} aria-label="Tout sélectionner"></label></th><th>Dossier</th><th>Adhérent</th><th>Bénéficiaires</th><th>${extra?extra[0]:'Validé le'}</th></tr></thead><tbody>${L.map(d=>`<tr><td><label class="chk" style="padding:0"><input type="checkbox" data-act="sel" data-s="${key}" data-id="${d.id}" ${set.has(d.id)?'checked':''} aria-label="Sélectionner ${esc(d.id)}"></label></td><td><b>${esc(d.id)}</b></td><td>${esc(fullName(d))}<br><span class="hint">WTW ${esc(d.adherent.wtw)}</span></td><td class="num">${d.membres.length}</td><td>${extra?extra[1](d):fmtD(d.statutAt)}</td></tr>`).join('')}</tbody></table>`}
V.transmission=()=>{const v=byStat(4),t=byStat(5),c=byStat(6);[...S.selV].forEach(id=>{if(!v.some(d=>d.id===id))S.selV.delete(id)});[...S.selT].forEach(id=>{if(!t.some(d=>d.id===id))S.selT.delete(id)});const B=[...S.bordereaux.values()].sort((a,b)=>a.id<b.id?1:-1);
 return `<section class="head"><div><h1>Transmission à WTW et remise des cartes</h1><p class="lead">Étapes 5 à 7 du traitement : bordereau d’envoi, émission des cartes 2027, émargement à la remise.</p></div></section>
 <section class="card"><h2>Dossiers validés à transmettre <span class="badge ok">${v.length}</span></h2><div class="row" style="margin:12px 0"><button class="btn" data-act="mkbrd" ${S.selV.size?'':'disabled'}>Créer le bordereau d’envoi (${S.selV.size})</button></div>${selTable(v,S.selV,'v')}
 ${B.length?`<h3 style="margin:22px 0 8px">Bordereaux émis</h3><table class="stack"><thead><tr><th>Bordereau</th><th>Date</th><th>Dossiers</th><th></th></tr></thead><tbody>${B.map(b=>`<tr><td><b>${esc(b.id)}</b></td><td>${fmtDT(b.createdAt)}</td><td class="num">${(b.dossiers||[]).length}</td><td><button class="btn ghost sm" data-act="xbrd" data-id="${esc(b.id)}">Excel</button></td></tr>`).join('')}</tbody></table>`:''}</section>
 <section class="card"><h2>Transmis à WTW · en attente de carte <span class="badge">${t.length}</span></h2><div class="row" style="margin:12px 0"><button class="btn" data-act="cartes" ${S.selT.size?'':'disabled'}>Marquer « Carte 2027 émise » (${S.selT.size})</button></div>${selTable(t,S.selT,'t',['Bordereau',d=>esc(d.bordereau||'')])}</section>
 <section class="card"><h2>Cartes disponibles · remise à l’assuré <span class="badge ok">${c.length}</span></h2>${c.length?`<table class="stack" style="margin-top:12px"><thead><tr><th>Dossier</th><th>Adhérent</th><th>Téléphone</th><th></th></tr></thead><tbody>${c.map(d=>`<tr><td><b>${esc(d.id)}</b></td><td>${esc(fullName(d))}</td><td>${esc(d.adherent.tel)}</td><td><button class="btn sm" data-act="remise" data-id="${d.id}">Remettre la carte</button></td></tr>`).join('')}</tbody></table>`:'<p class="empty">Aucune carte en attente de remise.</p>'}</section>`};

/* archives */
function archFilter(){const a=S.arch,q=a.q.trim().toLowerCase();return all().filter(d=>{if(a.st==='val'&&d.statut<4)return false;if(a.st==='arc'&&d.statut!==7)return false;const k=dayKey(new Date(d.createdAt));if(a.from&&k<a.from)return false;if(a.to&&k>a.to)return false;if(!q)return true;return [d.id,d.adherent.nom,d.adherent.prenoms,d.adherent.wtw,d.adherent.matricule,d.adherent.tel,fmtD(d.createdAt),...d.membres.flatMap(m=>[m.nom,m.prenoms,m.cmu,m.ad])].join(' ').toLowerCase().includes(q)})}
V.archives=()=>{const R=archFilter(),a=S.arch;
 return `<section class="head"><div><h1>Archives et exportations</h1><p class="lead">Recherche multicritères et exports par lot : Excel pour WTW / Mu2S / CNAM, ZIP des dossiers classés, ZIP des photos renommées pour l’impression des cartes.</p></div></section>
 <div class="card"><div class="filters"><div class="fld" style="flex:3 1 300px"><label for="aq">Nom, n° WTW, n° CMU, n° de dossier ou date</label><input id="aq" type="search" data-aq="q" value="${esc(a.q)}"></div><div class="fld"><label for="af">Déposé du</label><input id="af" type="date" data-aq="from" value="${esc(a.from)}"></div><div class="fld"><label for="at">au</label><input id="at" type="date" data-aq="to" value="${esc(a.to)}"></div></div>
 <div class="pills">${[['all','Tous les dossiers'],['val','Validés et suivants'],['arc','Clôturés & archivés']].map(([k,l])=>`<button class="pill" data-act="ast" data-k="${k}" aria-pressed="${a.st===k}">${l}</button>`).join('')}</div>
 <p style="margin:6px 0 12px"><b>${R.length}</b> dossier${R.length>1?'s':''} dans la sélection · exports :</p>
 <div class="row" style="margin:0"><button class="btn sm" data-act="xls">Bénéficiaires (.xlsx)</button><button class="btn ghost sm" data-act="csv">Bénéficiaires (.csv)</button><button class="btn ghost sm" data-act="zipd">Dossiers classés (.zip)</button><button class="btn ghost sm" data-act="zipp">Photos pour cartes (.zip)</button></div>
 <p class="hint">Les exports portent sur la sélection affichée. Excel et photos : seulement les dossiers validés (étape 4 et suivantes).</p></div>
 <div class="card">${R.length?`<div class="scroll"><table class="stack"><thead><tr><th>Dossier</th><th>Adhérent</th><th>Déposé</th><th>Statut</th><th>Documents</th></tr></thead><tbody>${R.slice(0,a.n).map(d=>`<tr><td><b>${esc(d.id)}</b></td><td>${esc(fullName(d))}<br><span class="hint">WTW ${esc(d.adherent.wtw)}</span></td><td>${fmtD(d.createdAt)}</td><td>${statutBadge(d)}</td><td><span class="row" style="margin:0"><button class="btn ghost sm" data-act="dlar" data-id="${d.id}">Accusé</button><button class="btn ghost sm" data-act="fiche" data-id="${d.id}">Fiche d’audit</button><button class="btn ghost sm" data-act="zip1" data-id="${d.id}">ZIP</button></span></td></tr>`).join('')}</tbody></table></div>${R.length>a.n?`<div class="row"><button class="btn ghost" data-act="more">Afficher 100 de plus</button></div>`:''}`:'<p class="empty">Aucun dossier ne correspond à la recherche.</p>'}</div>`};

/* paramètres */
V.parametres=()=>{const p=S.params,g=p.grille||{},ro=!S.canEdit;const L=p.logos||{};const nd=all().filter(d=>d.demo).length;
 return `<section class="head"><div><h1>Paramètres de la campagne</h1><p class="lead">Délais, volumes attendus, contrôle du numéro WTW, grille de cotisation et logos de l’accusé de réception.</p></div></section>
 ${ro?'<div class="note warn">Seuls les administrateurs peuvent modifier ces paramètres.</div>':''}
 <form class="card" id="fparams" novalidate><div class="grid2">
 <div class="fld"><label for="p1">Date et heure limite de dépôt</label><input id="p1" type="datetime-local" name="dateLimite" value="${esc(p.dateLimite)}"></div>
 <div class="fld"><label for="p2">Nombre d’assurés attendus</label><input id="p2" type="number" name="attendus" min="0" value="${esc(p.attendus)}"></div>
 <div class="fld"><label for="p3">Format du n° WTW (expression régulière)</label><input id="p3" type="text" name="wtwRegex" value="${esc(p.wtwRegex)}"><p class="hint">Par défaut : 5 à 20 lettres, chiffres, tirets ou barres.</p></div>
 <div class="fld"><label for="p4">Exemple de n° WTW affiché aux assurés</label><input id="p4" type="text" name="wtwExemple" value="${esc(p.wtwExemple)}"></div>
  <div class="fld"><label for="p8">Alerte : non pris en charge après (jours)</label><input id="p8" type="number" name="seuilPriseEnCharge" min="1" value="${esc(p.seuilPriseEnCharge)}"></div>
 <div class="fld"><label for="p9">Alerte : compléments non reçus après (jours)</label><input id="p9" type="number" name="seuilComplement" min="1" value="${esc(p.seuilComplement)}"></div>
 </div><h3 style="margin:24px 0 4px">Grille des primes ASMAR (FCFA)</h3><p class="hint" style="margin:0 0 10px">Grille Mu2S en vigueur depuis le 01/01/2021. Au-delà de 4 personnes, le dossier est signalé « hors grille ».</p><div class="scroll"><table><thead><tr><th>Personnes par famille</th>${CATS.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${GROWS.map((r,i)=>`<tr><td>${r}</td>${CATS.map(([c,l])=>`<td><input type="number" min="0" name="g.${c}.${i}" value="${esc((g[c]||[])[i]??'')}" aria-label="${l}, ${r}" style="min-width:120px"></td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="row"><button class="btn" type="submit" ${ro?'disabled':''}>Enregistrer les paramètres</button></div></form>
 <section class="card"><h2>Logos de l’accusé de réception</h2><p class="hint">PNG ou JPG, fond clair de préférence. Ils s’affichent dans l’en-tête des PDF.</p><div class="grid2" style="margin-top:12px">${[['arecie','ARECIE',LOGO_ARECIE],['mu2s','Mutuelle Mu2S',LOGO_MU2S],['asmar','ASMAR','']].map(([k,l,def])=>`<div class="member"><b>${l}</b><div class="thumbs">${L[k]||def?`<div class="th logo"><img src="${esc(L[k]?L[k].url:def)}" alt="Logo ${l}"></div>${L[k]?'':'<span class="hint">Logo fourni par défaut</span>'}`:'<span class="hint">Aucun logo</span>'}</div><div class="row">${!ro?`<label class="btn ghost sm file">Choisir<input type="file" accept="image/png,image/jpeg,image/webp" data-logo="${k}"></label>`:''}${L[k]&&!ro?`<button class="btn ko sm" data-act="rmlogo" data-k="${k}">Retirer</button>`:''}</div></div>`).join('')}</div></section>
 <section class="card"><h2>Formation des agents</h2><p>Chargez 12 dossiers fictifs (marqués « Démo ») pour s’exercer au contrôle, à la transmission et à la remise des cartes, puis supprimez-les avant l’exploitation réelle.</p><div class="row"><button class="btn ghost" data-act="demo" ${ro?'disabled':''}>Charger les dossiers de démonstration</button>${nd?`<button class="btn ko" data-act="undemo">Supprimer les ${nd} dossiers de démonstration</button>`:''}</div></section>
 <section class="card"><h2>État de la plateforme</h2><dl class="kv"><dt>Connecté(e)</dt><dd>${esc(S.me)} · ${esc(S.role||'')}</dd><dt>Données</dt><dd>${S.mode==='erreur'?'Connexion perdue':'Supabase, mises à jour en temps réel'}</dd><dt>Pièces</dt><dd>Stockage privé chiffré, consultées par liens temporaires</dd><dt>Journal d’audit</dt><dd>Ajout seul (non modifiable)</dd><dt>Dossiers enregistrés</dt><dd>${S.dossiers.size}</dd></dl></section>`};

/* ---------- rendu ---------- */
function renderTop(){const late=isLate(),dl=deadline();const days=Math.ceil(Math.abs(dl-now())/864e5);
 $('#chips').innerHTML=`<span class="chip ${late?'late':''}">${late?`Date limite dépassée depuis ${Math.floor((now()-dl)/864e5)} j`:`J-${days} · limite le ${fmtLong(dl)}`}</span>${S.role?`<span class="chip"><i class="dot" style="background:${S.mode==='erreur'?'#ff5252':'#ffc107'}"></i>${esc(S.me)}</span><button type="button" class="chip" data-act="logout" style="background:none;cursor:pointer">Déconnexion</button>`:`<a class="chip" href="#connexion">Espace agents</a>`}<a class="chip" href="/">Assistant ARECIE</a>`;
 const ard=S.view==='ar'&&S.dossiers.get(S.arg);let role=ard&&ard.canalDepot==='en_ligne'?'assure':ROLEOF[S.view]||'assure';const allowed=tabsAllowed();if(!allowed.includes(role))role='assure';const todo=[...S.dossiers.values()].filter(d=>d.statut<=2).length;
 $('#tabs').innerHTML=NAV.filter(n=>allowed.includes(n.r)).map(n=>`<a href="#${n.v[0][0]}" ${n.r===role?'aria-current="page"':''}>${n.l}${n.r==='gestion'&&todo?`<span class="cnt">${todo}</span>`:''}</a>`).join('');
 const nav=NAV.find(n=>n.r===role);$('#subnav').innerHTML=`<div>${nav.v.map(([v,l])=>`<a href="#${v}" ${v===S.view?'aria-current="page"':''}>${l}</a>`).join('')}</div>`;
 $('#banner').innerHTML=S.mode==='erreur'?`<div class="note ko" style="margin:0">Connexion au serveur impossible. Vérifiez votre connexion Internet puis rechargez la page.</div>`:''}
function render(){renderTop();const f=V[S.view]||V.deposer;$('#main').innerHTML=f();after()}
async function after(){if(S.view==='ar'){const d=S.dossiers.get(S.arg);const box=$('#qr');if(d&&box&&!box.firstChild){try{const c=await qrCanvas(verifUrl(d),440);box.replaceChildren(c)}catch{box.textContent='QR indisponible'}}}
 if(S.view==='controle'){const d=S.dossiers.get(S.arg);if(d&&await ensureUrls(Object.values(d.pieces||{}).flatMap(c=>c.files||[])))render()}}
async function resolveNames(){return false}
const typing=()=>{const a=document.activeElement;return a&&$('#main').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='radio'};
function onData(){if(['deposer','guichet','complement'].includes(S.view)){renderTop();return}if(typing()||S.modal){S.pending=true;renderTop();return}render()}
document.addEventListener('focusout',()=>setTimeout(()=>{if(S.pending&&!typing()&&!S.modal){S.pending=false;render()}},150));
function route(){const h=decodeURIComponent(location.hash.slice(1));const m=h.match(/^(ar|controle|complement|verif)-(asmar-2027-[a-z0-9]+)(?:-([a-z0-9]+))?$/);
 if(m){S.view=m[1];S.arg=m[2].toUpperCase();S.arg2=m[3]||''}else{S.view=V[h]&&!['ar','controle','complement','verif'].includes(h)?h:'deposer';S.arg='';S.arg2=''}
 if(!tabsAllowed().includes(ROLEOF[S.view]||'assure')&&!(S.view==='ar'&&S.dossiers.has(S.arg))){S.next=location.hash.slice(1);S.view=S.role?'deposer':'connexion'}
 if(S.view!=='controle')S.ko=null;render();window.scrollTo(0,0)}
addEventListener('hashchange',route);

/* ---------- actions ---------- */
const A={};
A.addm=b=>{const F=curForm();F.membres.push({id:'m'+(F.seq++),lien:b.dataset.lien,nom:'',prenoms:'',cmu:'',enrolCMU:false,ad:''});render()};
A.delm=b=>{const F=curForm();const id=b.dataset.id;F.membres=F.membres.filter(m=>m.id!==id);delete F.pieces['photo_'+id];delete F.pieces['cmuB_'+id];render()};
A.rmf=b=>{const F=curForm();const s=F.pieces[b.dataset.k];const [f]=s.files.splice(+b.dataset.i,1);if(f)URL.revokeObjectURL(f.prev);render()};
A.allcanal=b=>{const F=curForm();ensurePieces(F);Object.values(F.pieces).forEach(s=>s.canal=b.dataset.c);render()};
A.crmf=b=>{const s=S.cpl.p[b.dataset.k];s.files.splice(+b.dataset.i,1);render()};
A.dlar=b=>dlAR(b.dataset.id);A.fiche=b=>dlFiche(b.dataset.id);
A.copy=async b=>{const d=S.dossiers.get(b.dataset.id);try{await navigator.clipboard.writeText(msgAR(d));toast('Récapitulatif copié.')}catch{toast('Copie impossible dans cette vue.')}};
A.filt=b=>{S.filt=b.dataset.k;render()};
A.open=b=>go('controle-'+idHash(b.dataset.id));
A.view=b=>{S.vw={id:S.arg,k:b.dataset.k,i:+b.dataset.i};S.zoom=1;S.rot=0;render()};
A.zoom=b=>{S.zoom=Math.min(3,Math.max(.5,(S.zoom||1)+(+b.dataset.z)*.25));const i=$('#vimg');if(i)i.style.transform=`scale(${S.zoom}) rotate(${S.rot||0}deg)`};
A.rot=()=>{S.rot=((S.rot||0)+90)%360;const i=$('#vimg');if(i)i.style.transform=`scale(${S.zoom||1}) rotate(${S.rot}deg)`};
A.q=(b,e)=>{const k=S.arg+b.dataset.k;const d=S.dossiers.get(S.arg);const a=[...(S.checks[k]||(d.pieces[b.dataset.k]||{}).checks||[])];a[+b.dataset.i]=b.checked;S.checks[k]=a;e.stopPropagation()};
A.take=()=>{const d=S.dossiers.get(S.arg);save(d.id,{statut:2,gestionnaire:S.uid||''},'Dossier pris en charge pour vérification')};
A.okp=b=>{const d=S.dossiers.get(S.arg),k=b.dataset.k,c=d.pieces[k]||{};const p=piecesFor(d).find(x=>x.k===k);
 if(c.canal==='attente'){toast('Pièce non fournie : marquez-la « Non conforme ».');return}
 const ck=S.checks[d.id+k]||c.checks||[];if(QS[p.t].some((_,i)=>!ck[i])){toast('Cochez les points de contrôle avant de déclarer la pièce conforme.');return}
 const patch={pieces:{[k]:{verif:'ok',motif:'',commentaire:'',checks:QS[p.t].map(()=>true),verifPar:S.uid||'',verifAt:now().toISOString()}}};if(d.statut===1){patch.statut=2;patch.gestionnaire=S.uid||''}
 save(d.id,patch,`Pièce « ${p.label} » : conforme`)};
A.kop=b=>{S.ko=b.dataset.k;render();$('#kom')?.focus()};A.kocancel=()=>{S.ko=null;render()};
A.kosave=b=>{const d=S.dossiers.get(S.arg),k=b.dataset.k;const p=piecesFor(d).find(x=>x.k===k);const motif=$('#kom').value,com=$('#koc').value.trim();if(motif.startsWith('Autre')&&!com){toast('Précisez le motif dans le commentaire.');return}
 S.ko=null;const patch={pieces:{[k]:{verif:'ko',motif,commentaire:com,verifPar:S.uid||'',verifAt:now().toISOString()}}};if(d.statut===1){patch.statut=2;patch.gestionnaire=S.uid||''}
 save(d.id,patch,`Pièce « ${p.label} » : non conforme (${motif})`)};
A.conclude=()=>{const d=S.dossiers.get(S.arg);const L=piecesFor(d);const ko=L.filter(p=>(d.pieces[p.k]||{}).verif==='ko'),pend=L.filter(p=>!(d.pieces[p.k]||{}).verif);
 if(ko.length){if(d.statut!==3)save(d.id,{statut:3},`Pièces complémentaires requises (${ko.length}) · assuré à notifier`);openMsg(S.dossiers.get(d.id));return}
 if(pend.length){toast(`${pend.length} pièce${pend.length>1?'s restent':' reste'} à contrôler.`);return}
 save(d.id,{statut:4},'Dossier validé : toutes les pièces sont conformes');toast('Dossier validé.')};
A.msg=()=>openMsg(S.dossiers.get(S.arg));
function relance(d){const ko=piecesFor(d).filter(p=>(d.pieces[p.k]||{}).verif==='ko');return `Bonjour ${d.adherent.prenoms} ${d.adherent.nom},\nVotre dossier de renouvellement ASMAR 2027 n° ${d.id} a été examiné. Pour le compléter, merci de fournir :\n${ko.map(p=>{const c=d.pieces[p.k];return `• ${p.label} : ${c.motif}${c.commentaire?` (${c.commentaire})`:''}`}).join('\n')}\n\nVous n’avez pas à tout recommencer :\n- en ligne : ${complementUrl(d)}\n- ou par WhatsApp / au guichet Mu2S en rappelant votre n° de dossier.\n\nARECIE · Mutuelle Mu2S`}
function openMsg(d){S.modal={t:'msg',id:d.id,txt:relance(d)};renderModal()}
A.selall=b=>{const set=b.dataset.s==='v'?S.selV:S.selT;const L=byStat(b.dataset.s==='v'?4:5);if(b.checked)L.forEach(d=>set.add(d.id));else set.clear();render()};
A.sel=b=>{const set=b.dataset.s==='v'?S.selV:S.selT;b.checked?set.add(b.dataset.id):set.delete(b.dataset.id);render()};
A.mkbrd=async()=>{const ids=[...S.selV];if(!ids.length)return;let n=S.bordereaux.size+1,id;do{id='BRD-2027-'+String(n++).padStart(3,'0')}while(S.bordereaux.has(id));
 const b={id,createdAt:now().toISOString(),uid:S.uid||'',dossiers:ids};S.bordereaux.set(id,b);enqueue('b/'+id,async()=>{const {error}=await sb.from('rnv_bordereaux').insert({id,dossiers:ids});if(error)toast('Bordereau non enregistré : '+error.message)});
 ids.forEach(x=>save(x,{statut:5,bordereau:id},`Intégré au bordereau ${id} · transmis à WTW`));S.selV.clear();render();toast(`Bordereau ${id} créé.`);exportBrd(id)};
A.xbrd=b=>exportBrd(b.dataset.id);
A.cartes=()=>{const ids=[...S.selT];ids.forEach(x=>save(x,{statut:6,carteAt:now().toISOString()},'Carte 2027 émise, disponible pour distribution'));S.selT.clear();render();toast(`${ids.length} carte${ids.length>1?'s':''} marquée${ids.length>1?'s':''} émise${ids.length>1?'s':''}.`)};
A.remise=b=>{const d=S.dossiers.get(b.dataset.id);S.modal={t:'remise',id:d.id,nom:fullName(d),qualite:'Assuré lui-même'};renderModal()};
A.ast=b=>{S.arch.st=b.dataset.k;S.arch.n=100;render()};A.more=()=>{S.arch.n+=100;render()};
A.xls=()=>exportBenef('xlsx');A.csv=()=>exportBenef('csv');A.zipd=()=>zipDossiers(archFilter());A.zipp=()=>zipPhotos(archFilter());A.zip1=b=>zipDossiers([S.dossiers.get(b.dataset.id)]);
A.rmlogo=b=>{const L={...(S.params.logos||{})};delete L[b.dataset.k];saveParams({...S.params,logos:L})};
A.demo=async()=>{busy('Chargement des dossiers de démonstration…');try{const D=await demoData();const {error}=await sb.from('rnv_dossiers').insert(D.map(d=>({id:d.id,data:d})));if(error)throw error;await loadDossiers();busy('');render();toast('12 dossiers de démonstration chargés.')}catch(e){busy('');toast('Chargement impossible : '+(e.message||'erreur'))}};
A.undemo=async()=>{busy('Suppression…');const {error}=await sb.from('rnv_dossiers').delete().eq('demo',true);busy('');if(error){toast('Suppression impossible.');return}await loadDossiers();render();toast('Dossiers de démonstration supprimés.')};
A.logout=async()=>{await sb.auth.signOut();location.hash='deposer';location.reload()};
A.cplsend=async()=>{const r=S.pub['c|'+S.arg+'|'+S.arg2];const d=r&&r.dossier;if(!d)return;const ko=piecesFor(d).filter(p=>(d.pieces[p.k]||{}).verif==='ko');
 for(const p of ko){const s=S.cpl.p[p.k];if(s.canal==='numerique'&&!s.files.length){toast(`${p.label} : ajoutez le fichier ou choisissez un autre mode de remise.`);return}}
 try{busy('Préparation…');const pieces={},blobs={};for(const p of ko){const s=S.cpl.p[p.k];const bl=[];if(s.canal==='numerique')for(const f of s.files)bl.push(await prep(f.file));blobs[p.k]=bl;pieces[p.k]={canal:s.canal,sous:s.sous||'',files:bl.map(b=>({name:b.name||'piece.jpg',type:b.type||'image/jpeg',size:b.size}))}}
  const body={id:d.id,t:S.arg2,pieces};const ini=await api('/api/renouvellement/complement',{step:'init',...body});await sendSlots(ini.slots,blobs);
  busy('Enregistrement…');await api('/api/renouvellement/complement',{step:'final',...body,ticket:ini.ticket});
  S.cpl=null;delete S.pub['c|'+S.arg+'|'+S.arg2];busy('');toast('Compléments envoyés. Votre dossier repasse en vérification.');go('verif-'+idHash(d.id)+'-'+(d.empreinte||'').slice(0,10).toLowerCase())}
 catch(e){busy('');toast(e.message||'Envoi impossible. Réessayez.')}};

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const f=A[b.dataset.act];if(!f)return;if(b.tagName!=='INPUT')e.preventDefault();f(b,e)});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.f&&t.type!=='checkbox'){setField(curForm(),t.dataset.f,t.value)}
 else if(t.dataset.q){S.q=t.value;clearTimeout(S.tq);S.tq=setTimeout(()=>{const pos=t.selectionStart;render();const n=$('#vq');if(n){n.focus();n.setSelectionRange(pos,pos)}},250)}
 else if(t.dataset.aq){S.arch[t.dataset.aq]=t.value;S.arch.n=100;if(t.type==='search'){clearTimeout(S.ta);S.ta=setTimeout(()=>{const pos=t.selectionStart;render();const n=$('#aq');if(n){n.focus();n.setSelectionRange(pos,pos)}},250)}else render()}});
document.addEventListener('change',async e=>{const t=e.target,F=curForm();
 if(t.dataset.f&&t.type==='checkbox'){setField(F,t.dataset.f,t.checked);if(t.dataset.f!=='confirmWtw')render()}
 else if(t.dataset.f&&t.type==='radio'){setField(F,t.dataset.f,t.value);render()}
 else if(t.dataset.canal){F.pieces[t.dataset.canal].canal=t.value;render()}
 else if(t.dataset.sous){F.pieces[t.dataset.sous].sous=t.value}
 else if(t.dataset.ccanal){S.cpl.p[t.dataset.ccanal].canal=t.value;render()}
 else if(t.dataset.up||t.dataset.cup){const k=t.dataset.up||t.dataset.cup;const s=t.dataset.up?F.pieces[k]:S.cpl.p[k];const max=k.startsWith('photo_')?2:5;const files=[...t.files];
  for(const f of files){if(s.files.length>=max){toast(k.startsWith('photo_')?'Deux photos maximum par bénéficiaire.':'Cinq fichiers maximum par pièce.');break}if(f.size>20e6){toast('Fichier trop volumineux (20 Mo maximum).');continue}if(!/^image\/|pdf/.test(f.type)){toast('Format accepté : photo (JPG, PNG) ou PDF.');continue}s.files.push({file:f,name:f.name,type:f.type,prev:URL.createObjectURL(f)})}render();document.getElementById('p-'+k)?.scrollIntoView({block:'nearest'})}
 else if(t.dataset.logo){const f=t.files[0];if(!f)return;try{busy('Envoi du logo…');const path=`logos/${t.dataset.logo}-${Date.now()}.${extOf(f)}`;const {error}=await sb.storage.from('rnv-public').upload(path,f,{contentType:f.type});if(error)throw error;const url=sb.storage.from('rnv-public').getPublicUrl(path).data.publicUrl;busy('');logoCache=null;saveParams({...S.params,logos:{...(S.params.logos||{}),[t.dataset.logo]:{url,path}}})}catch(err){busy('');toast('Envoi du logo impossible.')}}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='depot')submitForm();
 else if(f.id==='fsuivi'){const id=$('#s-id').value.trim().toUpperCase().replace(/\s+/g,''),w=$('#s-wtw').value.trim().toUpperCase().replace(/\s+/g,'');S.suivi={id,wtw:w,wait:true};render();api(`/api/renouvellement/public?op=suivi&id=${encodeURIComponent(id)}&wtw=${encodeURIComponent(w)}`).then(j=>{S.suivi={id,wtw:w,d:j.dossier}}).catch(()=>{S.suivi={id,wtw:w,d:null}}).finally(render)}
 else if(f.id==='flogin'){busy('Connexion…');sb.auth.signInWithPassword({email:$('#le').value.trim(),password:$('#lp').value}).then(async({error})=>{if(error){busy('');toast('Adresse email ou mot de passe incorrect.');return}await loadStaff();S.mode='equipe';busy('');if(!S.role){toast('Ce compte n’a pas encore de rôle. Contactez l’administrateur.');render();return}go(S.next||(S.role==='agent'?'guichet':S.role==='gestionnaire'?'verification':'pilotage'))})}
 else if(f.id==='fparams'){const fd=new FormData(f),p={...S.params,grille:clone(S.params.grille||DEF.grille)};for(const[k,v]of fd.entries()){if(k.startsWith('g.')){const[,c,i]=k.split('.');(p.grille[c]=p.grille[c]||[])[+i]=+v||0}else p[k]=['attendus','seuilPriseEnCharge','seuilComplement'].includes(k)?+v:v}try{new RegExp(p.wtwRegex)}catch{toast('Expression régulière WTW invalide.');return}saveParams(p)}});
function saveParams(p){S.params=p;logoCache=null;render();if(!S.canEdit){toast('Seuls les administrateurs peuvent enregistrer les paramètres.');return}enqueue('cfg',async()=>{const {error}=await sb.from('rnv_params').update({data:clone(p)}).eq('id',1);if(error){toast('Paramètres non enregistrés : '+error.message);return}toast('Paramètres enregistrés.')})}

/* ---------- modales ---------- */
function renderModal(){const m=S.modal,box=$('#modal');if(!m){box.innerHTML='';return}const d=S.dossiers.get(m.id);
 if(m.t==='msg')box.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div><h2 id="mt">Message de relance · ${esc(d.id)}</h2><p class="hint">Message prêt à envoyer. Modifiez-le si besoin.</p><textarea id="mtxt" style="min-height:280px;font-size:16px">${esc(m.txt)}</textarea>
 <div class="row"><a class="btn" id="mwa" href="https://wa.me/${waNum(d.adherent.tel)}?text=${encodeURIComponent(m.txt)}" target="_blank" rel="noopener">Ouvrir dans WhatsApp</a><button class="btn ghost" data-m="copy">Copier (SMS / email)</button><button class="btn ghost" data-m="close">Fermer</button></div>
 <p class="hint">Téléphone : ${esc(d.adherent.tel)}${d.adherent.email?` · email : ${esc(d.adherent.email)}`:''}</p></div></div>`;
 else if(m.t==='remise')box.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div><h2 id="mt">Remise de la carte 2027 · ${esc(d.id)}</h2><p class="lead">${esc(fullName(d))} · ${compo(d)}</p>
 <div class="grid2" style="margin-top:14px"><div class="fld"><label for="rn">Carte retirée par</label><input id="rn" type="text" value="${esc(m.nom)}"></div><div class="fld"><label for="rq">Qualité</label><select id="rq">${['Assuré lui-même','Conjoint','Enfant','Mandataire (procuration)'].map(q=>`<option ${q===m.qualite?'selected':''}>${q}</option>`).join('')}</select></div></div>
 <p class="lbl" style="margin-top:14px">Signature (émargement numérique)</p><canvas class="sig" id="sig" aria-label="Zone de signature"></canvas><div class="row"><button class="btn ghost sm" data-m="clear">Effacer</button></div>
 <div class="row"><button class="btn ok" data-m="remise">Confirmer la remise et archiver</button><button class="btn ghost" data-m="close">Annuler</button></div></div></div>`;
 if(m.t==='remise')sigPad($('#sig'));}
function sigPad(c){const r=c.getBoundingClientRect();c.width=r.width*2;c.height=r.height*2;const x=c.getContext('2d');x.scale(2,2);x.lineWidth=2.4;x.lineCap='round';x.strokeStyle='#111';let on=false;S.sigDirty=false;
 c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(e.offsetX,e.offsetY)};c.onpointermove=e=>{if(!on)return;x.lineTo(e.offsetX,e.offsetY);x.stroke();S.sigDirty=true};c.onpointerup=()=>on=false}
$('#modal').addEventListener('click',async e=>{const b=e.target.closest('[data-m]');if(!b){if(e.target.classList.contains('modal')){S.modal=null;renderModal();if(S.pending){S.pending=false;render()}}return}const m=S.modal,a=b.dataset.m;
 if(a==='close'){S.modal=null;renderModal();if(S.pending){S.pending=false;render()}}
 else if(a==='copy'){try{await navigator.clipboard.writeText($('#mtxt').value);toast('Message copié.')}catch{toast('Copie impossible dans cette vue.')}}
 else if(a==='clear'){const c=$('#sig');c.getContext('2d').clearRect(0,0,c.width,c.height);S.sigDirty=false}
 else if(a==='remise'){const nom=$('#rn').value.trim(),q=$('#rq').value;if(!nom){toast('Indiquez qui retire la carte.');return}if(!S.sigDirty){toast('La signature est nécessaire pour l’émargement.');return}
  busy('Enregistrement de l’émargement…');const src=$('#sig');const sm=document.createElement('canvas');sm.width=480;sm.height=Math.round(480*src.height/src.width);const sx=sm.getContext('2d');sx.fillStyle='#fff';sx.fillRect(0,0,sm.width,sm.height);sx.drawImage(src,0,0,sm.width,sm.height);let sig=sm.toDataURL('image/png');
  try{const blob=await new Promise(r=>sm.toBlob(r,'image/png'));sig={path:await uploadStaff(`${m.id}/remise/signature-${Date.now()}.png`,blob,'image/png')}}catch{}
  busy('');S.modal=null;renderModal();save(m.id,{statut:7,remise:{at:now().toISOString(),par:S.uid||'',nom,qualite:q,sig}},`Carte remise à ${nom} (${q}) avec émargement · dossier clôturé et archivé`);toast('Carte remise, dossier archivé.')}});
$('#modal').addEventListener('input',e=>{if(e.target.id==='mtxt'){S.modal.txt=e.target.value;const a=$('#mwa'),d=S.dossiers.get(S.modal.id);if(a)a.href=`https://wa.me/${waNum(d.adherent.tel)}?text=${encodeURIComponent(e.target.value)}`}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&S.modal){S.modal=null;renderModal()}});

/* ---------- exports ---------- */
const BEN_H=['N° dossier','N° carte WTW','Matricule ASMAR','Catégorie','Prime attendue (FCFA)','Adhérent principal','Lien','Nom','Prénoms','N° ayant droit','N° CMU','Enrôlement CMU récent','Nouvel adhérent 2026','Téléphone','Email','Date de dépôt','Canal de dépôt','Hors délai','Étape','Bordereau'];
const benRows=L=>L.flatMap(d=>d.membres.map(m=>{const pr=prime(d.adherent.categorie,d.membres.length);return [d.id,d.adherent.wtw||'En attente',d.adherent.matricule,CATL[d.adherent.categorie]||'',pr?(pr.hors?'Hors grille':pr.v):'',fullName(d),m.lien,m.nom,m.prenoms,m.id==='m0'?(d.adherent.wtw||''):(m.ad||''),m.cmu||'',m.enrolCMU?'Oui':'Non',d.nouvel2026?'Oui':'Non',d.adherent.tel,d.adherent.email||'',fmtD(d.createdAt),d.canalDepot==='guichet'?'Guichet':'En ligne',d.horsDelai?'Oui':'Non',STEPS[d.statut],d.bordereau||'']}));
const csvCell=v=>{v=String(v??'');return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
async function xlsxBuf(sheets){const X=await lib('xlsx');const wb=X.utils.book_new();sheets.forEach(([name,rows])=>{const ws=X.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map((_,i)=>({wch:Math.min(40,Math.max(10,...rows.slice(0,200).map(r=>String(r[i]??'').length+2)))}));X.utils.book_append_sheet(wb,ws,name.slice(0,31))});return X.write(wb,{type:'array',bookType:'xlsx'})}
async function exportBenef(fmt){const L=archFilter().filter(d=>d.statut>=4);if(!L.length){toast('Aucun dossier validé dans la sélection.');return}const rows=[BEN_H,...benRows(L)];const stamp=dayKey(now());
 if(fmt==='csv'){await saveFile(`ASMAR_2027_beneficiaires_valides_${stamp}.csv`,'﻿'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'));return}
 try{busy('Préparation du fichier Excel…');const buf=await xlsxBuf([['Bénéficiaires validés',rows]]);busy('');await saveFile(`ASMAR_2027_beneficiaires_valides_${stamp}.xlsx`,buf)}catch{busy('');toast('Export Excel impossible.')}}
async function exportBrd(id){const b=S.bordereaux.get(id);if(!b)return;const L=(b.dossiers||[]).map(x=>S.dossiers.get(x)).filter(Boolean);
 try{busy('Préparation du bordereau…');const head=[['Bordereau d’envoi WTW',b.id],['Date',fmtDT(b.createdAt)],['Dossiers',L.length],['Bénéficiaires',L.reduce((n,d)=>n+d.membres.length,0)],[]];const buf=await xlsxBuf([[b.id,[...head,BEN_H,...benRows(L)]]]);busy('');await saveFile(`Bordereau_${b.id}.xlsx`,buf)}catch{busy('');toast('Export du bordereau impossible.')}}
async function blobOf(f){if(f.url){const r=await fetch(f.url);if(!r.ok)throw new Error('fetch');return r.blob()}return blobOfPath(f.path)}
async function addDossier(zip,d,root,missing){const wk=safe(d.adherent.wtw)||safe(d.id);const base=`${wk}_${safe(d.adherent.nom+' '+d.adherent.prenoms)}`;const fo=zip.folder(root+'/'+base);await resolveNames(d);
 fo.file(`01_Accuse_Reception_${d.id}.pdf`,(await arPDF(d)).output('arraybuffer'));
 const put=async(folder,list,name)=>{for(let i=0;i<list.length;i++){const f=list[i];const n=`${name}${list.length>1?'_'+(i+1):''}.${extOf(f)}`;try{folder.file(n,await blobOf(f))}catch{missing.push(`${base}/${n}`)}}};
 const pc=k=>(d.pieces[k]||{files:[]});const off=[];piecesFor(d).forEach(p=>{const c=pc(p.k);if(c.canal!=='numerique')off.push(`${p.label} : ${CANAL[c.canal]}`)});
 await put(fo,pc('recu').files||[],'02_Recu_Cotisation_WTW');await put(fo,pc('certif').files||[],'03_Certificat_Vie_CNPS');
 const ph=fo.folder('04_Photos_Beneficiaires');for(const m of d.membres){const L=pc('photo_'+m.id).files||[];for(let i=0;i<L.length;i++){const n=`${wk}_${safe(m.nom)}_${safe(m.prenoms)}_Photo${i+1}.${extOf(L[i])}`;try{ph.file(n,await blobOf(L[i]))}catch{missing.push(`${base}/04_Photos_Beneficiaires/${n}`)}}}
 if(d.nouvel2026||d.membres.some(m=>m.enrolCMU)){const cm=fo.folder('05_Justificatifs_CMU');await put(cm,pc('cmuA').files||[],'Justificatif_CMU_nouvel_adherent_2026');for(const m of d.membres.filter(x=>x.enrolCMU))await put(cm,pc('cmuB_'+m.id).files||[],`CMU_${safe(m.nom)}_${safe(m.prenoms)}`)}
 fo.file('06_Fiche_Tracabilite_Audit.pdf',(await fichePDF(d)).output('arraybuffer'));
 if(off.length)fo.file('00_Pieces_hors_plateforme.txt',`Pièces non numérisées pour ${d.id} :\r\n${off.join('\r\n')}\r\n`)}
async function zipDossiers(L){L=L.filter(Boolean);if(!L.length){toast('Aucun dossier dans la sélection.');return}
 try{const JSZip=await lib('zip');await lib('jspdf');await lib('qr');const zip=new JSZip(),missing=[];const root='ARCHIVES_ASMAR_2027';
  for(let i=0;i<L.length;i++){busy(`Classement des dossiers ${i+1}/${L.length}…`);await addDossier(zip,L[i],root,missing)}
  if(missing.length)zip.file(root+'/FICHIERS_INACCESSIBLES.txt',missing.join('\r\n'));
  const blob=await zip.generateAsync({type:'blob'},m=>busy(`Compression ${Math.round(m.percent)} %`));busy('');
  await saveFile(L.length===1?`${L[0].id}_${safe(L[0].adherent.nom)}.zip`:`ARCHIVES_ASMAR_2027_${L.length}_dossiers_${dayKey(now())}.zip`,blob)}
 catch(e){busy('');toast('Création du ZIP impossible.')}}
async function zipPhotos(L){L=L.filter(d=>d.statut>=4);if(!L.length){toast('Aucun dossier validé dans la sélection.');return}
 try{const JSZip=await lib('zip');const zip=new JSZip(),root='PHOTOS_CARTES_ASMAR_2027',dir=zip.folder(root),todo=[['N° dossier','N° WTW','Bénéficiaire','Lien','Photos','Remise']];let n=0;
  for(let i=0;i<L.length;i++){const d=L[i];busy(`Photos ${i+1}/${L.length}…`);for(const m of d.membres){const c=d.pieces['photo_'+m.id]||{files:[],canal:'attente'};const fs=c.files||[];
   for(let j=0;j<fs.length;j++){try{dir.file(`${safe(d.adherent.wtw)||safe(d.id)}_${safe(m.nom)}_${safe(m.prenoms)}_Photo${j+1}.${extOf(fs[j])}`,await blobOf(fs[j]));n++}catch{}}
   if(fs.length<2)todo.push([d.id,d.adherent.wtw,`${m.nom} ${m.prenoms}`,m.lien,fs.length,CANAL[c.canal]])}}
  if(todo.length>1)dir.file('photos_a_recuperer_hors_plateforme.csv','﻿'+todo.map(r=>r.map(csvCell).join(';')).join('\r\n'));
  const blob=await zip.generateAsync({type:'blob'},m=>busy(`Compression ${Math.round(m.percent)} %`));busy('');
  await saveFile(`${root}_${dayKey(now())}.zip`,blob);toast(`${n} photo${n>1?'s':''} renommée${n>1?'s':''}${todo.length>1?` · ${todo.length-1} bénéficiaire(s) avec photos hors plateforme`:''}.`)}
 catch{busy('');toast('Création du ZIP impossible.')}}

/* ---------- démonstration ---------- */
async function demoData(){const P=[['KOUAMÉ','Jean',[['Conjoint','KOUAMÉ','Adjoua Marie']],0],['KONÉ','Aminata',[],0],['YAO','Kouassi Bernard',[['Conjoint','YAO','Affoué Hélène'],['Enfant','YAO','Kouadio Éric']],1],['TOURÉ','Mariam',[],0],['N’GUESSAN','Akissi Pauline',[['Conjoint','N’GUESSAN','Konan Joseph']],0],['BAMBA','Seydou',[['Conjoint','BAMBA','Fatoumata'],['Conjoint','BAMBA','Awa']],1],['KOFFI','Adjoua Thérèse',[],0],['DIALLO','Ibrahima',[['Enfant','DIALLO','Mamadou']],0],['ASSI','Marcel',[['Conjoint','ASSI','Lucie']],0],['OUATTARA','Fatou',[],1],['GNAGNÉ','Paul',[['Conjoint','GNAGNÉ','Rose']],0],['TANOH','Élise',[],0]];
 const st=[1,1,2,3,3,4,4,5,5,6,7,2],out=[];
 for(let i=0;i<P.length;i++){const [nom,pr,fam,n26]=P[i];const t=new Date(2026,10,3+i*2,8+i%6,10+i*3);const late=i===11;if(late)t.setTime(now().getTime()-36e5*20);
  const membres=[{id:'m0',lien:'Adhérent',nom:nom,prenoms:pr,cmu:n26?'CI'+(10000000+i*7919):'',enrolCMU:false},...fam.map((f,j)=>({id:'m'+(j+1),lien:f[0],nom:f[1],prenoms:f[2],cmu:n26?'CI'+(20000000+i*331+j):'',enrolCMU:!n26&&j===0&&i%4===0}))];
  const d={id:'ASMAR-2027-D'+String(i+1).padStart(3,'0'),createdAt:t.toISOString(),canalDepot:i%3?'guichet':'en_ligne',saisiPar:i%3?'demo':'',adherent:{categorie:['cadre','maitrise','employe'][i%3],nom,prenoms:pr,matricule:'RET-'+(4100+i*37),tel:'07 0'+(1+i%8)+' 2'+i+' 45 6'+i%10,email:'',wtw:'G1532-'+String(310+i*113).padStart(5,'0')},membres,nouvel2026:!!n26,confirmWtw:true,demo:true,token:'DEMO'+i,gestionnaire:st[i]>=2?'demo':'',bordereau:st[i]>=5?'BRD-DEMO-001':'',horsDelai:late};
  const list=piecesFor(d);d.pieces={};d.piecesDepot={};list.forEach((p,j)=>{const c=(i+j)%3===0?'whatsapp':'physique';d.pieces[p.k]={canal:c,files:[],sous:(sousOf(p.k)||[''])[0],verif:'',motif:'',commentaire:'',checks:[]};d.piecesDepot[p.k]=c});
  const H=[{at:t.toISOString(),uid:d.saisiPar,role:i%3?'Agent de guichet':'Assuré',action:'Dépôt enregistré · accusé de réception généré',st:1}];let tt=t.getTime();const add=(a,s)=>{tt+=864e5*(1+i%3);H.push({at:new Date(Math.min(tt,now().getTime()-6e5)).toISOString(),uid:'demo',role:'Gestionnaire',action:a,...(s?{st:s}:{})})};
  if(st[i]>=2)add('Dossier pris en charge pour vérification',2);
  if(st[i]>=3){list.forEach((p,j)=>{const bad=st[i]===3&&j===(i%2?0:list.length-1);Object.assign(d.pieces[p.k],bad?{verif:'ko',motif:i%2?'Numéro WTW absent du reçu':'Photo manquante pour un ayant droit',commentaire:''}:{verif:'ok',checks:QS[p.t].map(()=>true)},{verifPar:'demo',verifAt:new Date(tt).toISOString()})})}
  if(st[i]===3)add('Pièces complémentaires requises · assuré notifié',3);
  if(st[i]>=4)add('Dossier validé : toutes les pièces sont conformes',4);if(st[i]>=5)add('Intégré au bordereau BRD-DEMO-001 · transmis à WTW',5);if(st[i]>=6)add('Carte 2027 émise, disponible pour distribution',6);
  if(st[i]>=7){add('Carte remise à l’assuré avec émargement · dossier clôturé et archivé',7);d.remise={at:H[H.length-1].at,par:'demo',nom:`${nom} ${pr}`,qualite:'Assuré lui-même',sig:''}}
  d.historique=H;d.statut=st[i];d.statutAt=H[H.length-1].at;d.updatedAt=d.statutAt;d.empreinte=await empreinte(d);out.push(d)}
 if(!S.bordereaux.has('BRD-DEMO-001')){const b={id:'BRD-DEMO-001',createdAt:out[7].statutAt,uid:'demo',dossiers:out.filter(d=>d.bordereau).map(d=>d.id)};S.bordereaux.set(b.id,b);sb.from('rnv_bordereaux').insert({id:b.id,dossiers:b.dossiers}).then(()=>{})}
 return out}

/* ---------- démarrage ---------- */
V.connexion=()=>S.role?`<div class="note ok">Vous êtes connecté(e) : <b>${esc(S.me)}</b> (${esc(S.role)}). <a href="#${S.role==='agent'?'guichet':S.role==='gestionnaire'?'verification':'pilotage'}">Continuer</a></div>`:`<section class="head"><div><h1>Espace agents ARECIE / Mu2S</h1><p class="lead">Réservé aux agents de guichet, gestionnaires et administrateurs de la campagne.</p></div></section>
 <form class="card" id="flogin" novalidate style="max-width:560px"><div class="fld"><label for="le">Adresse email</label><input id="le" type="email" autocomplete="email"></div><div class="fld" style="margin-top:12px"><label for="lp">Mot de passe</label><input id="lp" type="password" autocomplete="current-password"></div><div class="row"><button class="btn" type="submit">Se connecter</button></div><p class="hint">Les comptes sont créés par l’administrateur de la campagne.</p></form>`;
async function loadParams(){const {data}=await sb.from('rnv_params').select('data').eq('id',1).maybeSingle();if(data&&data.data){S.params={...clone(DEF_PARAMS),...data.data};if(!S.params.grille||!S.params.grille.cadre)S.params.grille=clone(DEF_PARAMS.grille);logoCache=null}}
async function loadDossiers(){const m=new Map();for(let from=0;;from+=1000){const {data,error}=await sb.from('rnv_dossiers').select('id,data').order('id').range(from,from+999);if(error){S.mode='erreur';break}data.forEach(r=>m.set(r.id,r.data));if(data.length<1000)break}S.dossiers=m;
 const {data:b}=await sb.from('rnv_bordereaux').select('*');S.bordereaux=new Map((b||[]).map(x=>[x.id,{id:x.id,createdAt:x.created_at,uid:x.created_by,dossiers:x.dossiers}]))}
async function reloadOne(id){const {data}=await sb.from('rnv_dossiers').select('data').eq('id',id).maybeSingle();if(data)S.dossiers.set(id,data.data);else S.dossiers.delete(id);onData()}
let chan=null;
function subscribe(){if(chan)return;chan=sb.channel('rnv-dossiers').on('postgres_changes',{event:'*',schema:'public',table:'rnv_dossiers'},p=>{if(p.eventType==='DELETE'){if(p.old&&p.old.id)S.dossiers.delete(p.old.id)}else if(p.new&&p.new.data)S.dossiers.set(p.new.id,p.new.data);onData()})
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'rnv_bordereaux'},p=>{const x=p.new;S.bordereaux.set(x.id,{id:x.id,createdAt:x.created_at,uid:x.created_by,dossiers:x.dossiers});onData()}).subscribe()}
async function loadStaff(){const {data:{session}}=await sb.auth.getSession();if(!session){S.role=null;S.uid=null;return}S.uid=session.user.id;
 const {data:me}=await sb.from('rnv_staff').select('nom,role').eq('user_id',S.uid).maybeSingle();S.role=me?me.role:null;S.me=me?me.nom:(session.user.email||'');S.canEdit=S.role==='admin';
 if(S.role){const {data:team}=await sb.from('rnv_staff').select('user_id,nom');(team||[]).forEach(t=>S.names[t.user_id]=t.nom);await loadDossiers();subscribe()}}
$('#logos').innerHTML=`<img src="${LOGO_ARECIE}" alt="ARECIE"><img src="${LOGO_MU2S}" alt="Mutuelle Mu2S">`;
(async()=>{try{await loadParams();await loadStaff();if(S.mode!=='erreur')S.mode=S.role?'equipe':'public'}catch(e){console.error(e);S.mode='erreur'}route()})();
}
