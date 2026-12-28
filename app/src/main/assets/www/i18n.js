/* Language: the player's choice (IDIOMA button in the menu), or else the phone's language:
   Portuguese, Spanish, English everywhere else.
   The game is written in Portuguese; T() turns each text into English or Spanish when needed. */
(function () {
  'use strict';
  var lang = 'en';
  try {
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (/^pt/i.test(l)) lang = 'pt'; else if (/^es/i.test(l)) lang = 'es';
    var saved = localStorage.getItem('regras.lang');
    if (saved === 'pt' || saved === 'en' || saved === 'es') lang = saved;
  } catch (e) { /* keep English */ }
  window.LANG = lang;
  window.SK_LANG = lang;

  var EN = {
    '▶ VER ANÚNCIO E CONTINUAR': '▶ WATCH AD TO CONTINUE',
    '▶ VER ANÚNCIO E DOBRAR PONTOS': '▶ WATCH AD FOR DOUBLE POINTS',
    'PRIVACIDADE DOS ANÚNCIOS': 'AD PRIVACY OPTIONS',
    'Não foi possível abrir as opções de privacidade.': 'Could not open privacy options.',
    'REMOVER ANÚNCIOS ENTRE PARTIDAS · ': 'REMOVE ADS BETWEEN RUNS · ',
    'Anúncios entre partidas removidos. Vídeos de recompensa continuam opcionais.': 'Ads between runs removed. Rewarded videos remain optional.',
    'Compra pendente. Aguarde a confirmação da loja.': 'Purchase pending. Awaiting store confirmation.',
    // HUD and title
    'PONTOS': 'POINTS',
    'VIDAS': 'LIVES',
    'Desligar som': 'Sound off',
    'Ligar som': 'Sound on',
    'Pausar': 'Pause',
    'UM JOGO QUE MUDA DE REGRA': 'A GAME THAT CHANGES ITS RULES',
    'REGRAS': 'RULES',
    'QUE MUDAM': 'THAT CHANGE',
    'REGRAS<br>QUE MUDAM': 'RULES<br>THAT CHANGE',
    'Cinco fases, cada uma com uma meta. A regra troca a cada 18 segundos. Adapte-se ou perca.':
      'Five stages, each with its own goal. The rule changes every 18 seconds. Adapt or lose.',
    'AGORA NO JOGO: ': 'NOW PLAYING: ',
    'Arraste': 'Drag',
    'o dedo ou o mouse para mover': 'your finger or the mouse to move',
    'Setas': 'Arrow keys',
    'ou': 'or',
    'também funcionam': 'work too',
    'Pegue orbes. Evite os losangos vermelhos.': 'Grab orbs. Avoid the red diamonds.',
    '<li><b>Arraste</b> em qualquer lugar: o dedo vira um joystick</li>':
      '<li><b>Drag</b> anywhere: your finger becomes a joystick</li>',
    '<li><b>Arraste</b>: o dedo aponta o destino da nave</li>':
      '<li><b>Drag</b>: your finger points where the ship goes</li>',
    '<li>Pegue orbes. Evite os losangos vermelhos.</li>': '<li>Grab orbs. Avoid the red diamonds.</li>',
    // buttons
    'JOGAR': 'PLAY',
    'JOGAR DE NOVO': 'PLAY AGAIN',
    'CONTINUAR': 'RESUME',
    'CONTROLES': 'CONTROLS',
    'COMO JOGAR': 'HOW TO PLAY',
    'INÍCIO': 'HOME',
    'VOLTAR': 'BACK',
    'IDIOMA': 'LANGUAGE',
    'FASE 1/5 · 0/5 ORBES': 'STAGE 1/5 · 0/5 ORBS',
    '▶ CONTINUAR (VÍDEO)': '▶ CONTINUE (VIDEO)',
    'SEM ANÚNCIOS': 'NO ADS',
    'SEM ANÚNCIOS · ': 'NO ADS · ',
    'Sem anúncios ✓': 'No ads ✓',
    'SAIR DO JOGO': 'EXIT GAME',
    'TOQUE DE NOVO PARA SAIR': 'TAP AGAIN TO EXIT',
    'Nenhum vídeo disponível agora. Tente de novo.': 'No video available right now. Try again.',
    'Compra não concluída.': 'Purchase not completed.',
    'Obrigado! Anúncios removidos.': 'Thanks! Ads removed.',
    'Compra pendente. Os anúncios saem quando ela for confirmada.': 'Purchase pending. Ads go away once it is confirmed.',
    // settings
    'TOQUE': 'TOUCH',
    'Joystick': 'Joystick',
    'Seguir o dedo': 'Follow finger',
    'SENSIBILIDADE': 'SENSITIVITY',
    'Baixa': 'Low',
    'Média': 'Medium',
    'Alta': 'High',
    'SOM': 'SOUND',
    'Ligado': 'On',
    'Desligado': 'Off',
    'No teclado: setas ou WASD para mover, P para pausar, M para o som.':
      'On a keyboard: arrows or WASD to move, P to pause, M for sound.',
    // how to play
    'A regra troca a cada 18 segundos. A cor da tela mostra a regra atual. Cada fase dura no mínimo 19 segundos.':
      'The rule changes every 18 seconds. The screen color shows the current rule. Each stage lasts at least 19 seconds.',
    'Pegue os orbes. Desvie dos losangos vermelhos.': 'Grab the orbs. Dodge the red diamonds.',
    'O dedo, as setas e o mouse movem a nave ao contrário.': 'Your finger, the arrows and the mouse move the ship backwards.',
    'A arena fica escura. Só a área perto da nave tem luz.': 'The arena goes dark. Only the area near the ship is lit.',
    'Sem atrito: a nave desliza e não para sozinha. A borda fica âmbar.': 'No friction: the ship slides and will not stop on its own. The edge turns amber.',
    'Tudo acelera, mas cada orbe vale 2 pontos.': 'Everything speeds up, but each orb is worth 2 points.',
    'Ficar parado por 1,5 segundo custa uma vida.': 'Standing still for 1.5 seconds costs a life.',
    'Pegar um orbe dá 1 ponto. Levar um toque de losango custa 1 vida. Você começa cada fase com 3 vidas.':
      'An orb is worth 1 point. Getting hit by a diamond costs 1 life. You start each stage with 3 lives.',
    // stages and rules
    'PRIMEIROS PASSOS': 'FIRST STEPS',
    'SOBREVIVA': 'SURVIVE',
    'COLETA RÁPIDA': 'QUICK GRAB',
    'ARENA ESCURA': 'DARK ARENA',
    'PROVA FINAL': 'FINAL TEST',
    'COLETE': 'COLLECT',
    'INVERSO': 'REVERSED',
    'ESCURO': 'DARK',
    'GRAVIDADE': 'GRAVITY',
    'RÁPIDO': 'FAST',
    'NÃO PARE': "DON'T STOP",
    'Pegue os orbes. Desvie dos losangos.': 'Grab the orbs. Dodge the diamonds.',
    'Os controles estão trocados.': 'The controls are reversed.',
    'Só existe luz perto de você.': 'There is only light near you.',
    'Sem atrito: a nave desliza sem parar.': 'No friction: the ship keeps sliding.',
    'Tudo acelera. Pontos em dobro.': 'Everything speeds up. Double points.',
    'Parado por 1,5 s custa uma vida.': 'Still for 1.5 s costs a life.',
    // phases and results
    'META CUMPRIDA · AGUARDE': 'GOAL REACHED · WAIT',
    'FASE ': 'STAGE ',
    'FASE CONCLUÍDA': 'STAGE CLEAR',
    'VITÓRIA': 'VICTORY',
    'Você completou as cinco fases.': 'You cleared all five stages.',
    'FIM': 'GAME OVER',
    'Você parou na fase ': 'You stopped at stage ',
    ' de 5.': ' of 5.',
    'RECORDE': 'BEST',
    'FASES': 'STAGES',
    'FASE': 'STAGE',
    ' ORBES': ' ORBS',
    ' SEGUNDOS': ' SECONDS',
    'PAUSA': 'PAUSED',
    'A arena espera. Volte quando quiser.': 'The arena will wait. Come back when you like.',
    // new modes, ships, tutorial
    'PRÓXIMA: ': 'NEXT: ',
    'Dois segundos antes de a regra trocar, a próxima aparece no topo da tela.': 'Two seconds before the rule changes, the next one appears at the top of the screen.',
    'MODO INFINITO': 'ENDLESS MODE',
    'INFINITO': 'ENDLESS',
    'DESAFIO DO DIA': 'DAILY CHALLENGE',
    'BLOQUEADO': 'LOCKED',
    'NAVES': 'SHIPS',
    'NAVE': 'SHIP',
    'RASTRO': 'TRAIL',
    'TEMPO': 'TIME',
    'VIBRAÇÃO': 'VIBRATION',
    'Ligada': 'On',
    'Desligada': 'Off',
    '▶ DOBRAR PONTOS (VÍDEO)': '▶ DOUBLE POINTS (VIDEO)',
    'Pontos dobrados!': 'Points doubled!',
    'O Modo Infinito está liberado.': 'Endless Mode is unlocked.',
    'Vença as 5 fases para liberar o Modo Infinito.': 'Clear all 5 stages to unlock Endless Mode.',
    'Desafio do dia: você sobreviveu ': 'Daily challenge: you survived ',
    'Você sobreviveu ': 'You survived ',
    'Seus pontos de todas as partidas liberam naves e rastros.': 'Points from all your runs unlock ships and trails.',
    'Total: ': 'Total: ',
    'Em uso': 'In use',
    'Usar': 'Use',
    'pts': 'pts',
    'Anel': 'Ring',
    'Flecha': 'Arrow',
    'Cristal': 'Crystal',
    'Colmeia': 'Hive',
    'Estrela': 'Star',
    'Da regra': 'Rule color',
    'Neve': 'Snow',
    'Ouro': 'Gold',
    'Arco-íris': 'Rainbow',
    'Fogo': 'Fire',
    'Arraste o dedo em qualquer lugar para mover a nave.': 'Drag your finger anywhere to move the ship.',
    'Use as setas ou WASD para mover a nave.': 'Use the arrow keys or WASD to move the ship.',
    'Pegue um orbe brilhante.': 'Grab a glowing orb.',
    'Desvie dos losangos vermelhos. Eles tiram vida.': 'Dodge the red diamonds. They cost a life.',
    'A cor mostra a regra atual. Antes de ela trocar, a próxima aparece no topo.': 'The color shows the current rule. Before it changes, the next one appears at the top.',
    'Seus pontos de todas as partidas liberam naves e rastros. Total: ': 'Points from all your runs unlock ships and trails. Total: '
  };

  var ES = {
    '▶ VER ANÚNCIO E CONTINUAR': '▶ VER ANUNCIO Y CONTINUAR',
    '▶ VER ANÚNCIO E DOBRAR PONTOS': '▶ VER ANUNCIO Y DUPLICAR PUNTOS',
    'PRIVACIDADE DOS ANÚNCIOS': 'PRIVACIDAD DE ANUNCIOS',
    'Não foi possível abrir as opções de privacidade.': 'No se pudieron abrir las opciones de privacidad.',
    'REMOVER ANÚNCIOS ENTRE PARTIDAS · ': 'QUITAR ANUNCIOS ENTRE PARTIDAS · ',
    'Anúncios entre partidas removidos. Vídeos de recompensa continuam opcionais.': 'Anuncios entre partidas eliminados. Los videos con recompensa siguen siendo opcionales.',
    'Compra pendente. Aguarde a confirmação da loja.': 'Compra pendiente de confirmación de la tienda.',
    'PONTOS': 'PUNTOS',
    'VIDAS': 'VIDAS',
    'Desligar som': 'Quitar sonido',
    'Ligar som': 'Activar sonido',
    'Pausar': 'Pausar',
    'UM JOGO QUE MUDA DE REGRA': 'UN JUEGO QUE CAMBIA DE REGLA',
    'REGRAS': 'REGLAS',
    'QUE MUDAM': 'QUE CAMBIAN',
    'REGRAS<br>QUE MUDAM': 'REGLAS<br>QUE CAMBIAN',
    'Cinco fases, cada uma com uma meta. A regra troca a cada 18 segundos. Adapte-se ou perca.':
      'Cinco fases, cada una con una meta. La regla cambia cada 18 segundos. Adáptate o pierde.',
    'AGORA NO JOGO: ': 'AHORA EN EL JUEGO: ',
    'Arraste': 'Arrastra',
    'o dedo ou o mouse para mover': 'el dedo o el ratón para moverte',
    'Setas': 'Flechas',
    'ou': 'o',
    'também funcionam': 'también funcionan',
    'Pegue orbes. Evite os losangos vermelhos.': 'Atrapa orbes. Evita los rombos rojos.',
    '<li><b>Arraste</b> em qualquer lugar: o dedo vira um joystick</li>':
      '<li><b>Arrastra</b> en cualquier lugar: el dedo se vuelve un joystick</li>',
    '<li><b>Arraste</b>: o dedo aponta o destino da nave</li>':
      '<li><b>Arrastra</b>: el dedo señala el destino de la nave</li>',
    '<li>Pegue orbes. Evite os losangos vermelhos.</li>': '<li>Atrapa orbes. Evita los rombos rojos.</li>',
    'JOGAR': 'JUGAR',
    'JOGAR DE NOVO': 'JUGAR DE NUEVO',
    'CONTINUAR': 'CONTINUAR',
    'CONTROLES': 'CONTROLES',
    'COMO JOGAR': 'CÓMO JUGAR',
    'INÍCIO': 'INICIO',
    'VOLTAR': 'VOLVER',
    'IDIOMA': 'IDIOMA',
    '▶ CONTINUAR (VÍDEO)': '▶ CONTINUAR (VIDEO)',
    'SEM ANÚNCIOS': 'SIN ANUNCIOS',
    'SEM ANÚNCIOS · ': 'SIN ANUNCIOS · ',
    'Sem anúncios ✓': 'Sin anuncios ✓',
    'SAIR DO JOGO': 'SALIR DEL JUEGO',
    'TOQUE DE NOVO PARA SAIR': 'TOCA DE NUEVO PARA SALIR',
    'Nenhum vídeo disponível agora. Tente de novo.': 'No hay ningún video disponible ahora. Inténtalo de nuevo.',
    'Compra não concluída.': 'Compra no completada.',
    'Obrigado! Anúncios removidos.': '¡Gracias! Anuncios quitados.',
    'Compra pendente. Os anúncios saem quando ela for confirmada.': 'Compra pendiente. Los anuncios se quitan cuando se confirme.',
    'TOQUE': 'TOQUE',
    'Joystick': 'Joystick',
    'Seguir o dedo': 'Seguir el dedo',
    'SENSIBILIDADE': 'SENSIBILIDAD',
    'Baixa': 'Baja',
    'Média': 'Media',
    'Alta': 'Alta',
    'SOM': 'SONIDO',
    'Ligado': 'Activado',
    'Desligado': 'Desactivado',
    'No teclado: setas ou WASD para mover, P para pausar, M para o som.':
      'En el teclado: flechas o WASD para moverte, P para pausar, M para el sonido.',
    'A regra troca a cada 18 segundos. A cor da tela mostra a regra atual. Cada fase dura no mínimo 19 segundos.':
      'La regla cambia cada 18 segundos. El color de la pantalla muestra la regla actual. Cada fase dura al menos 19 segundos.',
    'Pegue os orbes. Desvie dos losangos vermelhos.': 'Atrapa los orbes. Esquiva los rombos rojos.',
    'O dedo, as setas e o mouse movem a nave ao contrário.': 'El dedo, las flechas y el ratón mueven la nave al revés.',
    'A arena fica escura. Só a área perto da nave tem luz.': 'La arena se oscurece. Solo hay luz cerca de la nave.',
    'Sem atrito: a nave desliza e não para sozinha. A borda fica âmbar.': 'Sin fricción: la nave se desliza y no se detiene sola. El borde se pone ámbar.',
    'Tudo acelera, mas cada orbe vale 2 pontos.': 'Todo se acelera, pero cada orbe vale 2 puntos.',
    'Ficar parado por 1,5 segundo custa uma vida.': 'Quedarte quieto 1,5 segundos cuesta una vida.',
    'Pegar um orbe dá 1 ponto. Levar um toque de losango custa 1 vida. Você começa cada fase com 3 vidas.':
      'Atrapar un orbe da 1 punto. Tocar un rombo cuesta 1 vida. Empiezas cada fase con 3 vidas.',
    'PRIMEIROS PASSOS': 'PRIMEROS PASOS',
    'SOBREVIVA': 'SOBREVIVE',
    'COLETA RÁPIDA': 'RECOLECCIÓN RÁPIDA',
    'ARENA ESCURA': 'ARENA OSCURA',
    'PROVA FINAL': 'PRUEBA FINAL',
    'COLETE': 'RECOGE',
    'INVERSO': 'INVERSO',
    'ESCURO': 'OSCURO',
    'GRAVIDADE': 'GRAVEDAD',
    'RÁPIDO': 'RÁPIDO',
    'NÃO PARE': 'NO PARES',
    'Pegue os orbes. Desvie dos losangos.': 'Atrapa los orbes. Esquiva los rombos.',
    'Os controles estão trocados.': 'Los controles están invertidos.',
    'Só existe luz perto de você.': 'Solo hay luz cerca de ti.',
    'Sem atrito: a nave desliza sem parar.': 'Sin fricción: la nave se desliza sin parar.',
    'Tudo acelera. Pontos em dobro.': 'Todo se acelera. Puntos dobles.',
    'Parado por 1,5 s custa uma vida.': 'Quieto 1,5 s cuesta una vida.',
    'META CUMPRIDA · AGUARDE': 'META CUMPLIDA · ESPERA',
    'FASE ': 'FASE ',
    'FASE CONCLUÍDA': 'FASE COMPLETADA',
    'VITÓRIA': 'VICTORIA',
    'Você completou as cinco fases.': 'Completaste las cinco fases.',
    'FIM': 'FIN',
    'Você parou na fase ': 'Llegaste hasta la fase ',
    ' de 5.': ' de 5.',
    'RECORDE': 'RÉCORD',
    'FASES': 'FASES',
    'FASE': 'FASE',
    ' ORBES': ' ORBES',
    ' SEGUNDOS': ' SEGUNDOS',
    'PAUSA': 'PAUSA',
    'A arena espera. Volte quando quiser.': 'La arena espera. Vuelve cuando quieras.',
    'PRÓXIMA: ': 'SIGUIENTE: ',
    'Dois segundos antes de a regra trocar, a próxima aparece no topo da tela.': 'Dos segundos antes de que cambie la regla, la siguiente aparece arriba en la pantalla.',
    'MODO INFINITO': 'MODO INFINITO',
    'INFINITO': 'INFINITO',
    'DESAFIO DO DIA': 'DESAFÍO DEL DÍA',
    'BLOQUEADO': 'BLOQUEADO',
    'NAVES': 'NAVES',
    'NAVE': 'NAVE',
    'RASTRO': 'ESTELA',
    'TEMPO': 'TIEMPO',
    'VIBRAÇÃO': 'VIBRACIÓN',
    'Ligada': 'Activada',
    'Desligada': 'Desactivada',
    '▶ DOBRAR PONTOS (VÍDEO)': '▶ DUPLICAR PUNTOS (VIDEO)',
    'Pontos dobrados!': '¡Puntos duplicados!',
    'O Modo Infinito está liberado.': 'El Modo Infinito está desbloqueado.',
    'Vença as 5 fases para liberar o Modo Infinito.': 'Supera las 5 fases para desbloquear el Modo Infinito.',
    'Desafio do dia: você sobreviveu ': 'Desafío del día: sobreviviste ',
    'Você sobreviveu ': 'Sobreviviste ',
    'Seus pontos de todas as partidas liberam naves e rastros.': 'Tus puntos de todas las partidas desbloquean naves y estelas.',
    'Total: ': 'Total: ',
    'Em uso': 'En uso',
    'Usar': 'Usar',
    'pts': 'pts',
    'Anel': 'Anillo',
    'Flecha': 'Flecha',
    'Cristal': 'Cristal',
    'Colmeia': 'Colmena',
    'Estrela': 'Estrella',
    'Da regra': 'De la regla',
    'Neve': 'Nieve',
    'Ouro': 'Oro',
    'Arco-íris': 'Arcoíris',
    'Fogo': 'Fuego',
    'Arraste o dedo em qualquer lugar para mover a nave.': 'Arrastra el dedo en cualquier lugar para mover la nave.',
    'Use as setas ou WASD para mover a nave.': 'Usa las flechas o WASD para mover la nave.',
    'Pegue um orbe brilhante.': 'Atrapa un orbe brillante.',
    'Desvie dos losangos vermelhos. Eles tiram vida.': 'Esquiva los rombos rojos. Quitan vida.',
    'A cor mostra a regra atual. Antes de ela trocar, a próxima aparece no topo.': 'El color muestra la regla actual. Antes de que cambie, la siguiente aparece arriba.',
    'Seus pontos de todas as partidas liberam naves e rastros. Total: ': 'Tus puntos de todas las partidas desbloquean naves y estelas. Total: '
  };

  var D = lang === 'es' ? ES : EN;

  window.T = function (s) {
    if (lang === 'pt' || s == null) return s;
    return Object.prototype.hasOwnProperty.call(D, s) ? D[s] : s;
  };

  function translatePage() {
    if (lang === 'pt') return;
    document.documentElement.lang = lang;
    document.title = lang === 'es' ? 'Reglas que Cambian' : 'Rules That Change';
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var raw = node.nodeValue;
      var key = raw.trim();
      if (!key || !Object.prototype.hasOwnProperty.call(D, key)) continue;
      node.nodeValue = raw.replace(key, D[key]);
    }
    var labelled = document.querySelectorAll('[aria-label]');
    for (var i = 0; i < labelled.length; i++) {
      var v = labelled[i].getAttribute('aria-label');
      if (Object.prototype.hasOwnProperty.call(D, v)) labelled[i].setAttribute('aria-label', D[v]);
    }
  }

  translatePage();

  /* Sidekin Labs · seletor de idioma (Português / English / Español). Uso: skChooseLang('pt', function(l){...}) */
  var chooseLang=function(cur,onPick){
   var names={pt:'Português',en:'English',es:'Español'},label=cur==='en'?'Language':'Idioma';
   var old=document.getElementById('skLangDlg');if(old)old.remove();
   var d=document.createElement('dialog');d.id='skLangDlg';d.setAttribute('aria-label',label);
   d.style.cssText='border:1px solid #8d7755;border-radius:18px;background:#081b29;color:#f5d99c;padding:18px;min-width:230px;max-width:86vw;font:600 16px/1.2 system-ui,sans-serif;box-shadow:0 18px 50px #000b';
   var st=document.createElement('style');
   st.textContent='#skLangDlg::backdrop{background:#000a}#skLangDlg button{all:unset!important;box-sizing:border-box!important;display:block!important;width:100%!important;min-height:48px!important;margin:8px 0 0!important;border-radius:24px!important;cursor:pointer!important;font:600 16px/46px system-ui,sans-serif!important;text-align:center!important;border:1px solid #8d7755!important;background:#0d2a3b!important;color:#f5d99c!important}#skLangDlg button[aria-current]{border-color:#ffd98a!important;background:#f0c36a!important;color:#231205!important}#skLangDlg button::before,#skLangDlg button::after{content:none!important;display:none!important}#skLangDlg button:focus-visible{outline:3px solid #85ffdf!important;outline-offset:2px!important}';
   d.appendChild(st);
   var h=document.createElement('div');h.textContent=label;h.style.cssText='font-size:13px;letter-spacing:.14em;text-transform:uppercase;opacity:.85;margin:0 0 12px;text-align:center';d.appendChild(h);
   Object.keys(names).forEach(function(l){
     var b=document.createElement('button');b.type='button';b.textContent=names[l];b.lang=l==='pt'?'pt-BR':l;
     if(l===cur)b.setAttribute('aria-current','true');
     b.onclick=function(){d.close();if(l!==cur)onPick(l)};
     d.appendChild(b);
   });
   d.addEventListener('click',function(e){if(e.target===d)d.close()});
   d.addEventListener('close',function(){d.remove()});
   document.body.appendChild(d);d.showModal();
  };
  var langBtn = document.getElementById('langBtn');
  var homeBtn = document.getElementById('menuBtn');
  if (langBtn && homeBtn) { /* only on the home screen: changing language restarts the game */
    var sync = function () { langBtn.hidden = !homeBtn.hidden; };
    new MutationObserver(sync).observe(homeBtn, { attributes: true, attributeFilter: ['hidden'] });
    sync();
  }
  if (langBtn) langBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    chooseLang(lang, function (l) { try { localStorage.setItem('regras.lang', l); } catch (err) { /* ignore */ } location.reload(); });
  });
})();
