/* ==========================================================================
   Vídeos de fundo em laço — tocam com a seção na tela, param fora dela.

   ESTE ARQUIVO ERA CÓDIGO MORTO. Veio do projeto iGreen procurando `.hqbg`,
   `.evid`, `.pbg` e `video[src*="bolt-glass"]` — nenhuma dessas classes existe
   aqui, e ele nunca chegou a ser referenciado no index.html. Em 23/08/2026,
   quando o `#legado` trocou a foto por vídeo, ele foi reescrito para o que a
   casa de fato precisava: um controlador genérico de FUNDO EM LAÇO.

   A DIFERENÇA PARA O js/cena-video.js, que é o outro controlador de vídeo
   daqui: aquele é para CENA — o vídeo toca uma vez, trava no último quadro e
   vira imagem parada, porque um render de arquitetura é feito para ser visto
   uma vez. Este é para FUNDO — animação abstrata que existe para a seção não
   ficar morta, e que só faz sentido em laço.

   Marque a seção com `data-fundo-video` e ponha o caminho em `data-src` no
   <video>. O `src` entra tarde de propósito: declarado no HTML com preload,
   competiria com o vídeo do hero na primeira tela.
   ========================================================================== */
(function(){
  'use strict';

  if (!('IntersectionObserver' in window)) return;

  var secoes = [].slice.call(document.querySelectorAll('[data-fundo-video]'));
  if (!secoes.length) return;

  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var itens = secoes.map(function(sec){
    var v = sec.querySelector('video');
    if (!v) return null;
    /* muted é atributo E propriedade: sem a propriedade, o autoplay
       programático é barrado no Safari mesmo com o atributo presente */
    v.muted = true;
    v.loop = true;
    v.setAttribute('muted', '');
    v.setAttribute('loop', '');
    v.setAttribute('playsinline', '');
    return { sec: sec, v: v, carregado: false, visivel: false };
  }).filter(Boolean);
  if (!itens.length) return;

  function carrega(it){
    if (it.carregado) return;
    var s = it.v.getAttribute('data-src');
    if (!s) return;
    it.carregado = true;
    it.v.setAttribute('src', s);
    it.v.load();
  }

  /* SOB REDUCED-MOTION o vídeo carrega e mostra UM quadro, parado. Não é o
     pôster: o pôster é a primeira imagem do arquivo, e num fundo abstrato ela
     costuma ser o momento mais vazio. Um segundo adiante já tem desenho. */
  function congela(it){
    carrega(it);
    var em = function(){ try { it.v.currentTime = 1.2; } catch(e){} };
    if (it.v.readyState >= 1) em();
    else it.v.addEventListener('loadedmetadata', em, { once:true });
  }

  if (REDUZ){ itens.forEach(congela); return; }

  /* O ALVO É O PIN QUANDO EXISTE — a seção pode ter curso de rolagem e medir
     várias telas, e aí nenhum threshold sobre ela seria satisfeito. Mesma
     correção que o js/cena-video.js levou no mesmo dia. */
  function alvo(it){ return it.sec.querySelector('.cn-pin, .lg-pin, .px-pin') || it.sec; }

  var ioCarga = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var it = achar(e.target);
      if (it && e.isIntersecting){ carrega(it); ioCarga.unobserve(e.target); }
    });
  }, { rootMargin: '150% 0px' });

  /* A COMPORTA. Estar na tela é condição necessária, não suficiente: uma
     seção pode ter estados internos e querer o fundo só em alguns. Quem tiver
     essa opinião escreve `data-fundo-ativo="0"` na seção (é o que o
     js/plantas.js faz fora da ficha técnica) e chama `revalida()`. Sem o
     atributo, nada muda — a maioria das seções nunca vai precisar dele. */
  function liberado(it){ return it.sec.getAttribute('data-fundo-ativo') !== '0'; }

  function decide(it){
    if (it.visivel && liberado(it)){
      carrega(it);
      var p = it.v.play();
      if (p && p.catch) p.catch(function(){});
    } else {
      try { it.v.pause(); } catch(err){}
    }
  }

  var ioToca = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var it = achar(e.target);
      if (!it) return;
      it.visivel = e.isIntersecting;
      if (e.isIntersecting) carrega(it);
      decide(it);
    });
  }, { threshold: 0.12 });

  itens.forEach(function(it){ ioCarga.observe(it.sec); ioToca.observe(alvo(it)); });

  function achar(el){
    for (var i = 0; i < itens.length; i++){
      if (itens[i].sec === el || itens[i].sec.contains(el)) return itens[i];
    }
    return null;
  }

  window.__fundoVideo = {
    /* o observador não vê atributo mudar; quem move a comporta avisa aqui */
    revalida: function(){ itens.forEach(decide); },
    estado: function(){
      return itens.map(function(it){
        return { id: it.sec.id, carregado: it.carregado, readyState: it.v.readyState,
                 t: +(it.v.currentTime || 0).toFixed(2), pausado: it.v.paused,
                 visivel: it.visivel, liberado: liberado(it),
                 laco: it.v.loop, erro: it.v.error ? it.v.error.code : null };
      });
    }
  };
})();
