/* ==========================================================================
   Órbita das marcas (#esferas)
   Substitui a página do deck que era uma imagem estática: os selos giram de
   verdade em duas elipses, como o desenho de origem já prometia.

   Posicionamento: cada selo mora em left:0/top:0 e é movido só por
   `transform:translate()` — nunca left/top por quadro (regra do DESIGN.md:
   animar propriedade de layout força reflow; transform não). Os raios vêm do
   mesmo viewBox do <svg class="orb-rings">, convertidos para pixels pela
   largura medida do palco, e é isso que mantém selo e anel em registro em
   qualquer largura.

   O laço:
     - não roda sob prefers-reduced-motion (selos param, legíveis);
     - só roda com a seção na tela (IntersectionObserver);
     - pega carona no ticker do GSAP quando existe, em vez de abrir um segundo
       requestAnimationFrame concorrendo com o ScrollSmoother;
     - desliga no layout de celular, onde o CSS troca a elipse por uma grade.
   ========================================================================== */
(function(){
  'use strict';

  var stage = document.getElementById('orbStage');
  if (!stage) return;

  var sats = [].slice.call(stage.querySelectorAll('.orb-sat'));
  if (!sats.length) return;

  /* espelha o viewBox e os rx/ry das <ellipse> no index.html.
     Mudou lá? mude aqui junto — é este par que mantém o registro. */
  var VB_W = 1000, VB_H = 520, CX = 500, CY = 260;
  /* TRÊS anéis (23/08/2026): local -> nacional -> multinacional, de dentro
     para fora. Os raios são espaçados em 117 unidades, um pouco mais que a
     largura do selo (106) — é o que impede dois selos de anéis vizinhos de se
     sobreporem quando calham no mesmo ângulo.

     As velocidades ALTERNAM de sentido e crescem para dentro. O sentido
     alternado é o que já dava profundidade com dois anéis; crescer para
     dentro é o que impede os três de andarem em bloco, que leria como um
     desenho só girando em vez de três órbitas independentes. */
  /* UMA VELOCIDADE SÓ PARA OS TRÊS ANÉIS, e é ela que garante que os selos
     não se cruzem  (25/08/2026).

     Antes eram três velocidades diferentes, com o anel do meio ao contrário —
     bonito de ver e impossível de calibrar: a distância entre dois selos mudava
     a cada quadro, e mais cedo ou mais tarde dois passavam um por cima do
     outro. Foi por isso que a órbita chegou a ser congelada.

     Com a MESMA velocidade angular, a diferença de ângulo entre quaisquer dois
     selos é constante para sempre. O sistema roda como um móbile: tudo se move,
     nada se aproxima.

     Isso NÃO basta sozinho, porque as órbitas são elipses — dois selos com a
     mesma diferença de ângulo ficam longe no topo e perto na lateral. A
     garantia veio de varredura: 360 posições de rotação × 66 pares, medindo a
     folga entre as caixas. Os ângulos do index.html e o tamanho do selo no CSS
     saíram dessa busca, e mexer em qualquer um dos três (ângulo, tamanho, raio)
     pede refazê-la.

     MAIS SUAVE AINDA (25/08/2026, segundo pedido do dono: "deixe mais suave o
     giro também"). De 0,0042 para 0,0026°/ms — de 86 para 138 segundos por
     volta.

     O número saiu da velocidade NA TELA, e não do tempo de volta, porque é a
     velocidade linear que o olho julga. Num palco de 1.080px cada unidade do
     viewBox vale 1,08px, e a velocidade de um selo é ω × r:

       anel de fora (r 470) ..... 23 px/s     (eram 37)
       anel do meio (r 353) ..... 17 px/s     (eram 28)
       anel de dentro (r 236) ... 12 px/s     (eram 19)

     A faixa de 10 a 25 px/s é onde um movimento lê como DERIVA — percebe-se
     que a cena está viva sem que ela chame atenção para si. Acima disso vira
     deslocamento, que é o que estava acontecendo no anel de fora.

     E o tempo de volta não é a medida certa por um motivo prático: ninguém vê
     uma volta. A seção fica na tela por 30 a 60 segundos numa apresentação —
     o que se vê é sempre um arco curto, e é a velocidade dele que importa. */
  var VELOCIDADE = 0.0026;   /* graus por ms — igual nos três anéis */

  var RINGS = {
    out: { rx: 470, ry: 210, speed: VELOCIDADE },
    mid: { rx: 353, ry: 158, speed: VELOCIDADE },
    in:  { rx: 236, ry: 105, speed: VELOCIDADE }
  };

  var items = sats.map(function(el){
    return {
      el: el,
      ring: RINGS[el.getAttribute('data-ring')] || RINGS.out,
      base: parseFloat(el.getAttribute('data-angle')) || 0
    };
  });

  /* ÓRBITA PARADA (24/08/2026 — correção 16 do roteiro). Com `orb--parado` os
     selos são posicionados UMA vez, no ângulo declarado no HTML, e o laço de
     quadro nunca começa. Não é "velocidade zero": é não haver laço — nenhum
     rAF, nenhum z-index reescrito, nenhuma bateria gasta.

     O motivo está no comentário do index.html; o resumo é que o cruzamento de
     selos é inerente a três anéis em velocidades diferentes, e este arquivo
     já trazia a medição do estrago (0,58 logo coberta por quadro). */
  var PARADO = stage.classList.contains('orb--parado');

  var REDUCE  = window.matchMedia('(prefers-reduced-motion: reduce)');
  var COMPACT = window.matchMedia('(max-width:620px)');   /* CSS vira grade aqui */

  var scale = 1;   /* px do palco por unidade do viewBox */
  function measure(){ scale = stage.clientWidth / VB_W; }

  function place(elapsed){
    for (var i = 0; i < items.length; i++){
      var it  = items[i];
      var rad = (it.base + it.ring.speed * elapsed) * Math.PI / 180;
      var x   = (CX + it.ring.rx * Math.cos(rad)) * scale;
      var y   = (CY + it.ring.ry * Math.sin(rad)) * scale;
      it.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      /* PROFUNDIDADE CONTÍNUA (23/08/2026). Era binário — 3 na metade de baixo
         da elipse, 1 na de cima. Isso resolve o cruzamento ENTRE metades e
         deixa passar o que acontece mais: dois selos da MESMA metade, em
         anéis diferentes, se cruzando. Com o mesmo z, quem pintava na frente
         era a ordem do HTML, então um selo do anel de dentro podia sumir atrás
         de um do anel de fora que está visivelmente mais longe — e a ordem
         trocava sozinha conforme o par.

         Com o z saindo do próprio y, quem está mais BAIXO na tela está sempre
         na frente, que é a única leitura coerente de um plano visto de viés.
         Vale desde que os selos vivam todos no mesmo contexto de
         empilhamento — vivem: são irmãos dentro de `.orb-sats`, que o CSS
         isola justamente para que estes números não escapem para a página.

         Isto importa mais desde que os selos passaram a carregar logo: os
         cruzamentos são frequentes (medido no ciclo completo de 30 min: 0,58
         logo parcialmente coberta por quadro, no máximo 18% de uma logo), e a
         diferença entre "passou na frente" e "sumiu" é justamente esta. */
      it.el.style.zIndex = String(Math.round(y));
    }
  }

  function clearInline(){
    for (var i = 0; i < items.length; i++){
      items[i].el.style.transform = '';
      items[i].el.style.zIndex = '';
    }
  }

  var running = false, t0 = 0, acc = 0, raf = 0;

  function frame(){
    acc = performance.now() - t0;
    place(acc);
    if (running && !window.gsap) raf = requestAnimationFrame(frame);
  }

  function canRun(){ return !PARADO && !REDUCE.matches && !COMPACT.matches; }

  function start(){
    if (running || !canRun()) return;
    running = true;
    t0 = performance.now() - acc;
    if (window.gsap) window.gsap.ticker.add(frame);
    else raf = requestAnimationFrame(frame);
  }
  function stop(){
    if (!running) return;
    running = false;
    if (window.gsap) window.gsap.ticker.remove(frame);
    else cancelAnimationFrame(raf);
  }

  /* estado parado também precisa ser desenhado: sem isto os selos empilhariam
     no canto do palco sob reduced-motion. No layout compacto o CSS manda, então
     as inline styles saem da frente. */
  function settle(){
    if (COMPACT.matches){ stop(); clearInline(); return; }
    measure();
    place(acc);
    if (visible) start();
  }

  var visible = true;
  if ('IntersectionObserver' in window){
    visible = false;
    new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        visible = e.isIntersecting;
        visible ? start() : stop();
        /* o cometa da borda dos selos é animação de CSS, e CSS não para
           sozinho fora da tela: seriam doze gradientes cônicos girando o
           tempo todo numa página de 24 seções. A classe é `dorme` e não
           `vivo` de propósito — sem IntersectionObserver ela nunca entra, e
           o padrão certo nesse caso é a animação rodando, não parada. */
        stage.classList.toggle('orb-dorme', !visible);
      });
    }, { rootMargin: '10% 0px' }).observe(stage);
  }

  settle();

  var rT = null;
  window.addEventListener('resize', function(){
    if (rT) clearTimeout(rT);
    rT = setTimeout(settle, 120);
  });

  [REDUCE, COMPACT].forEach(function(mq){
    var on = function(){ stop(); settle(); };
    if (mq.addEventListener) mq.addEventListener('change', on);
    else if (mq.addListener) mq.addListener(on);
  });
})();
