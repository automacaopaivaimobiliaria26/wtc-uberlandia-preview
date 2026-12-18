/* ==========================================================================
   CAPTURA — o modo que existe para tirar o retrato de uma lâmina

   Só liga com `?captura=<id-da-secao>`. Sem a flag este arquivo testa uma
   string e volta: nada é criado, nada é observado, nada é escrito. Mesma regra
   de js/marca-tune.js, js/torre-tune.js, js/onde-tune.js e js/gradiente-tune.js.

   PARA QUE SERVE. As miniaturas da trilha lateral (`assets/img/trilha/`) têm de
   ser o PRINT DA SEÇÃO, e não um desenho parecido com ela. Este modo prepara a
   página para que um Chrome sem cabeça fotografe uma lâmina por vez:

     "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
       --headless --disable-gpu --hide-scrollbars \
       --window-size=1600,900 --force-device-scale-factor=1 \
       --virtual-time-budget=6000 --screenshot=out.png \
       "http://localhost:4173/?captura=anatomia"

   ── AS QUATRO COISAS QUE ELE FAZ, E POR QUE CADA UMA ─────────────────────

   1. DESLIGA O SCROLLSMOOTHER. Ele mantém a rolagem real sob controle dele por
      `transform`; um `scrollTo` sem desligá-lo é desfeito no quadro seguinte —
      é o mesmo motivo pelo qual a trilha de pontos precisou de um dono para o
      clique. Sem isto a foto sai sempre do topo da página.

   2. TIRA O CROMO. Navbar, trilha de pontos, rail e os painéis das ferramentas
      de autor. Eles são a moldura do site, não a lâmina — e a miniatura tem de
      mostrar o que a pessoa vai ver, não a interface em volta.

   3. ACENDE TUDO. Reveal, formas de cena, trilha da Inconew, pranchas. É a
      mesma decisão do modo apresentação, e pelo mesmo motivo: uma foto tirada
      no meio de uma revelação mostra uma tela que não existe.

   4. PÕE A SEÇÃO NO TOPO DO QUADRO e avisa quando terminou, escrevendo
      `data-captura-pronta` no <html>. Serve para quem quiser esperar por um
      sinal em vez de por um tempo.

   ── O QUE ELE NÃO RESOLVE ────────────────────────────────────────────────

   Vídeo. Num Chrome sem cabeça o autoplay costuma ser recusado, e a lâmina sai
   com o PÔSTER — que é o primeiro quadro do mesmo filme, e portanto a mesma
   cena. Para as seções de mídia a diferença é de iluminação, não de conteúdo.
   ========================================================================== */
(function(){
  'use strict';

  var m = /[?&]captura=([A-Za-z0-9_-]+)/.exec(location.search);
  if (!m) return;
  var id = m[1];

  var raiz = document.documentElement;
  raiz.setAttribute('data-captura', id);

  var CSS =
    '[data-captura] .site-nav,' +
    '[data-captura] .dotnav,' +
    '[data-captura] .pmode-rail,' +
    '[data-captura] .pmode-railzone,' +
    '[data-captura] .pmode-toggle,' +
    '[data-captura] .pmode-dica,' +
    '[data-captura] .dot-dica,' +
    '[data-captura] #mtune,' +
    '[data-captura] #ttune,' +
    '[data-captura] #onde-tune,' +
    '[data-captura] #ptune,' +
    '[data-captura] .gtune{ display:none !important; }' +
    /* o cartão de filme é oferta do hero, não conteúdo da lâmina: numa
       miniatura de 256px ele vira uma mancha escura sem leitura possível */
    '[data-captura="hero"] .cartao-filme{ display:none !important; }';

  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  function prepara(){
    try { raiz.style.scrollBehavior = 'auto'; } catch(e){}

    /* 3 — tudo aceso */
    var pend = document.querySelectorAll('.inview:not(.is-visible)');
    for (var i = 0; i < pend.length; i++) pend[i].classList.add('is-visible');
    try { if (window.formasCena && window.formasCena.acendeTudo) window.formasCena.acendeTudo(); } catch(e){}
    try { if (window.__trajetoria && window.__trajetoria.assentar) window.__trajetoria.assentar(); } catch(e){}
    /* ----------------------------------------------------------------------
       AS CENAS QUE CONTAM PASSOS TAMBÉM VÃO PARA O FIM.

       Metade das lâminas deste deck revela por gesto: o bento acende um bloco
       por rolagem, o hub abre um ícone por clique, a Villa Gávea troca de
       empreendimento. Fotografadas no estado 0, elas saem VAZIAS — foi o que
       aconteceu na primeira leva com o comercial e o ecossistema, que vieram
       com um quadro branco e um núcleo solto.

       O contrato é o mesmo que o passador de slide usa: `{ total, escreve(k) }`
       publicado em `window.__nome`. Varrer o `window` por esse contrato é o que
       evita uma lista de treze nomes aqui, que envelheceria no dia em que a
       décima quarta cena entrasse.

       O CARTÃO DE FILME FICA DE FORA, e é o único: o `escreve(total)` dele ABRE
       o palco em tela cheia por cima do hero. O estado final dele não é a cena
       montada, é outra cena. */
    try {
      Object.keys(window).forEach(function(k){
        if (k.indexOf('__') !== 0 || k === '__cartaoFilme') return;
        var api = window[k];
        if (!api || typeof api !== 'object') return;
        if (typeof api.escreve !== 'function' || typeof api.total !== 'number') return;
        try { api.escreve(api.total); } catch(e){}
      });
      /* as cenas indexadas por seção (heliponto, rooftop) não têm nome próprio */
      if (window.__cenaPassos){
        Object.keys(window.__cenaPassos).forEach(function(k){
          var api = window.__cenaPassos[k];
          if (api && typeof api.escreve === 'function') { try { api.escreve(api.total); } catch(e){} }
        });
      }
    } catch(e){}

    try { if (window.__textoMotion) {
      var mots = document.querySelectorAll('.mot');
      for (var k = 0; k < mots.length; k++) mots[k].classList.add('mot-play');
    } } catch(e){}

    /* ----------------------------------------------------------------------
       4 — A LÂMINA VAI PARA O TOPO ESCONDENDO AS OUTRAS, e não rolando até ela.

       Rolar foi a primeira e a segunda tentativa — `window.scrollTo` depois de
       matar o ScrollSmoother, e depois `__smoother.scrollTo`. As duas deram
       PÁGINA EM BRANCO no Chrome sem cabeça, e a causa é o
       `--virtual-time-budget`: ele adianta o relógio o mais rápido que consegue,
       e o smoother, que persegue a posição alvo por delta de tempo a cada
       quadro, recebe saltos enormes e passa do fim do documento. Só o hero saía
       certo, porque para ele não havia rolagem nenhuma.

       Escondida a concorrência, a seção alvo é o primeiro elemento do documento
       e a rolagem fica em zero — o mesmo caso do hero, que já funcionava.

       SOBE A ÁRVORE ATÉ O `#smooth-content`, escondendo os irmãos em CADA
       nível. A terceira tentativa foi um seletor de um nível só
       (`#smooth-content > *:not(#id)`) e também deu branco: as seções não são
       filhas do `#smooth-content`, são netas — mora um `<main>` entre os dois, e
       o seletor escondia justamente ele.

       `style.display` no elemento e não uma classe: são poucos nós, o modo é de
       captura e some no F5, e assim não há regra nova para competir com o CSS
       da peça. */
    var alvo = document.getElementById(id);
    if (!alvo){ raiz.setAttribute('data-captura-pronta', 'sem-secao'); return; }

    var no = alvo, palco = document.getElementById('smooth-content') || document.body;
    while (no && no.parentElement && no !== palco){
      var pai = no.parentElement, filhos = pai.children;
      for (var f = 0; f < filhos.length; f++){
        if (filhos[f] !== no) filhos[f].style.display = 'none';
      }
      no = pai;
    }

    try {
      if (window.__smoother && window.__smoother.scrollTo) window.__smoother.scrollTo(0, false);
      else window.scrollTo(0, 0);
    } catch(e){}
    try { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); } catch(e){}

    /* o aviso vem dois quadros depois do último ajuste: é quando o navegador
       terminou de compor o que acabou de mudar. */
    /* o smoother interpola mesmo com `smooth:false` em alguns quadros; um
       respiro curto antes do aviso evita a foto no meio do caminho. */
    setTimeout(function(){
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          raiz.setAttribute('data-captura-pronta', '1');
        });
      });
    }, 500);
  }

  /* espera o `load` e mais um respiro: as cenas montadas por JS (a órbita, o
     bento, a matriz) só existem depois dos scripts delas rodarem, e a trajetória
     redesenha a curva quando as fontes assentam (600ms no arquivo dela). */
  window.addEventListener('load', function(){ setTimeout(prepara, 900); });
})();
