/* ==========================================================================
   Vídeo do hero — a revelação da torre.

   AGORA REPETE, COM DISSOLVÊNCIA NA EMENDA  (25/08/2026, pedido do dono).

   Ele tocava UMA vez e travava no último quadro, e a razão estava escrita
   aqui: "a peça termina no prédio pronto, e essa imagem é o estado de repouso
   do hero". O dono pediu laço, e o pedido reconhece o que a trava perdia — uma
   lâmina de abertura parada num quadro congelado é uma lâmina morta enquanto a
   sala se acomoda, que pode ser um minuto inteiro.

   O CUSTO DO LAÇO É A EMENDA, e é ele que este arquivo paga. Sem tratamento a
   volta é um corte seco: o prédio pronto vira prédio coberto entre dois
   quadros, e o olho lê falha de reprodução. A dissolvência de 0,7s de cada
   lado cobre o corte — a régua e o porquê dos números estão em css/site.css,
   no bloco "A DISSOLVÊNCIA DA VOLTA".

   O RELÓGIO É AGENDADO, NÃO VIGIADO. `timeupdate` dispara umas quatro vezes
   por segundo e sem garantia: usá-lo como gatilho da saída erraria o começo da
   dissolvência em até 250ms — um terço dela. Aqui a saída é um `setTimeout`
   calculado a partir de `duration - FADE - currentTime`, reagendado a cada
   `play`. Quem sabe a hora é a linha do tempo do vídeo, não um evento que
   passa por perto.

   O LAÇO É MANUAL (`ended` + `currentTime = 0`) E NÃO O ATRIBUTO `loop`,
   porque `loop` nativo NÃO dispara `ended` — e sem `ended` não há onde
   reagendar a dissolvência seguinte. O buraco de um ou dois quadros entre o
   fim e o recomeço acontece com a camada já em opacidade zero: invisível.

   E ELE PAUSA FORA DA TELA. Enquanto tocava uma vez só isso não importava;
   com laço, o vídeo mais pesado do deck ficaria decodificando enquanto a
   pessoa apresenta a vigésima lâmina.

   Autoplay: só com `muted` + `playsinline`, que estão na tag. O áudio saiu na
   transcodificação, então não há som a silenciar. Se o navegador recusar o
   autoplay assim mesmo, o `catch` engole — fica o pôster, que é o primeiro
   quadro, e ninguém vê erro.
   ========================================================================== */
(function(){
  'use strict';

  var v = document.getElementById('heroReveal');
  if (!v) return;

  var hero = document.getElementById('hero');

  /* ======================================================================
     ONDE O TEXTO TERMINA — a régua da máscara.

     css/site.css escreve a rampa a partir de --hv-texto: quantos px, da
     esquerda do hero, o texto ocupa. O CSS tem um calc() de partida, mas ele
     é uma aproximação; o valor certo depende de ONDE AS LINHAS QUEBRAM, e
     quebra de linha não se calcula em CSS.

     Por que isso não podia continuar em porcentagem da caixa do vídeo, que é
     como estava: o texto não ocupa uma fração fixa da tela. Medido aqui —
     68,5% da largura a 1025px, 56% a 1280, 55% a 1440. Calibrado a 1280, o
     valor em % abria a rampa antes do fim do parágrafo a 1025 e o contraste
     do pior pixel caía a 1,93. Medindo, o erro deixa de existir em vez de
     ser recalibrado a cada largura.

     São TRÊS elementos e não só o título: em telas até ~1600px quem chega
     mais à direita é o parágrafo, e acima disso é o h1 (a escala tipográfica
     cresce mais que a medida do corpo). Medir só um deles erra metade da
     faixa.

     getClientRects() sobre o conteúdo, e não o retângulo do elemento: os
     três têm max-width, e a última linha costuma ser bem mais curta que o
     bloco. O que importa é a linha mais longa.
     ====================================================================== */
  function medeTexto(){
    if (!hero) return;
    var hb = hero.getBoundingClientRect();
    var max = 0;
    ['h1', '.lead-hero', '.badge'].forEach(function(sel){
      var el = hero.querySelector(sel);
      if (!el) return;
      var rg = document.createRange();
      rg.selectNodeContents(el);
      [].slice.call(rg.getClientRects()).forEach(function(r){
        if (r.width > 1) max = Math.max(max, r.right - hb.left);
      });
    });
    if (max > 0) hero.style.setProperty('--hv-texto', Math.round(max) + 'px');
  }

  medeTexto();
  window.addEventListener('resize', medeTexto, { passive:true });
  /* a fonte da marca (Urbane) chega depois do primeiro layout, e trocar a
     fonte muda a quebra — logo muda o fim do texto. Sem isto, a rampa fica
     calibrada para a fonte de fallback. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medeTexto);


  /* sem movimento: fica o pôster e o vídeo nunca começa */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ======================================================================
     O CICLO
     ====================================================================== */
  var camada = v.closest ? v.closest('.hero-video') : null;
  var FADE = 0.7;              /* casado com --hv-fade em css/site.css */
  var relogio = 0;

  function sai(){ if (camada) camada.classList.add('hero-video--sai'); }
  function entra(){ if (camada) camada.classList.remove('hero-video--sai'); }

  /* Reagenda a saída a partir de ONDE O VÍDEO ESTÁ. Chamado a cada `play`, o
     que cobre os três casos: primeira exibição, volta do laço e retomada
     depois de sair da tela.

     `falta <= 0` é o caso da retomada DENTRO da dissolvência: ali a camada já
     está apagada e tem de continuar assim. Sem esta guarda, o `entra()` a
     acenderia e o `setTimeout(0)` a apagaria no quadro seguinte — um pisco. */
  function agenda(){
    clearTimeout(relogio);
    var d = v.duration;
    if (!d || !isFinite(d)) return;
    if (restam() <= 0){ sai(); return; }
    entra();
    relogio = setTimeout(confere, restam() * 1000);
  }

  function restam(){ return (v.duration - FADE) - v.currentTime; }

  /* ---------------------------------------------------------------------
     O TEMPORIZADOR CONFERE ANTES DE APAGAR, e essa checagem não é paranoia.

     `setTimeout` conta tempo de PARADE; `currentTime` conta tempo de VÍDEO, e
     os dois não são o mesmo relógio. Uma pausa por buffer, uma aba em segundo
     plano estrangulada pelo navegador, uma decodificação lenta num projetor
     velho — em qualquer um desses o temporizador chega antes do vídeo, e a
     dissolvência aconteceria NO MEIO do clipe, com o prédio à vista.

     Medido no Chrome sem cabeça, onde o descompasso é extremo: o relógio
     virtual avança sozinho e o vídeo mal sai do lugar; a camada apagava e
     ficava apagada. Ali é artefato da ferramenta, mas o mecanismo que o
     produziu é o mesmo que existe em máquina de verdade.

     A saída é o temporizador PERGUNTAR ao vídeo quando acorda: se ainda falta
     percurso, ele se reagenda em vez de apagar. Autocorretivo, e custa uma
     comparação por ciclo.

     50ms de folga porque `currentTime` tem granularidade de quadro (1/24 =
     42ms): sem ela, o último reagendamento entraria num laço de milissegundos.
     --------------------------------------------------------------------- */
  function confere(){
    var falta = restam();
    if (falta > 0.05){ relogio = setTimeout(confere, falta * 1000); return; }
    sai();
    /* e já marca a volta, pela mesma régua — ver `volta` */
    relogio = setTimeout(volta, Math.max(60, (v.duration - v.currentTime) * 1000 + 120));
  }

  /* ---------------------------------------------------------------------
     A VOLTA NÃO PODE DEPENDER SÓ DE `ended`  — e isto foi MEDIDO.

     Diagnóstico no Chrome sem cabeça, amostrando de 1,5 em 1,5s:

         t=6.00  paused=false  ended=false
         t=7.50  paused=false  ended=false
         t=8.04  paused=false  ended=false   <- e assim ficou, para sempre

     O vídeo chega ao fim e SENTA LÁ: nem pausa, nem dispara `ended`. Com o
     laço pendurado só naquele evento, a lâmina de abertura congelava no último
     quadro — exatamente o comportamento que o dono pediu para trocar.

     Que isso apareça sem cabeça não o torna artefato de ferramenta: o
     cabeçalho ORIGINAL deste arquivo já dizia que "alguns navegadores deixam a
     superfície do vídeo num quadro que não é o último" ao encerrar. Era a
     mesma fragilidade, e naquela versão ela era inofensiva porque o objetivo
     era justamente parar.

     Então `ended` vira o caminho rápido e este temporizador é a rede — a mesma
     dupla que a versão anterior usava (`timeupdate` + `ended`), invertida.
     --------------------------------------------------------------------- */
  function volta(){
    var d = v.duration;
    if (!d || !isFinite(d)) return;
    var falta = d - v.currentTime;
    if (falta > 0.05 && !v.ended){ relogio = setTimeout(volta, falta * 1000 + 60); return; }
    reinicia();
  }

  /* ---------------------------------------------------------------------
     REBOBINAR NÃO É RECOMEÇAR, e o diagnóstico mostrou os dois passos.

     Primeira versão: `currentTime = 0` e, se estivesse pausado, `play()`.
     Amostrado de 0,9 em 0,9s, o vídeo voltava para zero e FICAVA lá:

         t=8.04  paused=false  sai=true
         t=0.00  paused=false  sai=false
         t=0.00  paused=false  sai=false     <- para sempre

     `paused` dizia false e nada andava. Então o `play()` deixou de ser
     condicional: pedir play a um vídeo que já toca é operação inócua, e pedir
     a um que só ACHA que toca é o que o destrava.

     E O REAGENDAMENTO ESPERA O `seeked`. Ler `currentTime` no quadro seguinte
     ao seek devolve, às vezes, o valor ANTIGO — 8,04 em vez de 0. `agenda()`
     leria "falta -0,7", chamaria `sai()` e voltaria sem marcar nada: a camada
     ficaria apagada e o ciclo morreria ali. Esperar o evento é ler depois que
     a linha do tempo já mudou.

     `feito` porque as duas portas (o evento e a rede de 250ms) podem chegar:
     rebobinar duas vezes seguidas devolveria o vídeo ao início no meio da
     dissolvência de entrada.
     --------------------------------------------------------------------- */
  function reinicia(){
    clearTimeout(relogio);
    var feito = false;
    function retoma(){
      if (feito) return;
      feito = true;
      v.removeEventListener('seeked', retoma);
      toca();
      agenda();
    }
    v.addEventListener('seeked', retoma);
    try { v.currentTime = 0; } catch(e){ retoma(); return; }
    relogio = setTimeout(retoma, 250);
  }

  function toca(){
    var p = v.play();
    if (p && p.catch) p.catch(function(){ /* autoplay barrado: fica o pôster */ });
  }

  v.addEventListener('play', agenda);
  v.addEventListener('loadedmetadata', agenda);
  v.addEventListener('pause', function(){ clearTimeout(relogio); });

  v.addEventListener('ended', reinicia);

  /* ======================================================================
     SÓ TOCA COM O HERO NA TELA — e agora também PARA quando ele sai.

     Antes o observador se desconectava na primeira entrada, porque depois de
     travado não havia o que reagir. Com laço há: o vídeo é o ativo mais pesado
     da apresentação, e decodificar 24 quadros por segundo de uma lâmina que
     ninguém está vendo é gasto puro.

     threshold .25 na entrada continua o mesmo — um quarto do hero visível é o
     ponto em que a cena já vale a pena.
     ====================================================================== */
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(ent){
      ent.forEach(function(x){
        if (x.isIntersecting) toca();
        else v.pause();
      });
    }, { threshold: .25 }).observe(v);
  } else {
    toca();
  }
})();
