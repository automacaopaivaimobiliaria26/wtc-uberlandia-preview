/* ==========================================================================
   TELA CHEIA — um lugar só para pedir e soltar

   Três coisas do deck querem tela cheia e não podem brigar entre si: o modo
   apresentação (a página inteira), o filme institucional e o filme de
   Uberlândia (o palco do vídeo). Sem um dono comum, o segundo pedido cancela o
   primeiro em silêncio — a API tem UM elemento em tela cheia por vez, e quem
   pede depois toma o lugar de quem pediu antes.

   `window.__telaCheia = { pede(el), solta(), alvo(), suportada }`

   ── O QUE ESTE ARQUIVO RESOLVE, E QUE UMA CHAMADA SOLTA NÃO RESOLVERIA ────

   1. PREFIXO. Safari só tem `webkitRequestFullscreen`, e no <video> do iPhone
      nem isso — lá é `webkitEnterFullscreen`, que é do elemento de mídia e não
      da API de documento. Um `if` num lugar só.

   2. GESTO. O navegador só atende o pedido dentro de um gesto do usuário. Como
      todas as chamadas daqui nascem de clique ou de tecla, isso vale — mas a
      promessa REJEITA quando não vale, e uma rejeição não tratada suja o
      console e, em alguns navegadores, aborta o resto do handler. O `catch`
      silencioso é deliberado: não conseguir tela cheia não pode impedir o
      filme de tocar.

   3. QUEM PEDIU O QUÊ. `alvo()` devolve o elemento em tela cheia agora. É o
      que permite ao filme, ao acabar, DEVOLVER a tela cheia à apresentação em
      vez de sair dela — sair deixaria o deck numa janela normal no meio da
      fala.
   ========================================================================== */
(function(){
  'use strict';

  var d = document;
  var raiz = d.documentElement;

  var suportada = !!(raiz.requestFullscreen || raiz.webkitRequestFullscreen);

  function alvo(){
    return d.fullscreenElement || d.webkitFullscreenElement || null;
  }

  function pede(el){
    if (!suportada || !el) return;
    if (alvo() === el) return;          /* já é ele: pedir de novo pisca a tela */
    var f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return;
    try {
      /* `navigationUI:'hide'` é ignorado onde não existe; onde existe, tira a
         barra de navegação que alguns navegadores desenham por cima. */
      var p = f.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(function(){});
    } catch(e){}
  }

  function solta(){
    if (!alvo()) return;
    var f = d.exitFullscreen || d.webkitExitFullscreen;
    if (!f) return;
    try {
      var p = f.call(d);
      if (p && p.catch) p.catch(function(){});
    } catch(e){}
  }

  window.__telaCheia = {
    pede: pede,
    solta: solta,
    alvo: alvo,
    suportada: suportada
  };
})();
