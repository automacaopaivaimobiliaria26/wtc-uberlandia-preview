/* ==========================================================================
   SEÇÃO QUE TRAVA E REVELA UM PASSO POR ROLAGEM

   Um motor para as duas seções que já sabiam contar passos mas dependiam de
   clique para andar: Villa Gávea (#villa-gavea, 4 pontos) e o ecossistema de
   valorização (#ecossistema, 5 pontos). Agora elas se comportam como o mapa e
   o portfólio já se comportavam — a seção prende na tela, cada rolagem revela
   o próximo, e no último a rolagem devolve a página.

   O DESENHO É O MESMO DE js/galeria-pin.js, e a diferença é o tipo do passo:
   lá a posição é CONTÍNUA (a fila desliza), aqui é INTEIRA (um card acende).
   Por isso o progresso vira `Math.round` em vez de fração — e por isso a
   última fatia do curso é reservada: sem ela, o passo final acendia e a seção
   já saía no mesmo gesto, e ninguém via a cena montada.

   O QUE ESTE ARQUIVO NÃO FAZ: não escreve a variável do componente por conta
   própria. Ele chama o `escreve()` que o próprio componente expõe
   (`__villaGavea`, `__hubWtc`), que é o mesmo que o botão/núcleo chama. Uma
   fonte da verdade — a alternativa (uma segunda contagem aqui) diverge da
   primeira no primeiro clique.

   DOIS DESLIGAMENTOS, iguais aos do portfólio e pelos mesmos motivos:
   - ≤1024px: nem registra. No celular a peça vira lista e o clique resolve.
   - `html.pmode-active`: em apresentação quem anda é o passo do slide, não a
     rolagem. Dois donos da mesma variável dariam o card "voltando sozinho".
   ========================================================================== */
(function(){
  'use strict';

  /* ==========================================================================
     ABAIXO DE 1025 A CENA CHEGA PRONTA  (25/08/2026)

     Aqui havia um `return` seco: no estreito este arquivo simplesmente não
     rodava, e a justificativa era "a peça vira lista e o clique resolve".

     O CLIQUE NÃO RESOLVIA. Cada componente nasce em `escreve(0)` — zero pontos
     acesos — e sem este motor ninguém nunca chamava `escreve` de novo. No
     ecossistema o resultado era o relato do dono: título, um vão escuro de
     265px onde a lista deveria estar, e o disco do WTC embaixo. Os cinco itens
     estavam no DOM, em `opacity:0`, esperando um gesto que nada anunciava — o
     único jeito de acender era tocar no disco cinco vezes, e nada na tela diz
     isso.

     No Villa Gávea era pior desde que a barra saiu (a pedido, na mesma
     rodada): sem botão e sem clique no palco, os quatro cards não tinham como
     aparecer nunca.

     E ISSO NÃO APARECEU EM NENHUM TESTE MEU, o que é a parte que interessa: eu
     media com `?captura=1`, e js/captura.js chama `api.escreve(api.total)` em
     TODO componente que expõe o contrato — justamente para congelar o estado
     final antes do retrato. A flag que existe para fotografar a cena pronta
     estava fabricando a cena pronta. Medido de novo sem ela: `--hub-passo: 0`
     e `--vg-passo: 0` depois de percorrer a página inteira.

     A REGRA, e ela é a da referência: abaixo de 1024 não há coreografia de
     rolagem, então cena que não tem controle PRÓPRIO na tela chega inteira.
     Quem TEM controle não entra nisso e continua começando do zero — o bento e
     as plantas têm os pontos, os nomes de peso e as assinaturas têm setas. Ali
     percorrer é a peça; aqui seria um enigma. */
  var ESTREITO = window.matchMedia('(max-width:1024px)').matches;
  if (!ESTREITO && !window.ScrollTrigger) return;

  var raiz = document.documentElement;
  function apresentando(){ return raiz.classList.contains('pmode-active'); }

  var registradas = [];

  /* ------------------------------------------------------------------------
     registra({ sec, pin, api, respiro })

     sec     seção que ganha o curso de rolagem
     pin     elemento que fica preso na tela (cabeçalho + cena)
     api     { escreve(k), passo(), total }  — a porta do componente
     respiro fatia final do curso com o último passo já aceso (0..1)
     ------------------------------------------------------------------------ */
  function registra(cfg){
    var sec = document.querySelector(cfg.sec);
    var pin = sec && sec.querySelector(cfg.pin);
    var api = cfg.api && cfg.api();
    if (!sec || !pin || !api || !api.total) return null;

    /* no estreito não há curso de rolagem: quem pediu, chega pronto — ver o
       cabeçalho. `escreve(total)` é o MESMO contrato que o passador de slide e
       o modo captura usam, então não há uma segunda contagem para divergir. */
    if (ESTREITO){
      if (cfg.prontoNoEstreito){ try { api.escreve(api.total); } catch(e){} }
      return null;
    }


    var N = api.total;
    var respiro = (cfg.respiro == null) ? .16 : cfg.respiro;
    var st = null;

    /* a altura do curso sai da contagem real de pontos do componente */
    sec.style.setProperty('--sp-n', N);

    /* ----------------------------------------------------------------------
       QUANTO SOBRA PARA A CENA — medido, não estimado.

       O CSS derivava a largura da cena de `100svh - 250px`, e os 250 eram um
       chute do que o cabeçalho + a navbar + o gap ocupam. Chute quebra com a
       tipografia: em 1440×900 o cabeçalho do ecossistema tem 145px e a conta
       fecha; em 1920×1080 o título cresce e ele vai a 185, o pin passa a 1.122
       numa tela de 1.080, e o card de baixo é cortado — que foi exatamente o
       relato.

       Aqui a sobra é lida do layout: altura da janela menos o padding do pin,
       menos o cabeçalho REAL, menos o gap. Não há laço de realimentação —
       mudar a largura da cena não muda a altura do cabeçalho.
       ---------------------------------------------------------------------- */
    var FOLGA = 12;
    /* Sobe de `el` ate `ate` procurando quem tirou o bloco do fluxo. Testar
       so o proprio `.shead` nao serve: na Villa Gavea quem virou camada foi o
       `.wrap` que o envolve, e o `.shead` dentro dele continua `static`. */
    function foraDoFluxo(el, ate){
      for (var n = el; n && n !== ate; n = n.parentElement){
        var pos = getComputedStyle(n).position;
        if (pos === 'absolute' || pos === 'fixed') return true;
      }
      return false;
    }

    function medeLivre(){
      var g = getComputedStyle(pin);
      var cab = pin.querySelector('.shead');
      /* CABEÇALHO FORA DO FLUXO NÃO OCUPA ALTURA. Na Villa Gávea ele virou
         camada sobre a foto (`position:absolute`), e continuar descontando a
         altura dele reservaria ~123px que já não existem — a cena ficaria
         menor que a tela sem motivo, e o borda-a-borda nunca chegaria.
         `getBoundingClientRect().height` devolve a altura do elemento
         absoluto do mesmo jeito, então a pergunta certa não é "ele tem
         altura?" e sim "ele empurra alguém?". */
      var noFluxo = !!cab && !foraDoFluxo(cab, pin);
      var usado = (parseFloat(g.paddingTop) || 0) + (parseFloat(g.paddingBottom) || 0)
                + (noFluxo ? cab.getBoundingClientRect().height : 0)
                + (noFluxo ? (parseFloat(g.rowGap) || 0) : 0);
      /* A FOLGA É NEGOCIÁVEL POR SEÇÃO. Os 12px de respiro estão certos para
         uma cena que divide a tela com outra coisa; numa seção de borda a
         borda eles são o que impede a conta de fechar (12px a menos de altura
         viram 21 a menos de largura numa cena 16:9). `--sp-folga` no CSS, ao
         lado do resto do enquadramento, e não mais um portão aqui dentro. */
      var f = parseFloat(getComputedStyle(sec).getPropertyValue('--sp-folga'));
      if (isNaN(f)) f = FOLGA;
      var livre = Math.max(220, window.innerHeight - usado - f);
      sec.style.setProperty('--sp-livre', Math.round(livre) + 'px');
    }
    medeLivre();
    window.addEventListener('resize', medeLivre, { passive:true });
    /* a fonte da marca chega depois do primeiro layout e muda a quebra do
       título — logo, a altura do cabeçalho */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medeLivre);

    function aoRolar(self){
      if (apresentando()) return;
      /* o progresso útil termina antes do fim: a última fatia é o tempo em que
         a cena fica inteira na tela antes de a seção sair */
      var p = Math.min(1, self.progress / (1 - respiro));
      /* INTEIRO OU CONTÍNUO. Arredondar é o certo quando o passo ACENDE uma
         coisa: meio card aceso não existe. Mas há cena em que o passo é um
         movimento — o baralho do comparativo atravessa um card por trás da
         pilha — e ali arredondar transforma o movimento em corte, que é
         justamente o "slider" que aquele componente foi feito para não ser. */
      api.escreve(cfg.continuo ? p * N : Math.round(p * N));
    }

    function liga(){
      if (st || apresentando()) return;
      pin.style.position = 'relative';
      pin.style.top = 'auto';
      st = ScrollTrigger.create({
        trigger: sec, start: 'top top', end: 'bottom bottom',
        pin: pin,
        /* pinSpacing:false porque a altura extra JÁ é o `min-height` da seção
           no CSS — o espaçador do ScrollTrigger somaria um segundo curso. */
        pinSpacing: false,
        anticipatePin: 1,
        onUpdate: aoRolar
      });
    }

    function desliga(){
      if (!st) return;
      st.kill(true);
      st = null;
      pin.style.position = '';
      pin.style.top = '';
    }

    /* o scroll onde o passo k acontece — usado pelas setas e pelo dot */
    function scrollDoPasso(k){
      if (!st) return null;
      k = Math.max(0, Math.min(N, k));
      var f = (k / N) * (1 - respiro);
      return st.start + (st.end - st.start) * f;
    }

    /* ----------------------------------------------------------------------
       AS SETAS PASSAM A ROLAR.

       O componente escuta ←/→/↑/↓ e chama o `escreve` dele. Com o pin de pé
       isso é um segundo dono: o passo aconteceria e o quadro seguinte de
       rolagem o desfaria. Interceptando na captura, a tecla vira o salto de
       rolagem até o ponto do curso em que aquele passo acontece.
       ---------------------------------------------------------------------- */
    /* CENA ESTÁTICA NÃO TEM CURSO A PERCORRER (25/08/2026).

       Duas seções viraram PRANCHA — a anatomia e o Triple A —, e prancha
       acende tudo de uma vez cravando o passo com `!important`. O `escreve()`
       que este motor chama continua sendo chamado e continua sendo
       sobrescrito antes de chegar à tela: o curso de rolagem existe e não
       revela nada. São quatro a cinco telas de rolagem com a cena parada.

       O defeito irmão apareceu no portfólio, onde a vitrine deixou 186svh de
       página EM BRANCO — ali não havia nem pin para segurar a cena.
       js/galeria-pin.js já fazia esta mesma pergunta na primeira linha; aqui
       ela passa a ser parte do contrato do motor, para a próxima variante
       estática não repetir a terceira vez.

       O `:has()` do CSS e este `querySelector` perguntam a mesma coisa no
       mesmo elemento, de propósito: as duas respostas não podem divergir.

       O DESVIO É AQUI, E NÃO NO ALTO DA FUNÇÃO. Acima dele já rodaram
       `--sp-n` e `medeLivre()`, e as duas continuam necessárias: o CSS da
       prancha deriva a largura da cena de `--sp-livre`. Sair antes deixaria a
       variável sem dono e a peça cairia num palpite — o tipo de conserto que
       troca um defeito visível por um silencioso. O que fica de fora é só o
       pin, o scrub e as teclas que viram rolagem. */
    if (cfg.estatico && sec.querySelector(cfg.estatico)){
      var reg0 = { id:cfg.id, sec:sec, api:api, total:N, estatico:true,
                   liga:function(){}, desliga:function(){},
                   ativo:function(){ return false; },
                   scrollDoPasso:function(){ return null; } };
      registradas.push(reg0);
      return reg0;
    }

    pin.addEventListener('keydown', function(e){
      if (!st || apresentando()) return;
      var k = e.key, alvo;
      if (k === 'ArrowRight' || k === 'ArrowDown')    alvo = api.passo() + 1;
      else if (k === 'ArrowLeft' || k === 'ArrowUp')  alvo = api.passo() - 1;
      else if (k === 'Home')                          alvo = 0;
      else if (k === 'End')                           alvo = N;
      else return;
      e.preventDefault();
      e.stopPropagation();
      var y = scrollDoPasso(alvo);
      if (y == null) return;
      if (window.__smoother) window.__smoother.scrollTo(y, true);
      else window.scrollTo({ top:y, behavior:'smooth' });
    }, true);

    /* o clique no botão/núcleo do componente também precisa virar rolagem,
       senão ele anda e a rolagem seguinte desfaz. Captura, mesma razão. */
    pin.addEventListener('click', function(e){
      if (!st || apresentando()) return;
      if (!e.target.closest || !e.target.closest(cfg.gatilho || '\0')) return;
      e.preventDefault();
      e.stopPropagation();
      /* O CLIQUE PODE NOMEAR O PASSO. Nas cenas em que o gatilho é o palco
         inteiro, avançar um é a única leitura possível. Nas assinaturas há
         também três marcadores, e cada um pede uma cena específica — sem esta
         porta, clicar no terceiro marcador andaria só um. `alvoDoClique`
         devolve o índice quando o alvo carrega essa informação, e null quando
         é só "o próximo". */
      var nomeado = cfg.alvoDoClique ? cfg.alvoDoClique(e) : null;
      var prox = (nomeado != null) ? nomeado
               : (api.passo() >= N ? 0 : api.passo() + 1);
      var y = scrollDoPasso(prox);
      if (y == null) return;
      if (window.__smoother) window.__smoother.scrollTo(y, true);
      else window.scrollTo({ top:y, behavior:'smooth' });
    }, true);

    liga();

    var reg = {
      id: cfg.id, sec: sec, api: api, total: N,
      liga: liga, desliga: desliga,
      ativo: function(){ return !!st; },
      scrollDoPasso: scrollDoPasso
    };
    registradas.push(reg);
    return reg;
  }

  /* --------------------------------------------------------------------- */
  /* O MAPA DE ROTAS veio com captador de roda próprio, desligado na
     integração (ver SITE_PIN em js/rotas.js) — mesma decisão da anatomia, e
     pelo mesmo motivo: o site roda ScrollSmoother e o PROMPT do componente já
     apontava essa colisão como a mais provável.
     `gatilho` é a cena inteira porque nela o clique em qualquer lugar avança;
     `respiro` fica no padrão .16, para a última rota ficar um tempo acesa
     antes de a seção soltar. */
  registra({
    id: 'rotas',
    sec: '#rotas', pin: '.rot-pin',
    api: function(){ return window.__rotas; },
    gatilho: '.rot'
  });

  registra({
    id: 'villa-gavea', prontoNoEstreito: true,
    sec: '#villa-gavea', pin: '.vg-pin',
    api: function(){ return window.__villaGavea; },
    gatilho: '.vg__acao, .vg__bulbo, .vg__passo'
  });

  /* A anatomia veio com captador de roda próprio, desligado na integração
     (ver SITE_PIN em js/anatomia.js): o site roda ScrollSmoother, e a seção 9a
     do PROMPT do componente já apontava essa colisão como a mais provável. O
     `gatilho` é a cena inteira porque nela o clique em qualquer lugar avança. */
  registra({
    id: 'anatomia',
    sec: '#anatomia', pin: '.an-pin',
    api: function(){ return window.__anatomia; },
    gatilho: '.an',
    estatico: '.an--prancha'
  });

  registra({
    id: 'ecossistema', prontoNoEstreito: true,
    sec: '#ecossistema', pin: '.hub-pin',
    api: function(){ return window.__hubWtc; },
    gatilho: '.hub__nucleo'
  });

  /* O EPICENTRO VIROU PRANCHA TAMBÉM  (25/08/2026). Os quatro itens do card
     entram juntos — `wf--tudo` crava `--wf-passo` no total com `!important` —,
     então não há o que percorrer: sem o `estatico`, o motor abriria 208svh de
     curso (4 × 52svh) para uma cena que não muda.

     O `gatilho` fica declarado: ele só é usado depois do desvio de cena
     estática, e apagá-lo esconderia que a cena INTEIRA é o alvo do clique caso
     a classe saia. */
  registra({
    id: 'epicentro',
    sec: '#epicentro', pin: '.ep-pin',
    api: function(){ return window.__epicentro; },
    gatilho: '.wf',
    estatico: '.wf--tudo'
  });

  /* O TRIPLE A (23/08/2026) veio com captador de roda próprio, como a
     anatomia, e foi desligado na integração pelo mesmo motivo (ver SITE_PIN
     em js/triple-a.js): o site roda ScrollSmoother, e a colisão 9a do PROMPT
     do componente apontava justamente essa.

     O gatilho é a cena inteira menos os controles — é o que o próprio
     componente já fazia no clique. */
  registra({
    id: 'triple-a',
    sec: '#leed', pin: '.tri-pin',
    api: function(){ return window.__tripleA; },
    gatilho: '.tri',
    estatico: '.tri--prancha'
  });

  /* O HELIPONTO E O ROOFTOP (23/08/2026). As duas ganharam o tratamento de
     #assinaturas: vídeo de borda a borda, seção travada, um item por gesto.
     A porta das duas mora no mesmo arquivo (js/cena-passos.js) porque a
     mecânica é a mesma; só o conteúdo muda.

     SEM `gatilho`: o clique na cena já é tratado lá dentro, e ele avança um
     item — com o pin de pé isso seria um segundo dono, então o gatilho fica
     de fora e o clique só funciona onde não há pin. */
  ['heliponto','rooftop'].forEach(function(id){
    registra({
      id: id,
      sec: '#' + id, pin: '.cn-pin',
      api: function(){ return window.__cenaPassos && window.__cenaPassos[id]; },
      /* AS DUAS VIRARAM PRANCHA (25/08/2026): os três itens nascem acesos e não
         há percurso. Sem isto o motor abriria 138svh de curso para uma cena
         parada — que é, letra por letra, o vazio cinza que estas mesmas duas
         seções acabaram de deixar de ter por outro motivo. */
      estatico: '.cn--tudo'
    });
  });

  /* A GRADE BENTO (23/08/2026). Oito blocos que acendem um por gesto. O
     componente veio com captador de roda próprio — e o PROMPT dele já
     apontava esta colisão (7e) como teste obrigatório e já dizia que a saída
     podia ser "trocar o captador de wheel por pin de scroll". Foi o que se
     fez; ver SITE_PIN em js/bento.js.

     SEM `gatilho`: o clique na cena não tem função nesta peça, e inventar uma
     seria dar ao clique um comportamento que o componente não desenhou. */
  registra({
    id: 'bento', prontoNoEstreito: true,
    sec: '#comercial', pin: '.bt-pin',
    api: function(){ return window.__bento; }
  });

  /* AS PLANTAS (23/08/2026). Quatro seções do site viraram os quatro estados
     desta — ficha técnica, Loja 1, Loja 4 e pavimentos. O componente veio com
     captador de roda próprio, como a anatomia e o Triple A, e foi desligado
     pelo mesmo motivo (ver SITE_PIN em js/plantas.js).

     SEM `gatilho`: o clique aqui abre o popup do isométrico, e transformá-lo
     em rolagem tiraria a única função que ele tem. Quem anda é a rolagem, o
     passador e os quatro pontos. */
  registra({
    id: 'plantas',
    sec: '#plantas', pin: '.px-pin',
    api: function(){ return window.__plantas; }
  });

  /* OS NOMES DE PESO (23/08/2026). O passo aqui não move nem acende: ele
     TROCA O REALCE entre os três retratos. Por isso `respiro` é maior que o
     padrão — sem uma fatia final generosa, o último realce acontecia e a
     seção já saía no mesmo gesto, e a terceira assinatura nunca chegava a ser
     olhada. O gatilho fica de fora de propósito: o clique no card abre a
     vista de detalhe, e virar isso em rolagem tiraria a única função que o
     clique tem aqui. */
  registra({
    id: 'nomes-de-peso',
    sec: '#nomes-de-peso', pin: '.lx-pin',
    api: function(){ return window.__nomesDePeso; },
    respiro: .26
  });

  /* O COMPARATIVO (23/08/2026) é a primeira seção de passo CONTÍNUO deste
     motor: os quatro conjuntos não acendem, eles atravessam. Ver a nota em
     `aoRolar`. O gatilho é a cena inteira — o clique avança um conjunto. */
  /* O COMPARATIVO NÃO TEM MAIS PASSOS (24/08/2026 — correção 20 do roteiro):
     o baralho de oito cards virou uma tabela de quatro linhas, tudo numa tela.
     O registro saiu porque `#matriz-efeito` já não tem `.cmp-pin` nem
     `window.__comparativo` — deixá-lo aqui seria um registro que falha em
     silêncio a cada carga. O motor do baralho continua em js/comparativo.js,
     desligado do index.html. */

  /* AS TRÊS ASSINATURAS (23/08/2026). O passo aqui não acende um card: ele
     TROCA A CENA inteira, com o pixel swap de js/assinaturas.js. Do ponto de
     vista deste motor não muda nada — continua sendo um inteiro de 0 a 2 e um
     `escreve()` idempotente.

     O gatilho tem três alvos porque a seção tem três formas de avançar que já
     existiam e não podiam continuar valendo por fora: o palco (clique em
     qualquer lugar da cena), os marcadores e o botão rotulado. Com o pin de
     pé, qualquer uma delas por fora andaria uma cena que o quadro seguinte de
     rolagem desfaria — todas passam a virar rolagem. */
  registra({
    id: 'assinaturas',
    sec: '#assinaturas', pin: '.asn-pin',
    api: function(){ return window.__assinaturas; },
    gatilho: '.asn__palco, .asn__passo, .asn__prox',
    alvoDoClique: function(e){
      var b = e.target.closest('.asn__passo');
      if (!b) return null;                      /* palco ou botão: só "o próximo" */
      var lista = b.closest('.asn__passos');
      if (!lista) return null;
      return [].indexOf.call(lista.querySelectorAll('.asn__passo'), b);
    }
  });

  /* ------------------------------------------------------------------------
     TROCA DE MODO — mesma mecânica de js/galeria-pin.js: observa a classe do
     <html> em vez de acoplar os arquivos, e pede o rebuild das paradas depois,
     porque o `enter()` do modo apresentação calcula as dele ANTES de o layout
     encolher.
     ------------------------------------------------------------------------ */
  var era = apresentando();
  new MutationObserver(function(){
    var agora = apresentando();
    if (agora === era) return;
    era = agora;
    registradas.forEach(function(r){ agora ? r.desliga() : r.liga(); });
    ScrollTrigger.refresh();
    if (window.__pmode && window.__pmode.rebuild) window.__pmode.rebuild();
  }).observe(raiz, { attributes:true, attributeFilter:['class'] });

  /* ==========================================================================
     OS DOIS MARCOS DO DNA ROCKEFELLER (1939 e 1959) — um por rolagem.

     Eles vivem lado a lado num `grid-2`, então entram na tela no MESMO
     instante: com o `.inview` da casa (IntersectionObserver com margem
     generosa) os dois acendiam juntos, e a leitura "1939 → 1959" virava
     "1939 e 1959". Aqui cada card ganha o gatilho de scroll dele, com
     `start` diferente — a distância entre os dois é o gesto de rolagem que
     separa um do outro.

     Não é pin: a seção só prende mais adiante, no mapa. Aqui a página segue
     rolando e os cards vão acendendo no caminho, que é o que o roteiro pede.

     `posDoMarco` devolve a rolagem em que cada um acende — o modo apresentação
     usa isso para parar exatamente ali.
     ========================================================================== */
  /* O GATILHO É A SEÇÃO, NÃO O CARD, e isso foi medido depois de errar.

     Com `trigger: card, start: 'top 78%'` os dois acendiam ANTES de a seção
     estar enquadrada: medido, 1939 acendia em 3230 e 1959 em 3410, enquanto o
     enquadramento da seção só acontece em 3507. Ou seja, quando o modo
     apresentação chegava na seção os dois já estavam acesos e a sequência
     "1939 → 1959" não existia — ela tinha acontecido durante a chegada.

     Ancorando na seção, a posição de cada acendimento passa a ser uma distância
     conhecida do enquadramento: `top 130px` dispara 42px ANTES da parada do
     enquadramento (a seção com o topo em 88px), e `top -70px` dispara 42px
     antes da parada seguinte. Os 42px de antecedência existem para o card já
     estar aceso quando a rolagem assenta, em vez de acender no mesmo quadro. */
  var MARCOS_START = ['top 130px', 'top -70px'];
  var MARCOS_OFF   = [-130, 70];      /* o mesmo, em px de rolagem a partir do topo da seção */
  var secWtc  = document.getElementById('presenca-global');
  var marcos  = [].slice.call(document.querySelectorAll('.wtc-tempo [data-tempo]'));

  if (secWtc) marcos.forEach(function(card, i){
    ScrollTrigger.create({
      trigger: secWtc,
      start: MARCOS_START[i] || 'top 0px',
      onEnter:     function(){ card.classList.add('is-visible'); },
      onLeaveBack: function(){ card.classList.remove('is-visible'); }
    });
  });

  function topoDaSecao(){
    if (!secWtc) return null;
    var cur = window.__smoother ? window.__smoother.scrollTop() : (window.pageYOffset || 0);
    return secWtc.getBoundingClientRect().top + cur;
  }

  /* onde o modo apresentação deve PARAR para mostrar o marco i — 42px depois do
     gatilho, que é onde o card já está aceso */
  function posDoMarco(i){
    var t = topoDaSecao();
    if (t == null || !marcos[i]) return null;
    return Math.max(0, t + MARCOS_OFF[i] + 42);
  }

  /* a rolagem em que o mapa encosta no topo e trava */
  function posDoMapa(){
    var t = topoDaSecao(), wtc = document.getElementById('wtc');
    if (t == null || !wtc) return null;
    var cur = window.__smoother ? window.__smoother.scrollTop() : (window.pageYOffset || 0);
    return Math.max(0, wtc.getBoundingClientRect().top + cur);
  }

  window.__marcosWtc = { pos: posDoMarco, posDoMapa: posDoMapa, total: marcos.length };

  window.__secaoPassos = {
    lista: function(){ return registradas; },
    de: function(id){
      for (var i=0;i<registradas.length;i++) if (registradas[i].id === id) return registradas[i];
      return null;
    }
  };
})();
