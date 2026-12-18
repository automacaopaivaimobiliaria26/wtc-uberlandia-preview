/* ==========================================================================
   Plantas (#plantas) — o motor dos quatro estados.

   Vindo de components/gpt/secao-plantas. A coreografia é a mesma: cada estado
   entra e sai como lâmina, com translateX, escala e opacidade.

   TRÊS COISAS DO ARQUIVO ORIGINAL NÃO PODIAM VIR JUNTO.

   1. O CAPTADOR DE RODA.
        experience.addEventListener("wheel", e => { e.preventDefault(); ... })
      É o que o PROMPT pede ("o scroll do mouse deve ser interceptado") e é
      exatamente o que não funciona aqui: o site roda ScrollSmoother, e
      disputar o evento de roda com ele dá briga garantida — foi a colisão
      que a anatomia, o epicentro e o Triple A já tiveram. A casa tem esse
      motor pronto (js/secao-passos.js): a seção trava por ScrollTrigger, cada
      rolagem escreve o próximo estado, e no último ela solta. Mesma
      coreografia, sem preventDefault.

   2. O TECLADO GLOBAL.
        document.addEventListener("keydown", e => { ...preventDefault()... })
      Escutava ↑/↓/PageUp/PageDown no DOCUMENTO, a página inteira, para
      sempre. Isso engoliria as setas do passador de slide e a rolagem por
      teclado em TODAS as outras 21 seções. Aqui o teclado é da cena, e só
      quando a cena tem o foco.

   3. `const close = ...`. O nome sombreia `window.close` no escopo do
      módulo, e o id "close" no documento é genérico demais para ser único.

   O QUE FICOU: o `wheelLock` de 720ms e o limiar de 8, que o PROMPT pede
   ("lock/debounce para impedir que um único movimento pule vários estados").
   Eles só entram em cena abaixo de 1025px, onde não há pin — no desktop quem
   dá o ritmo é a rolagem da página.
   ========================================================================== */
(function(){
  'use strict';

  var palco = document.getElementById('px');
  if (!palco) return;

  var estados = [].slice.call(palco.querySelectorAll('.px__est'));
  var dots    = [].slice.call(palco.querySelectorAll('.px__dot'));
  if (estados.length < 2) return;

  var N = estados.length - 1;          /* transições, não estados */
  var REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* GATILHOS PRÓPRIOS NÃO FALAM NO MODO APRESENTAÇÃO  (30/09/2026)
     Lá quem anda é o passador (js/presentation-mode.js), que chama `escreve`
     pela porta `__plantas`. Teclado, roda, toque e pontos desta cena andavam
     JUNTO: com o palco em foco — basta um clique na lâmina, porque ele tem
     `tabindex=-1` —, um PageUp descontava dois estados, um de cada motor, e a
     lâmina se desencontrava da parada. É o mesmo contrato que rotas, hub e
     bento já seguem (commit 1d9d35b): a classe `html.pmode-active`. */
  function apresentando(){ return document.documentElement.classList.contains('pmode-active'); }
  var atual = 0;

  var SITE_PIN = !!(window.matchMedia &&
                    window.matchMedia('(min-width:1025px)').matches &&
                    window.ScrollTrigger);

  /* ------------------------------------------------------------------------
     `escreve` NÃO DÁ A VOLTA.

     O original fazia `(index + slides.length) % slides.length`: passar do
     último voltava ao primeiro. Com o pin isso seria um laço — a rolagem
     empurra para além do último e a seção recomeçaria em vez de soltar a
     página. Aqui trava nas pontas, e é a rolagem que segue adiante.
     ------------------------------------------------------------------------ */
  function escreve(k){
    var alvo = Math.max(0, Math.min(N, Math.round(k)));
    var sentido = alvo >= atual ? 1 : -1;
    atual = alvo;
    /* ── VOLTAR UM ESTADO DEIXAVA O PAINEL TORTO  (25/08/2026) ────────────

       O relato do dono: "a que passa para o lado está totalmente
       desconfigurada" — título cortado na esquerda e os cards vazando pelas
       duas bordas. Medido em 430px: o painel ativo parado a −8%, ou seja 34px
       fora do lugar.

       A causa eram estas duas linhas ligando as duas classes NO MESMO QUADRO.
       `px--esq` existe para dar ao painel que entra uma posição INICIAL à
       esquerda, de onde ele anima até zero. Aplicada junto com `active`, não há
       quadro anterior de onde partir — e, pior, as duas regras têm o mesmo peso
       (0,3,0) e a de `px--esq` vem depois na folha. Ela ganhava, e o painel
       ficava a −8% para sempre.

       O conserto de então foram duas passagens com um `void offsetWidth` no
       meio: a primeira punha o painel na esquerda e obrigava o navegador a
       calcular esse estado; a segunda ativava e tirava o `px--esq`. Ele durou
       até 30/09/2026 — ver a nota seguinte, que o substituiu.

       (A folha ganhou junto uma regra que crava `.active` em zero depois de
       `px--esq` — rede de segurança para o caso de a classe ficar presa por
       qualquer outro caminho.) */
    /* ── E O PAINEL AINDA FICAVA TORTO NA TV  (30/09/2026) ─────────────────

       Foto do dono, modo apresentação ao VOLTAR, numa TV em 1280×720: a Loja 1
       parada a −8% — título e cards cortados na esquerda, o isométrico deslocado
       o mesmo tanto, e os pontos do passador no lugar (eles não estão no
       painel). −8% é exatamente o ponto de partida do `px--esq`.

       NÃO REPRODUZIU aqui — nem no Chrome nem no WebKit, em 1280×720, por roda,
       por teclado e por clique. O que se mediu foi a fragilidade: a mecânica de
       duas passagens dependia de a classe ir e voltar no quadro certo, com um
       reflow forçado no meio, e qualquer coisa que reinicie a transição a cada
       quadro congela o painel no ponto de partida. E havia um segundo motor
       mexendo no estado — ver GATILHOS PRÓPRIOS, no topo do arquivo: com a cena
       em foco, um PageUp chegava aqui duas vezes, uma pelo teclado da cena e
       outra pelo passador (medido: de Loja 4 direto para a ficha técnica).

       Agora a entrada pela esquerda é uma animação da Web Animations API sobre
       o painel que chega. Ela não deixa classe nenhuma para trás: terminou ou
       foi cancelada, o painel volta sozinho ao que o CSS diz de `.active`, que
       é zero. `px--esq` continua na folha só como rede para o caso de
       `animate` não existir. */
    estados.forEach(function(el){
      el.classList.remove('px--esq');
      if (el.__pxEntra){ el.__pxEntra.cancel(); el.__pxEntra = null; }
    });
    var chega = estados[alvo];
    var entrando = chega && !chega.classList.contains('active');
    estados.forEach(function(el, i){
      el.classList.toggle('active', i === alvo);
      el.setAttribute('aria-hidden', i === alvo ? 'false' : 'true');
    });
    if (sentido < 0 && entrando && chega.animate && !REDUZ.matches){
      var mola = getComputedStyle(chega).getPropertyValue('--px-mola').trim() || 'cubic-bezier(.22,1,.36,1)';
      chega.__pxEntra = chega.animate(
        [{ transform:'translate3d(-8%,0,0) scale(.985)' }, { transform:'translate3d(0,0,0) scale(1)' }],
        { duration:800, easing:mola }
      );
      chega.__pxEntra.onfinish = chega.__pxEntra.oncancel = function(){ chega.__pxEntra = null; };
    }
    dots.forEach(function(d, i){
      d.classList.toggle('active', i === alvo);
      d.setAttribute('aria-current', i === alvo ? 'true' : 'false');
    });
    fundo(alvo);
  }

  /* ------------------------------------------------------------------------
     O FUNDO EM VÍDEO É DA FICHA TÉCNICA, E SÓ DELA (23/08/2026)

     Ele entrou no lugar do render da praça, que era um elemento do PRIMEIRO
     estado. Nas lojas e nas plantas o assunto é o isométrico — um desenho
     claro que precisa da lâmina inteira —, e uma torre em movimento atrás
     dele é a segunda coisa querendo atenção.

     DUAS COISAS, E ELAS SÃO DIFERENTES:

     `--px-passo` é o que se VÊ. Uma propriedade só, escrita aqui, e o CSS
     deriva a opacidade — o idioma da casa, o mesmo do `--tri-passo`, do
     `--bt-passo` e do `--cn-passo`.

     `data-fundo-ativo` é o que se GASTA. Opacidade zero não para a decodifi-
     cação: o vídeo continuaria sendo desenhado em 1080p atrás de três dos
     quatro estados. O atributo é a comporta que o js/video-inview.js lê para
     decidir se toca — e é preciso avisá-lo, porque ele reage a
     IntersectionObserver e não a mudanças de atributo.

     `data-tom` é o que a NAVBAR precisa saber, e entrou em 25/08/2026.

     Esta é a única seção HÍBRIDA do deck: o estado 01 é a ficha técnica sobre
     o vídeo da fachada — mídia, tinta clara — e do 02 em diante são plantas
     baixas, que se desenham em linha escura sobre branco, como planta baixa se
     desenha em qualquer lugar. Um `data-tom` fixo estaria errado na metade do
     tempo, e foi por isso que a seção não tinha nenhum.

     Só que não ter nenhum não é neutro: o cromo (js/tom-cromo.js) lê
     `data-tom` para decidir a cor do véu da navbar, e sem atributo ele conclui
     PAPEL — véu branco por cima do vídeo escuro da ficha técnica. Era a faixa
     branca no alto da seção.

     Agora o tom acompanha o passo, que é como o plano de virada de tema já
     tinha previsto. O `background` do `#plantas` ganhou transição em
     css/plantas.css para a troca não ser um corte.
     ------------------------------------------------------------------------ */
  var secao = document.getElementById('plantas');
  function fundo(k){
    if (!secao) return;
    secao.style.setProperty('--px-passo', k);
    secao.setAttribute('data-fundo-ativo', k === 0 ? '1' : '0');
    secao.setAttribute('data-tom', k === 0 ? 'midia' : 'papel');
    if (window.__fundoVideo && window.__fundoVideo.revalida) window.__fundoVideo.revalida();
  }

  dots.forEach(function(d, i){
    d.addEventListener('click', function(e){ e.stopPropagation(); if (apresentando()) return; escreve(i); });
  });

  /* ========================================================================
     O POPUP DE CADA ISOMÉTRICO

     Montado em <body>: o #smooth-content carrega o transform do
     ScrollSmoother, e transform cria bloco de contenção para
     `position:fixed` — lá dentro o overlay se prenderia ao conteúdo rolado.
     Mesma razão do js/galeria-lightbox.js e do js/nomes-de-peso.js.
     ======================================================================== */
  var mod = document.createElement('div');
  mod.className = 'px-mod';
  mod.setAttribute('role', 'dialog');
  mod.setAttribute('aria-modal', 'true');
  mod.setAttribute('aria-hidden', 'true');
  mod.innerHTML =
    '<div class="px-mod__card">' +
      '<button class="px-mod__fechar" type="button" aria-label="Fechar">&times;</button>' +
      '<div class="px-mod__titulo">' +
        '<div class="px__eyebrow"></div>' +
        '<h4></h4>' +
      '</div>' +
      '<div class="px-mod__midia"><img src="" alt=""></div>' +
    '</div>';
  document.body.appendChild(mod);

  var mImg = mod.querySelector('img');
  var mEye = mod.querySelector('.px__eyebrow');
  var mTit = mod.querySelector('h4');
  var aberto = false, focoAnterior = null;

  /* O POPUP PODE MOSTRAR OUTRA IMAGEM QUE NÃO A DO CARD.

     Nas duas lojas o card mostra o ISOMÉTRICO — a planta, que é a informação
     técnica — e o popup mostra o RENDER do espaço já ocupado. São duas coisas
     diferentes sobre o mesmo lugar, e ampliar a planta não acrescentaria nada
     que o card já não mostrasse.

     Nos dois pavimentos da última tela não há `data-popup`: ali o popup É a
     planta ampliada, que é o que o clique promete. */
  function abre(gatilho){
    var img = gatilho.querySelector('img');
    if (!img) return;
    var alt = gatilho.getAttribute('data-popup');
    mImg.src = alt || img.getAttribute('src');
    mImg.alt = (alt ? gatilho.getAttribute('data-popup-alt') : img.getAttribute('alt')) || '';
    mEye.textContent = gatilho.getAttribute('data-eyebrow') || '';
    mTit.textContent = gatilho.getAttribute('data-titulo') || img.getAttribute('alt') || '';
    focoAnterior = document.activeElement;
    mod.classList.add('open');
    mod.setAttribute('aria-hidden', 'false');
    aberto = true;
    /* a trava não é `body{overflow:hidden}`: sob o ScrollSmoother a página
       não rola pelo body, então aquilo não travaria nada */
    if (window.__smoother) window.__smoother.paused(true);
    else document.documentElement.style.overflow = 'hidden';
    mod.querySelector('.px-mod__fechar').focus();
  }

  function fecha(){
    if (!aberto) return;
    mod.classList.remove('open');
    mod.setAttribute('aria-hidden', 'true');
    aberto = false;
    if (window.__smoother) window.__smoother.paused(false);
    else document.documentElement.style.overflow = '';
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  [].slice.call(palco.querySelectorAll('[data-amplia]')).forEach(function(g){
    g.addEventListener('click', function(e){ e.stopPropagation(); abre(g); });
    g.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); abre(g); }
    });
  });

  mod.querySelector('.px-mod__fechar').addEventListener('click', fecha);
  mod.addEventListener('click', function(e){ if (e.target === mod) fecha(); });
  document.addEventListener('keydown', function(e){
    if (aberto && e.key === 'Escape'){ e.preventDefault(); fecha(); }
  });

  /* ------------------------------------------------------------------------
     TECLADO DA CENA — no palco e não no documento.
     ↑/↓ e PageUp/PageDown andam pelos estados, e só com a cena em foco. Com o
     pin de pé o js/secao-passos.js intercepta antes e transforma em rolagem.
     ------------------------------------------------------------------------ */
  palco.setAttribute('tabindex', '-1');
  palco.addEventListener('keydown', function(e){
    if (aberto || apresentando()) return;
    var k = e.key;
    if (k === 'ArrowDown' || k === 'PageDown'){ e.preventDefault(); escreve(atual + 1); }
    if (k === 'ArrowUp'   || k === 'PageUp'  ){ e.preventDefault(); escreve(atual - 1); }
  });

  /* ------------------------------------------------------------------------
     RODA E TOQUE — só onde não há pin.
     O `wheelLock` de 720ms e o limiar de 8 são do PROMPT e ficam como estavam.
     ------------------------------------------------------------------------ */
  var travado = false, toqueY = 0;

  if (!SITE_PIN){
    palco.addEventListener('wheel', function(e){
      if (aberto || apresentando()) return;
      /* só captura ENQUANTO TEM PARA ONDE IR — no fim solta e a página segue.
         Sem essa liberação a pessoa fica presa e acha que o site travou. */
      var d = e.deltaY;
      if (!((d > 0 && atual < N) || (d < 0 && atual > 0))) return;
      e.preventDefault();
      if (travado || Math.abs(d) < 8) return;
      travado = true;
      escreve(atual + (d > 0 ? 1 : -1));
      setTimeout(function(){ travado = false; }, 720);
    }, { passive:false });
  }

  palco.addEventListener('touchstart', function(e){ toqueY = e.touches[0].clientY; }, { passive:true });
  palco.addEventListener('touchend', function(e){
    if (aberto || apresentando()) return;
    var d = toqueY - e.changedTouches[0].clientY;
    if (Math.abs(d) > 45) escreve(atual + (d > 0 ? 1 : -1));
  }, { passive:true });

  /* a porta, mesma família das outras seções que contam passos */
  window.__plantas = {
    escreve: escreve,
    passo:   function(){ return atual; },
    total:   N,
    abre:    abre,
    fecha:   fecha,
    /* abre o popup do estado k, se aquele estado tiver um. É o que o passador
       de slide chama — ele conhece o número da lâmina, não o elemento. */
    ampliaEstado: function(k){
      var est = estados[k];
      var g = est && est.querySelector('[data-amplia]');
      if (g) abre(g);
      return !!g;
    }
  };

  escreve(0);

  /* ==========================================================================
     A TROCA AUTOMÁTICA — só no celular  (25/08/2026, pedido do dono:
     "faça com que elas alterne entre elas automático")

     POR QUE ELA SÓ EXISTE AQUI. No desktop quem percorre os quatro estados é a
     ROLAGEM, dentro do pin: o dedo do apresentador é o relógio. Abaixo de 1025
     o pin não existe, e o que sobrou foram os quatro pontinhos no rodapé — um
     controle que a pessoa precisa descobrir para ver três quartos da lâmina.
     Girando sozinha, a peça se apresenta.

     ── QUATRO GUARDAS, E CADA UMA EVITA UM DEFEITO CONCRETO ───────────────

     1. FORA DA TELA, PARADO. Um IntersectionObserver liga e desliga o relógio.
        Sem isso a lâmina gira o deck inteiro em segundo plano e a pessoa chega
        nela no estado 3, no meio da história — além de gastar bateria animando
        o que ninguém vê.

     2. TOCOU, PARA. Qualquer gesto do dono da tela — ponto, arrasto, roda,
        teclado — cancela o giro por 12s. Carrossel que continua andando embaixo
        do dedo tira a leitura da pessoa no meio da frase; é a queixa clássica
        desse componente. Doze segundos é tempo de ler um estado inteiro; depois
        disso ele volta a girar sozinho, porque parar para sempre no primeiro
        toque acidental devolveria a lâmina muda.

     3. `prefers-reduced-motion`, NÃO GIRA. Movimento automático é exatamente o
        que essa preferência pede para não existir. Fica o passador manual.

     4. ABA ESCONDIDA, PARA. `visibilitychange`: sem isso o navegador acumula
        os passos e a pessoa volta para a aba com a lâmina três estados adiante.

     6,5s POR ESTADO. O estado mais denso tem quatro dados e duas linhas de
     texto — medi ~40 palavras. A 200 palavras por minuto isso dá 12s de leitura
     completa, mas aqui a peça é vitrine, não leitura: 6,5s é o tempo de
     reconhecer o que mudou e decidir se para. Quem quiser ler para com o dedo,
     que é a guarda 2.
     ========================================================================== */
  (function(){
    var ESTREITO = window.matchMedia('(max-width:1024px)');
    var REDUZIDO = window.matchMedia('(prefers-reduced-motion: reduce)');
    var INTERVALO = 6500, PAUSA_TOQUE = 12000;
    var relogio = null, naTela = false, pausadoAte = 0;

    function podeGirar(){
      return ESTREITO.matches && !REDUZIDO.matches && naTela
          && !document.hidden && !raizTemModal();
    }
    /* o popup da planta abre por cima da lâmina: girar por baixo dele trocaria
       o conteúdo que a pessoa acabou de ampliar */
    function raizTemModal(){
      return document.documentElement.classList.contains('px-mod-aberto')
          || !!document.querySelector('.px-mod.is-aberto, .px-mod[data-aberto]');
    }

    function tique(){
      if (!podeGirar() || Date.now() < pausadoAte) return;
      escreve(atual >= N ? 0 : atual + 1);
    }
    function liga(){ if (!relogio) relogio = setInterval(tique, INTERVALO); }
    function desliga(){ if (relogio){ clearInterval(relogio); relogio = null; } }
    function sincroniza(){ podeGirar() ? liga() : desliga(); }

    /* qualquer gesto do usuário adia o próximo passo */
    function adia(){ pausadoAte = Date.now() + PAUSA_TOQUE; }
    ['pointerdown','touchstart','wheel','keydown'].forEach(function(ev){
      palco.addEventListener(ev, adia, { passive:true });
    });
    dots.forEach(function(d){ d.addEventListener('click', adia); });

    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(ent){
        naTela = ent[0].isIntersecting;
        sincroniza();
      }, { threshold:.35 }).observe(palco);
    } else {
      naTela = true; sincroniza();
    }
    document.addEventListener('visibilitychange', sincroniza);
    /* girar o aparelho pode atravessar os 1024 nos dois sentidos */
    if (ESTREITO.addEventListener) ESTREITO.addEventListener('change', sincroniza);
    else if (ESTREITO.addListener) ESTREITO.addListener(sincroniza);
  })();
})();
