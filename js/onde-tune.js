/* ==========================================================================
   ONDE ESTOU — ferramenta de autor para achar seção vazia

   Só liga com `?onde` na URL (ou Ctrl+Shift+O). Sem a flag este arquivo testa
   uma string e volta: nada é criado, nada é observado, nada é escrito. Mesma
   regra de js/marca-tune.js, js/torre-tune.js e js/gradiente-tune.js.

   POR QUE ELA EXISTE. Um print de uma tela vazia não tem o que identificar:
   não há um pixel de conteúdo, nem um ponto aceso na trilha, nem um título.
   Perguntar "qual seção é essa?" custa uma ida e volta inteira, e a resposta
   costuma ser "não sei, é cinza".

   O que a etiqueta responde, sempre para a seção que está no MEIO da janela:

     · o `id` dela — que é o que falta no print;
     · a ALTURA dela contra a da janela. Uma seção de 380svh é uma seção com
       curso de rolagem;
     · a altura do PIN dela, se tiver. É a comparação entre os dois que denuncia
       o defeito que estamos caçando: quando a seção mede 380svh e o pin mede
       100, as outras 280 dependem do pin ficar preso. Se ele soltar antes, o
       que aparece é o fundo da seção e mais nada;
     · quanto do meio da janela está coberto por algo que não seja o fundo da
       própria seção. `elementFromPoint` em nove pontos: se os nove devolverem
       a própria seção, a tela está vazia — e a etiqueta diz VAZIA.

   `elementFromPoint` força sincronização de layout, e por isso ela só roda em
   `requestAnimationFrame` depois do scroll parar (120ms). Numa ferramenta de
   autor isso não custa nada; num arquivo do site custaria a cada quadro.
   ========================================================================== */
(function(){
  'use strict';

  var LIGADO = /[?&]onde(=|&|$)/.test(location.search);
  var cx, badge, t = null;

  function ligar(){
    if (document.getElementById('onde-tune')) return;
    var st = document.createElement('style');
    st.textContent =
      '#onde-tune{position:fixed;z-index:99999;left:14px;bottom:14px;max-width:420px;' +
      ' padding:10px 13px;border-radius:10px;background:#0E1015;color:#F6F1E7;' +
      ' font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;' +
      ' border:1px solid rgba(246,241,231,.18);box-shadow:0 14px 40px rgba(0,0,0,.6);' +
      ' pointer-events:none;white-space:pre-wrap}' +
      '#onde-tune b{color:#F09F54}' +
      '#onde-tune .vazia{color:#FF7A6B;font-weight:700}';
    document.head.appendChild(st);
    badge = document.createElement('div');
    badge.id = 'onde-tune';
    document.body.appendChild(badge);
    window.addEventListener('scroll', agenda, { passive:true });
    window.addEventListener('resize', agenda, { passive:true });
    agenda();
  }

  function agenda(){
    if (t) clearTimeout(t);
    t = setTimeout(function(){ requestAnimationFrame(mede); }, 120);
  }

  function mede(){
    var W = window.innerWidth, H = window.innerHeight;
    var meio = document.elementFromPoint(W / 2, H / 2);
    var sec = meio && meio.closest ? meio.closest('section[id]') : null;
    if (!sec){ badge.textContent = 'nada sob o centro da janela'; return; }

    var r = sec.getBoundingClientRect();
    var pin = sec.querySelector('[class$="-pin"]');
    var rp = pin ? pin.getBoundingClientRect() : null;

    /* NOVE PONTOS, e não um. Um ponto no centro cai justamente onde a maioria
       das cenas põe a figura — daria "tem conteúdo" numa tela cujo resto está
       vazio. A malha 3×3 a 20/50/80% pega as quinas do quadro. */
    var vazios = 0, total = 0;
    [.2, .5, .8].forEach(function(fy){
      [.2, .5, .8].forEach(function(fx){
        total++;
        var e = document.elementFromPoint(W * fx, H * fy);
        /* "vazio" = o que está ali é a própria seção, o pin dela ou o corpo da
           página. Qualquer descendente real conta como conteúdo. */
        if (!e || e === sec || e === pin || e === document.body ||
            e === document.documentElement || e.id === 'smooth-content' ||
            e.id === 'smooth-wrapper') vazios++;
      });
    });

    var linhas = [
      'seção  <b>#' + sec.id + '</b>' +
        (sec.getAttribute('data-tom') ? '  tom=' + sec.getAttribute('data-tom') : '  tom=papel'),
      'altura <b>' + (r.height / H * 100).toFixed(0) + 'svh</b>' +
        '   topo em ' + (r.top / H * 100).toFixed(0) + 'svh',
      /* A ESCALA DO MODO APRESENTAÇÃO, quando há. `encaixaSlides` encolhe por
         `transform` a seção que não cabe na altura do quadro, e guarda o fator
         em `dataset.pmEscala`. É o número que explica moldura clara em volta de
         uma lâmina com fundo próprio: escala encolhe o `background` junto. */
      sec.dataset.pmEscala
        ? 'escala <b style="color:#FF7A6B">' + sec.dataset.pmEscala + '</b>' +
          '   (a lâmina foi encolhida para caber)'
        : 'escala 1 — sem encaixe',
      pin ? 'pin    <b>' + (rp.height / H * 100).toFixed(0) + 'svh</b>' +
            '   topo em ' + (rp.top / H * 100).toFixed(0) + 'svh' +
            '   (' + pin.className.trim().split(/\s+/)[0] + ')'
          : 'pin    nenhum',
      'quadro ' + (vazios === total
        ? '<span class="vazia">VAZIA — os 9 pontos caem na própria seção</span>'
        : (total - vazios) + '/' + total + ' pontos com conteúdo')
    ];
    badge.innerHTML = linhas.join('\n');
  }

  document.addEventListener('keydown', function(e){
    if (e.ctrlKey && e.shiftKey && (e.key === 'O' || e.key === 'o')){
      e.preventDefault(); ligar();
    }
  });

  if (!LIGADO) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
