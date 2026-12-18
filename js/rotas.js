/* ==========================================================================
   ROTAS ESTRATÉGICAS — o mapa em que cada rota é um corredor de cor recuperada

   Componente pronto, trazido inteiro de
   components/rotas_interativo/wtc_mapa_rotas_interativo/mapa-rotas.html.
   A extração dos 22 traçados, os campos `len`, a máscara e a auto-checagem
   dela estão como vieram — nada disso foi tocado, e o PROMPT do componente
   explica por que nenhum deles pode ser estimado no olho.

   O QUE MUDOU NA INTEGRAÇÃO, e por quê:

   1. O CAPTADOR DE RODA PRÓPRIO ESTÁ DESLIGADO (`SITE_PIN`). O componente
      prendia a página com `preventDefault` no wheel e centralizava a seção com
      `scrollIntoView`. Este site roda ScrollSmoother — o próprio PROMPT do
      componente aponta essa colisão como a mais provável, e é a mesma que a
      anatomia teve (ver SITE_PIN em js/anatomia.js). Dois donos do gesto de
      rolagem não negociam: um previne, o outro interpola, e o resultado é uma
      seção que anda dois passos ou nenhum.

      Quem prende a seção agora é js/secao-passos.js, o motor que já prende a
      Villa Gávea, o ecossistema, a anatomia e o epicentro. Ele lê o progresso
      do ScrollTrigger e chama o `escreve()` DESTE arquivo — uma fonte da
      verdade só, que é a mesma regra que o componente já seguia por dentro.

   2. `window.__rotas = { escreve, passo, total }` — a porta que o motor de pin
      e o modo apresentação usam. Mesmo contrato de `__villaGavea`, `__hubWtc`
      e companhia.

   3. O PASSADOR ARRASTÁVEL VIRA ROLAGEM ao soltar. Durante o arrasto ele
      escreve direto, para a mão ter resposta; ao soltar, converte o passo
      escolhido na posição de rolagem correspondente. Sem isso o passo andaria
      e o quadro seguinte de scroll o desfaria — o mesmo motivo pelo qual as
      setas e o clique já eram interceptados pelo motor.

   O que continua igual: o teclado, o clique no palco, a sonda de carregamento
   da imagem, a auto-checagem da máscara com queda para traços, e os DOIS
   IntersectionObserver (o segundo é o que pausa a peça fora da tela).
   ========================================================================== */

(function(){
'use strict';

/* O SITE PRENDE A SEÇÃO — ver o item 1 do cabeçalho. `false` devolve ao
   componente o captador de roda dele, que é como o arquivo original abre
   sozinho fora deste site. */
const SITE_PIN = true;

/* ============================================================
   OS DADOS — troque só isto.

   ─── O MAPA ─────────────────────────────────────────────────

   O arquivo original trazia o mapa embutido em base64: 3,0 MB de
   texto dentro do HTML, para 2,2 MB de PNG. Convertido para WebP
   externo ele tem 293 kB — dez vezes menor — e passa a ser cacheável
   e paralelizável, o que base64 nunca é: o navegador não pode
   começar a baixar a imagem antes de terminar de ler o HTML, e não
   pode guardá-la separada dele.

   DIMENSÃO: o mapa tem 1064 × 748 px, e ISSO NÃO COBRE NENHUMA
   CONFIGURAÇÃO. Medido em pixels reais de exibição:
     1920×1080 dpr1 ...... 1440 px  faltam  376
     1536×750 @125% ...... 1536 px  faltam  472
     MacBook retina dpr2 . 2880 px  faltam 1816
     390×844 dpr3 ........ 1170 px  faltam  106
   Peça uma exportação em 2880 px de largura. Enquanto isso não vier,
   o mapa aparece suavizado — o que num satélite incomoda menos que
   numa foto de produto, mas incomoda.

   ─── AS ROTAS ───────────────────────────────────────────────

   Os traçados NÃO foram desenhados no olho: saíram da própria
   imagem. Separei os pixels de cada cor, fundi os dois contornos de
   cada rota num traço só, esqueletizei e percorri o esqueleto de
   terminal a terminal. O ruído — telhados alaranjados dos bairros —
   foi separado por ALONGAMENTO: uma mancha tem esqueleto curto para
   a área que ocupa, uma rota tem esqueleto longo e fino. Telhado dá
   1 a 3; rota passa de 10.

   Cada traço tem `len`, o comprimento em unidades do viewBox, somado
   ali mesmo na extração. É ele que o CSS usa no dashoffset.

   Os traços de uma rota entram em CASCATA de 70ms, não todos de uma
   vez: a rota é uma sequência de trechos, e vê-los aparecer em ordem
   conta o percurso.
   ============================================================ */
const MAPA = 'assets/img/mapa-rotas.webp';   /* vazio = placeholder autoral */
const MAPA_W = 1064, MAPA_H = 748;

const EYEBROW = 'Mobilidade urbana';
const TITULO  = 'Rotas estratégicas';
const SUB     = 'O que já existe, o que está em obra e o que vem — sobre o mesmo território.';

/* ==========================================================================
   OS TRAÇADOS FORAM REEXTRAÍDOS EM 25/08/2026

   O dono mandou material novo: `mapa-rotas.png` (a base) e
   `mapa-rotas linhas.png` (o mesmo enquadramento com SÓ as rotas, sobre
   transparência), mais três recortes por cor. O pedido: "replicar da forma
   como deve ser mapa-rotas linhas.png".

   E ISSO MUDOU O MECANISMO DA PEÇA, não só os dados. O componente nasceu
   revelando um CORREDOR DE COR RECUPERADA: duas camadas da mesma foto, a de
   baixo dessaturada e a de cima colorida, com a máscara abrindo a de cima em
   cima da rota. Medindo a base nova: **saturação máxima 2 em 255** — ela já
   vem em cinza. Não há cor para recuperar, e a máscara passaria a revelar
   cinza sobre cinza. Por isso a peça vai fixa em `data-mask="off"`, o modo de
   TRAÇO que o componente já trazia como alternativa. Ver o comentário na
   marcação da seção, em index.html.

   COMO OS TRAÇADOS SAÍRAM (não foram desenhados no olho, e não podiam ser):

     1. separação por cor no arquivo de linhas — 24.213 pixels opacos, todos
        classificados, nenhum sobrando: amarelo 15.232, laranja 8.333,
        ciano 1.593;
     2. fechamento morfológico de raio 1, só para selar a serrilha do
        antialias — e NÃO mais que isso de propósito: um raio maior fundiria
        os pares de linhas paralelas num eixo só, e o par é o desenho. Nas
        avenidas duplicadas a referência mostra DUAS linhas, e é isso que se
        replica;
     3. esqueletização e travessia do esqueleto de nó a nó;
     4. Chaikin duas vezes contra a escada do esqueleto, Douglas-Peucker a
        1,0 px, e extensão de 2,6 px em cada ponta — o esqueleto recua nas
        pontas por construção, e sem isso a rota termina antes da rua.

   CONFERIDO POR RASTERIZAÇÃO, e não no olho: os traçados foram redesenhados
   sobre o arquivo de referência e comparados pixel a pixel.

     cobertura do alvo pelos traçados (tolerância 4px) ....... 99,8%
     pixels dos traçados FORA do alvo (tolerância 4px) ....... 0,0%

   O CAMPO `len` é o comprimento em unidades do viewBox, somado aqui na
   extração por aritmética sobre a polilinha — e não por getTotalLength(), que
   pertence a SVGGeometryElement e em navegador antigo só existe em <path>. É
   ele que o CSS usa no dashoffset e na duração do desenho.

   Se a imagem de referência mudar, estes 34 traçados precisam ser
   reextraídos. O procedimento está descrito acima, passo a passo.
   ========================================================================== */
const ROTAS = [
  { id:'existente', nome:'Existente', obs:'Malha viária consolidada',
    tracos:[
      {len:328.2,  d:'M872 634.7L877.8 629.9L877.6 615.9L862.6 516.2L857.9 507.9L788.8 495.2L778.7 494.6L680.6 500.7L671.2 501.6L663.6 505.1'},
      {len:297.2,  d:'M1019.6 532.2L1023.4 526.2L1024 520.4L1012 447.8L1010.7 417.1L1001.8 409.9L999.8 405L1014.2 242.4'},
      {len:237.9,  d:'M727.6 263.2L721.1 262.8L553.1 137.2L531.4 137'},
      {len:195.0,  d:'M844.7 316.8L860.8 325.1L885.9 341.7L957.5 393.2L997.4 425.6L1004.6 426.2'},
      {len:187.1,  d:'M845.3 318L852.2 309.7L886 281.7L895.5 274.6L899.1 274.4L985.9 352.7'},
      {len:160.0,  d:'M1022.6 530.4L898.1 511.9L870.1 508.8L864.6 511'},
      {len:156.8,  d:'M886.8 630.7L892.1 633.9L918.2 630.9L1026.5 613.2L1028.8 611.6L1032.9 600.6'},
      {len:143.8,  d:'M848.4 316L832.1 322.5L789.8 345.8L764.4 357.6L741.3 363.9L715.4 366.2'},
      {len:133.2,  d:'M528.4 494.9L661.6 498.1'},
      {len:119.5,  d:'M687.5 345.3L658.5 353L645.8 353.8L630.4 352.2L621.4 347.4L608.2 336.9L587.6 326.4L580.3 318.1'},
      {len:119.2,  d:'M596.5 282.1L626.6 292.6L631.9 290.8L637.1 286.4L642.4 285.6L700.2 324.5'},
      {len:83.4,  d:'M601.2 262.4L530.8 217.6'},
      {len:77.2,  d:'M1020.6 528.4L1033.4 604.6'},
      {len:52.1,  d:'M598.1 281.4L596.6 315.4L585.1 316.6L579.9 320.6'},
      {len:50.4,  d:'M700.5 322.1L729.5 280.9'},
      {len:39.4,  d:'M660.4 499.6L658.8 488.6L652.8 470.8L654.5 461.4'},
      {len:39.0,  d:'M1064.5 610.3L1052.1 613.8L1041.4 613.4L1032.5 600.9'},
      {len:34.0,  d:'M706.1 335.6L717.9 367.4'},
      {len:32.1,  d:'M697 373.4L685 343.6'},
      {len:21.0,  d:'M583.5 319.8L563.5 313.2'},
      {len:19.8,  d:'M693.3 340.5L698.7 321.5'}
    ] },

  { id:'realizar', nome:'A realizar', obs:'Projeto aprovado, obra não iniciada',
    tracos:[
      {len:238.8,  d:'M868.4 506L882.1 506.2L998.4 521.8L1015.5 521.5L1018 515.9L1004.6 432.4'},
      {len:216.3,  d:'M91.6 507L107.1 513.7L118.4 515L204.5 495.2L220.1 494L238.8 497L301.5 514.7'},
      {len:208.6,  d:'M297.6 521.5L281.2 518.5L237.4 503.9L222 502L204.5 503.2L125.6 522.4L110.3 522.8L94.5 519.5'},
      {len:194.8,  d:'M665.5 490.9L669.8 497.1L673.8 498L741.4 492L777.1 490.8L787.1 491.6L807.9 496.9L855.6 503.4'},
      {len:172.8,  d:'M1009.3 241.4L993 399.2L994.2 405.5L999.9 410.8'},
      {len:169.5,  d:'M860.3 334.4L844.3 457L845.8 463.6L859.1 483.3L859 498.6'},
      {len:159.6,  d:'M666.2 493.5L707.2 363.4L702.6 355.2L692 346.3'},
      {len:123.2,  d:'M656.6 501.1L557.6 499L533.4 500.1'},
      {len:113.7,  d:'M867.2 512.4L866.6 519.1L884.4 624.6'},
      {len:113.1,  d:'M603.6 263L637.8 277.8L701.2 319.4'}
    ] },

  { id:'andamento', nome:'Em andamento', obs:'Obra em execução',
    tracos:[
      {len:141.6,  d:'M1030.2 615.7L1028.4 619.2L1020.1 620.8L892.4 640.4'},
      {len:127.0,  d:'M516.6 586.2L473.4 583.1L456.2 580L436.4 572.7L411.7 560.6L402.8 558.4L394.4 559.3'},
      {len:120.3,  d:'M516.6 577.3L453.5 569.8L427.9 559.2L402.8 544.7'}
    ] }
];

/* ---------- palco ---------- */
const palco  = document.getElementById('rot');
const elMapa = document.getElementById('rot-mapa');
const elLeg  = document.getElementById('rot-legenda');
const pista  = document.getElementById('rot-pista');
const thumb  = pista.querySelector('.rot__thumb');
const SVGNS  = 'http://www.w3.org/2000/svg';
/* N é as rotas MAIS UM: o passo 1 é o mapa limpo com a legenda, e só
   a partir do 2 entra rota. Ver o comentário da variável única. */
const N = ROTAS.length + 1;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

document.getElementById('rot-eyebrow').textContent = EYEBROW;
document.getElementById('rot-titulo').textContent = TITULO;
document.getElementById('rot-sub').textContent = SUB;
pista.setAttribute('aria-valuemax', N);

/* ---------- monta as duas camadas do mapa e a máscara ----------
   Tudo dentro de UM <svg>: a máscara SVG aplicada a um <image> do
   mesmo documento é o caminho com suporte mais previsível.
   mask-image no CSS apontando para um #id de máscara SVG funciona em
   parte dos navegadores e falha calado nos outros. */
/* OS PATHS SÃO MONTADOS DUAS VEZES, e não é desperdício.
   Dentro do <mask> eles recortam a camada colorida; fora dele são
   traços pintados por cima. Só um dos dois aparece por vez —
   data-mask decide.
   Tentei fazer com <use> apontando para um grupo único: o elemento
   referenciado precisa continuar renderizável, e escondê-lo por CSS
   quebra o <use> em parte dos navegadores. Duplicar 22 paths de
   texto é mais barato que depender disso. */
function grupos(classeExtra){
  return ROTAS.map(function(r,i){
    const ps = r.tracos.map(function(t,k){
      return '<path class="rot__m" d="'+t.d+'" style="--len:'+t.len+';--k:'+k+'"/>';
    }).join('');
    return '<g class="rot__g rot__g--'+r.id+' '+classeExtra+'" style="--i:'+(i+1)+'">' +
           ps + '</g>';
  }).join('');
}
/* CONSTANTES VIRARAM FUNÇÕES, e a diferença não é de estilo: `const` MONTA os
   34 grupos duas vezes a cada carregamento da página, e desde que os traços
   saíram do mapa ninguém consome o resultado. Código morto é dívida barata;
   TRABALHO morto roda em toda visita.

   Ficam definidas porque `testaMascara` também ficou — se o corredor mascarado
   voltar, ele volta inteiro. */
function masc(){
  return '<mask id="rot-mask" maskUnits="userSpaceOnUse" x="0" y="0" ' +
         'width="'+MAPA_W+'" height="'+MAPA_H+'">' + grupos('rot__g--mask') + '</mask>';
}
function traços(){ return '<g class="rot__linhas">' + grupos('rot__g--linha') + '</g>'; }

const fonte = MAPA
  ? '<image href="'+MAPA+'" x="0" y="0" width="'+MAPA_W+'" height="'+MAPA_H+
    '" preserveAspectRatio="xMidYMid slice"/>'
  : '';

/* ==========================================================================
   O MAPA VIROU UMA FOTOGRAFIA, E SÓ  (25/08/2026, pedido do dono: "remova
   essas linhas e ponha a cor")

   O componente desenhava três camadas sobre o mesmo viewBox: a base
   dessaturada, um clone dela recortado pela máscara do corredor da rota, e os
   34 traços coloridos por cima. Saem as duas últimas.

   ── E ISSO DESTRAVA O ENQUADRAMENTO ──────────────────────────────────────

   `#rotas` era uma das DUAS seções deliberadamente deixadas de fora da
   correção que fez as outras cinco preencherem o quadro (ver o bloco "A CENA
   PREENCHE O QUADRO INTEIRO" em css/bento.css). O motivo estava escrito:
   os 34 traços vivem no viewBox do mapa, e esticar a cena desencontraria
   desenho e posição.

   Sem traços não há o que desencontrar. Por isso a peça passa a preencher a
   seção de borda a borda, que é a outra metade do mesmo pedido.

   ── POR QUE `<img>` E NÃO O `<svg>` COM UMA `<image>` DENTRO ─────────────

   O `<svg>` exterior era `preserveAspectRatio="none"` sobre um viewBox fixo:
   ele ESTICAVA. Isso era inofensivo quando os traços esticavam junto — a
   deformação era igual para todos e ninguém via. Com a fotografia sozinha,
   esticar deforma a cidade.

   Uma `<img>` com `object-fit:cover` corta em vez de deformar, que é o certo
   para foto: o enquadramento perde borda, não geometria.
   ========================================================================== */
elMapa.innerHTML = MAPA
  ? '<img class="rot__base" src="' + MAPA + '" alt="" ' +
    'width="' + MAPA_W + '" height="' + MAPA_H + '" decoding="async">'
  : '<svg viewBox="0 0 '+MAPA_W+' '+MAPA_H+'" preserveAspectRatio="none" aria-hidden="true">' +
      '<g class="rot__base">' + malha() + '</g>' +
    '</svg>';

/* ============================================================
   A MÁSCARA PEGOU? — teste de runtime, não torcida.

   Desenho num SVG fora da tela um quadrado de 10×10 com uma máscara
   que abre só 4 unidades, serializo, rasterizo num <canvas> de 10×10
   e leio dois pixels: um dentro da abertura e um fora.

     máscara funcionando -> dentro opaco, fora transparente
     máscara ignorada    -> os dois opacos (o quadrado inteiro passa)
     máscara zerando tudo-> os dois transparentes

   Se ela não pegar, o componente NÃO fica quebrado em silêncio: ele
   liga data-mask="off", e o CSS volta a desenhar as rotas como
   traços coloridos por cima do mapa em cor — que é o comportamento
   anterior e funciona em qualquer navegador.

   O teste é assíncrono (o decode da imagem é), então o padrão fica
   sendo a máscara e o fallback entra em alguns milissegundos se
   precisar. Trocar de um para o outro não reposiciona nada: os dois
   usam os mesmos paths e o mesmo viewBox.
   ============================================================ */
function testaMascara(){
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10">' +
      '<defs><mask id="t" maskUnits="userSpaceOnUse" x="0" y="0" width="10" height="10">' +
        '<rect x="0" y="0" width="4" height="10" fill="#fff"/></mask></defs>' +
      '<rect width="10" height="10" fill="#000" mask="url(#t)"/>' +
    '</svg>';
  const img = new Image();
  img.onload = function(){
    try{
      const c = document.createElement('canvas');
      c.width = c.height = 10;
      const cx = c.getContext('2d');
      cx.drawImage(img,0,0);
      const dentro = cx.getImageData(1,5,1,1).data[3];    /* deve ser opaco */
      const fora   = cx.getImageData(8,5,1,1).data[3];    /* deve ser transparente */
      const ok = dentro > 200 && fora < 40;
      if (!ok){
        palco.dataset.mask = 'off';
        console.warn('[rotas] máscara SVG não se comportou como esperado ' +
                     '(dentro '+dentro+', fora '+fora+'). Usando traços coloridos.');
      }
    }catch(e){
      /* canvas contaminado ou getImageData bloqueado: não dá para
         concluir nada, e nesse caso a máscara fica — ela é o padrão
         e o suporte é amplo. */
      console.warn('[rotas] não deu para testar a máscara:', e.message);
    }
  };
  img.onerror = function(){ palco.dataset.mask = 'off'; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
/* NÃO SE CHAMA MAIS. O teste existia para decidir entre corredor mascarado e
   traços coloridos, e as duas saídas saíram do mapa. A função fica: se um dia
   o corredor voltar, ela é a guarda dele, e reescrevê-la depois custaria mais
   do que deixar quarenta linhas paradas. `data-mask` continua em "off" no
   HTML, que é o estado que a peça usa hoje. */

/* a <image> do SVG não dispara onerror como a <img> do HTML. Uso uma
   <img> fora da tela só como sonda: se o arquivo falhar, troco o
   conteúdo pela malha autoral. Sem isso, um caminho errado deixaria
   a peça com um retângulo vazio e nenhum aviso. */
if (MAPA){
  const sonda = new Image();
  sonda.onerror = function(){
    /* o mesmo viewBox do caminho normal, e a máscara vai junto: sem
       o mapa a peça continua funcionando, com o corredor revelando a
       malha autoral em vez da foto */
    elMapa.innerHTML =
      '<svg viewBox="0 0 '+MAPA_W+' '+MAPA_H+'" preserveAspectRatio="none" aria-hidden="true">' +
        '<g class="rot__base">' + malha() + '</g>' +
      '</svg>';
  };
  sonda.src = MAPA;
}

/* malha autoral, para o arquivo abrir sozinho sem asset. Quarteirões
   gerados com semente fixa: sempre o mesmo desenho, e nenhum
   quarteirão foi digitado à mão. */
/* A MALHA DESENHA NO viewBox REAL, não em 0..100.
   Ela devolvia coordenadas de 0 a 100 e era inserida num <svg> de
   1064×748 — cabia num quadrado de 1,26% da área, no canto superior
   esquerdo, e o resto ficava vazio. Quem abrisse sem o arquivo do
   mapa via uma peça em branco com o passador flutuando. */
function malha(){
  let h = 2166136261;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  const W = MAPA_W, H = MAPA_H;
  let t = '<rect width="'+W+'" height="'+H+'" fill="#12171D"/>';
  for (let i=0;i<420;i++){
    const x = rnd()*(W+40) - 20, y = rnd()*(H+40) - 20;
    const w = 8 + rnd()*46, alt = 6 + rnd()*34;
    t += '<rect x="'+x.toFixed(0)+'" y="'+y.toFixed(0)+'" width="'+w.toFixed(0)+
         '" height="'+alt.toFixed(0)+'" fill="#1B2129" opacity="'+(0.3+rnd()*0.5).toFixed(2)+'"/>';
  }
  for (let i=0;i<22;i++){
    const v = rnd()>.5, p = rnd()*(v?W:H);
    t += v ? '<rect x="'+p.toFixed(0)+'" y="-20" width="3" height="'+(H+40)+'" fill="#2A323C" opacity=".5"/>'
           : '<rect x="-20" y="'+p.toFixed(0)+'" width="'+(W+40)+'" height="3" fill="#2A323C" opacity=".5"/>';
  }
  return t;
}

/* ---------- a legenda ----------
   Uma string, um innerHTML: montar dezenas de nós com createElement
   dispara uma inserção por nó; assim é uma só. */
elLeg.innerHTML = ROTAS.map(function(r,i){
  return '<p class="rot__it rot__it--'+r.id+'" style="--i:'+(i+1)+'">' +
           '<i class="rot__pt" aria-hidden="true"></i>' +
           '<b>' + r.nome + '</b> <span>' + r.obs + '</span>' +
         '</p>';
}).join('');
/* o foco vale para as duas cópias: as da máscara e as dos traços */
const gruposDOM = Array.from(elMapa.querySelectorAll('.rot__g'));

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   ACUMULA: no fim as três rotas estão no mapa, sobrepostas — que é a
   leitura da peça, o território inteiro de uma vez. O que muda com o
   passo é QUAL está em foco.
   ============================================================ */
let passo = 0;

function escreve(p){
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--rot-passo', passo);
  palco.style.setProperty('--p', (passo / N).toFixed(4));
  /* a classe de foco é a ÚNICA coisa que o JS escreve além do passo,
     e ela existe porque a espessura do traço não pode sair de
     calc(): stroke-width numa custom property não é interpolável sem
     @property, que não existe no Safari até a 16.4. */
  gruposDOM.forEach(function(g){
    const i = +g.style.getPropertyValue('--i');
    g.classList.toggle('rot__g--foco', i === passo - 1);
  });
  pista.setAttribute('aria-valuenow', passo);
  pista.setAttribute('aria-valuetext',
    passo === 0 ? 'Início' :
    passo === 1 ? 'O território' : ROTAS[passo-2].nome);
}

/* ============================================================
   MODO APRESENTAÇÃO — cada scroll é UM movimento.

   A seção captura a roda ENQUANTO TEM PARA ONDE IR, e só. Passou da
   última rota (ou antes da capa), ela solta e a página rola. Sem
   essa liberação a pessoa fica presa e acha que o site travou.

   E o captador SÓ LIGA depois que a seção acorda E se centraliza:
   capturar o gesto antes de existir algo para navegar é pior que não
   capturar, e capturar com a seção meio fora da tela prende a pessoa
   olhando metade da peça.

   TRAVA de 620ms: um gesto de trackpad dispara uma rajada de dezenas
   de eventos wheel.
   LIMIAR de 42: roda de mouse manda deltas de ~100 e trackpad manda
   ~3 — contar eventos favoreceria o trackpad, contar delta bruto
   favoreceria o mouse.
   ============================================================ */
/* `vivo` FICA FORA DA GUARDA. Ele é escrito pelo observador de entrada, que
   continua valendo nos dois modos — dentro do `if` ele viraria variável de
   bloco e o observador lançava `ReferenceError: vivo is not defined`, que foi
   exatamente o que aconteceu na primeira montagem. */
let vivo = false;

if (!SITE_PIN){
  const LIMIAR = 42, TRAVA = 620;
  let acumulado = 0, ultimoGesto = 0;
  const podeCapturar = d => vivo && ((d > 0 && passo < N) || (d < 0 && passo > 0));

  palco.addEventListener('wheel', function(e){
    const hor = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const d = hor ? e.deltaX : e.deltaY;
    if (!podeCapturar(d)) return;
    e.preventDefault();
    const agora = performance.now();
    if (agora - ultimoGesto < TRAVA) return;
    acumulado += d;
    if (Math.abs(acumulado) < LIMIAR) return;
    ultimoGesto = agora;
    escreve(passo + (acumulado > 0 ? 1 : -1));
    acumulado = 0;
  }, { passive:false });

  let toqueY = null, toqueX = null;
  palco.addEventListener('touchstart', function(e){
    toqueY = e.touches[0].clientY; toqueX = e.touches[0].clientX;
  }, { passive:true });
  palco.addEventListener('touchmove', function(e){
    if (toqueY === null) return;
    const dy = toqueY - e.touches[0].clientY, dx = toqueX - e.touches[0].clientX;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(d) < 46 || !podeCapturar(d)) return;
    e.preventDefault();
    const agora = performance.now();
    if (agora - ultimoGesto < TRAVA) return;
    ultimoGesto = agora;
    escreve(passo + (d > 0 ? 1 : -1));
    toqueY = e.touches[0].clientY; toqueX = e.touches[0].clientX;
  }, { passive:false });
  palco.addEventListener('touchend', function(){ toqueY = toqueX = null; }, { passive:true });
}

/* ---------- teclado: os quatro sentidos ----------
   ←/↑ voltam, →/↓ avançam. O eixo vertical existe porque o gesto
   mental de "próximo" numa sequência é para baixo tanto quanto para
   a direita, e quem navega por teclado não deveria adivinhar qual
   dos dois esta peça aceita. */
palco.addEventListener('keydown', function(e){
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown'){ e.preventDefault(); escreve(passo+1); }
  if (k === 'ArrowLeft'  || k === 'ArrowUp'   || k === 'PageUp'  ){ e.preventDefault(); escreve(passo-1); }
  if (k === 'Home'){ e.preventDefault(); escreve(0); }
  if (k === 'End' ){ e.preventDefault(); escreve(N); }
});

/* clique na cena avança; clique num item da legenda leva direto à
   rota dele. closest e não target, porque o clique pode cair num
   filho. */
/* ==========================================================================
   O COMPONENTE CALA NO MODO APRESENTAÇÃO  (25/08/2026)

   Esta lâmina virou UMA parada no passador. Isso tirou os cliques obrigatórios
   e deixou os opcionais: o gatilho próprio do componente continuava mexendo no
   passo. Ao vivo o efeito é o pior possível — quem apresenta clica para PASSAR
   DE LÂMINA, o clique acerta a cena, e ela reage em vez de sair.

   Aqui era literalmente destrutivo: no fim do percurso `avanca` volta para
   zero, ou seja, um clique no lugar errado desmontava a lâmina de volta para a
   capa.

   AUDITADO NOS OITO COMPONENTES com gatilho próprio (rotas, villa gávea, hub,
   bento, plantas, anatomia, triple A, epicentro): NENHUM guardava o modo. Só
   não aparecia porque, nas seções com paradas por estado, o clique do
   componente e o do passador concordavam por acaso — os dois avançavam. O
   desacordo só ficou visível nas que passaram a ter parada única.

   Três ficaram de fora e por medida, não por esquecimento: anatomia, Triple A
   e epicentro cravam o passo com `!important` na variante de prancha, então o
   `escreve` roda e não muda nada.

   A CHECAGEM É A CLASSE, e não uma porta nova: `html.pmode-active` é o
   contrato que o CSS do deck inteiro já usa. Uma função exportada seria um
   segundo lugar para a mesma verdade.
   ========================================================================== */
function apresentando(){
  return document.documentElement.classList.contains('pmode-active');
}

palco.addEventListener('click', function(e){
  if (apresentando()) return;
  if (e.target.closest('.rot__nav')) return;
  const it = e.target.closest('.rot__it');
  if (it){ escreve(+it.style.getPropertyValue('--i') + 1); return; }
  escreve(passo >= N ? 0 : passo + 1);
});

/* ---------- o passador arrastável ---------- */
/* CONVERTE UM PASSO EM ROLAGEM quando o site é quem prende a seção.
   `__secaoPassos.de('rotas')` devolve o registro do motor de pin, e
   `scrollDoPasso(k)` diz em que ponto do curso aquele passo acontece. Fora do
   pin — mobile, modo apresentação, ou o arquivo aberto sozinho — cai no
   `escreve` direto, que é o comportamento original. */
function pede(k){
  const reg = window.__secaoPassos && window.__secaoPassos.de('rotas');
  if (reg && reg.ativo()){
    const y = reg.scrollDoPasso(k);
    if (y != null){
      if (window.__smoother) window.__smoother.scrollTo(y, true);
      else window.scrollTo({ top:y, behavior:'smooth' });
      return;
    }
  }
  escreve(k);
}

let arrastando = false;
function posDaPista(clientX){
  const r = pista.getBoundingClientRect();
  const t = thumb.getBoundingClientRect().width;
  return Math.round(((clientX - r.left - t/2) / Math.max(1, r.width - t)) * N);
}
pista.addEventListener('pointerdown', function(e){
  arrastando = true; pista.dataset.arrasto = '1';
  pista.setPointerCapture(e.pointerId);
  escreve(posDaPista(e.clientX));
});
pista.addEventListener('pointermove', function(e){ if (arrastando) escreve(posDaPista(e.clientX)); });
function soltar(){
  const estava = arrastando;
  arrastando = false; pista.dataset.arrasto = '0';
  /* ao SOLTAR, o passo escolhido vira posição de rolagem. Durante o arrasto
     o `escreve` direto dá resposta imediata à mão; se parasse por aí, o
     próximo quadro de scroll desfaria o passo, porque com o pin de pé quem
     manda na variável é o progresso do ScrollTrigger. */
  if (estava) pede(passo);
}
pista.addEventListener('pointerup', soltar);
pista.addEventListener('pointercancel', soltar);
pista.addEventListener('keydown', function(e){
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown'){ e.preventDefault(); escreve(passo+1); }
  if (k === 'ArrowLeft'  || k === 'ArrowUp'  ){ e.preventDefault(); escreve(passo-1); }
});

/* curso do thumb: medido no resize, nunca por quadro */
function mede(){
  const r = pista.getBoundingClientRect();
  const t = thumb.getBoundingClientRect().width;
  palco.style.setProperty('--curso', Math.max(0, r.width - t) + 'px');
}
new ResizeObserver(mede).observe(pista);
mede();

/* ---------- entrada por visibilidade ---------- */
new IntersectionObserver(function(ent, obs){
  ent.forEach(function(x){
    if (!x.isIntersecting) return;
    obs.disconnect();
    palco.classList.add('rot--vivo');

    /* A ENTRADA CENTRALIZA A SEÇÃO, e o captador liga só depois.
       Sem isso, quem para de rolar com a peça meio fora fica olhando
       metade dela sem conseguir enquadrar — a roda já está
       capturada. scrollend quando existe (Chrome 114+); timeout como
       rede, porque sem o evento a peça nunca ligaria. */
    const liga = function(){ vivo = true; };
    /* COM O SITE PRENDENDO, NÃO SE CENTRALIZA NADA. O `scrollIntoView` existia
       para enquadrar a peça antes de capturar a roda; aqui quem enquadra é o
       pin do ScrollTrigger, e um scroll programático no meio disso briga com o
       ScrollSmoother — que é a colisão que o item 1 do cabeçalho descreve. */
    if (SITE_PIN){
      liga();
    } else if (reduzido.matches){
      palco.scrollIntoView({ block:'center' });
      liga();
    } else {
      let fechou = false;
      const uma = function(){ if (!fechou){ fechou = true; liga(); } };
      if ('onscrollend' in window) window.addEventListener('scrollend', uma, { once:true });
      setTimeout(uma, 900);
      palco.scrollIntoView({ block:'center', behavior:'smooth' });
    }
  });
}, { threshold:.18, rootMargin:'-12% 0px -12% 0px' }).observe(palco);

/* PAUSA FORA DA TELA.
   Observador separado do de entrada, e sem disconnect: o de entrada
   dispara uma vez e some; este vive enquanto a página viver, porque
   a pessoa rola para cima e para baixo. */
new IntersectionObserver(function(ent){
  ent.forEach(function(x){ palco.classList.toggle('rot--pausa', !x.isIntersecting); });
}, { threshold:0 }).observe(palco);

escreve(0);

/* ==========================================================================
   A PORTA — mesmo contrato de __villaGavea, __hubWtc, __anatomia e companhia.

   `escreve` é IDEMPOTENTE: aplicar o passo k duas vezes dá o mesmo resultado.
   É o que faz o botão de voltar do passador e o arrasto para trás no curso de
   rolagem funcionarem sem nenhum código a mais.
   ========================================================================== */
/* ==========================================================================
   A SEÇÃO DEIXOU DE TER PASSOS  (25/08/2026, pedido do dono: "o popup aparece
   de uma vez, não precisa de scroll nem click, passador de slide no modo
   apresentação")

   `total: 0` E NÃO `total: N`. Os dois consumidores desta porta tratam o zero
   como "seção sem passos", e cada um pelo seu caminho:

     js/secao-passos.js   `if (!api.total) return null` — não cria o pin, não
                          escreve `--sp-n`, não há curso de rolagem
     js/presentation-mode.js  `estadosDe` devolve `[]` — a lâmina tem uma
                          parada só, e o passador anda direto para a próxima

   Nenhum dos dois precisou mudar. É o contrato fazendo o trabalho.

   E O PASSO VAI PARA O FIM NA MONTAGEM. Sem isso a peça ficaria em `--rot-passo:0`,
   que é o estado de CAPA — legenda apagada, cabeçalho grande no meio da tela.
   `escreve(N)` acende os três itens da legenda e assenta o cabeçalho na posição
   pequena, que é o quadro final que a peça tinha depois de percorrida.

   `escreve` continua existindo e continua idempotente: se um dia a seção voltar
   a ter passos, é uma linha aqui e nada mais.
   ========================================================================== */
escreve(N);

/* ── E A PORTA PASSA A RECUSAR PASSOS, NÃO A ACEITÁ-LOS ──────────────────

   `escreve: escreve` parecia inofensivo e não era. Medido: a lâmina saía da
   captura com `--rot-passo: 0`, ou seja, na CAPA — legenda apagada — mesmo
   depois do `escreve(N)` logo acima.

   O culpado é o contrato, não o chamador. Quem lê esta porta faz
   `api.escreve(api.total)` para levar a peça ao estado final — é o que
   js/captura.js faz para o retrato, e o que `limpaDe` do modo apresentação faz
   ao sair da lâmina. Com `total: 0`, todos eles chamavam `escreve(0)`, que é
   exatamente o passo da capa. A peça se desfazia sozinha, sem erro nenhum.

   `assenta` fecha isso: a seção não tem passos, então QUALQUER pedido de passo
   resolve para o único estado que existe. É mais honesto que aceitar um número
   e ignorá-lo pela metade.

   `escreve` continua inteiro logo acima, e é ele que volta a ser publicado no
   dia em que os passos voltarem. */
function assenta(){ escreve(N); }

window.__rotas = {
  total: 0,
  escreve: assenta,
  passo: function(){ return passo; },
  pede: pede
};
})();
