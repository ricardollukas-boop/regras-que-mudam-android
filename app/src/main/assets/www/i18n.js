/* Language: Portuguese on phones set to Portuguese, English everywhere else.
   The game is written in Portuguese; T() turns each text into English when needed. */
(function () {
  'use strict';
  var lang = 'en';
  try {
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (/^pt/i.test(l)) lang = 'pt';
  } catch (e) { /* keep English */ }
  window.LANG = lang;

  var EN = {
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

  window.T = function (s) {
    if (lang === 'pt' || s == null) return s;
    return Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s;
  };

  function translatePage() {
    if (lang === 'pt') return;
    document.documentElement.lang = 'en';
    document.title = 'Rules That Change';
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var raw = node.nodeValue;
      var key = raw.trim();
      if (!key || !Object.prototype.hasOwnProperty.call(EN, key)) continue;
      node.nodeValue = raw.replace(key, EN[key]);
    }
    var labelled = document.querySelectorAll('[aria-label]');
    for (var i = 0; i < labelled.length; i++) {
      var v = labelled[i].getAttribute('aria-label');
      if (Object.prototype.hasOwnProperty.call(EN, v)) labelled[i].setAttribute('aria-label', EN[v]);
    }
  }

  translatePage();
})();
