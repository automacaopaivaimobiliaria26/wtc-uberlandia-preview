/* ==========================================================================
   Portfólio (#empreendimentos) — a seção trava e a rolagem passa as obras.

   Camada de INTEGRAÇÃO, no mesmo espírito de js/mapa-pin.js: o componente da
   galeria não é tocado, só ganha um dono para a posição enquanto a seção está
   presa na tela.

   O DESENHO, em uma frase: `.emp__pin` fica fixo por uma tela, e o progresso
   da rolagem dentro do curso vira `--gal-pos` — 0 na primeira obra, N-1 na
   última. Cada obra atravessa o centro da tela e é ali que ela acende. É o
   mesmo mecanismo da seção Ecossistema do projeto de referência, onde a
   timeline do deck é escrubada pelo ScrollTrigger.

   POR QUE O PIN É DO SCROLLTRIGGER E NÃO O `position:sticky` DO CSS: o
   ScrollSmoother põe `transform` no #smooth-content, e transform quebra
   sticky — o scrollport passa a ser o #smooth-wrapper, cujo scrollTop fica em
   0 para sempre, então o deslocamento nunca engata e o bloco passa reto. Não
   é escolha: é como o smoother funciona. Sem smoother (fallback), o sticky do
   CSS dá conta sozinho e aqui só se lê o progresso.

   POR QUE `escreve()` E NÃO CLIQUE SINTÉTICO: durante o scrub a posição é
   contínua e muda a cada quadro. Clique só produz posições inteiras, com o
   tween da casa por cima — o que brigaria com a rolagem. `window.__galFila`
   (js/galeria-obras.js) existe para isto: uma porta só, e a variável de
   posição continua morando num lugar só.

   DOIS DESLIGAMENTOS, e os dois são correção e não zelo:
   - ≤1024px: nem carrega. No celular o polegar já arrasta a fila; travar a
     tela seria trocar um gesto que funciona por outro.
   - `html.pmode-active`: em apresentação quem percorre as obras é o passo. Se
     o scrub continuasse de pé, ele empurraria `--gal-pos` a partir da posição
     de rolagem e brigaria com o passo — dois donos da mesma variável, e o
     sintoma seria a obra voltando sozinha para a primeira.
   ========================================================================== */
(function(){
  'use strict';

  if (window.matchMedia('(max-width:1024px)').matches) return;

  /* VITRINE NÃO TEM CURSO A PERCORRER (24/08/2026). Com `gal--vitrine` as
     quatro obras aparecem de uma vez; travar a seção por N telas de rolagem
     deixaria o visitante empurrando a página contra uma cena que não muda. */
  if (document.querySelector('.gal--vitrine')) return;

  var sec  = document.getElementById('empreendimentos');
  var pin  = sec && sec.querySelector('.emp__pin');
  var fila = window.__galFila;
  if (!sec || !pin || !fila || !window.ScrollTrigger) return;

  var N = fila.total || 0;
  if (N < 2) return;                 /* uma obra só não tem curso a percorrer */

  /* a altura do curso sai da contagem real de obras, não de um número no CSS */
  sec.style.setProperty('--gal-n', N);

  var raiz = document.documentElement;
  var st = null;

  function apresentando(){ return raiz.classList.contains('pmode-active'); }

  function aoRolar(self){
    /* guarda dupla: a classe pode entrar no meio de um quadro do ScrollTrigger */
    if (apresentando()) return;
    fila.escreve(self.progress * (N - 1));
  }

  function liga(){
    if (st || apresentando()) return;

    if (window.__smoother){
      /* o sticky sai do caminho para não disputar com o transform do pin */
      pin.style.position = 'relative';
      pin.style.top = 'auto';
      st = ScrollTrigger.create({
        trigger: sec, start: 'top top', end: 'bottom bottom',
        pin: pin,
        /* pinSpacing:false porque a altura extra JÁ é o `min-height` da seção
           no CSS. Deixar o ScrollTrigger inserir o espaçador dele somaria uma
           segunda altura e o curso dobraria. */
        pinSpacing: false,
        anticipatePin: 1,
        onUpdate: aoRolar
      });
    } else {
      /* sem smoother o sticky do CSS já prende; aqui só se lê o progresso */
      st = ScrollTrigger.create({
        trigger: sec, start: 'top top', end: 'bottom bottom',
        onUpdate: aoRolar
      });
    }
  }

  function desliga(){
    if (!st) return;
    st.kill(true);                   /* true = reverte o pin e devolve o layout */
    st = null;
    pin.style.position = '';
    pin.style.top = '';
  }

  liga();

  /* ------------------------------------------------------------------------
     A TROCA DE MODO.

     Observa a classe em vez de ser chamado pelo modo apresentação: assim os
     dois arquivos não precisam se conhecer. A ordem importa e está resolvida —
     `enter()` do pmode adiciona a classe e JÁ chama `rebuildIndex()` de forma
     síncrona; o callback do observer roda depois disso, então as paradas que
     ele acabou de calcular estão medindo a seção AINDA com o pin de pé (uma
     seção de quatro telas). Por isso o rebuild é pedido de novo aqui, depois
     de o layout voltar ao tamanho normal.
     ------------------------------------------------------------------------ */
  var eraApresentacao = apresentando();
  new MutationObserver(function(){
    var agora = apresentando();
    if (agora === eraApresentacao) return;
    eraApresentacao = agora;

    if (agora) desliga(); else liga();

    ScrollTrigger.refresh();
    if (window.__pmode && window.__pmode.rebuild) window.__pmode.rebuild();
  }).observe(raiz, { attributes:true, attributeFilter:['class'] });

  /* ------------------------------------------------------------------------
     AS SETAS PASSAM A ROLAR, em vez de empurrar a fila.

     O componente escuta ←/→/↑/↓/Home/End no palco e chama o tween dele. Com o
     pin de pé isso é um segundo dono da posição: o passo aconteceria e o quadro
     seguinte de rolagem o desfaria — a obra "voltando sozinha". Interceptando
     na captura, a tecla vira o que ela deveria ser aqui: um salto de rolagem
     até o ponto do curso em que aquela obra está no centro.

     Sem pin este handler não faz nada e o componente segue mandando, que é o
     certo no celular e em apresentação.
     ------------------------------------------------------------------------ */
  function rolaAteObra(i){
    if (!st) return;
    i = Math.max(0, Math.min(N - 1, i));
    var y = st.start + (st.end - st.start) * (i / (N - 1));
    if (window.__smoother) window.__smoother.scrollTo(y, true);
    else window.scrollTo({ top:y, behavior:'smooth' });
  }

  var palco = document.getElementById('gal');
  if (palco) palco.addEventListener('keydown', function(e){
    if (!st || apresentando()) return;
    var atual = Math.round(fila.pos()), alvo;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown')     alvo = atual + 1;
    else if (k === 'ArrowLeft' || k === 'ArrowUp')   alvo = atual - 1;
    else if (k === 'Home')                           alvo = 0;
    else if (k === 'End')                            alvo = N - 1;
    else return;
    e.preventDefault();
    e.stopPropagation();
    rolaAteObra(alvo);
  }, true);

  /* handle: js/galeria-lightbox.js pergunta se a rolagem está no comando antes
     de mover a fila num clique. Se estiver, o clique só abre a foto. */
  window.__galPin = {
    ativo: function(){ return !!st; },
    liga: liga, desliga: desliga,
    rolaAteObra: rolaAteObra
  };
})();
