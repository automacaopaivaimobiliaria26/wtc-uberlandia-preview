/* ==========================================================================
   FILME — o clique que toca, a saída que pausa

   Duas cenas usam isto (o filme de Uberlândia e o institucional da 2ª fase).
   Ver o porquê do botão no cabeçalho de css/filme.css.

   O que este arquivo garante, além do óbvio:

   1. SÓ CARREGA NO CLIQUE. O <video> nasce com `preload="none"`; o `load()`
      no primeiro clique é o que autoriza os megabytes a saírem do servidor.

   2. PAUSA AO SAIR DA TELA. Um filme de 3min40 continuando a tocar três
      seções abaixo é som sem imagem no meio de outra fala — o pior tipo de
      bug, porque quem apresenta não entende de onde vem. Um
      IntersectionObserver com limiar baixo resolve; ele NÃO retoma sozinho ao
      voltar, porque retomar é decisão de quem apresenta, não da página.

   3. NÃO TEM LAÇO. Chegou ao fim, para e volta a oferecer o botão — agora
      lendo "ver de novo". Filme institucional em laço vira papel de parede.
   ========================================================================== */
(function(){
  'use strict';
  var cenas = Array.prototype.slice.call(document.querySelectorAll('.filme'));
  if (!cenas.length) return;

  cenas.forEach(function(cena){
    var v = cena.querySelector('.filme__video');
    var b = cena.querySelector('.filme__play');
    if (!v || !b) return;

    var carregado = false;

    /* ======================================================================
       TELA CHEIA NO PLAY  (25/08/2026, pedido do dono)

       O QUADRO E NÃO O <video>. Pedindo tela cheia para o elemento de vídeo,
       quem desenha os controles é o NAVEGADOR — a barra de progresso, o botão
       de som, o relógio. É um filme institucional numa apresentação, não um
       player; o `.filme__quadro` leva junto a legenda, o véu e o botão de
       fechar que a peça desenhou.

       E DEVOLVE PARA A APRESENTAÇÃO AO ACABAR, em vez de sair da tela cheia.
       Se o deck está em modo apresentação, ele JÁ estava em tela cheia quando
       o filme começou; soltar no fim jogaria a apresentação de volta para uma
       janela normal no meio da fala. `__telaCheia.alvo()` é o que permite
       distinguir os dois casos — ver js/tela-cheia.js.
       ====================================================================== */
    var raiz = document.documentElement;
    function apresentando(){ return raiz.classList.contains('pmode-active'); }
    function devolve(){
      if (!window.__telaCheia) return;
      if (apresentando()) window.__telaCheia.pede(raiz);
      else window.__telaCheia.solta();
    }

    b.addEventListener('click', function(){
      if (!carregado){ v.load(); carregado = true; }
      cena.classList.remove('is-fim');
      cena.classList.add('is-tocando');
      if (window.__telaCheia) window.__telaCheia.pede(cena.querySelector('.filme__quadro') || cena);
      var p = v.play();
      if (p && p.catch) p.catch(function(){
        /* o navegador recusou: devolve o botão em vez de deixar a cena presa
           num estado "tocando" que não está tocando nada. */
        cena.classList.remove('is-tocando');
        devolve();
      });
    });

    v.addEventListener('ended', function(){
      cena.classList.remove('is-tocando');
      cena.classList.add('is-fim');
      devolve();
    });

    /* clicar no filme em andamento pausa — é o gesto que todo mundo tenta. */
    v.addEventListener('click', function(){
      if (v.paused) { v.play(); cena.classList.add('is-tocando'); }
      else { v.pause(); cena.classList.remove('is-tocando'); }
    });

    /* ==========================================================================
       A PORTA — para o passador de slide  (25/08/2026)

       Pedido do dono: "ajuste o vídeo no modo apresentação: clica, ele dá o
       play; termina; clica, ele desce para a próxima seção."

       São DOIS ESTADOS, e por isso `total:1` (a contagem vai de 0 a total):

         0  parado, no pôster — é como a seção recebe quem chega
         1  tocando

       Com isso o passador faz exatamente o que foi pedido: o primeiro clique
       sai de 0 para 1 e o filme começa; quando acaba, o segundo clique já não
       tem estado para onde ir dentro da seção e vira a próxima parada do deck.

       `escreve(0)` PAUSA E NÃO REBOBINA, pela mesma razão do cartão de filme
       do hero: perder um minuto de filme por um clique errado, ao vivo, não
       tem conserto na frente do cliente.

       A porta é publicada com o id da seção em camelo — `#filme-wtc` vira
       `__filmeWtc` —, que é o nome que js/presentation-mode.js procura. */
    var camelo = cena.id.replace(/-([a-z])/g, function(_, c){ return c.toUpperCase(); });
    window['__' + camelo] = {
      total: 1,
      passo: function(){ return v.paused ? 0 : 1; },
      escreve: function(k){
        if (k >= 1){
          if (!carregado){ v.load(); carregado = true; }
          cena.classList.remove('is-fim');
          cena.classList.add('is-tocando');
          var p = v.play();
          if (p && p.catch) p.catch(function(){ cena.classList.remove('is-tocando'); });
        } else {
          if (!v.paused) v.pause();
          cena.classList.remove('is-tocando');
        }
      }
    };

    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting && !v.paused){
          v.pause();
          cena.classList.remove('is-tocando');
        }
      });
    }, { threshold: 0.15 });
    io.observe(cena);
  });
})();
