/* Sidekin Labs · Promo: botão "Mais jogos" e pedido de avaliação da Play Store.
   Uso no jogo:
     SidekinPromo.moreGames()  abre a página da Sidekin Labs na Play Store
     SidekinPromo.good()       chame num momento bom (venceu a fase, derrotou o chefe);
                               depois de alguns momentos bons, em pelo menos 2 sessões,
                               mostra a janela de avaliação oficial do Google (uma vez a cada 90 dias)
     SidekinPromo.review()     pede a avaliação na hora (o Google decide se mostra)
   Botão no menu: por padrão entra ao lado do botão de idioma (#skLang), copiando a classe dele.
   Para outro lugar: window.SK_MORE_BTN={host:'#menu',before:'#x',cls:'btn',iconOnly:true,watch:true}
   Sem botão: window.SK_MORE_BTN=false
   Nativo: window.SidekinPromoNative (WebView próprio) ou Capacitor + @capacitor-community/in-app-review. */
(function(){
 'use strict';
 if(window.SidekinPromo)return;
 const URL='https://play.google.com/store/apps/developer?id=Sidekin+Labs';
 const lang=()=>String(window.SK_LANG||document.documentElement.getAttribute('data-sk-lang')||(function(){try{return localStorage.getItem('sk_lang')}catch(e){return''}})()||document.documentElement.lang||navigator.language||'en').slice(0,2).toLowerCase();
 const TT={pt:'Mais jogos',en:'More games',es:'Más juegos'};
 const label=()=>TT[lang()]||TT.en;
 const N=()=>window.SidekinPromoNative||null;
 const Cap=()=>window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()?window.Capacitor:null;
 const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,String(v))}catch(e){}}};
 /* sessões: conta uma por abertura do jogo */
 const sess=(+ls.get('sk_sess',0)||0)+1;ls.set('sk_sess',sess);
 function moreGames(){
   const n=N();if(n){try{n.moreGames();return}catch(e){}}
   const c=Cap(),pl=c&&c.Plugins&&c.Plugins.SidekinPromo;
   if(pl&&pl.moreGames){pl.moreGames().catch(()=>{location.href=URL});return}
   if(c){location.href=URL;return}
   try{window.open(URL,'_blank','noopener')}catch(e){location.href=URL}
 }
 function review(){
   const n=N();if(n){try{n.review();return true}catch(e){}}
   const c=Cap(),sp=c&&c.Plugins&&c.Plugins.SidekinPromo;
   if(sp&&sp.review){sp.review().catch(()=>{});return true}
   const p=c&&c.Plugins&&c.Plugins.InAppReview;
   if(p&&p.requestReview){p.requestReview().catch(()=>{});return true}
   return false;
 }
 const DAY=864e5;
 let lastGood=0;
 function good(){
   if(Date.now()-lastGood<10000)return false;lastGood=Date.now();
   const g=(+ls.get('sk_good',0)||0)+1;ls.set('sk_good',g);
   const last=+ls.get('sk_rev_at',0)||0;
   if(g<3||sess<2)return false;
   if(last&&Date.now()-last<90*DAY)return false;
   if(!N()&&!Cap())return false;
   ls.set('sk_rev_at',Date.now());
   setTimeout(review,1200);
   return true;
 }
 /* ---- botão no menu ---- */
 const ICON='<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden="true" style="vertical-align:-.2em;fill:currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><path d="M17.25 13.5a1 1 0 0 1 1 1v1.75H20a1 1 0 1 1 0 2h-1.75V20a1 1 0 1 1-2 0v-1.75H14.5a1 1 0 1 1 0-2h1.75V14.5a1 1 0 0 1 1-1z"/></svg>';
 let btn=null;
 function make(cfg,cls){
   const b=document.createElement('button');b.type='button';b.id='skMore';
   if(cls)b.className=cls;
   const icon=cfg.iconOnly!==false&&(cfg.iconOnly||!cfg.host);
   b.innerHTML=icon?ICON:ICON+' <span data-sk-more>'+label()+'</span>';
   b.setAttribute('aria-label',label());b.title=label();
   b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();moreGames()});
   return b;
 }
 function place(){
   const cfg=window.SK_MORE_BTN;
   if(cfg===false)return;
   if(document.getElementById('skMore'))return;
   if(cfg&&cfg.before&&!cfg.host){
     const ref=document.querySelector(cfg.before);if(!ref||!ref.parentNode)return;
     btn=make(Object.assign({iconOnly:false},cfg,{host:'x'}),cfg.cls||'');if(cfg.style)btn.style.cssText=cfg.style;ref.parentNode.insertBefore(btn,ref);return;
   }
   if(cfg&&cfg.host){
     const host=document.querySelector(cfg.host);if(!host)return;
     const ref=cfg.before?host.querySelector(cfg.before):null;
     btn=make(cfg,cfg.cls||'');
     if(ref&&ref.parentNode)ref.parentNode.insertBefore(btn,ref);else host.appendChild(btn);
     return;
   }
   /* padrão 1: copia o botão "Sem anúncios" (data-sk-extra) e entra antes dele, no mesmo estilo */
   const ads=document.querySelector('[data-sk-extra="ads"]')||document.querySelector('[data-sk-extra]');
   if(ads&&ads.parentNode){
     const b=ads.cloneNode(true);
     b.removeAttribute('data-sk-extra');b.removeAttribute('data-sk-seen');b.removeAttribute('id');b.hidden=false;b.style.display='';b.disabled=false;
     b.id='skMore';b.style.whiteSpace='nowrap';b.setAttribute('aria-label',label());b.title=label();
     b.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
     const svg=b.querySelector('svg');
     if(svg){const t=document.createElement('span');t.innerHTML=ICON;const ns=t.firstChild;ns.setAttribute('class',svg.getAttribute('class')||'');ns.removeAttribute('width');ns.removeAttribute('height');ns.style.cssText='fill:currentColor;stroke:none';svg.replaceWith(ns)}
     const lab=b.querySelector('[data-sk-label]');
     if(lab){lab.textContent=label();lab.setAttribute('data-sk-more','')}
     else{
       const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let best=null,n;
       while((n=w.nextNode()))if(n.nodeValue.trim()&&(!best||n.nodeValue.trim().length>best.nodeValue.trim().length))best=n;
       if(best){best.nodeValue=label();const sp=document.createElement('span');sp.setAttribute('data-sk-more','');best.replaceWith(sp);sp.appendChild(best)}
       else if(!svg){b.innerHTML=ICON+' <span data-sk-more>'+label()+'</span>'}
     }
     b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();moreGames()});
     ads.parentNode.insertBefore(b,ads);
     const sep=ads.nextElementSibling;
     if(sep&&sep.getAttribute('aria-hidden')==='true'&&!sep.matches('button,a'))ads.parentNode.insertBefore(sep.cloneNode(true),ads);
     btn=b;return;
   }
   /* padrão 2: ao lado do botão de idioma */
   const lb=document.getElementById('skLang');if(!lb||!lb.parentNode)return;
   btn=make({iconOnly:/skLangTool|round|utility/.test(lb.className)||!lb.textContent.trim()||lb.textContent.trim().length<4},lb.className);
   lb.parentNode.insertBefore(btn,lb.nextSibling);
 }
 function relabel(){const b=document.getElementById('skMore');if(!b)return;b.setAttribute('aria-label',label());b.title=label();const s=b.querySelector('[data-sk-more]')||(b.querySelector('svg')?null:b.querySelector('span'));if(s&&s.textContent!==label())s.textContent=label()}
 /* momento bom automático:
    window.SK_GOOD='seletor' da tela de vitória (conta quando ela aparece), ou, sem isso,
    textos de vitória que aparecem na tela (Fase concluída, Vitória, Novo recorde…) */
 const WIN=/(fase conclu[ií]da|n[ií]vel conclu[ií]do|vit[oó]ria|voc[eê] venceu|novo recorde|level complete|stage clear|victory|you win|new best|new record|nivel completado|nivel superado|¡?ganaste|nuevo r[eé]cord|victoria)/i;
 let goodSeen=false;
 const shown=e=>!!e&&e.nodeType===1&&(e.offsetParent!==null||getComputedStyle(e).position==='fixed')&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('#skx,[hidden]');
 function hit(){good()}
 function checkSel(){
   let vis=false;
   try{vis=[...document.querySelectorAll(window.SK_GOOD)].some(shown)}catch(e){}
   if(vis&&!goodSeen)hit();
   goodSeen=vis;
 }
 function checkText(muts){
   for(const m of muts){
     const list=m.type==='childList'?[...m.addedNodes]:[m.target];
     for(let n of list){
       if(n.nodeType===3)n=n.parentElement;
       if(!n||n.nodeType!==1||n.id==='skMore'||n.closest&&n.closest('#skMore'))continue;
       const t=(n.textContent||'').slice(0,400);
       if(t&&WIN.test(t)&&shown(n)){hit();return}
     }
   }
 }
 function start(){
   place();
   const cfg=window.SK_MORE_BTN;
   const btnWatch=cfg!==false&&(!cfg||cfg.watch!==false);
   const sel=!!window.SK_GOOD,txt=!sel&&window.SK_GOOD!==false;
   let q=0,pend=[];
   new MutationObserver(muts=>{
     if(txt)for(const m of muts)if(pend.length<200)pend.push(m);
     if(q)return;
     q=requestAnimationFrame(()=>{q=0;const ms=pend;pend=[];
       if(btnWatch){if(!document.getElementById('skMore'))place();relabel()}
       if(sel)checkSel();else if(txt&&ms.length)checkText(ms);
     });
   }).observe(document.body,{childList:true,subtree:true,characterData:txt,attributes:true,attributeFilter:['hidden','class','style']});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0));else setTimeout(start,0);
 window.addEventListener('sk-lang',relabel);
 window.SidekinPromo={moreGames,review,good,place,url:URL};
})();
