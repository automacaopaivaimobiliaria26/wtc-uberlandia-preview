/* ==========================================================================
   Modo Apresentação — desktop only
   Adaptado do motor original (iGreen Energy): mesmo mecanismo de waypoints
   (rebuildIndex/sweepTo/goToIndex), mesma UI (rail de dots + controles,
   toggle na navbar), mesma captura de teclado/roda, mesmo ScrollSmoother
   (curY/setY leem e escrevem nele quando presente — o scroll fica idêntico
   ao da referência, tanto no modo apresentação quanto na rolagem normal,
   que o próprio index.html já deixa suave via ScrollSmoother). O que foi
   removido é o que era exclusivo do conteúdo antigo (pins/scrub do
   ScrollTrigger, vídeo institucional, simulador, gráfico de graduações,
   trilho de carros, tour do ecossistema, handoff entre páginas de produto)
   — o WTC Uberlândia é uma página única, sem scroll-jacking: cada seção é
   um enquadramento simples (frame no topo). Seções mais altas que a tela
   ganham stops extras automaticamente (ver buildSectionStops) para que
   nenhum conteúdo fique cortado fora da viewport durante a apresentação.

   Regras: aditivo, não toca no scroll normal quando inativo; gate rígido de
   desktop (mesmo limite de 1024px usado no resto do site, e o mesmo que
   decide se o ScrollSmoother inicializa).
   ========================================================================== */
(function(){
  'use strict';

  if (window.matchMedia('(max-width:1024px)').matches) return;

  var root   = document.documentElement;
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GSAP   = window.gsap;
  var SS     = window.ScrollSmoother;
  var ST     = window.ScrollTrigger;

  /* Seções na ordem do DOM. Cada uma vira um único "stop": enquadra o topo
     da seção, descontando a navbar fixa (frameOff). O hero fica com
     frameOff:0 porque já é full-bleed (100svh) e não deve descontar nada. */
  var SECTIONS = [
    /* O HERO TEM ESTADOS DESDE 25/08/2026 — mas só no modo Boost.
       São os quatro passos do cartão do filme de Uberlândia (abre, toca,
       fecha), ver js/cartao-filme.js. Na versão genérica `__cartaoFilme` não
       é publicado, `estadosDe` devolve [] e o hero volta a ser uma parada
       simples: nenhum clique extra aparece onde não há filme. */
    { label:'Boas-vindas',            sel:'#hero',               frameOff:0,
      estados:estadosDe('__cartaoFilme'), limpa:limpaDe('__cartaoFilme') },
    /* AS TRÊS SEÇÕES QUE FALTAVAM AQUI (25/08/2026). Elas entraram nas
       correções do roteiro e nunca foram registradas nesta lista — o passador
       de slide passava por cima delas sem parar, porque quem monta as paradas
       é este array e não o DOM. O filme de Uberlândia deixou de ser seção
       (virou o cartão do hero); as outras duas entram agora, na ordem do
       documento. */
    /* frameOff:0 + estados: a peça é a tela inteira e cada clique acende uma
       rota. N=4 — a capa, o mapa limpo e as três rotas. */
    { label:'Rotas estratégicas',     sel:'#rotas',              frameOff:0,
      estados:estadosDe('__rotas'), limpa:limpaDe('__rotas') },
    { label:'Mobilidade Zona Sul',    sel:'#mobilidade-zona-sul', frameOff:0 },
    /* SEM ESCALA (23/08/2026). A trajetória é a única seção que o encaixe
       encolhia de verdade — 0,756 numa tela de 1080, ou seja, todo o texto e
       toda a linha do tempo a 76% do tamanho natural. E ela é exatamente a
       peça que menos suporta isso: o assunto dela é uma TRILHA, e uma trilha
       espremida deixa de ler como percurso.
       Sem escala ela não cabe num quadro, e é o certo: volta a ser dividida em
       paradas pelo buildSectionStops, no tamanho do modo site. Dois cliques em
       vez de um, com os quatro marcos do tamanho em que foram desenhados. */
    { label:'Inconew Construtora',    sel:'#inconew', semEscala:true },
    /* O PORTFÓLIO É UM SLIDE SÓ (25/08/2026, pedido do dono): "deixar todos em
       uma página só, para que a pessoa fale de todos sem precisar mudar de
       tela". Ver o bloco "PASSOS DE DENTRO DA SEÇÃO" adiante — ele guarda a
       sequência antiga e o motivo de ela ter caído. */
    { label:'Portfólio',              sel:'#empreendimentos',
      estados:galeriaUmQuadro, limpa:galeriaLimpa },
    /* PARADAS PRÓPRIAS: 1939, 1959 e as três etapas do mapa. Aqui o scroll é a
       fonte da verdade (a cena é escrubada), então o passo é uma POSIÇÃO de
       rolagem, não um estado a aplicar. Ver `paradas` adiante. */
    { label:'Presença global',        sel:'#presenca-global', paradas:paradasPresenca },
    /* frameOff:0 pelo mesmo motivo do hero: desde 23/08/2026 a Villa Gávea é
       uma tela inteira (100svh, cena de borda a borda, cabeçalho por cima da
       foto). Com o padrão de 88px ela era enquadrada abaixo da navbar e o
       `encaixaSlides` ainda a reduzia a 0,89 para caber no que sobrava — a
       cena caía de 1920 para 1714 de largura e o slide deixava de ser cheio. */
    { label:'Villa Gávea',            sel:'#villa-gavea',        frameOff:0,
      estados:estadosDe('__villaGavea'), limpa:limpaDe('__villaGavea') },
    /* frameOff:0 pelo mesmo motivo da Villa Gávea: desde 23/08/2026 a seção é
       uma tela inteira, com a cena de borda a borda e o cabeçalho por cima. */
    /* UMA PARADA, COM CASCATA (25/08/2026).

       Eram SEIS — contadas instrumentando `activeStops` —, uma por card mais a
       base. O dono pediu "entrar de uma vez", e depois esclareceu o que
       faltava: "não tem animação de um por um". As duas frases descrevem a
       mesma troca — sai o clique um a um, entra a coreografia um a um.

       `cascata` (js/hub-wtc.js) volta a variável a zero, força o recálculo e
       acende os cinco; o escalonamento vem do `--i` de cada card, sob a classe
       `.hub--cascata`, e só sob ela — no modo site a seção continua revelando
       um card por rolagem, e ali o atraso por índice leria como travamento.

       `limpa` FICA: ele devolve a variável a zero ao sair, e é o que garante
       que voltar à lâmina toque a cascata de novo em vez de encontrá-la
       pronta. */
    { label:'Ecossistema',            sel:'#ecossistema',        frameOff:0,
      limpa:limpaDe('__hubWtc'),
      estados:function(){
        var api = window.__hubWtc;
        if (!api || !api.total) return [];
        return [ function(){ (api.cascata || function(){ api.escreve(api.total); })(); } ];
      } },
    /* DOIS ESTADOS: o primeiro clique dá o play, e o clique de depois do fim
       já é a próxima seção. A porta é publicada por js/filme.js — ver o bloco
       "A PORTA" lá. */
    { label:'Filme institucional',    sel:'#filme-wtc',          frameOff:0,
      estados:estadosDe('__filmeWtc'), limpa:limpaDe('__filmeWtc') },
    /* frameOff:0: a cena é 16:9 numa janela 16:9 — descontar a navbar faria a
       peça parar em 1742 de largura, com barras de página dos dois lados. */
    { label:'Anatomia da torre',      sel:'#anatomia',           frameOff:0,
      estados:umQuadroDe('__anatomia') },
    /* frameOff:0 + estados: desde 23/08/2026 a seção é o card wireframe sobre
       o render em movimento, em tela cheia, e cada clique do passador revela um
       dos quatro itens. */
    /* UM QUADRO SÓ, como a anatomia e o Triple A: `wf--tudo` acende os quatro
       itens de uma vez, e quatro paradas seriam quatro cliques mudos.
       Sem `limpa`: limpar aqui significaria voltar a variável para zero ao
       sair, e não há mais para onde voltar. */
    { label:'Epicentro do negócio',   sel:'#epicentro',          frameOff:0,
      estados:umQuadroDe('__epicentro') },
    { label:'Esferas de marcas',      sel:'#esferas' },
    /* frameOff:0 + estados: desde 23/08/2026 a seção é o componente Triple A
       de borda a borda, com o próprio título dentro da cena. Descontar a
       navbar faria a cena 16:9 encolher dentro de uma janela 16:9. */
    { label:'Certificação LEED',      sel:'#leed',               frameOff:0,
      estados:umQuadroDe('__tripleA') },
    /* frameOff:0 + estados: desde 23/08/2026 a lâmina virou o baralho de
       comparação, de borda a borda e com cabeçalho próprio. As quatro paradas
       são os quatro conjuntos — `escreve` aceita posição contínua, mas aqui
       só recebe inteiros, que é o conjunto inteiramente à frente. */
    /* `animaDe` e nao `estadosDe`: o baralho precisa ATRAVESSAR entre uma
       parada e outra, e nao trocar de lugar. Ver a nota de `anima` em
       js/comparativo.js. */
    /* uma parada só: a matriz virou tabela e mostra tudo de uma vez
       (correção 20 do roteiro). */
    /* `escalaAlvo` — a única seção do deck com FUNDO PRÓPRIO CHAPADO, e por
       isso a única que não pode ser encolhida inteira. Ver o bloco "O QUE
       ENCOLHE" logo abaixo, em `encaixaSlides`. */
    /* `estados` COM UM ESTADO MUDO — e ele existe só para forçar UMA parada.
       (25/08/2026: "quando clico eu preciso clicar novamente para descer para
       a próxima seção".)

       Medido antes de mexer, instrumentando `activeStops`: a matriz tinha
       DUAS. Sem `estados`, o `buildSectionStops` divide a seção por telas — e
       a lâmina laranja é alta o bastante para render duas. O primeiro clique
       rolava meia tela dentro da própria matriz, sem revelar nada, e só o
       segundo passava adiante.

       Quem decide se a seção é uma parada só é o `!!sc.estados` daquela
       função, não o conteúdo do estado. É o mesmo truque já documentado no
       portfólio e na anatomia, e está aqui pelo mesmo motivo: a tabela mostra
       tudo de uma vez, então dividir por altura troca um passo de conteúdo por
       um passo de rolagem. */
    /* `frameOff:0` — 25/08/2026, e é o que devolveu 20% de tamanho à tabela.

       A seção é `min-height:100svh` (css/matriz.css): ela JÁ é o slide, de
       borda a borda, com o laranja cobrindo o quadro inteiro. Com o `foff`
       padrão de 88 o encaixe media 1080 de seção contra 964 de espaço e
       concluía que ela não cabia — então encolhia a `.wrap` para 0,835.

       E ISSO NÃO FAZIA A SEÇÃO CABER. `min-height:100svh` segura a caixa em
       1080 aconteça o que acontecer; escalar o miolo não tira um pixel da
       altura dela. A escala não estava resolvendo nada — só encolhendo a
       tabela em 16,5%, que foi o relato do dono ("aumente mais a tabela, está
       muito pequeno").

       Com `frameOff:0` a conta fecha sozinha: espaço 1080, seção 1080, o
       `h <= espaco + 1` do `encaixaSlides` casa e nenhuma escala nasce. É a
       mesma declaração que o hero, a Villa Gávea e as outras lâminas
       full-bleed já fazem — e ela só descreve o que já acontecia na tela: o
       enquadramento anterior subia os mesmos 88px pelo caminho do padding
       (ver `umQuadroSo` em `buildSectionStops`), então a seção já chegava ao
       topo do quadro. O 88 era ficção, e custava um sexto da tabela. */
    { label:'Matriz do efeito WTC',   sel:'#matriz-efeito', frameOff:0, escalaAlvo:'.wrap',
      estados:function(){ return [function(){}]; } },
    /* frameOff:0 + estados: desde 23/08/2026 a lâmina virou a galeria das três
       assinaturas, de borda a borda e com cabeçalho próprio. Uma parada por
       retrato — quem apresenta fala de um por vez. */
    { label:'Nomes de peso',          sel:'#nomes-de-peso',      frameOff:0,
      estados:nomesEstados, limpa:nomesLimpa },
    /* As três assinaturas viraram UMA seção com pixel swap entre elas
       (#assinaturas). Desde 23/08/2026 são TRÊS PARADAS e não uma: o roteiro
       tem uma lâmina para cada (13, 14 e 15), e uma parada só obrigava quem
       apresenta a clicar na tela no meio da fala — o único slide do deck em
       que o passador não bastava. */
    /* UM QUADRO SÓ (25/08/2026: "as pessoas não precisa passar 1 a 1").

       Eram TRÊS paradas, medidas — uma por retrato. A ideia era que quem
       apresenta falasse de um por vez, e o dono discorda: os três nomes são UM
       argumento ("assinado por nomes de peso"), não três. Passar de um em um
       obrigava a três cliques para dizer uma frase.

       `umQuadroDe` acende os três na chegada. Sem `limpa`: apagar ao sair
       significaria voltar a variável para zero, e não há mais para onde
       voltar. */
    { label:'Assinaturas',            sel:'#assinaturas',        frameOff:0,
      estados:estadosDe('__assinaturas'), limpa:limpaDe('__assinaturas') },
    /* AS QUATRO VIRARAM UMA (23/08/2026): #plantas tem ficha técnica, Loja 1,
       Loja 4 e pavimentos como estados internos. São as mesmas quatro paradas
       do roteiro (lâminas 16 a 19) — o que mudou é que agora elas acontecem
       sem sair do lugar, e não em quatro rolagens de página. frameOff:0
       porque a cena é 16:9 numa janela 16:9. */
    { label:'Plantas e ficha técnica', sel:'#plantas',           frameOff:0,
      estados:plantasEstados, limpa:plantasLimpa },
    /* frameOff:0 + estados: desde 23/08/2026 as duas são vídeo de borda a
       borda com um item revelado por parada. */
    /* UMA PARADA CADA, e não quatro (25/08/2026): as duas viraram prancha e
       acendem os três itens de uma vez. Sem `limpa`, porque limpar aqui seria
       devolver a variável ao zero ao sair — e não há mais para onde voltar. */
    { label:'Heliponto',              sel:'#heliponto',          frameOff:0,
      estados:umQuadroCena('heliponto') },
    { label:'Rooftop',                sel:'#rooftop',            frameOff:0,
      estados:umQuadroCena('rooftop') },
    { label:'Construindo legado',     sel:'#legado',             frameOff:0 },
    /* frameOff:0 + estados: desde 23/08/2026 a seção é a grade bento de oito
       blocos, de borda a borda. Oito paradas — uma por bloco —, que é a
       mesma sequência que o componente já tinha por gesto. */
    /* UM QUADRO SÓ (25/08/2026: "o texto Posicione... aparece igual").

       Eram duas paradas, uma por card. Na primeira, o card de baixo — o
       "Posicione seu patrimônio no topo da cadeia alimentar" — ficava nos 14%
       de opacidade que `.bt__c` dá a quem ainda não foi aceso, e o dono via a
       frase apagada por um clique inteiro.

       Os dois cards são UM argumento: o de cima é a condição de pagamento, o de
       baixo é o que ela compra. Separá-los em dois cliques punha meia ideia na
       tela. `umQuadroDe` acende os dois na chegada. */
    { label:'Informações comerciais', sel:'#comercial',          frameOff:0,
      estados:umQuadroDe('__bento') },
    { label:'Obrigada',               sel:'#obrigada',           frameOff:0 }
  ];

  /* ==========================================================================
     PASSOS DE DENTRO DA SEÇÃO — o portfólio, e por que eles acabaram

     O QUE HAVIA. Doze paradas: entrar, abrir a foto da obra em destaque,
     fechar, passar para a próxima, e só depois de percorrer as quatro descer
     para a seção seguinte.

       0  Cittadella em foco     1  foto aberta     2  foto fechada
       3  Leme em foco           4  foto aberta     5  foto fechada
       ...
       9  Ecopark em foco       10  foto aberta    11  foto fechada

     POR QUE CAIU (25/08/2026). Duas coisas se somaram, e a segunda é do dono.

     A primeira é que a seção mudou por baixo: desde a virada para o papel o
     portfólio é a VITRINE — as quatro obras numa grade, todas acesas ao mesmo
     tempo (ver `gal--vitrine` em css/galeria-obras.css). Com todas acesas, os
     estados de "foco" não revelam mais nada: mover o foco de uma obra para
     outra passou a ser um clique que não muda a tela. Restavam os quatro que
     abrem a foto grande — e esses mudam a tela por cima da grade, que é o
     oposto de "falar de todos".

     A segunda é o pedido, e ele é de quem apresenta: "deixar todos em uma
     página só, para que a pessoa fale de todos sem precisar mudar de tela".
     Numa apresentação ao vivo, doze cliques para quatro obras significa que
     quem fala está operando o passador em vez de olhar para a sala.

     O QUE FICOU. Um estado só, e ele não é vazio: FECHA a foto grande. Sem
     ele, quem tivesse aberto uma obra com o mouse antes de entrar no modo
     apresentação chegaria na seção com o overlay por cima da grade.

     E POR QUE `estados` CONTINUA DECLARADO, já que é um estado só. Porque
     `buildSectionStops` decide entre "uma parada" e "dividir em telas" por
     `!!sc.estados`. Tirar a propriedade faria a seção ser dividida por altura
     — dois cliques para uma grade que cabe numa tela, que é exatamente o que o
     pedido não quer. A propriedade é o que diz "esta seção é um quadro só".

     A foto grande continua a um clique de distância: no modo apresentação o
     clique do mouse na obra abre o lightbox como sempre abriu. O que saiu foi
     a OBRIGAÇÃO de passar por ela.
     ========================================================================== */
  function galeriaUmQuadro(){
    var g = window.__galObras;
    if (!g || !g.total) return [];
    return [ function(){ g.fecha(); } ];
  }

  /* sair da seção fecha a foto — e fecha ANTES da varredura começar, senão o
     overlay viaja por cima da tela durante o segundo inteiro do movimento. */
  function galeriaLimpa(){
    if (window.__galObras) window.__galObras.fecha();
  }

  /* ==========================================================================
     AS SEÇÕES QUE CONTAM PASSOS — Villa Gávea e ecossistema.

     No site elas travam na tela e a rolagem revela um ponto por vez
     (js/secao-passos.js). Em apresentação o pin é desligado e quem revela é o
     passador de slide: mesma sequência, mesmo componente, outro gatilho.

     São ESTADOS e não transições, pela mesma razão do portfólio: cada parada
     guarda "quantos pontos estão acesos", aplicar é idempotente, e o botão de
     voltar funciona de graça. `escreve(k)` é o mesmo método que o botão do
     componente chama.
     ========================================================================== */
  /* ==========================================================================
     CENA ESTÁTICA = UMA PARADA SÓ  (25/08/2026)

     A anatomia e o Triple A viraram PRANCHA: acendem os sete e os nove pontos
     de uma vez, cravando o passo com `!important`. O `escreve()` que o passador
     chamava continuava sendo chamado — e continuava sendo sobrescrito antes de
     chegar à tela.

     O resultado era o que o dono viu: **oito cliques na anatomia e dez no
     Triple A sem nada acontecer**. O passador ficava mudo, e quem apresenta não
     tem como saber se o problema é o controle ou a página.

     É o mesmo conserto que o portfólio recebeu hoje de manhã, e pela mesma
     razão. E como lá, `estados` CONTINUA declarado com um estado só: quem
     decide entre "uma parada" e "dividir em telas por altura" é o
     `!!sc.estados` do buildSectionStops. Tirar a propriedade partiria a cena em
     duas por causa da altura — o oposto do que se quer.

     O estado único não é vazio: ele CRAVA a cena no fim (`escreve(total)`).
     Sem isso, quem chegasse na seção com a variável em outro valor — vindo de
     trás, ou de um redimensionamento — veria a prancha meio acesa por um
     quadro, antes de o `!important` do CSS assumir. */
  function umQuadroDe(nomeApi){
    return function(){
      var api = window[nomeApi];
      if (!api || !api.total) return [];
      return [ function(){ api.escreve(api.total); } ];
    };
  }

  function estadosDe(nomeApi){
    return function(){
      var api = window[nomeApi];
      if (!api || !api.total) return [];
      var passos = [];
      for (var k = 0; k <= api.total; k++){
        passos.push((function(k){ return function(){ api.escreve(k); }; })(k));
      }
      return passos;                       /* [0..N] → N+1 paradas */
    };
  }
  /* IGUAL AO `estadosDe`, MAS PELA PORTA ANIMADA. A seção que expõe `anima`
     quer que o passador ATRAVESSE o caminho, e não que salte para o estado.
     Se a porta não existir, cai no `escreve` — nenhuma seção quebra por não
     ter sido atualizada. */
  function animaDe(nomeApi){
    return function(){
      var api = window[nomeApi];
      if (!api || !api.total) return [];
      var passos = [];
      for (var k = 0; k <= api.total; k++){
        passos.push((function(k){
          return function(){ (api.anima || api.escreve).call(api, k); };
        })(k));
      }
      return passos;
    };
  }
  function limpaDe(nomeApi){
    return function(){
      var api = window[nomeApi];
      if (api) api.escreve(0);             /* sair devolve a cena ao repouso */
    };
  }
  /* ==========================================================================
     NOMES DE PESO — três estados por retrato, e não um.

     Aqui a parada não é "quantos estão acesos": cada assinatura tem uma
     pequena coreografia própria, e é ela que o roteiro pede quando falado ao
     vivo — SELECIONA o retrato, ENTRA nele (a vista de detalhe, com o nome, a
     área e o texto), SAI, e só então vai para o próximo. Nove paradas, e a
     décima já é a seção seguinte.

     É a mesma forma que o portfólio tinha antes de virar quadro único (ver o
     bloco acima), e pelo mesmo motivo: são ESTADOS e não transições. Aplicar qualquer um deles é idempotente, então
     voltar funciona de graça — o botão de retroceder refaz o passo anterior
     sem precisar saber de onde veio.

     O `fecha()` dentro de `foco()` é o que faz o "sai" existir: sem ele,
     avançar de um detalhe aberto para o próximo retrato deixaria o overlay de
     pé e a seleção mudando por baixo dele.
     ========================================================================== */
  /* TRÊS PARADAS, E NÃO NOVE  (25/08/2026, pedido do dono).

     A sequência era seleciona → ENTRA (abre o detalhe em tela cheia) → sai,
     três vezes. O "entra" saiu: o motivo está em js/nomes-de-peso.js, no
     cabeçalho de `abre`.

     E com ele saem DUAS paradas de cada assinatura, não uma. O "sai" existia
     só para fechar o que o "entra" tinha aberto — sem o segundo, o terceiro é
     um clique que reaplica o estado em que já se está. Sobra uma parada por
     retrato, que é o que a fala pede: um nome de cada vez.

     O `fecha()` FICA no `foco`, e não é zelo. Quem sai da apresentação, abre
     um detalhe no modo site e volta para a apresentação encontraria o overlay
     de pé com o passador andando por baixo dele. */
  /* UMA PARADA (25/08/2026).

     "Clica, entra na seção; clica novamente, desce para a seção dos vídeos."

     Eram TRÊS — uma por retrato, medidas instrumentando `activeStops`. Os três
     nomes são UM argumento ("um empreendimento assinado por nomes de peso"),
     não três; passar de um em um gastava três cliques para dizer uma frase.

     `fecha()` antes de `escreve`: se a vista de detalhe ficou aberta de uma
     passada anterior, chegar na lâmina com ela por cima esconderia justamente
     os três retratos.

     `escreve(0)` e não `escreve(total)`: aqui o "total" não é "tudo revelado",
     é o TERCEIRO retrato em destaque. Os três estão na tela o tempo todo, e
     quem escolhe qual leva o realce é a ordem de leitura.

     ATENÇÃO AO NOME: esta é a lâmina dos três CARDS (`.lx-*`, o "Arte, design e
     engenharia"). A dos três VÍDEOS em tela cheia é `#assinaturas` (`.asn-*`),
     que continua com uma parada por vídeo — errei as duas uma pela outra em
     25/08/2026, e os prefixos de classe são o jeito rápido de não repetir. */
  function nomesEstados(){
    var g = window.__nomesDePeso;
    if (!g || g.total == null) return [];
    return [ function(){ g.fecha(); g.escreve(0); } ];
  }
  /* ==========================================================================
     BENTO — oito paradas, e a primeira já revela o bloco 1.

     `estadosDe` genérico vai de 0 a `total`, ou seja NOVE paradas: a de baixo
     é o estado 0, com a grade inteira apagada. No modo site isso está certo —
     a seção chega vazia e a primeira rolagem acende o primeiro bloco. Em
     apresentação é uma parada gasta: quem apresenta chega na lâmina e não vê
     nada, e precisa de um clique só para começar.

     O próprio PROMPT do componente diz isso ao explicar por que a peça
     auto-avança na entrada: "uma apresentação que começa vazia parece
     quebrada". Aqui não há auto-avanço (o pin o desliga), então a correção é
     a sequência começar em 1.
     ========================================================================== */
  /* ==========================================================================
     PLANTAS — seis paradas, e duas delas ENTRAM na loja.

     Os quatro estados são ficha técnica, Loja 1, Loja 4 e pavimentos. Nas duas
     lojas o roteiro falado tem dois momentos: a planta (metragem, mezanino,
     vagas) e o espaço pronto. O segundo é o popup, com o render do interior.

     A sequência:
       1 ficha técnica
       2 Loja 1 — a planta
       3 Loja 1 — o render, no popup
       4 Loja 4 — a planta          ← o `fecha()` daqui é o que sai do popup
       5 Loja 4 — o render
       6 os dois pavimentos

     Não há parada de "sai" como nos nomes de peso: aqui o estado seguinte já
     é de outra loja, e `foco()` fecha o popup ao entrar. Uma parada só para
     fechar seria a mesma lâmina duas vezes.
     ========================================================================== */
  function plantasEstados(){
    var api = window.__plantas;
    if (!api || api.total == null) return [];

    function foco(i){ return function(){ api.fecha(); api.escreve(i); }; }

    /* ── AS PARADAS "DENTRO" SAÍRAM (25/08/2026) ──────────────────────────

       "Duplo clique plantas ao passar, e não deve ter."

       Havia uma parada extra para cada uma das duas lojas: `foco(i)` trazia a
       planta e `dentro(i)` ampliava o render dela. Contadas, eram SEIS paradas
       para QUATRO conteúdos — e nas duas lojas o passador exigia dois cliques
       para andar um item, que é exatamente o duplo clique relatado.

       A ampliação não sumiu do site: `api.ampliaEstado` continua ali e continua
       ligada ao clique no render. O que saiu é ela ocupar uma parada da
       SEQUÊNCIA — quem apresenta amplia se quiser, não porque o passador
       obriga.

       Ficam quatro paradas para quatro plantas: ficha técnica, Loja 1, Loja 4 e
       pavimentos. Uma por conteúdo é a régua do deck inteiro. */
    var passos = [];
    for (var i = 0; i <= api.total; i++) passos.push(foco(i));
    return passos;
  }
  function plantasLimpa(){
    if (window.__plantas) window.__plantas.fecha();
  }

  /* as duas cenas com passos vivem no mesmo objeto, indexadas pelo id da
     seção — daí o par de fábricas em vez do `estadosDe` de nome fixo */
  function cenaEstados(id){
    return function(){
      var api = window.__cenaPassos && window.__cenaPassos[id];
      if (!api || !api.total) return [];
      var passos = [];
      for (var k = 0; k <= api.total; k++){
        passos.push((function(k){ return function(){ api.escreve(k); }; })(k));
      }
      return passos;
    };
  }
  /* irmão do `umQuadroDe`, para as cenas que vivem indexadas dentro de
     `window.__cenaPassos` em vez de num nome próprio no window.

     O estado único NÃO é vazio: ele crava a cena no fim. Quem chegar na seção
     com a variável em outro valor — vindo de trás, ou depois de redimensionar —
     veria a prancha meio acesa por um quadro. */
  function umQuadroCena(id){
    return function(){
      var api = window.__cenaPassos && window.__cenaPassos[id];
      if (!api || !api.total) return [];
      return [ function(){ api.escreve(api.total); } ];
    };
  }
  function cenaLimpa(id){
    return function(){
      var api = window.__cenaPassos && window.__cenaPassos[id];
      if (api) api.escreve(0);
    };
  }

  /* SEM CHAMADOR desde 25/08/2026, e fica por um detalhe que o `estadosDe`
     genérico não tem: o bento começa em 1, não em 0 — não existe estado de
     "nada aceso". Se as paradas por card voltarem, é esta função e não a
     genérica. */
  function bentoEstados(){
    var api = window.__bento;
    if (!api || !api.total) return [];
    var passos = [];
    for (var k = 1; k <= api.total; k++){
      passos.push((function(k){ return function(){ api.escreve(k); }; })(k));
    }
    return passos;                       /* [1..N] → N paradas */
  }

  function nomesLimpa(){
    if (window.__nomesDePeso) window.__nomesDePeso.fecha();
  }


  /* ==========================================================================
     PRESENÇA GLOBAL — paradas por POSIÇÃO, não por estado.

     Esta seção é a única em que o scroll continua sendo a única fonte de
     verdade: `js/mapa-mundo.js` deriva a etapa da posição de rolagem, quadro a
     quadro, e escrever a etapa por fora criaria a segunda mecânica que aquele
     arquivo evitou de propósito. Então em vez de aplicar um estado, a parada
     LEVA A ROLAGEM até onde a etapa acontece — que é exatamente o que o clique
     na âncora do mapa já faz.

     A sequência do roteiro: enquadra a seção, revela 1939, revela 1959, e aí as
     três etapas do mapa (Origem, Alcance, Brasil).

     Se algum dos dois handles não existir, devolve null e o motor volta ao
     enquadramento automático — a seção continua navegável, só sem os passos.
     ========================================================================== */
  function paradasPresenca(node, foff){
    var marcos = window.__marcosWtc, mapa = window.__mapaMundo;
    if (!marcos || !mapa) return null;

    var ys = [];

    /* 1939 e 1959 — as posições vêm de js/secao-passos.js, que é quem define
       onde os gatilhos disparam. Duplicar a conta aqui daria duas verdades. */
    for (var i = 0; i < marcos.total; i++){
      var y = marcos.pos(i);
      if (y != null) ys.push(y);
    }

    /* o mapa encostando no topo: é aqui que a seção trava, ainda sem card
       nenhum aceso — o "e aí eu dou um scroll e aparece o mapa" do roteiro */
    var yMapa = marcos.posDoMapa();
    if (yMapa != null) ys.push(yMapa);

    /* Origem, Alcance, Brasil */
    for (var k = 0; k < mapa.total; k++) ys.push(mapa.scrollDaEtapa(k));

    ys = ys.map(function(y){ return clamp(0, maxY(), y); })
           .sort(function(a,b){ return a - b; });

    /* junta paradas coladas: uma parada a menos de 120px da anterior é uma
       parada em que quase nada muda, e o apresentador clica no vazio */
    var limpo = [];
    ys.forEach(function(y){
      if (!limpo.length || y - limpo[limpo.length-1] > 120) limpo.push(y);
    });
    return limpo;
  }

  /* ---- ícones (SVG inline) ---- */
  var ICON_PRESENT =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect class="pm-frame" x="2.5" y="4.5" width="19" height="13" rx="2.2" fill="none" stroke-width="1.6"/>' +
      '<path class="pm-play" d="M10 8.6v6l5-3z"/>' +
      '<line class="pm-frame" x1="8" y1="20.5" x2="16" y2="20.5" stroke-width="1.6"/>' +
    '</svg>';
  var ICON_EXIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
  var ICON_UP   = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 15 12 9 18 15"/></svg>';
  var ICON_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  /* O PLAY SAIU E A TELA CHEIA ENTROU  (25/08/2026, pedido do dono).

     O botão era o avanço automático — a apresentação passando sozinha a cada
     1,6s. Quem apresenta ao vivo nunca liga isso: o ritmo é o da fala, e um
     deck que anda sozinho no meio de uma frase é o pior defeito possível numa
     reunião. O lugar dele na barra vale mais para a tela cheia, que é o que se
     usa TODA vez.

     Dois ícones, um só botão: as quatro setas para fora entram, as quatro para
     dentro saem. Qual aparece sai do estado real do documento (`is-cheia`,
     escrita pelo `fullscreenchange`) e não do que o clique pediu — pedido de
     tela cheia pode ser recusado, e F11/Esc mudam o estado sem passar por
     aqui. */
  var ICON_TELA = '<span class="pm-telaentra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></span>' +
                  '<span class="pm-telasai"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg></span>';

  /* ---- helpers ---- */
  function el(tag, cls, html){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function sm(){ return (SS && SS.get) ? SS.get() : null; }

  /* ==========================================================================
     AS FORMAS ENTRAM 2s DEPOIS DA LÂMINA  (25/08/2026, pedido do dono)

     No modo site elas entram junto com o texto, porque quem chega na seção é a
     pessoa rolando: o texto sobe, as formas sobem atrás, e a lâmina se monta
     numa coreografia só.

     APRESENTANDO É OUTRO TEMPO. A lâmina chega e alguém começa a FALAR. Se a
     decoração sobe no mesmo instante do título, ela disputa o primeiro segundo
     — que é justamente quando a sala está lendo o título. Dois segundos depois
     a leitura já aconteceu, e a forma entra num quadro que a pessoa já
     compreendeu: vira acabamento, que é o que ela é.

     O RELÓGIO É ÚNICO E É CANCELADO A CADA SALTO. Quem passa três lâminas
     rápido não pode acumular três disparos que chegam todos juntos na quarta —
     seria a decoração de outra lâmina subindo nesta. É a mesma disciplina do
     `stopAuto`: um temporizador vivo por vez.
     ========================================================================== */
  var ATRASO_FORMAS = 2000;
  var relogioFormas = 0;

  function paraFormas(){
    if (relogioFormas){ clearTimeout(relogioFormas); relogioFormas = 0; }
  }
  function agendaFormas(lamina){
    paraFormas();
    if (!lamina || !window.formasCena || !window.formasCena.entra) return;
    relogioFormas = setTimeout(function(){
      relogioFormas = 0;
      /* a lâmina pode ter mudado entre o agendamento e agora se alguém saiu do
         modo: `active` é a única condição que importa aqui. */
      if (!active) return;
      try { window.formasCena.entra(lamina); } catch(e){}
    }, ATRASO_FORMAS);
  }

  /* DUAS vias de scroll, e a diferença entre elas É o bug que esta seção conserta.

     smoother.scrollTop(y) NÃO é suave. No fonte do plugin, o setter é:
         Ha(e){ B.y=-e; f ? N=-e : Ga(-e); k(e/A); }
     e Ga() escreve o `matrix3d` do #smooth-content NA HORA. Ou seja: ele crava a
     posição no mesmo quadro e o lerp do ScrollSmoother (o `smooth:1.15`) é pulado
     inteiro. Chamando isso a cada quadro de um tween — que era o que este arquivo
     fazia — o smoother não participa de nada: o movimento vira o tween puro do
     GSAP e a apresentação perde justamente o embalo que o resto do site tem.
     Pior: escrever scrollTop() quadro a quadro DESSINCRONIZA o smoother (ele
     passa a ignorar scrolls posteriores), armadilha já registrada no projeto de
     referência — "basta este tween escrevendo scrollTop p/ congelar".

     A via certa para animar é o scroll NATIVO: é a mesma que a roda do mouse usa
     e a que o smoother foi feito para seguir. Empurrando o nativo, ele acompanha
     com o easing DELE por cima — que é o que dá o assentamento macio.

     A própria API do plugin confirma. O `scrollTo(y, smooth)` dele é:
         scrollTo(e,t,r){ ... t ? k(n) : Ha(n) }
     ou seja, smooth=true escreve o scroll NATIVO (k) e smooth=false chama o
     mesmo Ha() hard-set. Empurrar o nativo É o caminho suave oficial; a
     diferença aqui é só que um tween do GSAP controla o ritmo por cima dele,
     em vez do lerp de velocidade fixa do plugin.

     curY()  — posição RENDERIZADA (o que está na tela agora). É a que casa com
               getBoundingClientRect(), então é ela que a geometria usa.
     nativeY() — posição do scroll nativo = o ALVO que o smoother persegue.
     setY()  — salto instantâneo (teleporte). Aqui o hard set é o comportamento
               desejado, e é seguro porque é um disparo só, não por quadro.
     pushY() — passo de animação: mexe só no nativo e deixa o smoother interpolar. */
  function curY(){ var s = sm(); return s ? s.scrollTop() : (window.pageYOffset || document.documentElement.scrollTop || 0); }
  function nativeY(){ return window.pageYOffset || document.documentElement.scrollTop || 0; }
  function setY(y){ var s = sm(); if (s) s.scrollTop(y); else window.scrollTo(0, y); if (ST) ST.update(); }
  function pushY(y){ window.scrollTo(0, y); }
  function maxY(){ if (ST && ST.maxScroll) return ST.maxScroll(window); return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function clamp(a, b, v){ return v < a ? a : (v > b ? b : v); }

  /* ==========================================================================
     UI
     ========================================================================== */

  var toggle = el('button', 'pmode-toggle', ICON_PRESENT);
  toggle.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', 'Ativar modo apresentação');
  toggle.title = 'Modo apresentação (P)';

  /* Padrão de header: só logo + este botão. Não há nav-cta para agrupar
     com — o toggle vai direto em .nav-actions (ou na navbar, se faltar). */
  var navActions = document.querySelector('.site-nav .nav-actions') || document.querySelector('.site-nav');
  if (navActions) navActions.appendChild(toggle);

  var rail = el('nav', 'pmode-rail');
  rail.setAttribute('aria-label', 'Navegação da apresentação');

  var btnExit = el('button', 'pmode-ctrl pmode-exit', ICON_EXIT);
  btnExit.type = 'button'; btnExit.setAttribute('aria-label', 'Sair do modo apresentação'); btnExit.title = 'Sair (Esc)';

  var btnUp = el('button', 'pmode-ctrl pmode-up', ICON_UP);
  btnUp.type = 'button'; btnUp.setAttribute('aria-label', 'Seção anterior');

  var btnDown = el('button', 'pmode-ctrl pmode-down', ICON_DOWN);
  btnDown.type = 'button'; btnDown.setAttribute('aria-label', 'Próxima seção');

  var btnTela = el('button', 'pmode-ctrl pmode-tela', ICON_TELA);
  btnTela.type = 'button'; btnTela.setAttribute('aria-pressed', 'false');
  btnTela.setAttribute('aria-label', 'Tela cheia'); btnTela.title = 'Tela cheia (F)';

  var dotsList = el('ol', 'pmode-dots'); dotsList.setAttribute('role', 'list');
  var dots = SECTIONS.map(function(s, i){
    var li = el('li');
    var d = el('button', 'pmode-dot', '<span class="sr-only">' + s.label + '</span>');
    d.type = 'button';
    d.setAttribute('data-section', String(i));
    d.setAttribute('data-label', s.label);
    d.setAttribute('aria-label', 'Ir para ' + s.label);
    d.setAttribute('aria-current', 'false');
    li.appendChild(d); dotsList.appendChild(li);
    return d;
  });

  rail.appendChild(btnExit);
  rail.appendChild(el('span', 'pmode-sep'));
  rail.appendChild(btnUp);
  rail.appendChild(dotsList);
  rail.appendChild(btnDown);
  rail.appendChild(el('span', 'pmode-sep'));
  rail.appendChild(btnTela);
  document.body.appendChild(rail);

  /* telas menores (1025–1500px): rail recolhido que abre ao aproximar o mouse
     da lateral (ou foco). Em telas grandes o CSS mantém o rail completo. */
  var railZone = el('div', 'pmode-railzone');
  document.body.appendChild(railZone);
  var railCloseT = null;
  function railOpen(){ if (railCloseT){ clearTimeout(railCloseT); railCloseT = null; } rail.classList.add('pmode-rail-open'); }
  function railClose(){ if (railCloseT) clearTimeout(railCloseT); railCloseT = setTimeout(function(){ rail.classList.remove('pmode-rail-open'); }, 280); }
  railZone.addEventListener('mouseenter', railOpen);
  rail.addEventListener('mouseenter', railOpen);
  railZone.addEventListener('mouseleave', railClose);
  rail.addEventListener('mouseleave', railClose);
  rail.addEventListener('focusin', railOpen);
  rail.addEventListener('focusout', railClose);

  /* ==========================================================================
     Motor de waypoints — um stop por seção, enquadrando o topo. Quando o
     conteúdo da seção é mais alto que a tela (o "não dá pra ler tudo" que
     motivou isto), buildSectionStops divide em paradas extras — a última
     sempre alinha o FIM da seção com o fim da tela, para nada ficar cortado.
     ========================================================================== */
  var built = false;
  var sections = [];       // paralelo a SECTIONS: { si, el, on, stops:[y..] }
  var activeStops = [];    // lista plana ordenada: { y, si, first }
  var curIdx = -1;
  var activeTween = null;

  /* margem de tolerância: uma seção só ganha 2ª parada se sobrar mais que
     isto além da 1ª tela — evita paradas extras por uma sobra de poucos
     pixels (padding de seção, por exemplo). */
  var OVERFLOW_TOLERANCE = 56;

  function buildSectionStops(node, foff, umQuadroSo){
    var vh = window.innerHeight;
    var rect = node.getBoundingClientRect();
    var base = curY();
    var top = clamp(0, maxY(), base + rect.top - foff);

    /* SEÇÃO COM PASSOS PRÓPRIOS: uma parada só, e ela precisa caber inteira.
       Dividir em telas aqui seria trocar o passo de conteúdo (a obra) por um
       passo de rolagem no meio da sequência — o clique deixaria de significar
       sempre a mesma coisa.

       O portfólio tem 980px numa tela de 900: enquadrado pelo topo, sobram 62px
       do pé dos cards fora da tela, e é ali que fica a data de entrega (é o
       corte que aparece na captura do dono). O excedente sai do PADDING, não do
       conteúdo: sobe-se só o necessário e nunca mais do que o padding de cima
       tem para dar, senão o kicker entra por baixo da navbar — que é o mesmo
       corte, só que do outro lado.

       Medido aqui: sobe 96px, o texto do topo fica a 100px (12 de folga sob a
       navbar de 88) e a base dos cards a 866px. */
    if (umQuadroSo){
      var sobra = rect.height - (vh - foff);
      if (sobra <= OVERFLOW_TOLERANCE) return [top];
      var padTopo = parseFloat(getComputedStyle(node).paddingTop) || 0;
      var RESPIRO = 12;
      var sobe = Math.min(sobra, Math.max(0, padTopo - RESPIRO));
      return [clamp(0, maxY(), top + sobe)];
    }

    var stops = [top];

    var visibleFromTop = vh - foff;          // quanto da seção a 1ª parada já mostra
    var overflow = rect.height - visibleFromTop;
    if (overflow > OVERFLOW_TOLERANCE){
      var bottom = base + rect.bottom;
      var lastY = clamp(0, maxY(), bottom - vh + 24);   // 24px de respiro no fim
      if (lastY > top + 40){
        var screens = Math.max(1, Math.ceil(overflow / (vh - 60)));
        for (var i = 1; i <= screens; i++){
          stops.push(clamp(0, maxY(), top + (lastY - top) * (i / screens)));
        }
      }
    }
    return stops;
  }

  /* ==========================================================================
     O SLIDE INTEIRO NA TELA — encaixe por escala medida

     O padrão do deck é 1920×1080, e slide é slide: ou cabe inteiro, ou a peça
     não foi mostrada. Antes daqui, seção mais alta que a tela ganhava PARADAS
     EXTRAS — a rolagem descia meia tela e continuava. Isso funciona para ler
     uma página; para apresentar, não: um diagrama partido ao meio em duas
     paradas nunca é visto como diagrama.

     A técnica é a mesma que o projeto de referência usa no palco do app: em vez
     de caçar breakpoints de altura (sempre sobra um device quebrado), MEDE o
     que sobra e aplica uma escala proporcional única na cena inteira. Lá isso
     foi feito a mão, numa seção; aqui é automático e vale para TODAS — inclusive
     as que ainda vão receber componente, porque quem decide é a medida, não uma
     lista.

     TRÊS DECISÕES QUE NÃO SÃO ÓBVIAS:

     1. `transform` e não `zoom`. Zoom refaz o layout na escala nova, o que
        parece melhor — e mudaria o significado de todo `svh`, `cqw` e
        `container-type` de dentro dos componentes, que é justamente a
        matemática em que eles foram calibrados. Com transform a cena é
        composta exatamente como em tamanho natural e só então reduzida: nada
        reflui, nada se recalibra.

     2. A compensação é `margin-bottom` NEGATIVA, não `height`. Transform não
        muda o espaço ocupado no fluxo, então sobraria um vão do tamanho do que
        encolheu. Cravar `height` seria o caminho intuitivo e está errado: a
        caixa encolheria de verdade, o conteúdo (que segue em tamanho natural)
        estouraria, e o `overflow:clip` da `.section` cortaria — exatamente o
        que este bloco existe para evitar. A margem negativa puxa o que vem
        depois sem tocar na caixa.

     3. `#presenca-global` fica de fora. Ali a cena é escrubada pela rolagem
        dentro de um pin; escalar a seção mudaria o curso por baixo do motor
        que lê esse curso. Ela já foi construída para caber em 100svh.
     ========================================================================== */
  var RESPIRO_SLIDE = 28;    /* folga abaixo do slide, para não encostar na borda */
  /* PISO DA ESCALA. Abaixo de 0,62 o corpo de texto do site (16px) cai para
     menos de 10px na tela — deixa de ser legível do fundo de uma sala, que é o
     único público deste modo. Encolher além disso não "faz caber": faz sumir.
     Quem não cabe nem assim volta a ser dividido em paradas, que é a saída
     honesta para conteúdo longo. E uma seção pode PEDIR esse caminho, com
     `semEscala:true`, quando encolher custa mais que dividir — é o caso da
     trajetória: ver a nota dela na lista de seções. */
  var ESCALA_MIN    = .62;
  var escaladas = [];

  /* guarda o PAR: o elemento que recebeu a escala e a seção a que ele pertence.
     Desde que `escalaAlvo` existe os dois podem ser diferentes, e a seção
     também carrega o `pmEscala` — é nela que a ferramenta `?onde` pergunta. */
  function limpaEncaixe(){
    escaladas.forEach(function(par){
      par.alvo.style.removeProperty('transform');
      par.alvo.style.removeProperty('transform-origin');
      par.alvo.style.removeProperty('margin-bottom');
      delete par.alvo.dataset.pmEscala;
      delete par.sec.dataset.pmEscala;
    });
    escaladas = [];
  }

  function encaixaSlides(){
    limpaEncaixe();
    var vh = window.innerHeight;

    /* A LINHA DO TEMPO PRECISA SER REDESENHADA ANTES DE SER MEDIDA. A curva e
       os pontos são desenhados a partir das posições dos cards; qualquer coisa
       que mova os cards os deixa pendurados longe dos marcos — sem erro
       nenhum, só errado. Aqui quem move é o `padding-block` reduzido que o
       modo apresentação dá a toda `.section`.

       Este redesenho nasceu para uma compressão bem maior, que comprimia o
       ritmo vertical da trilha (o rabo embaixo da curva e o vão entre marcos)
       para a seção caber num quadro só. Essa compressão SAIU em 23/08/2026,
       junto com a escala: ver `semEscala` na lista de seções. */
    if (window.__trajetoria && window.__trajetoria.redesenha){
      try { window.__trajetoria.redesenha(); } catch(e){}
    }

    SECTIONS.forEach(function(sc){
      if (sc.paradas) return;                 /* cena escrubada: ver decisão 3 */
      if (sc.semEscala) return;               /* a seção pediu para não encolher */
      var el = document.querySelector(sc.sel);
      if (!el) return;

      var foff = (sc.frameOff != null) ? sc.frameOff : 88;
      /* SEÇÃO FULL-BLEED (frameOff:0) NÃO GANHA FOLGA: ela é 100svh, ou seja,
         já é exatamente o slide. Descontar o respiro dela faria uma escala de
         0,974 — encolher a capa em 2,6% para caber numa folga que ela não
         precisa, deixando uma faixa de fundo no rodapé. */
      var espaco = vh - foff - (foff === 0 ? 0 : RESPIRO_SLIDE);
      var h = el.getBoundingClientRect().height;
      if (h <= espaco + 1) return;            /* já cabe: não mexe */

      /* ----------------------------------------------------------------------
         O QUE ENCOLHE: A SEÇÃO OU O MIOLO DELA  (25/08/2026)

         Encolher a seção inteira encolhe o `background` que ela carrega. Para
         21 das 22 lâminas isso é invisível — o fundo delas é o da página, ou é
         uma foto que já não chega às bordas. Para a matriz não: ela é a única
         com fundo chapado próprio, e o laranja passou a parar a ~111px de cada
         borda, com o papel da página aparecendo em volta.

         A saída anterior foi pintar o chão da página com o tom da lâmina. Ela
         resolvia a lâmina parada e criava outro defeito no MOVIMENTO: o chão é
         um só, e durante a varredura ele tem de ser de duas cores ao mesmo
         tempo — a de quem sai e a de quem entra. Fosse qual fosse a escolha,
         metade do percurso ficava com a moldura errada. Foi o relato: "quando
         eu desço ele fica cinza uma parte".

         `escalaAlvo` tira o problema em vez de compensá-lo: encolhe só o MIOLO
         e deixa a seção — e o fundo dela — do tamanho do quadro. Sem margem,
         não há o que pintar.

         A CONTA MUDA JUNTO. Escalando a seção, `espaco / h` basta. Escalando o
         miolo, o que não escala (o padding da seção) continua ocupando altura:
         é preciso descontá-lo antes de dividir, senão a escala fica otimista e
         a lâmina continua sem caber. `extra` é essa diferença, e vale 0 quando
         o alvo é a própria seção — a fórmula antiga é este caso particular. */
      var alvo = sc.escalaAlvo ? (el.querySelector(sc.escalaAlvo) || el) : el;
      var hAlvo = alvo.getBoundingClientRect().height;
      var extra = h - hAlvo;                  /* padding e afins: não escalam */
      var s = (espaco - extra) / hAlvo;
      if (s < ESCALA_MIN) return;             /* não cabe legível: volta a dividir */
      alvo.style.transformOrigin = 'top center';
      alvo.style.transform = 'scale(' + s.toFixed(4) + ')';
      alvo.style.marginBottom = '-' + Math.round(hAlvo * (1 - s)) + 'px';
      alvo.dataset.pmEscala = s.toFixed(3);
      el.dataset.pmEscala = s.toFixed(3);     /* o `?onde` pergunta à seção */
      escaladas.push({ alvo:alvo, sec:el });
    });
  }

  function rebuildIndex(){
    built = true;
    sections = [];
    activeStops = [];

    /* ANTES de medir as paradas: o encaixe muda a altura visual das seções, e
       é sobre a altura visual que a geometria das paradas é calculada. */
    if (active) encaixaSlides();

    SECTIONS.forEach(function(sc, si){
      var node = document.querySelector(sc.sel);
      /* `on` NÃO É "existe": é "está renderizada". As seções do modo Boost
         continuam na árvore com `display:none` na versão genérica, e uma
         delas como parada daria `getBoundingClientRect()` todo zero — ou
         seja, um stop no Y do scroll atual, um clique que não sai do lugar. */
      var vis = !!node && !!(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
      var entry = { si:si, el:node, on: vis, stops:[] };
      if (entry.on){
        var foff = (sc.frameOff != null) ? sc.frameOff : 88;
        /* `paradas` tem precedência: a seção sabe onde ficam os pontos dela
           melhor do que qualquer divisão automática por telas. */
        var proprias = sc.paradas ? sc.paradas(node, foff) : null;
        entry.stops = (proprias && proprias.length)
          ? proprias
          : buildSectionStops(node, foff, !!sc.estados);
      }
      sections[si] = entry;
    });

    var ordem = 0;
    sections.forEach(function(entry){
      if (!entry.on) return;
      var sc = SECTIONS[entry.si];
      var est = sc.estados ? (sc.estados() || []) : [];

      entry.stops.forEach(function(y, k){
        activeStops.push({ y:y, si:entry.si, first:(k === 0), ord:ordem++,
                           aplica:(k === 0 ? est[0] : null) });
      });
      /* os demais estados dividem o Y da primeira parada: são passos de
         CONTEÚDO, não de rolagem. sweepTo vê distância < 2px e resolve na
         hora, então o clique acontece sem nenhum movimento na tela. */
      for (var j = 1; j < est.length; j++){
        activeStops.push({ y:entry.stops[0], si:entry.si, first:false, ord:ordem++,
                           aplica:est[j] });
      }
    });
    /* desempate por `ord` e não só por Y: os estados de uma mesma seção têm o
       Y IDÊNTICO, e uma ordenação que não desempata deixa a ordem deles por
       conta da implementação do sort. */
    activeStops.sort(function(a, b){ return (a.y - b.y) || (a.ord - b.ord); });

    renderDotsState();
  }

  function nearestIdx(){
    if (!activeStops.length) return -1;
    var y = curY(), best = 0, bd = Infinity;
    activeStops.forEach(function(s, i){ var dd = Math.abs(s.y - y); if (dd < bd){ bd = dd; best = i; } });
    return best;
  }

  /* tween nativo (rAF) — usado quando o GSAP não está disponível */
  function sweepNative(fromY, targetY, dur){
    return new Promise(function(res){
      var start = null, cancelled = false;
      var ease = function(t){ return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; }; // ~power3.inOut
      activeTween = { kill:function(){ cancelled = true; activeTween = null; } };
      function step(ts){
        if (cancelled) return;
        if (start == null) start = ts;
        var t = Math.min(1, (ts - start) / (dur * 1000));
        pushY(fromY + (targetY - fromY) * ease(t));
        if (t < 1) requestAnimationFrame(step);
        else { activeTween = null; res(); }
      }
      requestAnimationFrame(step);
    });
  }

  /* Piso alto de duração + ease forte, os mesmos números da referência: trechos
     curtos ficam gentis em vez de bruscos, e trechos longos não passam de ~1.7s.
     O piso de 0.85 é o que mais muda a sensação — antes era 0.5, e todo salto
     curto (a maioria) chegava em metade do tempo, o que lia como corte seco. */
  function sweepTo(targetY){
    targetY = clamp(0, maxY(), targetY);
    if (REDUCE){ setY(targetY); return Promise.resolve(); }
    /* origem = scroll NATIVO (o alvo que o smoother persegue), não o renderizado:
       é o nativo que este tween empurra, então é dele que ele parte. */
    var fromY = nativeY();
    var dist = Math.abs(targetY - fromY);
    if (dist < 2){ setY(targetY); return Promise.resolve(); }
    var dur = clamp(0.85, 1.7, dist / 2000);
    if (!GSAP) return sweepNative(fromY, targetY, dur);
    var pr = { v: fromY };
    return new Promise(function(res){
      activeTween = GSAP.to(pr, {
        v: targetY, duration: dur, ease: 'power3.inOut', overwrite: true,
        /* pushY, não setY: mexe só no scroll nativo e deixa o ScrollSmoother
           interpolar por cima com o smooth:1.15 dele. Ver o bloco dos helpers. */
        onUpdate: function(){ pushY(pr.v); },
        onComplete: function(){ activeTween = null; res(); },
        onInterrupt: function(){ activeTween = null; res(); }
      });
    });
  }

  /* reposition=true  → salta para perto do alvo e anima só a chegada (uso do DOT)
     reposition=false → varredura contínua da posição atual até o alvo (SETAS/roda)
     force=true       → o passo INTERROMPE a varredura em curso e assume; sem isso
                        o clique era descartado em silêncio enquanto a anterior
                        terminava, e o usuário precisava clicar duas vezes. */
  function goToIndex(idx, reposition, force){
    if (activeTween){
      if (!force) return Promise.resolve();
      activeTween.kill(); activeTween = null;
    }
    if (!built) rebuildIndex();
    if (!activeStops.length) return Promise.resolve();
    idx = clamp(0, activeStops.length - 1, idx);
    var stop = activeStops[idx];

    /* TROCOU DE SEÇÃO: a que fica para trás volta ao estado de repouso, e volta
       AGORA — antes da varredura. Fechar depois deixaria a foto grande do
       portfólio atravessando a tela durante o segundo inteiro do movimento. */
    var antes = (curIdx >= 0) ? activeStops[curIdx] : null;
    if (antes && antes.si !== stop.si){
      var sa = SECTIONS[antes.si];
      if (sa && sa.limpa) { try { sa.limpa(); } catch(e){} }
    }

    curIdx = idx;
    pintaPiso(stop.si);
    renderDotsState();

    /* o estado entra DEPOIS da chegada: vindo de outra seção, abrir a foto no
       começo da varredura mostraria o overlay antes do lugar dele. Entre dois
       estados da mesma seção não há varredura (mesmo Y), então "depois" é no
       mesmo quadro. */
    /* A ENTRADA DO TEXTO TOCA NA CHEGADA, E SÓ AO TROCAR DE SEÇÃO.

       Em apresentação o gatilho NÃO pode ser observador — é o mesmo motivo que
       apagou os textos em 25/08/2026: o salto de lâmina é `scrollTo` mais
       tween, e seção atravessada no caminho pode nunca intersectar. Aqui quem
       avisa é o motor, que sabe qual lâmina acabou de chegar.

       `mudouSecao` é o que impede a repetição: as paradas INTERNAS de uma
       seção travada (os sete pontos da anatomia, os quatro do epicentro) não
       são lâminas novas. Sem essa guarda, o título voltaria a se montar a cada
       clique do passador, no meio da fala de quem apresenta. */
    var mudouSecao = !antes || antes.si !== stop.si;

    var done = function(){
      if (stop.aplica) { try { stop.aplica(); } catch(e){} }
      if (mudouSecao){
        var lamina = document.querySelector(SECTIONS[stop.si].sel);
        if (window.__textoMotion){
          try { window.__textoMotion.tocaDentro(lamina); } catch(e){}
        }
        /* as formas entram 2s DEPOIS — ver `agendaFormas` acima */
        agendaFormas(lamina);
      }
      renderDotsState();
    };

    /* Pelo dot o salto pode ser de dezenas de milhares de px — varrer isso vira
       um borrão de páginas passando. Então teleporta para pouco antes do alvo e
       anima só a última meia tela: a chegada continua sendo uma chegada, e o
       tempo é o mesmo indo para a seção vizinha ou para a última. */
    var APPROACH = Math.round(window.innerHeight * 0.55);
    if (reposition && Math.abs(nativeY() - stop.y) > APPROACH){
      var from = clamp(0, maxY(), stop.y - (stop.y > nativeY() ? APPROACH : -APPROACH));
      setY(from);
      return new Promise(function(resolve){
        requestAnimationFrame(function(){ sweepTo(stop.y).then(done).then(resolve); });
      });
    }
    return sweepTo(stop.y).then(done);
  }

  function firstStopIndexOf(si){
    for (var i = 0; i < activeStops.length; i++) if (activeStops[i].si === si) return i;
    return -1;
  }
  function goToSection(si){ var i = firstStopIndexOf(si); return (i >= 0) ? goToIndex(i, true, true) : Promise.resolve(); }

  /* ==========================================================================
     O CHÃO DA APRESENTAÇÃO É PINTADO PELO DESTINO, NÃO PELO OBSERVADOR

     O `.bg-fixed` assume o tom da lâmina para que a sobra do encaixe — a seção
     encolhida por `transform:scale` — não apareça como moldura clara em volta.
     Ver o bloco correspondente em css/presentation-mode.css.

     A PRIMEIRA VERSÃO USAVA `data-tom-cromo`, e estava errada. Esse atributo é
     escrito por js/tom-cromo.js, que observa uma faixa de 1px LOGO ABAIXO DA
     NAVBAR: ele só sabe o tom quando a lâmina nova já chegou. Vindo de uma
     seção grafite para a anatomia, que é papel, o chão continuava cinza durante
     a varredura inteira e só então clareava — foi exatamente o relato: "quando
     está entrando na seção ele fica meio cinza e volta ao normal em branco".

     Aqui o modo apresentação SABE para onde está indo antes de sair do lugar.
     `data-tom-piso` é escrito no começo do movimento, com o tom da seção de
     destino, e a transição de 0,45s termina antes da varredura (0,85 a 1,7s).
     O chão chega branco na lâmina branca.

     ATRIBUTO PRÓPRIO, e não o `data-tom-cromo`: os dois respondem perguntas
     diferentes. O cromo é sobre o que está DEBAIXO DA BARRA agora — e continua
     certo assim, inclusive durante a varredura, porque é a barra que precisa
     ler sobre o que passa por baixo dela. Escrever no mesmo atributo faria as
     duas fontes brigarem a cada quadro do movimento.

     `closest('[data-tom]')` porque nem todo alvo é a seção: a Villa Gávea e o
     hub declaram o tom num componente dentro dela. Sem subir a árvore, os dois
     cairiam em `papel` por ausência de atributo no elemento apontado.
     ========================================================================== */
  function pintaPiso(si){
    /* dentro de try porque ele é chamado DE DENTRO do `goToIndex`: qualquer
       exceção aqui — um seletor que deixou de casar, por exemplo — mataria a
       navegação inteira, e o sintoma seria "clico no ponto e não vai". Pintar
       o chão nunca pode ser mais importante que chegar na lâmina. */
    try { pintaPisoI(si); } catch(e){}
  }
  function pintaPisoI(si){
    var sc = SECTIONS[si];
    var alvo = sc && document.querySelector(sc.sel);
    var comTom = alvo && (alvo.matches('[data-tom]') ? alvo : alvo.closest('[data-tom]'));
    var tom = (comTom && comTom.getAttribute('data-tom')) || 'papel';
    if (root.getAttribute('data-tom-piso') !== tom) root.setAttribute('data-tom-piso', tom);
  }

  var liveRegion = null, lastAnnounced = -1;
  function renderDotsState(){
    var activeSi = (curIdx >= 0 && activeStops[curIdx]) ? activeStops[curIdx].si : -1;
    dots.forEach(function(d, i){
      var on = !!(sections[i] && sections[i].on);
      d.disabled = !on;
      d.classList.toggle('is-disabled', !on);
      /* SEÇÃO QUE NÃO EXISTE NESTA VERSÃO NÃO GANHA PONTO.
         `is-disabled` (opacidade .26) foi feito para a seção que existe e não
         está alcançável agora. As do modo Boost são outra coisa: na versão
         genérica elas simplesmente não fazem parte do deck, e um ponto apagado
         no trilho anuncia um slide que ninguém vai ver. */
      if (d.parentNode && d.parentNode.tagName === 'LI') d.parentNode.hidden = !on;
      d.classList.toggle('is-active', i === activeSi);
      d.setAttribute('aria-current', i === activeSi ? 'true' : 'false');
      if (on && activeSi >= 0 && i < activeSi) d.classList.add('is-visited');
    });
    if (liveRegion && activeSi >= 0 && activeSi !== lastAnnounced){
      lastAnnounced = activeSi; liveRegion.textContent = SECTIONS[activeSi].label;
    }
  }

  var rebuildT = null;
  function rebuildDebounced(){
    if (rebuildT) clearTimeout(rebuildT);
    rebuildT = setTimeout(function(){ if (built) rebuildIndex(); }, 180);
  }
  window.addEventListener('resize', rebuildDebounced);
  window.addEventListener('load', function(){ if (built) rebuildIndex(); });

  /* ==========================================================================
     Ativação / saída + auto-play + captura de input
     ========================================================================== */
  var active = false;
  var autoOn = false, autoTimer = null;
  var AUTO_DWELL = 1600;

  liveRegion = el('div', 'sr-only'); liveRegion.setAttribute('aria-live', 'polite');
  document.body.appendChild(liveRegion);

  /* O AVANÇO AUTOMÁTICO CONTINUA AQUI, SEM PORTA. Nenhum controle o liga desde
     que o play saiu da barra, e `startAuto` ficou sem chamador — mas as duas
     funções seguem sendo chamadas por `goNext`, `manualIndex` e `exit`, que
     pedem para PARAR o que talvez esteja rodando. Apagá-las obrigaria a mexer
     em seis pontos para tirar um `stopAuto()` que não custa nada, e fecharia a
     porta de devolver o recurso um dia. O que saiu foi o acoplamento com o
     botão, que agora é outro. */
  function stopAuto(){
    if (autoTimer){ clearTimeout(autoTimer); autoTimer = null; }
    autoOn = false;
  }
  function autoStep(){
    autoTimer = null;
    if (!autoOn) return;
    if (curIdx >= activeStops.length - 1){ stopAuto(); return; }
    goToIndex(curIdx + 1, false).then(function(){
      if (!autoOn) return;
      autoTimer = setTimeout(autoStep, AUTO_DWELL);
    });
  }
  function startAuto(){
    if (autoOn || activeTween) return;
    if (curIdx >= activeStops.length - 1) return;
    autoOn = true;
    autoStep();
  }

  /* dot / Home / End: saltos potencialmente enormes → reposiciona (teleporte + chegada) */
  function manualIndex(idx){ stopAuto(); goToIndex(idx, true, true); }

  /* ==========================================================================
     A BARRA SOME ENQUANTO SE APRESENTA  (25/08/2026, pedido do dono:
     "enquanto esteja apresentando essa barra fica em oculto, pois atrapalha
     um pouco a visualização dos textos")

     Ela é alta — vinte e dois pontos e mais quatro controles — e mora na
     margem esquerda, que é justamente onde a coluna de texto de metade das
     lâminas começa.

     SÓ O PONTEIRO A TRAZ DE VOLTA, E ISSO É A DECISÃO. Teclado NÃO conta: o
     passador de slide manda seta para a direita a cada fala, e se tecla
     revelasse a barra ela ficaria acesa a apresentação inteira — que é
     exatamente o problema que se quer resolver. Quem quer o controle move o
     mouse; quem está apresentando aperta o passador e a barra fica quieta.

     `pointermove` e não `mousemove`: caneta e trackpad de mesa digitalizadora
     também são ponteiro, e o `mousemove` sintético que alguns navegadores
     emitem depois de um toque não chega em todos.
     ========================================================================== */
  var QUIETO_MS = 2600;
  var quietoT = null;

  function acorda(){
    root.classList.remove('pmode-quieto');
    if (quietoT) clearTimeout(quietoT);
    if (!active) return;
    quietoT = setTimeout(function(){
      if (active) root.classList.add('pmode-quieto');
    }, QUIETO_MS);
  }
  function paraDeDormir(){
    if (quietoT) clearTimeout(quietoT);
    quietoT = null;
    root.classList.remove('pmode-quieto');
  }

  /* ==========================================================================
     O BOTÃO DA TELA CHEIA

     O motor é js/tela-cheia.js — o mesmo que os filmes usam. Aqui fica só o
     controle, e ele tem uma regra: O ÍCONE SAI DO ESTADO DO DOCUMENTO, NÃO DO
     CLIQUE. F11 e Esc entram e saem sem passar por este arquivo, e um botão que
     acredita no próprio clique passa a mentir na primeira vez que isso
     acontece. `fullscreenchange` é a única fonte.

     SAIR DA TELA CHEIA NÃO SAI DA APRESENTAÇÃO. Em tela cheia o Esc é
     capturado pelo navegador e nem chega à página: o primeiro Esc devolve a
     janela, o segundo sai do modo. Acoplar os dois faria o primeiro Esc
     derrubar a apresentação — que é exatamente o "saí sem querer" que a memória
     de parada logo abaixo existe para consertar.
     ========================================================================== */
  function alternaTela(){
    if (!window.__telaCheia) return;
    if (window.__telaCheia.alvo()) window.__telaCheia.solta();
    else window.__telaCheia.pede(document.documentElement);
  }
  function sincronizaTela(){
    var on = !!(window.__telaCheia && window.__telaCheia.alvo());
    btnTela.classList.toggle('is-cheia', on);
    btnTela.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnTela.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia');
    btnTela.title = (on ? 'Sair da tela cheia' : 'Tela cheia') + ' (F)';
  }
  /* ENTRAR E SAIR DA TELA CHEIA MUDA A ALTURA DA JANELA — de 963 para 1080 numa
     tela de 1080, ou seja, 117px que o layout inteiro precisa reabsorver. As
     seções são `min-height:100svh` e crescem sozinhas, mas o que NÃO cresce
     sozinho é o que foi medido em JS: as posições das paradas, o `--sp-livre`
     de cada cena travada e a escala do encaixe.

     O navegador dispara `resize` na troca, e o `rebuildDebounced` já escuta —
     mas com 180ms de espera, e depois de um quadro em que a apresentação está
     enquadrando pelo tamanho velho. Refazer aqui, na hora, tira esse quadro. */
  function refazDepoisDaTela(){
    sincronizaTela();
    if (!active) return;
    if (window.ScrollTrigger){ try { ScrollTrigger.refresh(); } catch(e){} }
    rebuildIndex();
    if (curIdx >= 0 && curIdx < activeStops.length) goToIndex(curIdx, true, true);
  }
  document.addEventListener('fullscreenchange', refazDepoisDaTela);
  document.addEventListener('webkitfullscreenchange', refazDepoisDaTela);
  sincronizaTela();

  /* ==========================================================================
     ONDE EU PAREI

     "Eu saía sem querer do modo apresentação; quando eu clicar no botãozinho,
     ele precisa voltar onde parei de apresentar."

     A ROLAGEM SOZINHA NÃO GUARDA ISSO. Ela guarda a SEÇÃO — e é por isso que
     `nearestIdx()` parecia bastar: ele acha a parada mais próxima pelo `y`. Mas
     as paradas INTERNAS de uma seção travada compartilham o MESMO `y`: as sete
     do portfólio, as quatro da Villa Gávea, as três de cada assinatura. Sair no
     ponto 5 e voltar devolvia o ponto 1 da mesma seção — rolagem no lugar
     certo, cena rebobinada.

     Guardar o ÍNDICE DA PARADA resolve porque é ele, e não o `y`, que carrega o
     passo interno. O `clamp` contra `activeStops.length` é a rede: entre a
     saída e a volta a janela pode ter mudado de tamanho, e uma seção que antes
     pedia duas paradas pode passar a caber em uma.

     Vive em memória e não em `sessionStorage` de propósito. O pedido é sobre
     sair e voltar na mesma sessão; sobreviver a um F5 faria a página recarregada
     saltar para o meio do deck, que é surpresa e não conveniência.
     ========================================================================== */
  var ultimaParada = -1;

  function enter(){
    if (active) return;
    active = true;
    root.style.scrollBehavior = 'auto';
    root.classList.add('pmode-active');
    toggle.setAttribute('aria-pressed', 'true');
    toggle.setAttribute('aria-label', 'Sair do modo apresentação');
    /* A LINHA DO TEMPO CONGELA ANTES DE QUALQUER MEDIÇÃO.

       Ela é a única cena do deck com scrub de ScrollTrigger vivo, e o modo
       apresentação ROLA — salta de lâmina em lâmina com um tween. Cada salto
       reescrevia a curva para um progresso qualquer: dois pontos pendurados no
       meio do nada e os cards apagados, que foi o que o dono viu ao descer para
       a seção.

       ANTES do `rebuildIndex` de propósito: `congela` acende os cards e tira o
       `transform` deles, o que muda a altura da seção. Medir as paradas com a
       cena ainda apagada daria um enquadramento para um tamanho que deixa de
       existir no quadro seguinte. */
    if (window.__trajetoria && window.__trajetoria.congela){
      try { window.__trajetoria.congela(); } catch(e){}
    }
    /* ----------------------------------------------------------------------
       NADA DE REVELAR POR ROLAGEM EM APRESENTAÇÃO  (25/08/2026)

       `.inview` nasce em `opacity:0; translateY(22px)` e só acende quando um
       IntersectionObserver o vê (js/site.js). No modo site isso é a entrada da
       página; em apresentação é uma aposta, e ela falha de formas que só
       aparecem ao vivo:

         · o salto de lâmina é um `scrollTo` seguido de tween. Seções
           atravessadas no meio do caminho podem nunca chegar a intersectar, e
           o observador faz `unobserve` no primeiro cruzamento — quem não
           cruzou continua invisível;
         · com o encaixe, a lâmina é escalada por `transform`, e o retângulo
           que o observador enxerga deixa de ser o que o layout diz;
         · entrar em tela cheia troca a altura da janela no meio de tudo isso.

       O relato foi "os textos nos fundos brancos, alguns não aparecem" — e
       "alguns" é a assinatura de um reveal parcial, não de uma cor errada.

       A regra desta casa já é essa em toda parte: em apresentação a cena chega
       PRONTA. É o que a `assentar` faz na trajetória, o que `--an-passo: 7`
       faz na anatomia e o que `umQuadroDe` faz no passador. Aqui é a mesma
       decisão, aplicada ao primitivo de revelação da página inteira.

       Sem `unobserve` e sem tocar no observador: só a classe. Quem já estava
       aceso continua, e sair do modo não apaga nada — no site a classe também
       é definitiva depois do primeiro cruzamento. */
    var porRevelar = document.querySelectorAll('.inview:not(.is-visible)');
    for (var r = 0; r < porRevelar.length; r++) porRevelar[r].classList.add('is-visible');

    /* AS FORMAS NÃO ACENDEM AQUI (corrigido em 25/08/2026). Estavam em
       `acendeTudo`, que monta as dezenove de uma vez — e em apresentação elas
       apareciam JÁ NO LUGAR. A peça inteira existe para elas entrarem.
       O gatilho certo é a chegada da lâmina, junto com a entrada do texto:
       ver `formasCena.entra` no `done` do `goToIndex`. */

    rebuildIndex();
    if (ultimaParada >= 0 && ultimaParada < activeStops.length){
      curIdx = ultimaParada;
      goToIndex(ultimaParada, true, true);
    } else {
      curIdx = nearestIdx();
    }
    if (curIdx >= 0 && activeStops[curIdx]){
      pintaPiso(activeStops[curIdx].si);
      /* entrar no modo já é uma chegada: a lâmina em que a pessoa estava se
         remonta, e é ela que abre a apresentação. */
      var laminaAbre = document.querySelector(SECTIONS[activeStops[curIdx].si].sel);
      if (window.__textoMotion){
        try { window.__textoMotion.tocaDentro(laminaAbre); } catch(e){}
      }
      agendaFormas(laminaAbre);
    }
    renderDotsState();
    /* TELA CHEIA. Nasce de um clique (o botão ou a tecla), que é o gesto que a
       API exige; se o navegador recusar, o modo apresentação continua
       funcionando numa janela normal — ver js/tela-cheia.js. */
    if (window.__telaCheia) window.__telaCheia.pede(document.documentElement);
    acorda();
    try { btnDown.focus(); } catch(e){}
  }
  function exit(){
    if (!active) return;
    active = false;
    /* guarda ANTES de qualquer limpeza: `limpaEncaixe` e o `limpa` da seção
       mexem no layout, e a partir daí `curIdx` deixa de descrever o que estava
       na tela. */
    if (curIdx >= 0) ultimaParada = curIdx;
    stopAuto();
    if (activeTween){ activeTween.kill(); activeTween = null; }
    /* sair no meio de um passo interno não pode deixar a foto grande aberta
       por cima da página fora do modo apresentação */
    var atual = (curIdx >= 0) ? activeStops[curIdx] : null;
    if (atual){
      var sc = SECTIONS[atual.si];
      if (sc && sc.limpa) { try { sc.limpa(); } catch(e){} }
    }
    limpaEncaixe();
    root.removeAttribute('data-tom-piso');
    root.classList.remove('pmode-active');
    root.style.scrollBehavior = '';
    /* DEPOIS de tirar a classe: o `descongela` refaz a curva, e refazer com o
       padding comprimido do modo apresentação ainda de pé desenharia para um
       layout que some no quadro seguinte. */
    if (window.__trajetoria && window.__trajetoria.descongela){
      try { window.__trajetoria.descongela(); } catch(e){}
    }
    paraDeDormir();
    paraFormas();   /* sair do modo cancela a entrada agendada da lâmina */
    if (window.__telaCheia) window.__telaCheia.solta();
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', 'Ativar modo apresentação');
    try { toggle.focus(); } catch(e){}
  }

  /* o ponteiro acorda a barra; o teclado, de propósito, não — ver a nota em
     `enter`. Passivo porque nenhum dos dois cancela nada. */
  window.addEventListener('pointermove', function(){ if (active) acorda(); }, { passive:true });
  window.addEventListener('pointerdown', function(){ if (active) acorda(); }, { passive:true });

  /* setas/roda: varredura contínua (sem teleporte) e SEMPRE com force. Com a
     varredura agora em 0.85–1.7s, a guarda antiga (`if (activeTween) return`)
     engolia o segundo toque de quem passa slides rápido — o passo assume a
     varredura em curso, que é seguro (overwrite:true + kill no activeTween). */
  function goNext(){ stopAuto(); goToIndex(curIdx < 0 ? 0 : curIdx + 1, false, true); }
  function goPrev(){ stopAuto(); goToIndex(curIdx <= 0 ? 0 : curIdx - 1, false, true); }

  /* ==========================================================================
     A DICA DO PONTO — qual lâmina é esta, antes de clicar

     UM elemento para os vinte e dois pontos, reposicionado no hover. Vinte e
     dois nós absolutos parados no DOM custariam mais do que a dica vale, e
     nenhum deles estaria visível em 99% do tempo.

     `position:fixed` e coordenadas lidas do próprio ponto: o rail é `fixed` e
     mora fora do `#smooth-content`, então qualquer posicionamento relativo a
     ele teria de saber do transform do ScrollSmoother. Ler o retângulo na hora
     é uma medida e não uma dedução.

     O NÚMERO ENTRA JUNTO COM O NOME. Numa apresentação de 22 lâminas, "onde
     estou na sequência" é metade da pergunta — e é a metade que o rótulo
     sozinho não responde.

     ── E O NOME NÃO ERA A OUTRA METADE  (25/08/2026) ────────────────────────

     "Quando movimentar o mouse e ir na bolinha, o preview da seção."

     A pílula respondia "qual é o número e como se chama". Quem apresenta já
     sabe o nome — o que ele precisa antes de saltar é RECONHECER a lâmina, e
     nome de seção não é reconhecível: "Assinaturas", "Legado" e "Epicentro"
     são três rótulos igualmente abstratos até você ver a tela.

     Passa a ser O MESMO CARTÃO DA TRILHA DO SITE, classe e marcação idênticas
     (`.dot-dica`, montado em js/site.js). Não é reaproveitamento por economia:
     é o que faz a apresentação e o site terem UM vocabulário. A dica do modo
     apresentação é a mesma dica, do outro lado da tela.

     A ÚNICA DIFERENÇA É O LADO. Lá a trilha mora na borda direita e o cartão
     abre para a esquerda; aqui o rail mora na esquerda e ele abre para a
     direita. Essa diferença vive em `.pmode-dica`, em
     css/presentation-mode.css, e é só isso que aquela classe faz agora.

     O CARTÃO É ALTO (172px medidos) e o rail tem vinte e dois pontos: preso ao
     meio do ponto, ele sairia da janela nos extremos. O `max/min` o mantém
     dentro, e o ponto continua alinhado com ele em todo o miolo — mesma conta
     de js/site.js, mesmo motivo.

     TRÊS DAS VINTE E DUAS NÃO TÊM MINIATURA (rotas, mobilidade e o filme, que
     não estão na trilha do site). O `onerror` esconde o quadro e o cartão vira
     número e nome — que é exatamente a pílula de antes. A degradação é o
     desenho anterior, não um buraco.
     ========================================================================== */
  var CAMINHO_TRILHA = 'assets/img/trilha/';
  var ALT_DICA = 172;   /* altura medida do cartão, para o clamp vertical */

  var dica = el('div', 'dot-dica pmode-dica');
  dica.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dica);

  function mostraDica(d, i){
    if (!sections[i] || !sections[i].on) return;
    /* o `src` sai do próprio seletor, sem tabela: '#villa-gavea' vira
       'assets/img/trilha/villa-gavea.webp'. Uma lista aqui seria uma segunda
       fonte da verdade, e a primeira vez que uma seção mudasse de id o cartão
       apontaria para o nada em silêncio. */
    var id = String(SECTIONS[i].sel || '').replace('#', '');
    dica.innerHTML =
      '<span class="dot-dica__quadro">' +
        '<img src="' + CAMINHO_TRILHA + id + '.webp" alt="" width="256" height="144" ' +
             'onerror="this.parentNode.hidden=true">' +
      '</span>' +
      '<span class="dot-dica__linha">' +
        '<b>' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</b>' +
        '<span>' + SECTIONS[i].label + '</span>' +
      '</span>';
    var r = d.getBoundingClientRect();
    var meio = r.top + r.height / 2;
    var topo = Math.max(12 + ALT_DICA / 2,
               Math.min(window.innerHeight - 12 - ALT_DICA / 2, meio));
    dica.style.top  = Math.round(topo) + 'px';
    dica.style.left = Math.round(r.right + 14) + 'px';
    dica.classList.add('is-on');
  }
  function escondeDica(){ dica.classList.remove('is-on'); }

  dots.forEach(function(d, i){
    d.addEventListener('click', function(){
      if (!sections[i] || !sections[i].on) return;
      var alvo = firstStopIndexOfSection(i);
      if (alvo < 0) return;          /* seção sem parada: clicar não vai para o slide 0 */
      escondeDica();
      manualIndex(alvo);
    });
    d.addEventListener('mouseenter', function(){ mostraDica(d, i); });
    d.addEventListener('focus',      function(){ mostraDica(d, i); });
    d.addEventListener('mouseleave', escondeDica);
    d.addEventListener('blur',       escondeDica);
  });
  /* sair do rail inteiro fecha: o `mouseleave` do ponto não dispara quando o
     ponteiro salta direto do ponto para fora da janela. */
  rail.addEventListener('mouseleave', escondeDica);
  function firstStopIndexOfSection(si){ return firstStopIndexOf(si); }

  btnUp.addEventListener('click', goPrev);
  btnDown.addEventListener('click', goNext);
  btnTela.addEventListener('click', function(){ alternaTela(); });
  toggle.addEventListener('click', function(){ active ? exit() : enter(); });
  btnExit.addEventListener('click', exit);

  document.addEventListener('keydown', function(e){
    if (!active){
      if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey && !e.altKey){
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA'){ enter(); }
      }
      return;
    }
    var k = e.key;
    /* ESC COM O PALCO DO FILME ABERTO FECHA O PALCO, E SÓ.
       Sem esta guarda os dois ouvintes disparam no mesmo Esc — o do cartão
       fecha o filme e este sai do modo apresentação junto, com o cliente
       olhando. `stopPropagation` do outro lado não resolve: ouvintes
       registrados no MESMO nó e na MESMA fase disparam todos, e a ordem
       depende da ordem das tags <script>. Perguntar pelo estado é
       independente de ordem. */
    if (k === 'Escape' || e.keyCode === 27){
      e.preventDefault();
      if (root.classList.contains('palco-aberto')) return;
      exit();
    }
    else if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Spacebar'){ e.preventDefault(); goNext(); }
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp'){ e.preventDefault(); goPrev(); }
    /* F ALTERNA A TELA CHEIA. É a tecla que todo player usa, e ela precisa
       existir porque o botão dorme junto com a barra: quem quiser tela cheia
       com o ponteiro parado teria de mexer o mouse só para achar o controle.

       Sem `preventDefault` para Ctrl/Cmd+F — a busca do navegador continua
       sendo dela. */
    else if ((k === 'f' || k === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey){
      e.preventDefault(); alternaTela();
    }
    else if (k === 'Home'){ e.preventDefault(); manualIndex(0); }
    else if (k === 'End'){ e.preventDefault(); manualIndex(activeStops.length - 1); }
  }, true);

  var wheelLock = false;
  window.addEventListener('wheel', function(e){
    if (!active) return;
    e.preventDefault();
    if (activeTween || wheelLock || Math.abs(e.deltaY) < 4) return;
    wheelLock = true; setTimeout(function(){ wheelLock = false; }, 340);
    if (e.deltaY > 0) goNext(); else goPrev();
  }, { passive:false, capture:true });

  var touchStartY = null;
  window.addEventListener('touchstart', function(e){ if (active) touchStartY = e.touches[0].clientY; }, { passive:true });
  window.addEventListener('touchend', function(e){
    if (!active || touchStartY === null) return;
    var dy = touchStartY - e.changedTouches[0].clientY;
    if (Math.abs(dy) > 60){ if (dy > 0) goNext(); else goPrev(); }
    touchStartY = null;
  }, { passive:true });

  window.addEventListener('resize', function(){
    if (active && window.matchMedia('(max-width:1024px)').matches) exit();
  });

  /* handle p/ depuração */
  window.__pmode = {
    enter:enter, exit:exit, isActive:function(){ return active; },
    encaixe:function(){ return escaladas.map(function(par){
      return { sec:par.sec.id, escala:+par.sec.dataset.pmEscala }; }); },
    rebuild:rebuildIndex, stops:function(){ return activeStops; }, sections:function(){ return sections; },
    goToSection:goToSection, goToIndex:goToIndex, SECTIONS:SECTIONS
  };
})();
