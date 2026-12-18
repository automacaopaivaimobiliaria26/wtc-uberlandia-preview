/* ==========================================================================
   Cenas em vídeo — hoje só o fundo de #rooftop.

   Nasceu servindo quatro seções; as três assinaturas passaram a viver numa
   seção só, com pixel swap, e ganharam motor próprio (js/assinaturas.js). O
   arquivo continua genérico — quem tiver `data-cena` é atendido — e é o
   caminho certo para qualquer cena nova que só precise tocar ao entrar.

   REGRA DA PEÇA: o vídeo toca UMA vez quando a seção passa a ser a seção da
   vez, e trava no último quadro. Ele não fica em laço. Um clipe de 4 ou 5
   segundos repetindo atrás de um parágrafo é o tipo de movimento que impede
   a leitura sem nunca chamar atenção o bastante para ser assistido — e estas
   quatro peças são renders de arquitetura, feitos para serem vistos uma vez
   e depois servirem de imagem parada.

   O botão de "próxima" (`[data-cena-prox]`) continua suportado aqui e leva a
   outra seção, mas nenhuma seção o usa hoje — o de #assinaturas troca de cena
   no lugar, sem navegar, e por isso mora no motor de lá.

   TRÊS COISAS QUE NÃO SÃO ÓBVIAS

   1. O `src` entra tarde, de propósito. Os quatro somam 4,75 MB; declarados
      no HTML com preload, seriam 4,75 MB disputando banda com o hero na
      primeira tela. Aqui o caminho fica em `data-src` e só vira `src` quando
      a seção chega a menos de uma tela e meia de distância.

   2. A parada no último quadro é feita por `requestVideoFrameCallback`, que
      entrega o tempo de cada quadro APRESENTADO, e não por `timeupdate` +
      seek. O porquê está inteiro no comentário de `vigiaFim` — em resumo,
      `timeupdate` é grosso demais (~250ms) para decidir "falta um quadro", e
      o seek de correção é justamente o que faz piscar.

   3. O `currentTime = 0` no reinício vem ANTES do play, e o play é
      condicionado a `readyState`. Pedir play num vídeo que ainda não tem
      quadro nenhum decodificado devolve uma Promise que rejeita em silêncio
      no Safari — a seção ficaria no pôster para sempre, sem erro no console.
   ========================================================================== */
(function(){
  'use strict';

  var cenas = [].slice.call(document.querySelectorAll('[data-cena]'));
  if (!cenas.length) return;

  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------
     Cada cena é a seção; o vídeo mora dentro dela.
     --------------------------------------------------------------------- */
  var itens = cenas.map(function(sec){
    var v = sec.querySelector('video');
    return v ? { sec: sec, v: v, travado: false, carregado: false } : null;
  }).filter(Boolean);
  if (!itens.length) return;

  function carrega(it){
    if (it.carregado) return;
    var src = it.v.getAttribute('data-src');
    if (!src) return;
    it.carregado = true;
    it.v.setAttribute('src', src);
    it.v.load();
  }

  /* fps declarado no HTML: sem saber o tamanho de um quadro não dá para
     decidir "falta menos de um quadro para o fim" */
  function umQuadro(it){
    var fps = parseFloat(it.v.getAttribute('data-fps')) || 24;
    return 1 / fps;
  }

  /* ---------------------------------------------------------------------
     TRAVAR NO ÚLTIMO QUADRO — e por que NÃO se faz isso com `seek`.

     A primeira versão parava no `timeupdate` e, quando não dava tempo,
     corrigia escrevendo `currentTime = duration - 1/fps`. Duas coisas
     erradas aí:

     1. `timeupdate` dispara a cada ~250ms, não por quadro. Num clipe de
        5,04s a 24fps, o último evento antes do fim cai por volta de 4,9 —
        e a condição "faltou menos de um quadro" (>= 5,00) só passaria a
        ser verdadeira depois de o vídeo já ter terminado. Ou seja: o
        caminho do `timeupdate` quase nunca era o que travava; quem travava
        era sempre o `ended`, pelo caminho do seek.

     2. E o seek é justamente o que se quer evitar. Voltar no tempo depois
        de `ended` obriga o decodificador a reabrir o GOP e reapresentar um
        quadro — que é a origem do piscar que a correção pretendia resolver.

     O caminho certo é `requestVideoFrameCallback`: ele entrega o
     `mediaTime` de CADA quadro apresentado. Dá para pausar exatamente no
     último quadro, sem seek nenhum, porque o quadro que ficou na tela já é
     o que se queria.

     Sem rVFC (Firefox, hoje), não se faz nada: pela especificação, um vídeo
     que termina sem `loop` continua exibindo o último quadro. `ended` só
     marca o estado, para o replay saber que precisa voltar ao início.
     --------------------------------------------------------------------- */
  var TEM_RVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

  function vigiaFim(it){
    if (!TEM_RVFC) return;
    function passo(agora, meta){
      if (it.travado || it.v.paused) return;
      var d = it.v.duration;
      /* 1,5 quadro de folga: com 1,0 exato, um quadro entregue um
         milissegundo antes da conta escaparia e a peça terminaria pelo
         `ended`, que é o caminho que não se quer usar */
      if (d && isFinite(d) && meta.mediaTime >= d - 1.5 * umQuadro(it)){
        it.travado = true;
        it.v.pause();     /* sem seek: o quadro na tela JÁ é o último */
        return;
      }
      it.v.requestVideoFrameCallback(passo);
    }
    it.v.requestVideoFrameCallback(passo);
  }

  itens.forEach(function(it){
    /* rede de segurança: sem rVFC, ou se um quadro escapar, o vídeo termina
       sozinho e o navegador segura o último quadro. Só marcamos o estado. */
    it.v.addEventListener('ended', function(){ it.travado = true; });
  });

  function toca(it){
    if (REDUZ) return;
    carrega(it);
    it.travado = false;
    function vai(){
      try { it.v.currentTime = 0; } catch(e){}
      var p = it.v.play();
      if (p && p.catch) p.catch(function(){ /* autoplay barrado: fica o pôster */ });
      vigiaFim(it);
    }
    /* HAVE_CURRENT_DATA: só a partir daqui existe quadro para exibir */
    if (it.v.readyState >= 2) vai();
    else it.v.addEventListener('loadeddata', vai, { once:true });
  }

  function para(it){
    try { it.v.pause(); } catch(e){}
  }

  /* ---------------------------------------------------------------------
     DOIS OBSERVADORES, e a separação importa.

     O de PRÉ-CARGA usa rootMargin de 150% e threshold 0: ele só quer saber
     "está chegando", para o arquivo começar a baixar antes de ser preciso.

     O de FOCO usa threshold .6 sem margem: ele decide quem é a seção da vez.
     Um observador só, com margem, dispararia o play com a seção ainda fora
     da tela — o vídeo terminaria antes de alguém ver.
     --------------------------------------------------------------------- */
  if ('IntersectionObserver' in window){
    var ioCarga = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return;
        var it = achar(e.target);
        if (it){ carrega(it); ioCarga.unobserve(e.target); }
      });
    }, { rootMargin: '150% 0px' });

    var ioFoco = new IntersectionObserver(function(es){
      es.forEach(function(e){
        var it = achar(e.target);
        if (!it) return;
        if (e.isIntersecting) toca(it); else para(it);
      });
    }, { threshold: 0.6 });

    /* O FOCO OLHA O PIN, NÃO A SEÇÃO (23/08/2026).

       Desde que #heliponto e #rooftop ganharam curso de rolagem, a seção mede
       100svh + 3 × 46svh = 238svh. O `threshold:0.6` do observador de foco
       nunca mais seria satisfeito — ele diria "fora de cena" para sempre e o
       vídeo não tocaria, sem erro e sem log. O pin continua sendo uma tela, e
       é ele a pergunta certa.

       O de PRÉ-CARGA continua na seção: ele quer saber "está chegando", e
       para isso a caixa maior serve igual. */
    /* E A LISTA DE PINS PRECISOU CRESCER (23/08/2026), quando a Villa Gávea
       virou cena: o pin dela chama-se `.vg-pin`, não `.cn-pin`. Sem o nome na
       lista, o observador caía no `|| it.sec` — a seção, que com curso de
       rolagem mede mais de uma tela — e o `threshold:0.6` nunca era satisfeito.
       O vídeo carregava (o observador de PRÉ-CARGA olha a seção e não se
       importa com o tamanho) e ficava parado no primeiro quadro, sem erro e
       sem log. Terceira vez que esta mesma armadilha morde neste projeto. */
    itens.forEach(function(it){
      ioCarga.observe(it.sec);
      ioFoco.observe(it.sec.querySelector('.cn-pin, .vg-pin') || it.sec);
    });
  } else {
    itens.forEach(function(it){ carrega(it); toca(it); });
  }

  /* `achar` recebe ora a seção (pré-carga), ora o pin (foco) — daí o
     `contains`, que cobre os dois sem o chamador precisar saber qual é. */
  function achar(el){
    for (var i = 0; i < itens.length; i++){
      if (itens[i].sec === el || itens[i].sec.contains(el)) return itens[i];
    }
    return null;
  }

  /* ---------------------------------------------------------------------
     O BOTÃO — leva à próxima assinatura.

     Três caminhos, nesta ordem, e cada um existe por um motivo:

       modo apresentação  __pmode.goToSection() respeita as paradas montadas
                          por ele; rolar por fora dessincronizaria o índice.
       ScrollSmoother     o scrollTo(alvo, true) dele é a rolagem suave da
                          casa. window.scrollTo não funciona aqui: a página
                          não rola, o conteúdo é transladado.
       nada disso         scrollIntoView, que é o que sobra no mobile.
     --------------------------------------------------------------------- */
  function vaiPara(sel){
    var alvo = document.querySelector(sel);
    if (!alvo) return;

    if (window.__pmode && window.__pmode.isActive && window.__pmode.isActive()){
      var secs = window.__pmode.sections && window.__pmode.sections();
      if (secs){
        var i = [].indexOf.call(secs, alvo);
        if (i >= 0 && window.__pmode.goToSection){ window.__pmode.goToSection(i); return; }
      }
    }
    if (window.__smoother && window.__smoother.scrollTo){
      window.__smoother.scrollTo(alvo, true);
      return;
    }
    alvo.scrollIntoView({ behavior:'smooth', block:'start' });
  }

  [].slice.call(document.querySelectorAll('[data-cena-prox]')).forEach(function(b){
    b.addEventListener('click', function(){ vaiPara(b.getAttribute('data-cena-prox')); });
  });

  /* ---------------------------------------------------------------------
     Handle de depuração, no mesmo espírito de window.__pmode e
     window.__trajetoria. Existe porque a peça inteira é dirigida por
     IntersectionObserver, e observer não se testa por inspeção: ou se rola a
     página de verdade, ou se chama o gatilho à mão. Sem isto, verificar
     "o vídeo trava mesmo no último quadro?" exigiria olhar quatro seções
     por 5 segundos cada e confiar no olho.
     --------------------------------------------------------------------- */
  window.__cenas = {
    itens: itens,
    toca: function(id){ var it = porId(id); if (it) toca(it); return !!it; },
    para: function(id){ var it = porId(id); if (it) para(it); return !!it; },
    carrega: function(id){ var it = porId(id); if (it) carrega(it); return !!it; },
    vaiPara: vaiPara,
    estado: function(){
      return itens.map(function(it){
        return { id: it.sec.id, carregado: it.carregado, travado: it.travado,
                 readyState: it.v.readyState, dur: it.v.duration || null,
                 t: +(it.v.currentTime || 0).toFixed(3), pausado: it.v.paused,
                 erro: it.v.error ? it.v.error.code : null };
      });
    }
  };
  function porId(id){
    for (var i = 0; i < itens.length; i++) if (itens[i].sec.id === id) return itens[i];
    return null;
  }
})();
