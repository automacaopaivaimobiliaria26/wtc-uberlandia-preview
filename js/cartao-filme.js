/* ==========================================================================
   CARTÃO DE FILME — motor

   O contrato com o passador de slide é o mesmo das outras cenas do deck:

     window.__cartaoFilme = { total: 3, escreve(k) }

   e o hero passa a declarar `estados:estadosDe('__cartaoFilme')` em
   js/presentation-mode.js. Ver o cabeçalho de css/cartao-filme.css para o
   porquê do cartão ter substituído a seção #filme-uberlandia.

   AS QUATRO PARADAS

     0  cartão no canto, palco fechado, filme parado
     1  palco aberto, filme CARREGADO e parado (é aqui que os 26 MB saem)
     2  tocando
     3  palco fechado — o clique seguinte já é a próxima seção

   `escreve` é IDEMPOTENTE, e não um passo. Chamar escreve(1) duas vezes tem
   de dar o mesmo resultado, senão o botão de voltar do passador não funciona:
   ele não desfaz nada, ele reaplica o estado anterior.

   TRÊS COISAS QUE ESTE ARQUIVO GARANTE

   1. NADA BAIXA ANTES DA HORA. O <video> nasce com `preload="none"`; o
      `load()` do estado 1 é o que autoriza o arquivo a sair do servidor.

   2. O ESTADO 0 NÃO REBOBINA. Fechar o palco pausa, mas guarda o
      `currentTime`. Quem fechou por engano no meio do filme reabre e continua
      de onde estava — perder três minutos por um clique errado, ao vivo, é o
      tipo de coisa que não dá para consertar na frente do cliente.

   3. `escreve` NÃO CHAMA play() FORA DE UM CLIQUE quando pode evitar. O passo
      2 nasce sempre de um clique (do mouse ou do passador, que o navegador
      também conta como gesto), então o autoplay não é recusado. Mesmo assim o
      `catch` devolve o botão de play em vez de deixar o palco preso num
      "tocando" que não toca nada.
   ========================================================================== */
(function(){
  'use strict';

  var cartao = document.querySelector('.cartao-filme');
  var palco  = document.querySelector('.filme-palco');
  if (!cartao || !palco) return;

  /* SÓ PUBLICA A API SE O CARTÃO ESTÁ RENDERIZADO. Hoje ele vale nas duas
     versões, mas se algum dia voltar a ser exclusivo do modo Boost, um cartão
     escondido daria ao hero três cliques que não revelam nada. `getClientRects`
     responde pela renderização de verdade, e não por um atributo que pode
     mudar de nome. */
  if (!cartao.getClientRects().length) return;

  var video  = palco.querySelector('.filme-palco__video');
  var btAbre = cartao.querySelector('.cartao-filme__abre');
  var btPlay = palco.querySelector('.filme-palco__play');
  var btFecha= palco.querySelector('.filme-palco__fecha');
  var nota   = palco.querySelector('.filme-palco__nota');
  var raiz   = document.documentElement;

  var carregado = false;
  var estado = 0;

  function abre(){
    if (!carregado){ video.load(); carregado = true; }
    palco.removeAttribute('hidden');
    raiz.classList.add('palco-aberto');
    btAbre.setAttribute('aria-expanded', 'true');
  }

  /* TELA CHEIA — mesma regra do filme institucional (ver js/filme.js).
     O alvo é a CAIXA do palco e não o <video>: pedindo para o vídeo, quem
     desenha os controles é o navegador, e o palco perde o botão de fechar e a
     legenda que ele desenhou. E ao fechar, devolve a tela cheia à
     apresentação quando ela estiver de pé, em vez de sair dela. */
  function devolveTela(){
    if (!window.__telaCheia) return;
    if (raiz.classList.contains('pmode-active')) window.__telaCheia.pede(raiz);
    else window.__telaCheia.solta();
  }

  function fecha(){
    devolveTela();
    raiz.classList.remove('palco-aberto');
    palco.classList.remove('is-tocando');
    btAbre.setAttribute('aria-expanded', 'false');
    if (!video.paused) video.pause();     /* pausa, NÃO rebobina — ver nota 2 */
    /* o `hidden` só volta depois da transição, senão o palco some por corte */
    window.setTimeout(function(){
      if (!raiz.classList.contains('palco-aberto')) palco.setAttribute('hidden', '');
    }, 420);
  }

  function toca(){
    abre();
    palco.classList.add('is-tocando');
    if (window.__telaCheia){
      window.__telaCheia.pede(palco.querySelector('.filme-palco__caixa') || palco);
    }
    var p = video.play();
    if (p && p.catch) p.catch(function(){
      palco.classList.remove('is-tocando');
      devolveTela();
    });
  }

  function para(){
    palco.classList.remove('is-tocando');
    if (!video.paused) video.pause();
  }

  function escreve(k){
    k = Math.max(0, Math.min(3, k | 0));
    estado = k;
    if (k === 0 || k === 3){ fecha(); return; }
    if (k === 1){ abre(); para(); return; }
    toca();
  }

  /* ==========================================================================
     MOUSE — os mesmos estados, pela outra porta

     Quem abre a página fora do modo apresentação usa o cartão como usaria
     qualquer player. Nenhum caminho novo: cada gesto chama `escreve`, então o
     estado continua sendo um só, e o passador pega a cena onde o mouse deixou.
     ========================================================================== */
  btAbre.addEventListener('click', function(){ escreve(1); });
  btPlay.addEventListener('click', function(){ escreve(2); });
  btFecha.addEventListener('click', function(){ escreve(0); });

  /* clicar no filme em andamento pausa — é o gesto que todo mundo tenta. */
  video.addEventListener('click', function(){
    if (video.paused) toca(); else para();
  });

  /* fim do filme: volta a oferecer o play, agora como "ver de novo", e o palco
     FICA ABERTO. Fechar sozinho tiraria a tela debaixo de quem ia falar sobre
     o que acabou de passar. */
  video.addEventListener('ended', function(){
    palco.classList.remove('is-tocando');
    if (nota) nota.textContent = 'Clique para ver de novo';
  });
  video.addEventListener('play', function(){
    if (nota) nota.textContent = 'Clique no filme para pausar';
  });

  /* O Esc fecha o palco. Quem impede o modo apresentação de sair no MESMO Esc
     é uma guarda do outro lado (presentation-mode.js pergunta por
     `.palco-aberto` antes de chamar `exit`), e não um `stopPropagation`
     daqui: ouvintes registrados no mesmo nó e na mesma fase disparam todos, e
     a ordem entre eles depende da ordem das tags <script>. */
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && raiz.classList.contains('palco-aberto')) escreve(0);
  }, true);

  /* a roda sobre o palco não pode rolar a página atrás dele. `passive:false`
     é obrigatório: sem isso o preventDefault é ignorado. */
  palco.addEventListener('wheel', function(e){ e.preventDefault(); }, { passive:false });
  palco.addEventListener('touchmove', function(e){ e.preventDefault(); }, { passive:false });

  /* ==========================================================================
     O ANEL DE LUZ SÓ GIRA COM O CARTÃO NA TELA  (25/08/2026)

     É a única animação infinita do hero, e animação que ninguém vê ainda custa
     quadro — o cônico girando repinta uma camada a cada quadro, e o hero é a
     lâmina que já carrega o vídeo de fundo mais pesado do deck.

     A CLASSE LIGA, E A AUSÊNCIA DELA PARA. O repouso do CSS é
     `animation-play-state:paused` (ver css/cartao-filme.css): se este script
     falhar, o anel fica num arco parado — enfeite estático, que é uma falha
     silenciosa aceitável. O contrário — repouso `running` e a classe pausando —
     deixaria o giro eterno em caso de falha, que é o pior dos dois.

     `threshold:0` porque a pergunta é binária: um pixel na tela já é motivo
     para girar. Limiar maior faria o anel acordar tarde, e o cartão mora no
     RODAPÉ do hero — ele é a última coisa a entrar e a primeira a sair. */
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(ent){
      ent.forEach(function(x){
        cartao.classList.toggle('cartao-filme--natela', x.isIntersecting);
      });
    }, { threshold: 0 }).observe(cartao);
  } else {
    cartao.classList.add('cartao-filme--natela');
  }

  window.__cartaoFilme = {
    total: 3,
    escreve: escreve,
    get estado(){ return estado; }
  };
})();
