/* ==========================================================================
   PRÉ-CARREGADOR — o motor

   Estilo em css/preloader.css, que explica a peça. Aqui está a única decisão
   que importa de verdade:

   ── A PORCENTAGEM NÃO É UM CRONÔMETRO ────────────────────────────────────

   O caminho fácil é animar 0→100 em dois segundos e sair. Isso é uma mentira
   barata e ela cobra caro no lugar errado: numa apresentação ao vivo, num wi-fi
   de auditório, a barra chega a 100% e a lâmina de abertura ainda está branca.
   O apresentador começa a falar para uma tela que não carregou.

   Aqui a conta sai de MARCOS REAIS, cada um valendo um trecho da barra:

       DOMContentLoaded ......  25
       fontes prontas ........  45     (a Urbane muda a quebra de todo título)
       pôster do hero ........  65
       vídeo do hero pronto ..  85     (`canplay`, não `load`: o que importa é
                                        poder tocar, não ter baixado inteiro)
       window.load ........... 100

   ── E ENTRE UM MARCO E OUTRO ELA ANDA ────────────────────────────────────

   Barra parada lê como travamento mesmo quando não está. Entre marcos a conta
   avança em direção ao PRÓXIMO, desacelerando conforme chega perto — nunca o
   alcança sozinha, então nunca promete um marco que não aconteceu. Quem fecha
   o degrau é o evento.

   ── O TETO ───────────────────────────────────────────────────────────────

   `load` pode nunca vir: um vídeo que falha, uma fonte de terceiro que pendura.
   Aos 9s o pré-carregador sai de qualquer jeito. É melhor entrar num deck
   parcialmente carregado do que ficar preso numa tela cinza — e este deck
   carrega em camadas, então o que faltar chega depois.

   ── A PILHA SAIU (25/08/2026) ────────────────────────────────────────────

   A primeira versão passava as 21 miniaturas do deck enquanto a barra subia.
   Saiu por pedido do dono, que apontou o "Minimal Preloader" do mesmo
   marketplace — e a troca é coerente com a peça: aquela pilha MOSTRAVA A
   APRESENTAÇÃO ANTES DA APRESENTAÇÃO. Numa abertura que existe para revelar a
   torre sob o pano, entregar dezesseis lâminas em dois segundos e meio é gastar
   o efeito antes da primeira palavra.

   O que este arquivo faz agora é só a conta. As miniaturas continuam onde
   sempre estiveram, servindo às dicas da trilha e do rail.

   ── QUANDO ELE NÃO EXISTE ────────────────────────────────────────────────

   `?captura` desliga tudo: aquele modo tira retratos das lâminas, e uma tela
   cinza por cima estragaria os 22 arquivos de uma vez.
   ========================================================================== */
(function(){
  'use strict';

  var pre = document.getElementById('pre');
  if (!pre) return;

  /* o modo captura não pode ver isto — ver o cabeçalho */
  if (/[?&]captura=/.test(location.search)){
    pre.setAttribute('hidden', '');
    return;
  }

  var num   = document.getElementById('pre-num');
  var fio   = document.getElementById('pre-fio');
  var raiz  = document.documentElement;

  /* ======================================================================
     OS MARCOS
     ====================================================================== */
  var META = 0;                 /* até onde a conta PODE ir agora */
  var CONTA = 0;                /* onde ela está */
  var saiu = false;

  function marco(v){ if (v > META) META = v; }

  /* DOMContentLoaded pode já ter passado quando este script roda — ele está no
     fim do documento. Testar o estado antes de assinar o evento evita ficar
     esperando um disparo que não vem mais. */
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ marco(25); });
  } else {
    marco(25);
  }

  if (document.fonts && document.fonts.ready){
    document.fonts.ready.then(function(){ marco(45); });
  } else {
    marco(45);   /* navegador sem a API: o marco não pode virar um degrau eterno */
  }

  var poster = new Image();
  poster.onload = poster.onerror = function(){ marco(65); };
  poster.src = 'assets/video/wtc-reveal-poster.jpg';

  var v = document.getElementById('heroReveal');
  if (v){
    if (v.readyState >= 3) marco(85);
    else {
      v.addEventListener('canplay',    function(){ marco(85); }, { once:true });
      /* `error` também fecha o marco: vídeo que falhou não vai carregar nunca,
         e prender a barra nele seria prender por um problema que já aconteceu */
      v.addEventListener('error',      function(){ marco(85); }, { once:true });
      v.addEventListener('loadeddata', function(){ marco(85); }, { once:true });
    }
  } else {
    marco(85);
  }

  window.addEventListener('load', function(){ META = 100; });

  /* O TETO. Ver o cabeçalho. */
  var teto = setTimeout(function(){ META = 100; }, 9000);

  /* ======================================================================
     O PISO — "está muito rápido"  (25/08/2026, pedido do dono)

     O contador é honesto e é justamente isso que o fazia sumir: num deck já em
     cache tudo carrega em 200ms, a barra vai a 100 e a peça pisca. Uma tela que
     aparece e some em duas piscadas não lê como pré-carregador — lê como falha
     de renderização, que é pior que não ter nenhum.

     A CORREÇÃO NÃO PODE SER MENTIR. Se eu animasse 0→100 num tempo fixo, a
     barra voltaria a prometer o que não sabe — e num wi-fi de auditório
     chegaria a 100% com a abertura ainda branca.

     A saída é tomar o MENOR entre os dois:

         mostrado = min( o que de fato carregou , o que o piso já permitiu )

     O piso nunca deixa a conta correr na frente do relógio; o carregamento
     nunca deixa a conta correr na frente da verdade. Quem manda é o mais
     atrasado dos dois, e por isso a barra continua não podendo mentir: ela só
     ficou mais lenta quando a verdade chegou cedo demais para ser vista.

     O número vem de `--pre-piso`, na folha — ver a nota lá sobre por que ele
     mora no CSS.
     ====================================================================== */
  var PISO = parseFloat(getComputedStyle(pre).getPropertyValue('--pre-piso')) || 2800;
  var INICIO = performance.now();

  /* ======================================================================
     O QUADRO

     Uma interpolação por rAF, e não uma transição de CSS por marco: os marcos
     chegam em ordem imprevisível e a distância entre eles varia muito. Um
     `transition` teria de ser reprogramado a cada evento, e o resultado seria
     uma barra que muda de velocidade sem motivo aparente.

     `+ (META - CONTA) * .06` é o aproximar-se assintótico; o `Math.min` com
     `META - .4` é o que garante que a conta NUNCA anuncia um marco que não
     aconteceu — ela encosta e espera.
     ====================================================================== */
  function quadro(){
    if (saiu) return;

    var porTempo = (performance.now() - INICIO) / PISO * 100;
    var porCarga = (META >= 100) ? 100 : Math.min(META - .4, CONTA + (META - CONTA) * .06);
    var alvo = Math.min(porTempo, porCarga);
    if (alvo > CONTA) CONTA = alvo;

    var pct = Math.max(0, Math.min(100, CONTA));
    num.textContent = String(Math.round(pct));
    fio.style.transform = 'scaleX(' + (pct / 100).toFixed(4) + ')';

    /* as duas condições, e não uma: `pct` já embute o piso (ele não chega a 100
       antes do tempo), mas checar META à parte cobre o caso do teto de 9s
       estourando com a página ainda carregando. */
    if (pct >= 99.6 && META >= 100){ sai(); return; }
    requestAnimationFrame(quadro);
  }

  /* ======================================================================
     A SAÍDA

     `data-fim` dispara o fade; `hidden` só depois dele, senão o elemento
     desaparece de uma vez e a transição não chega a existir.

     A classe no <html> é para quem quiser reagir — hoje ninguém reage, e ela
     fica porque é o gancho óbvio para a primeira animação de entrada que
     alguém quiser amarrar à chegada do deck.
     ====================================================================== */
  function sai(){
    if (saiu) return;
    saiu = true;
    clearTimeout(teto);
    num.textContent = '100';
    fio.style.transform = 'scaleX(1)';
    pre.setAttribute('data-fim', '');
    raiz.classList.add('pre-fim');
    setTimeout(function(){ pre.setAttribute('hidden', ''); }, 600);
  }

  requestAnimationFrame(quadro);
})();
