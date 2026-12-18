/* ==========================================================================
   Lightbox da Galeria de Obras (#empreendimentos)

   Camada ADITIVA sobre o componente. Não importa, não altera e não depende de
   nada de js/galeria-obras.js — só escuta o DOM que ele monta. Se este arquivo
   sair, a galeria continua funcionando exatamente como antes.

   O fluxo:
     clicar num card  -> o componente já move a fila para ele (handler dele);
                         aqui, além disso, abre a foto grande sobre o fundo
                         desfocado;
     clicar ou rolar  -> fecha, e a galeria já está parada naquele card;
     clicar no próximo-> mesmo ciclo.

   Teclado: ← → passam de foto sem fechar, Esc fecha. Não estava no pedido,
   mas o overlay rouba o foco e sem isso quem usa teclado fica preso.

   MODO APRESENTAÇÃO. Quando ele está ativo (html.pmode-active), este arquivo
   PARA de escutar teclado e roda: lá quem manda na navegação é o motor de
   passos, e os dois ouvindo o mesmo evento se atropelavam — a seta abria o
   passo seguinte no motor E trocava a foto aqui, dois avanços num toque só.
   O `preventDefault` do motor não resolvia: ele impede a ação padrão, não a
   propagação, então este ouvinte rodava do mesmo jeito.

   Em troca, o overlay ganhou uma porta de entrada — `window.__galObras` — para
   o motor abrir, fechar e mover a fila sem simular gestos de gente.
   ========================================================================== */
(function(){
  'use strict';

  var fila = document.getElementById('gal-fila');
  var trilho = document.getElementById('gal-trilho');
  if (!fila || !trilho) return;

  /* ----------------------------------------------------------------------
     OS DADOS saem do próprio DOM, não de um segundo array. Duplicar a lista
     de obras aqui seria criar uma fonte da verdade paralela: trocar uma obra
     no array OBRAS do componente e esquecer desta cópia dá uma galeria que
     mostra uma foto e abre outra.
     O caminho da foto grande é o da pequena + "-grande": as duas saem do
     mesmo original e são geradas juntas.
     ---------------------------------------------------------------------- */
  function lerCards(){
    return [].slice.call(fila.querySelectorAll('.gal__item')).map(function(li){
      var img = li.querySelector('.gal__img');
      var nome = li.querySelector('.gal__nome');
      var selo = li.querySelector('.gal__status');
      var peq = img ? img.getAttribute('src') : '';
      return {
        grande: peq ? peq.replace(/\.(jpe?g|png|webp)$/i, '-grande.$1') : '',
        fallback: peq,
        nome: nome ? nome.innerHTML : '',
        selo: selo ? selo.textContent.trim() : ''
      };
    });
  }
  var cards = lerCards();
  if (!cards.length) return;

  /* ---------- o overlay ----------
     Vai em <body> e não onde a galeria está: #smooth-content carrega o
     transform do ScrollSmoother, e transform cria bloco de contenção para
     position:fixed — lá dentro o overlay se prenderia ao conteúdo rolado. */
  var lb = document.createElement('div');
  lb.className = 'gal-lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Foto ampliada da obra');
  lb.tabIndex = -1;
  lb.innerHTML =
    '<p class="gal-lb__contador"><b class="gal-lb__i">01</b> / <span class="gal-lb__n">04</span></p>' +
    '<figure class="gal-lb__quadro">' +
      '<img class="gal-lb__foto" alt="" width="1800" height="2250">' +
      '<figcaption class="gal-lb__legenda">' +
        '<p class="gal-lb__nome"></p>' +
        '<p class="gal-lb__selo"></p>' +
      '</figcaption>' +
    '</figure>' +
    '<p class="gal-lb__dica">Clique ou role para voltar</p>';
  document.body.appendChild(lb);

  var elFoto  = lb.querySelector('.gal-lb__foto');
  var elNome  = lb.querySelector('.gal-lb__nome');
  var elSelo  = lb.querySelector('.gal-lb__selo');
  var elI     = lb.querySelector('.gal-lb__i');
  lb.querySelector('.gal-lb__n').textContent = String(cards.length).padStart(2, '0');

  var aberto = false, atual = -1, focoAnterior = null;

  /* SENHA DE ABERTURA. `abre()` espera a foto decodificar antes de revelar, e
     nesse intervalo o passo da apresentação pode já ter seguido em frente. Sem
     um contador, o `decode()` de um pedido cancelado resolveria depois e
     abriria o overlay sozinho, fora de hora — a foto de uma obra que já não é a
     da vez, por cima da seção seguinte. Cada `abre()` tira uma senha; `fecha()`
     invalida a que estiver de pé. */
  var senha = 0;

  /* o motor de apresentação está no comando? */
  function apresentando(){ return document.documentElement.classList.contains('pmode-active'); }

  /* a rolagem está no comando da fila? (js/galeria-pin.js) */
  function rolagemManda(){ return !!(window.__galPin && window.__galPin.ativo()); }

  /* ----------------------------------------------------------------------
     O FOCO SÓ SE MEXE PARA QUEM NAVEGA POR TECLADO — e isto é conserto de um
     defeito visível: "aparece uma borda laranja nada a ver".

     A borda era o `:focus-visible` do card. `fecha()` devolvia o foco ao
     `.gal__item` para não jogar quem usa teclado de volta ao topo da página —
     regra certa, aplicada larga demais. Com o mouse, o Chrome herda o estado
     de "foco visível" do elemento anterior num `focus()` programático, e o
     card acendia o anel dourado de 2px (offset 6) depois de cada fechamento.
     Ninguém pediu foco; ninguém entendeu a borda.

     Com o mouse agora não se mexe no foco em ponta nenhuma: nem ao abrir (o
     overlay não precisa dele — o Esc é escutado no `document`), nem ao fechar.
     Pelo teclado tudo segue como era, que é onde a regra vale.

     E NÃO BASTAVA PARAR DE MEXER NO FOCO — foi o que eu supus primeiro, e a
     medição desmentiu. O card tem `tabindex="0"` (é a afordância de teclado do
     componente), então o NAVEGADOR o foca sozinho no clique. Focado, ele fica
     esperando: `:focus-visible` é falso enquanto a interação for de mouse, mas
     na primeira tecla o Chrome muda de modalidade e o que estava focado acende.
     E a primeira tecla é justamente o **Esc que fecha a foto**. Medido: depois
     do Esc, `matches(':focus-visible')` vira `true` e o `outline: 2px
     rgb(240,159,84)` com 6px de recuo aparece em volta do card.

     Por isso, quando a abertura foi de mouse, o foco é SOLTO — não realocado,
     solto. Quem chegou pelo teclado nunca passa por aqui.
     ---------------------------------------------------------------------- */
  var porTeclado = false;

  function soltaFoco(){
    var a = document.activeElement;
    if (!a || !a.blur) return;
    /* só o que é da galeria: tirar o foco de qualquer outra coisa seria
       roubar o lugar de quem estava navegando noutro canto da página */
    if (a.closest && (a.closest('.gal__item') || a === trilho)) a.blur();
  }

  function mostra(i){
    if (i < 0 || i >= cards.length) return;
    atual = i;
    var c = cards[i];
    elNome.innerHTML = c.nome;
    elSelo.textContent = c.selo;
    elFoto.src = c.grande || c.fallback;
    elFoto.alt = elNome.textContent.trim();   /* depois do innerHTML, senão pega o nome anterior */
    elI.textContent = String(i + 1).padStart(2, '0');
  }

  /* a foto grande do vizinho entra em cache enquanto a pessoa olha esta —
     assim ← → não pisca. Só o vizinho: pré-carregar as quatro seria baixar
     2,6 MB para quem talvez veja uma. */
  function preCarregaVizinho(i){
    [i - 1, i + 1].forEach(function(j){
      if (j < 0 || j >= cards.length) return;
      var im = new Image();
      im.src = cards[j].grande || cards[j].fallback;
    });
  }

  /* ----------------------------------------------------------------------
     ABRIR — e ESPERAR A FOTO DECODIFICAR antes de revelar.

     `mostra()` troca o `src` e volta na hora; a decodificação vem depois, em
     outra thread. Revelando no mesmo quadro, o fade de 460ms começa sobre o
     quadro ainda VAZIO (ou, pior, sobre a foto ANTERIOR, que continua pintada
     até a nova chegar) e a foto surge no meio do caminho — um degrau dentro de
     uma transição que deveria ser contínua. É o tipo de aspereza que não
     aparece em teste local, onde tudo já está em cache: aparece na sala de
     apresentação, na primeira vez.

     `decode()` resolve exatamente isso, e o custo é zero quando a imagem já
     está em cache — que é o caso normal aqui, porque o vizinho é pré-carregado
     enquanto a pessoa olha a foto atual. Os dois ramos do `then` são o mesmo
     `revela`: se a decodificação falhar (ou o `src` mudar no meio), abrir sem
     ela ainda é melhor do que não abrir.
     ---------------------------------------------------------------------- */
  function abre(i, doTeclado){
    porTeclado = !!doTeclado;
    if (aberto) { mostra(i); preCarregaVizinho(i); return; }
    focoAnterior = document.activeElement;
    mostra(i);

    var minha = ++senha;
    var revela = function(){
      /* a pessoa pode ter saído do passo enquanto a foto decodificava */
      if (minha !== senha || aberto) return;
      lb.dataset.aberto = '1';
      aberto = true;
      if (porTeclado) lb.focus({ preventScroll: true });
      else soltaFoco();
      preCarregaVizinho(i);
    };
    if (elFoto.decode){
      elFoto.decode().then(revela, revela);
      /* REDE DE SEGURANÇA, e não zelo: `decode()` pode simplesmente não
         resolver. Numa aba em segundo plano o navegador suspende o pipeline de
         imagem e a promessa fica pendurada — medido aqui: com a aba oculta, o
         overlay não abria NUNCA. Sem este prazo, a decodificação deixa de ser
         um refinamento e vira um ponto único de falha para o passo inteiro da
         apresentação. 220ms é folgado para uma imagem em cache (o vizinho já
         foi pré-carregado) e curto demais para ser sentido como atraso. */
      setTimeout(revela, 220);
    } else revela();
  }

  function fecha(){
    senha++;              /* cancela um `abre()` que ainda espera decodificar */
    if (!aberto) return;
    delete lb.dataset.aberto;
    aberto = false;
    if (!porTeclado){ soltaFoco(); return; }
    /* devolve o foco para o card correspondente: fechar e ser jogado para o
       topo da página é o jeito clássico de quebrar navegação por teclado. */
    var li = fila.querySelectorAll('.gal__item')[atual];
    if (li && li.focus) li.focus({ preventScroll: true });
    else if (focoAnterior && focoAnterior.focus) focoAnterior.focus({ preventScroll: true });
  }

  /* ---------- abrir: clique no card ----------
     Preciso da minha própria detecção de arrasto. O componente tem a dele
     (variável `arrastou`), mas ela é de escopo de script e não atravessa
     arquivo. Mesma tolerância de 4px que ele usa, pelo mesmo motivo: soltar
     o dedo depois de arrastar 200px não é "escolhi este card". */
  var px = 0, py = 0, arrastou = false, itemDoDown = null;
  trilho.addEventListener('pointerdown', function(e){
    px = e.clientX; py = e.clientY; arrastou = false;
    itemDoDown = e.target.closest('.gal__item');
  });
  trilho.addEventListener('pointermove', function(e){
    if (!e.buttons) return;
    if (Math.abs(e.clientX - px) > 4 || Math.abs(e.clientY - py) > 4) arrastou = true;
  });

  function indiceDe(li){
    var i = parseInt(li.dataset.i, 10);
    return isNaN(i) ? [].indexOf.call(fila.children, li) : i;
  }

  /* ----------------------------------------------------------------------
     ABRIR PELO MOUSE — pelo `pointerup`, e não pelo `click`.

     O `click` NÃO CHEGA ao card, e a causa é o arrasto: o componente chama
     `trilho.setPointerCapture()` no `pointerdown`, e captura de ponteiro
     redireciona os eventos seguintes para o elemento que capturou. Medido
     aqui, com o mouse parado sobre a foto:

       pointerdown ......... .gal__img     <- ainda no card
       gotpointercapture ... .gal__trilho
       pointerup ........... .gal__trilho  <- já redirecionado
       mouseup ............. .gal__trilho
       click ............... .gal__trilho  <- ancestral comum de down e up

     Como `.gal__trilho` é ANCESTRAL de `.gal__fila`, o clique nem passa pelo
     ouvinte da fila: `closest('.gal__item')` seria nulo de qualquer jeito. Não
     é bug deste arquivo nem do modo apresentação — é assim para qualquer
     clique de mouse na galeria, e derruba junto o "clicar num card traz ele
     para o centro" do próprio componente.

     Por isso este bloco faz as DUAS coisas: move a fila (via `vaiPara`, que
     fala pela porta do componente) e abre a foto. O `pointerdown` guardou qual
     card estava sob o dedo antes da captura desviar tudo.

     O ouvinte de `click` abaixo continua, e não é redundante: ele é o caminho
     do TECLADO — Enter/Espaço num card geram um clique confiável, sem ponteiro
     e sem captura, que chega inteiro. Nos navegadores onde o clique de mouse
     também chegar, os dois caminhos coincidem sem estrago: `abre()` no mesmo
     índice só reexibe a mesma foto.
     ---------------------------------------------------------------------- */
  trilho.addEventListener('pointerup', function(e){
    var li = itemDoDown; itemDoDown = null;
    /* em apresentação quem escolhe a obra é o passo, não o clique: abrir uma
       foto fora da sequência deixaria o motor achando que está noutro estado,
       e o próximo clique na seta puxaria a apresentação de volta para trás. */
    if (!e.isTrusted || arrastou || !li || apresentando()) return;
    var i = indiceDe(li);
    /* SÓ CENTRALIZA SE A ROLAGEM NÃO ESTIVER NO COMANDO. Com a seção pinada
       (js/galeria-pin.js), a posição da fila é função do scroll: mover a fila
       no clique faria a fileira deslizar embaixo do dedo no mesmo instante em
       que a foto sobe — a "imagem de fundo que vai pro lado" — e o próximo
       quadro de rolagem puxaria tudo de volta. Ali o clique tem uma função
       só: abrir a foto. */
    if (!rolagemManda()) vaiPara(i);
    abre(i, false);
  });

  /* ----------------------------------------------------------------------
     TECLADO — e ele NUNCA funcionou, o que só apareceu ao testar de verdade.

     Enter num `.gal__item` não abria foto nenhuma. Duas razões somadas, e as
     duas invisíveis lendo o código de longe:

     1. O card é uma `<li role="button" tabindex="0">`. Navegador não sintetiza
        clique a partir de Enter em elemento genérico — isso é privilégio de
        <button> e <a>. `role="button"` promete o comportamento à tecnologia
        assistiva; não o implementa.
     2. Ainda que sintetizasse, o `keydown` do próprio componente chama
        `preventDefault()` no Enter para mover a fila — e é exatamente o
        `preventDefault` que suprimiria o clique.

     Ou seja: o ouvinte de `click` abaixo, que eu tinha anotado como "o caminho
     do teclado", não era caminho de nada. Ele fica como rede para navegadores
     onde o clique de mouse chega ao card (ver o bloco do `pointerup`), mas quem
     atende o teclado é este handler.

     CAPTURA, e não bolha: com a rolagem no comando, o componente não pode mover
     a fila por baixo — então é preciso interceptar ANTES dele e cortar a
     propagação. Sem o pin, deixa passar: aí mover a fila é o certo, igual ao
     mouse.
     ---------------------------------------------------------------------- */
  fila.addEventListener('keydown', function(e){
    if (apresentando()) return;
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    var li = e.target.closest && e.target.closest('.gal__item');
    if (!li) return;
    if (rolagemManda()){
      e.preventDefault();
      e.stopPropagation();
    }
    abre(indiceDe(li), true);
  }, true);

  /* bubble, não capture: quero que o handler do componente rode ANTES, para
     a fila já estar indo para este card quando o overlay abrir. */
  fila.addEventListener('click', function(e){
    /* SÓ clique de gente abre a foto. `vaiPara()` (logo abaixo) move a fila
       disparando o mesmo clique que o componente escuta — é a via exata dele,
       sem duplicar a conta de posição em outro arquivo. Sem esta linha, todo
       passo do motor que só queria TROCAR de obra abriria o overlay junto. */
    if (!e.isTrusted || apresentando()) return;
    if (arrastou) { arrastou = false; return; }
    var li = e.target.closest('.gal__item');
    if (!li) return;
    /* `detail === 0` seria a assinatura de clique sem ponteiro. Aqui na prática
       vale 1 sempre — o teclado é atendido pelo handler acima. */
    abre(indiceDe(li), e.detail === 0);
  });

  /* ---------- fechar ---------- */
  lb.addEventListener('click', fecha);

  /* roda fecha. passive:false + preventDefault para a página não rolar por
     baixo antes de o overlay sumir. */
  lb.addEventListener('wheel', function(e){
    e.preventDefault();
    if (apresentando()) return;   /* a roda ali é "próximo passo", não "fechar" */
    fecha();
  }, { passive: false });

  /* no toque, o equivalente da roda é arrastar o dedo */
  lb.addEventListener('touchmove', function(e){
    e.preventDefault();
    if (apresentando()) return;
    fecha();
  }, { passive: false });

  document.addEventListener('keydown', function(e){
    if (!aberto || apresentando()) return;
    if (e.key === 'Escape'){ e.preventDefault(); fecha(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown'){
      e.preventDefault();
      if (atual < cards.length - 1){ mostra(atual + 1); preCarregaVizinho(atual); }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp'){
      e.preventDefault();
      if (atual > 0){ mostra(atual - 1); preCarregaVizinho(atual); }
    }
  });

  /* se a foto grande não existir, cai na pequena em vez de mostrar quadro
     vazio — o componente faz o mesmo com as fotos dele. */
  elFoto.addEventListener('error', function(){
    var c = cards[atual];
    if (c && elFoto.src.indexOf('-grande') !== -1) elFoto.src = c.fallback;
  });

  /* ----------------------------------------------------------------------
     A PORTA DE ENTRADA do modo apresentação.

     `vaiPara` move a fila SEM abrir a foto, e faz isso disparando o clique
     que o próprio componente já escuta (js/galeria-obras.js, handler de
     `fila`). É de propósito: o componente guarda a posição numa variável de
     escopo dele, com tween e curva próprios, e não exporta nada. Refazer a
     conta aqui seria manter uma segunda ideia de "onde a fila está" — e as
     duas divergem no primeiro arrasto. Falar pela porta que ele já abriu
     mantém uma fonte da verdade só.
     ---------------------------------------------------------------------- */
  function vaiPara(i){
    var li = fila.querySelectorAll('.gal__item')[i];
    if (!li) return;
    li.dispatchEvent(new MouseEvent('click', { bubbles:true, cancelable:true }));
  }

  window.__galObras = {
    abre:   abre,
    fecha:  fecha,
    vaiPara:vaiPara,
    total:  cards.length,
    aberto: function(){ return aberto; },
    atual:  function(){ return atual; }
  };
})();
