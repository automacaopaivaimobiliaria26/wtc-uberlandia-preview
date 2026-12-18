/* ==========================================================================
   Nomes de peso (#nomes-de-peso) — o motor da galeria das assinaturas.

   Vindo de components/gpt/secao-Assinaturas. O arquivo entregue tinha hover e
   clique; o prompt dele pede mais três coisas que não vinham:

     §7  navegação por ROLAGEM — "funcionalidade obrigatória"
     §9  passador de slide (← 01/03 →)
     §11 indicador de progresso com o accent do Design System

   E a §8 diz por que as três não podem ser sistemas separados: "o estado
   ativo deve ser compartilhado". Então tudo aqui gira em torno de UMA
   variável — `ativo`, inteiro de 0 a 2 — e existem quatro portas que a
   escrevem: o mouse, a rolagem (via pin), o passador e o modo apresentação.
   Nenhuma delas guarda contagem própria.

   O ORIGINAL LIA A ROLAGEM SOZINHO, num controller à parte
   (WTC_Carousel_Hover_Luxe_controller.js) que nunca chegou a ser ligado ao
   HTML. Ele usava `window.scroll` + `getBoundingClientRect`, e isso não
   funcionaria aqui: o site roda ScrollSmoother, a janela não rola de verdade
   e o evento praticamente não dispara. Quem move a posição é
   js/secao-passos.js, como nas outras seis seções.
   ========================================================================== */
(function(){
  'use strict';

  var palco = document.getElementById('lx');
  if (!palco) return;

  var grade = palco.querySelector('.lx__grade');
  var cards = [].slice.call(palco.querySelectorAll('.lx__card'));
  if (!cards.length) return;

  var N = cards.length;
  var conta = palco.querySelector('.lx__conta b');
  var barra = palco.querySelector('.lx__barra i');
  var antes = palco.querySelector('.lx__seta[data-dir="-1"]');
  var depois = palco.querySelector('.lx__seta[data-dir="1"]');

  var ativo = 0;

  /* ------------------------------------------------------------------------
     O REALCE É CLASSE, E NÃO `:hover` NO CSS.

     O arquivo original apagava os vizinhos com
     `.luxe-grid:has(.luxe-card:hover) .luxe-card:not(:hover)`. É elegante e
     funciona só com mouse — a rolagem, o passador e o modo apresentação não
     têm hover para oferecer e ficariam sem realce nenhum. Aqui o mouse é só
     mais um dos quatro gatilhos que escrevem a mesma variável.
     ------------------------------------------------------------------------ */
  function escreve(k){
    ativo = Math.max(0, Math.min(N - 1, Math.round(k)));
    cards.forEach(function(c, i){
      var eu = i === ativo;
      c.classList.toggle('is-ativo', eu);
      c.setAttribute('aria-current', eu ? 'true' : 'false');
    });
    grade.setAttribute('data-tem-ativo', '');
    if (conta) conta.textContent = String(ativo + 1).padStart(2, '0');
    if (barra) barra.style.transform = 'translateX(' + (ativo * 100) + '%)';
    if (antes)  antes.disabled  = ativo === 0;
    if (depois) depois.disabled = ativo === N - 1;
  }

  /* mouse: entra num card, ele vira o ativo. Sair NÃO devolve ao anterior —
     a peça fica no último que a pessoa olhou, que é o que o passador e a
     rolagem também deixam. Voltar sozinho ao card 1 ao tirar o mouse seria
     desfazer uma escolha que a pessoa acabou de fazer. */
  cards.forEach(function(c, i){
    c.addEventListener('mouseenter', function(){ escreve(i); });
    c.addEventListener('focus', function(){ escreve(i); });
  });

  /* ==========================================================================
     OS CLIQUES CALAM NO MODO APRESENTAÇÃO  (25/08/2026)

     "Não deve ter clique no modo apresentação: clica, entra na seção; clica
     novamente, desce para a próxima."

     A lâmina virou UMA parada no passador, e isso sozinho não bastava: os
     gatilhos próprios do componente continuavam de pé. Clicar num retrato
     abria a vista de detalhe, e o gesto de PASSAR DE LÂMINA virava o gesto de
     abrir um card — o apresentador clicava para sair e entrava mais fundo.

     É a mesma auditoria descrita em js/rotas.js: contar paradas do passador
     mede metade; a outra metade são os controles que o componente instalou
     por conta.

     `mouseenter` e `focus` FICAM. Eles movem o realce entre os três, não abrem
     nada, e o realce seguindo o ponteiro é o que faz a lâmina parecer viva
     enquanto se fala sobre ela. O que não pode é um clique mudar de tela.
     ========================================================================== */
  function apresentando(){
    return document.documentElement.classList.contains('pmode-active');
  }

  [antes, depois].forEach(function(b){
    if (b) b.addEventListener('click', function(e){
      e.stopPropagation();
      if (apresentando()) return;
      escreve(ativo + parseInt(b.getAttribute('data-dir'), 10));
    });
  });

  /* ========================================================================
     A VISTA DE DETALHE

     Montada em <body> e não dentro da seção: o #smooth-content carrega o
     transform do ScrollSmoother, e transform cria bloco de contenção para
     `position:fixed` — lá dentro o overlay se prenderia ao conteúdo rolado
     em vez da janela. Mesma razão, e mesma solução, do js/galeria-lightbox.js.
     ======================================================================== */
  var det = document.createElement('div');
  det.className = 'lx-det';
  det.setAttribute('role', 'dialog');
  det.setAttribute('aria-modal', 'true');
  det.setAttribute('aria-hidden', 'true');
  det.innerHTML =
    '<div class="lx-det__painel">' +
      '<button class="lx-det__fechar" type="button" aria-label="Fechar">&times;</button>' +
      '<img class="lx-det__foto" alt="" width="414" height="483">' +
      '<div class="lx-det__info">' +
        '<p class="lx-det__num"></p>' +
        '<h3 class="lx-det__titulo"></h3>' +
        '<p class="lx-det__papel"></p>' +
        '<p class="lx-det__desc"></p>' +
      '</div>' +
    '</div>';
  document.body.appendChild(det);

  var dFoto = det.querySelector('.lx-det__foto');
  var dNum  = det.querySelector('.lx-det__num');
  var dTit  = det.querySelector('.lx-det__titulo');
  var dPap  = det.querySelector('.lx-det__papel');
  var dDesc = det.querySelector('.lx-det__desc');

  var aberto = false, focoAnterior = null;

  /* ==========================================================================
     O DETALHE NÃO ABRE EM APRESENTAÇÃO  (25/08/2026, pedido do dono:
     "oculte esse popup no modo apresentação para todos os 3")

     Ele foi desenhado para quem lê a página sozinho: o texto de cada
     assinatura só existe dentro dele, e clicar no retrato é a única forma de
     chegar lá.

     Ao vivo a conta é outra. O texto do detalhe é justamente o que quem
     apresenta está FALANDO — projetá-lo é pedir que a plateia leia em vez de
     ouvir. E o popup cobre a lâmina inteira: some a grade das três, some a
     comparação entre elas, e o que fica é uma foto de 1.100px com um botão de
     fechar que só quem está no teclado pode usar.

     A GUARDA FICA AQUI DENTRO, e não só no chamador. `abre` tem TRÊS portas —
     o clique no cartão, o Enter/Espaço no cartão e o passador — e tapar uma
     delas deixaria as outras duas abrindo. Uma pergunta, no lugar por onde
     todas passam.

     `escreve(i)` CONTINUA RODANDO antes do desvio: em apresentação o efeito
     útil de "abrir" a assinatura i é selecioná-la, e é isso que sobra. Sem
     essa linha, um clique no retrato durante a apresentação não faria nada —
     que é o defeito dos cliques mudos, já corrigido em quatro seções.
     ========================================================================== */
  function abre(i){
    var c = cards[i];
    escreve(i);
    if (document.documentElement.classList.contains('pmode-active')) return;
    dFoto.src = c.querySelector('.lx__foto').getAttribute('src');
    dFoto.alt = c.getAttribute('data-nome') || '';
    dNum.textContent  = String(i + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    dTit.textContent  = c.getAttribute('data-nome') || '';
    dPap.textContent  = c.getAttribute('data-papel') || '';
    dDesc.textContent = c.getAttribute('data-desc') || '';
    focoAnterior = document.activeElement;
    det.classList.add('is-aberto');
    det.setAttribute('aria-hidden', 'false');
    aberto = true;
    /* A TRAVA DE ROLAGEM NÃO É `body{overflow:hidden}`, que era o que o
       arquivo original fazia. Com o ScrollSmoother a página não rola pelo
       body — o transform vive no #smooth-content —, então aquilo não travava
       nada e o fundo continuava correndo atrás do overlay. */
    if (window.__smoother) window.__smoother.paused(true);
    else document.documentElement.style.overflow = 'hidden';
    det.querySelector('.lx-det__fechar').focus();
  }

  function fecha(){
    if (!aberto) return;
    det.classList.remove('is-aberto');
    det.setAttribute('aria-hidden', 'true');
    aberto = false;
    if (window.__smoother) window.__smoother.paused(false);
    else document.documentElement.style.overflow = '';
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  cards.forEach(function(c, i){
    c.addEventListener('click', function(){ if (apresentando()) return; abre(i); });
    c.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); abre(i); }
    });
  });

  det.querySelector('.lx-det__fechar').addEventListener('click', fecha);
  det.addEventListener('click', function(e){ if (e.target === det) fecha(); });

  document.addEventListener('keydown', function(e){
    if (!aberto) return;
    if (e.key === 'Escape'){ e.preventDefault(); fecha(); }
    /* ←/→ trocam de assinatura sem sair do detalhe, como a §21 pede — MAS
       NÃO EM APRESENTAÇÃO. Lá as setas são do passador de slide, e a
       sequência é outra: seleciona, entra, sai, vai para a próxima. Se este
       handler continuasse capturando (com preventDefault), o passador pararia
       de andar justamente com o detalhe aberto, que é onde ele mais precisa
       andar — e quem apresenta ficaria preso na foto. */
    if (document.documentElement.classList.contains('pmode-active')) return;
    if (e.key === 'ArrowRight'){ e.preventDefault(); if (ativo < N-1) abre(ativo + 1); }
    if (e.key === 'ArrowLeft' ){ e.preventDefault(); if (ativo > 0)   abre(ativo - 1); }
  });

  /* a porta, mesma família das outras seções que contam passos */
  window.__nomesDePeso = {
    escreve: escreve,
    passo:   function(){ return ativo; },
    total:   N - 1,
    abre:    abre,
    fecha:   fecha
  };

  escreve(0);
})();
