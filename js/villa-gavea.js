/* ==========================================================================
   Villa Gávea — o complexo (#villa-gavea) — JS do componente, NÃO MODIFICADO fora do bloco OS DADOS.

   Carregue DEPOIS da <section>: ele lê getElementById no topo do arquivo.
   ========================================================================== */
(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   ─── A FOTO ─────────────────────────────────────────────────

   DIMENSÃO: 2880 × 1621 px (proporção 1,777).
     palco no teto ........ 1440 px CSS
     × 2 (retina desktop) . 2880 px  <- o master
   Medido nas configs, em pixels reais de exibição:
     1920×946 dpr1 ......... 1440 × 810
     1536×750 @125% ........ 1536 × 864
     MacBook retina dpr2 ... 2880 × 1621   <- pior caso
     390×844 dpr3 .......... 1170 × 658

   ATENÇÃO: o arquivo que veio tem 1672 px de largura. Ele cobre as
   três primeiras configs e FALHA na quarta — faltam 1208 px para o
   retina de desktop, onde a foto vai borrar. Peça o render em
   2880 px ao estúdio, ou aceite a perda e registre a decisão.
   Mínimo aceitável: 1536 × 864.

   As posições abaixo são normalizadas: elas continuam válidas em
   qualquer resolução da MESMA foto, no mesmo enquadramento.

   ─── OS PONTOS ──────────────────────────────────────────────

   Extraídos da imagem anotada por alinhamento automático: SIFT +
   RANSAC entre as duas fotos deram 429 pontos coincidentes, escala
   0,6912 e deslocamento (24,5 / 209,3). A imagem anotada é um
   recorte da limpa começando em y=209. As caixas e as âncoras foram
   convertidas por essa matriz — não foram posicionadas no olho.

   caixa : [x, y, largura] em unidades do palco (0..1000 / 0..516,75)
   liga  : [x,y] do bulbo, onde o fio encosta na cena
   fio   : os dois vértices do traço, do card até o bulbo
   ============================================================ */
/* A FOTO MUDOU — e trocar a foto aqui não é trocar um caminho de arquivo.

   As caixas e âncoras abaixo foram extraídas da imagem por alinhamento
   automático (SIFT + RANSAC, 429 pontos coincidentes) contra a versão anotada.
   Elas são normalizadas, então valem em qualquer RESOLUÇÃO da mesma foto — e
   em nenhum outro ENQUADRAMENTO. O .png que entrou tem 1672×864 contra os
   1672×941 do .jpg: mesma largura, 77px a menos de altura. Fosse só apontar o
   caminho para ele, os quatro rótulos desceriam para o lugar errado, cada um
   apontando para o prédio do vizinho — e sem erro nenhum no console.

   Onde estava o corte, medido em vez de suposto: comparei as duas imagens
   linha a linha procurando o deslocamento vertical de menor erro. Deu dy=23
   com erro médio 0,478 (ruído de JPEG), contra 28,6 se o topo estivesse
   alinhado. Ou seja: 23px saíram do topo e 54 da base, sem corte lateral e
   sem mudança de escala. Em unidades do palco (1000/1672 = 0,59809 por pixel),
   23px são 13,756 — e é exatamente isso que foi subtraído de cada `y` abaixo.
   A altura do palco passou de 563 para 516,75 (864 × 0,59809).

   E O .PNG NÃO É CAPRICHO DE FORMATO: a imagem traz uma DISSOLUÇÃO EM ALFA
   embutida. Medido no canal alfa: transparente em y=0, opaca por volta de
   y=270, opaca até ~y=600, de volta a transparente em y=863. Ela foi preparada
   para dissolver na página em cima e embaixo, sem borda dura — e é por isso
   que o arquivo pesa 2,1 MB contra os 326 KB do .jpg: JPEG não tem alfa. O
   `--vg-bg` do palco é `var(--bg)`, a mesma cor da página, então a dissolução
   cai exatamente na cor certa.

   Segue valendo a dívida registrada no DESIGN.md: 1672px de largura cobre
   1920×946 dpr1, 1536×750 @125% e o mobile, e FALHA no retina de desktop, que
   pediria 2880. O render maior teria de vir do estúdio. */
/* A FOTO VIROU FILME (23/08/2026). O `villa-gavea.mp4` é uma aproximação lenta
   que TERMINA no enquadramento do complexo; ele toca uma vez ao entrar na seção
   e trava no último quadro, e só então as linhas começam a sair dos cards.

   O <video> vive no index.html e NÃO é montado aqui, ao contrário da foto. O
   motivo é o motor: quem toca e trava é o js/cena-video.js, que recolhe os
   `[data-cena]` no carregamento — um vídeo injetado depois chegaria tarde e
   nunca tocaria, sem erro nenhum.

   O `FOTO` continua existindo, vazio, porque o `skyline()` abaixo é o plano B
   para o arquivo abrir sem mídia nenhuma; e o par FOTO_W/FOTO_H segue sendo a
   medida do PALCO (1672×864), que é de onde sai o `--vg-palco-h` e a viewBox
   dos fios. Trocar a mídia não mexeu nessas coordenadas: conferido quadro a
   quadro, os quatro bulbos caem nos mesmos edifícios no último quadro do filme
   e na foto que saiu. */
const FOTO = '';
const FOTO_W = 1672, FOTO_H = 864;

/* ============================================================
   PONTOS ATUALIZADOS PELO DONO no componente (23/08/2026), em
   components/VillaGavea/villagavea.html. O que mudou de verdade:

   A PORSCHE SÃO DUAS TORRES. O deck do investidor (p5) traz um
   rótulo só, "Studios & Residencial", com uma linha apontando para
   uma torre. O PPTX 36 e o Roadmap listam DUAS torres separadas —
   Porsche Consulting Studios e Porsche Consulting Residencial. A
   marcação vermelha tinha três terminais (um no card, dois nas
   torres) e a leitura anterior enxergou só dois. Agora o card tem
   DUAS pinças saindo do mesmo ponto, formando um V estreito.

   Por isso a estrutura do dado mudou: `liga`+`fio` soltos viraram
   `pinca:[{liga,fio}]`. Um card pode ter quantas precisar; todas
   compartilham o --i, acendem juntas e respondem ao mesmo passo.

   ─── A CONVERSÃO DE ENQUADRAMENTO ───────────────────────────

   O componente trabalha sobre o .jpg de 1672×941 (palco 1000×563).
   O site usa o .png de 1672×864 (palco 1000×516,75), que é a MESMA
   foto com 23px cortados do topo — remedido agora, alinhando as duas
   linha a linha só onde o alfa do .png é opaco: erro médio 0,019 em
   dy=23, contra 14,2 em dy=22 e em dy=24. Não é estimativa, é o
   mínimo isolado de uma curva.

   23px × (1000/1672) = 13,756 unidades de palco, subtraídas de todo
   `y` abaixo. Os `x` não mudam: não houve corte lateral nem escala.
   Colar os números do componente sem essa conta desceria os quatro
   rótulos, cada um apontando para o prédio do vizinho — e sem erro
   nenhum no console.

   caixa : [x, y, largura] em unidades do palco (0..1000 / 0..516,75)
   pinca : uma ou mais. Cada uma com
             liga : [x,y] do bulbo, onde o traço encosta na cena
             fio  : os vértices do traço, do card até o bulbo
   ============================================================ */
const PONTOS = [
  /* OS QUATRO RÓTULOS SÃO OS DO CLIENTE (24/08/2026, correção 10 do
     roteiro). Vieram literais do documento de correções; não reescrever sem
     pedir — "Hotel" no singular e "PentHouse" com H maiúsculo são como ele
     escreveu. As geometrias (caixa e pinça) não mudaram.

     ─── QUATRO RÓTULOS, TRÊS PASSOS (25/08/2026) ───────────────

     "Sequência que deve aparecer: Torre WTC Uberlândia; Torre WTC
     comercial / WTC hotel; depois o Torre Studio."

     O comercial e o hotel passam a acender JUNTOS. Antes cada rótulo era um
     passo — o índice do array ERA o passo, e por isso os dois não tinham como
     compartilhar um. Agora o passo é declarado:

       passo 0   Torre WTC Uberlândia
       passo 1   Torre WTC Comercial  +  WTC Hotel & Convention Center
       passo 2   Torres Studio e PentHouse

     POR QUE UM CAMPO E NÃO UM ARRAY DE ARRAYS: a geometria de cada rótulo é
     independente da coreografia. Aninhar obrigaria a reescrever as quatro
     entradas para mudar quem acende com quem, que é justamente a coisa que o
     dono muda. Um número por linha se edita sem tocar em coordenada nenhuma.

     A ORDEM DO ARRAY VIROU A ORDEM DE LEITURA, e não é enfeite: os cards
     entram no DOM nesta ordem, então é ela que o leitor de tela e o TAB
     percorrem. Com o hotel no fim da lista, quem navegava por teclado ouvia o
     Studio antes do hotel que acende antes dele.

     `N` deixou de ser `PONTOS.length` (ver adiante). São quatro rótulos e três
     passos, e confundir os dois encurtaria ou alongaria o curso da rolagem —
     `window.__villaGavea.total` é quem js/secao-passos.js consulta. */
  { passo:0,
    nome:'Torre WTC Uberlândia',
    sub:'36 pavimentos',
    caixa:[72,137.24,255],
    pinca:[ {liga:[198,267.24], fio:[[204,187.24],[198,267.24]]} ] },

  { passo:1,
    nome:'Torre WTC Comercial',
    sub:'',
    caixa:[469,133.24,110],
    pinca:[ {liga:[417,280.24], fio:[[469,163.24],[417,280.24]]} ] },

  { passo:1,
    nome:'WTC Hotel & Convention Center',
    sub:'',
    caixa:[537,442.24,157],
    pinca:[ {liga:[374,373.24], fio:[[534,466.24],[374,373.24]]} ] },

  { passo:2,
    nome:'Torres Studio e PentHouse by Porsche Consulting',
    sub:'',
    caixa:[671,132.24,165],
    pinca:[ {liga:[480,246.24], fio:[[671,155.24],[480,246.24]]},
            {liga:[432,240.24], fio:[[671,155.24],[432,240.24]]} ] }
];

/* ---------- palco ---------- */
const palco   = document.getElementById('vg');
const svg     = document.getElementById('vg-svg');
const elCards = document.getElementById('vg-cards');
const elFoto  = document.getElementById('vg-foto');
const elPassos= document.getElementById('vg-passos');

/* ---------- a camada das pinças ----------

   Elas moravam dentro de `.vg__cards`, e isso funcionava por acidente: no
   desktop aquela camada é `position:absolute; inset:0`, ou seja, exatamente a
   caixa da foto — então o `top` em porcentagem das pinças caía no lugar certo.

   No estreito `.vg__cards` vira bloco em FLUXO (a lista embaixo da imagem) e a
   porcentagem passa a se referir à altura da LISTA. As pinças desciam para
   cima dos cards, que foi o que apareceu ao numerá-las: quatro pastilhas
   flutuando sobre a lista em vez de sobre as torres.

   Camada própria conserta a causa: ela é absoluta nos dois modos, e no estreito
   recebe a proporção da foto (ver css/villa-gavea.css). Um elemento novo e não
   `.vg__foto` porque a foto é `aria-hidden` — botão de verdade lá dentro sai
   da árvore de acessibilidade. */
const elPinos = document.createElement('div');
elPinos.className = 'vg__pinos';
elCards.parentNode.insertBefore(elPinos, elCards);
const btn     = document.getElementById('vg-acao');
/* O MAIOR PASSO MAIS UM, e não o tamanho do array: são quatro rótulos e três
   passos desde que o comercial e o hotel passaram a acender juntos. `N` é o
   que `window.__villaGavea.total` publica, e é dele que js/secao-passos.js
   deriva o curso da rolagem e as paradas do modo apresentação — trocar um pelo
   outro daria uma rolagem inteira de tela parada no fim. */
const N = PONTOS.reduce(function(m,p){ return Math.max(m, p.passo); }, 0) + 1;
const SVGNS = 'http://www.w3.org/2000/svg';

/* ---------- a foto ---------- */
if (FOTO){
  /* width/height declarados: sem eles, uma img de container absoluto
     tem caixa de altura zero e o navegador nunca a considera perto
     da tela. Ela some sem erro nenhum.
     fetchpriority alto e SEM lazy: a foto é o primeiro quadro. */
  elFoto.innerHTML = '<img src="'+FOTO+'" alt="" width="'+FOTO_W+'" height="'+FOTO_H+
                     '" decoding="async" fetchpriority="high">';
  elFoto.firstChild.addEventListener('error', function(){ elFoto.innerHTML = skyline(); });
} else if (!elFoto.firstElementChild) {
  /* `!firstElementChild` e nao `else` seco: desde que a midia virou <video> no
     index, o palco JA CHEGA preenchido. Sem esta guarda o skyline entrava por
     cima e apagava o filme — e como o skyline e um desenho plausivel, o bug
     nao pareceria bug. */
  elFoto.innerHTML = skyline();
}

/* ---------- o filme segura as linhas ----------

   Quem toca e trava o vídeo é o js/cena-video.js (`data-cena` na seção). Aqui
   só se observa: enquanto ele roda, o palco leva `vg--filme` e o CSS retém
   fios, bulbos e cards; no `ended` a classe sai e a cena entra animando.

   O PORQUÊ é geométrico, não de gosto: os quatro bulbos foram calibrados no
   enquadramento FINAL. Durante a aproximação a câmera ainda está a caminho, e
   um fio apontaria para onde o edifício vai estar.

   Três entradas para tirar a classe, e as três precisam existir:
     `ended`     o caminho normal;
     `pause` com o tempo no fim, que é como o cena-video TRAVA (ele pausa no
             último quadro em vez de deixar terminar, para não piscar);
     nenhum vídeo / autoplay barrado — a classe simplesmente nunca entra.
   Errar para o lado de MOSTRAR é o certo: uma cena sem linhas é uma cena
   quebrada; uma cena com linhas cedo é só uma cena adiantada. */
(function(){
  var palco = document.getElementById('vg');
  var v = document.getElementById('vg-video');
  if (!palco || !v) return;

  function solta(){ palco.classList.remove('vg--filme'); }
  function segura(){ palco.classList.add('vg--filme'); }

  v.addEventListener('play', segura);
  v.addEventListener('ended', solta);
  v.addEventListener('pause', function(){
    var d = v.duration;
    if (!d || !isFinite(d)) return solta();
    if (v.currentTime >= d - 2 / 24) solta();   /* travou no último quadro */
  });
  /* rede de segurança: se o vídeo não tocar em 8s (autoplay barrado, erro de
     rede), a cena não pode ficar refém dele */
  setTimeout(function(){ if (v.paused && !v.currentTime) solta(); }, 8000);
})();

/* skyline autoral, para o arquivo abrir sozinho sem foto nenhuma.
   As alturas saem de um gerador com semente fixa: o desenho é sempre
   o mesmo, mas não foi digitado torre a torre. */
function skyline(){
  let h = 2166136261;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  let t = '';
  for (let i=0;i<40;i++){
    const w = 1.6 + rnd()*3.2, x = (i/40)*104 - 2 + rnd()*1.4, alt = 10 + rnd()*34;
    t += '<rect x="'+x.toFixed(2)+'" y="'+(100-alt).toFixed(2)+'" width="'+w.toFixed(2)+
         '" height="'+alt.toFixed(2)+'" fill="#141813" opacity="'+(0.45+rnd()*0.5).toFixed(2)+'"/>';
  }
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+
    '<defs><linearGradient id="vg-ceu" x1="0" y1="0" x2="0" y2="1">'+
      '<stop offset="0" stop-color="#2A2318"/><stop offset=".55" stop-color="#3A3020"/>'+
      '<stop offset="1" stop-color="#0C0E0B"/></linearGradient></defs>'+
    '<rect width="100" height="100" fill="url(#vg-ceu)"/>' + t + '</svg>';
}

/* ---------- monta ---------- */
/* O ÍNDICE DO RÓTULO É O NÚMERO QUE LIGA CARD E PINÇA  (25/08/2026)

   Pedido do dono, sobre o celular: "precisa ser sinalizado qual é qual". Lá o
   fio não existe — sem espaço para ele viajar, traço vira rabisco por cima da
   foto —, e sem fio a lista de baixo perde a ligação com as torres de cima.

   O número resolve o que o fio resolvia, e sem desenhar nada por cima da
   imagem: a pinça vira uma pastilha numerada em cima da torre, e o card leva a
   mesma pastilha. Não depende de idioma, de cor nem de o leitor lembrar em que
   ordem as coisas acenderam.

   `idx + 1` e não `p.passo + 1`: passo é COREOGRAFIA (o comercial e o hotel
   acendem juntos, no mesmo passo 1) e numerar por ele daria dois "2" na tela.
   O que o número precisa dizer é "esta caixa é aquela torre", que é a ordem do
   array — a mesma que o leitor de tela e o TAB percorrem. */
PONTOS.forEach(function(p, idx){
  const n = idx + 1;
  /* UM CARD PODE TER MAIS DE UMA PINÇA: a Porsche são duas torres.
     Todas as pinças do mesmo card compartilham o --i, então acendem
     juntas e respondem ao mesmo passo. */
  p.pinca.forEach(function(pc,k){
    const d = 'M' + pc.fio.map(v => v[0]+' '+v[1]).join('L');

    /* comprimento por ARITMÉTICA, somando os segmentos, e não por
       getTotalLength(): para uma polilinha a soma é exata, e a API
       pertence a SVGGeometryElement — em navegador mais velho ela só
       existe em <path>, e se lançasse, o script morria na montagem com
       um sintoma traiçoeiro: tudo no DOM, nada visível, nenhum erro. */
    let comp = 0;
    for (let m=1;m<pc.fio.length;m++)
      comp += Math.hypot(pc.fio[m][0]-pc.fio[m-1][0], pc.fio[m][1]-pc.fio[m-1][1]);

    ['halo','nucleo'].forEach(function(camada){
      const el = document.createElementNS(SVGNS,'path');
      el.setAttribute('class','vg__fio vg__fio--'+camada);
      el.setAttribute('d', d);
      el.style.setProperty('--i', p.passo);
      el.style.setProperty('--vg-len', comp.toFixed(1));
      svg.appendChild(el);
    });

    const b = document.createElement('button');
    b.className = 'vg__bulbo';
    b.type = 'button';
    b.style.setProperty('--i', p.passo);
    b.style.setProperty('--bx', pc.liga[0]);
    b.style.setProperty('--by', pc.liga[1]);
    b.setAttribute('aria-label', p.nome);
    b.dataset.i = p.passo;
    b.dataset.n = n;
    /* A SEGUNDA PINÇA DO MESMO CARD SOME NO ESTREITO, e é por isso que ela se
       identifica aqui. As duas torres da Porsche ficam a 48 unidades uma da
       outra — 19px numa tela de 390 —, e duas pastilhas com o MESMO número
       encavaladas não informam nada; informam que há dois pontos diferentes.
       No desktop as duas continuam, porque lá elas são pontos de 5px na ponta
       de dois fios distintos, que é justamente o que se quer mostrar. */
    if (k > 0) b.dataset.dup = '1';
    b.innerHTML = '<span class="vg__num" aria-hidden="true">' + n + '</span>';
    /* só a primeira pinça entra na ordem de leitura: duas entradas
       para o mesmo destino fazem quem navega por teclado passar duas
       vezes pela mesma coisa */
    if (k > 0) b.setAttribute('tabindex','-1');
    elPinos.appendChild(b);
  });

  const [x,y,w] = p.caixa;
  const card = document.createElement('article');
  card.className = 'vg__card';
  card.style.setProperty('--i', p.passo);
  card.style.setProperty('--x', x);
  card.style.setProperty('--y', y);
  card.style.setProperty('--w', w);
  /* vetor unitário âncora→card: o card entra empurrado na direção em
     que o traço chegou nele. Com mais de uma pinça, a primeira manda. */
  const lg = p.pinca[0].liga;
  const vx = (x + w/2) - lg[0], vy = y - lg[1];
  const dist = Math.hypot(vx,vy) || 1;
  card.style.setProperty('--dx', (vx/dist).toFixed(3));
  card.style.setProperty('--dy', (vy/dist).toFixed(3));
  card.dataset.n = n;
  card.innerHTML = '<p class="vg__nome">' + p.nome + '</p>' +
                   (p.sub ? '<p class="vg__sub">' + p.sub + '</p>' : '');
  elCards.appendChild(card);

});

/* A BARRA TEM UM PONTO POR PASSO, e não um por rótulo. Ela ficava dentro do
   laço dos PONTOS, onde as duas contagens eram a mesma coisa; hoje não são, e
   deixá-la ali daria quatro pontinhos para três paradas — o último nunca
   acenderia, e a barra passaria a peça inteira dizendo que falta um. */
for (let i = 0; i < N; i++){
  const li = document.createElement('li');
  li.className = 'vg__passo';
  li.style.setProperty('--i', i);
  elPassos.appendChild(li);
}

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   O JS escreve uma custom property e nada mais — card, fio, bulbo e
   barra derivam sozinhos em CSS a partir do próprio --i.
   ACUMULA de propósito: no fim os quatro estão visíveis, que é a
   leitura do material impresso de onde a peça veio.
   ============================================================ */
let passo = 0;

function escreve(p){
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--vg-passo', passo);
  const fim = passo >= N;
  btn.textContent = fim ? 'Recomeçar' : 'Avançar';
  /* ETAPA e não "empreendimento": são quatro empreendimentos em três etapas
     desde que o comercial e o hotel passaram a acender juntos, e anunciar
     "empreendimento 2 de 3" seria contar errado em voz alta. */
  palco.setAttribute('aria-label', fim
    ? 'Todos os quatro empreendimentos estão visíveis.'
    : 'Etapa ' + (passo+1) + ' de ' + N + '. Toque para revelar.');
}
const avanca = () => escreve(passo >= N ? 0 : passo + 1);

/* SEM PIN, A CENA NÃO RESPONDE A TOQUE — e é uma consulta só para as três
   coisas que dependem disso (o clique no palco, o clique na pinça e a barra).

   Abaixo de 1025 `--vg-passo` já nasce no total: os quatro empreendimentos
   estão na tela desde o primeiro quadro. `avanca()` faz `passo >= N ? 0 : ...`,
   então o primeiro toque em qualquer ponto da cena não avança nada — ele
   REBOBINA PARA ZERO e apaga os quatro de uma vez. Medido: passo 3 → 0 em
   1024, 768 e 390.

   No desktop o clique continua sendo o gesto da peça, ao lado da rolagem e do
   botão. */
const ESTREITO = window.matchMedia('(max-width:1024px)');

/* clique em qualquer lugar da cena avança — menos nos controles, que
   têm ação própria. closest e não target: o clique pode cair num
   filho do botão. */
palco.addEventListener('click', function(e){
  if (ESTREITO.matches) return;
  if (e.target.closest('.vg__barra') || e.target.closest('.vg__bulbo')) return;
  avanca();
});
btn.addEventListener('click', avanca);

/* ============================================================
   A PORTA — única adição fora do bloco OS DADOS.

   A seção passou a travar na tela e revelar um ponto por rolagem
   (js/secao-passos.js). Quem manda no passo deixa de ser só o botão,
   mas a VARIÁVEL continua morando aqui: de fora só se chama o mesmo
   `escreve` que o botão chama. Nada de geometria, curva ou duração
   sai deste arquivo.
   ============================================================ */
window.__villaGavea = {
  escreve: escreve,
  passo:   () => passo,
  total:   N
};

/* o bulbo leva DIRETO ao seu ponto, sem passar pelos anteriores:
   quem já viu a cena inteira e quer rever um item não deveria ter de
   clicar quatro vezes.

   O OUVINTE MORA NA CAMADA DAS PINÇAS, e mudou de lugar junto com elas
   (25/08/2026). Estava em `elCards` porque era lá que os botões viviam; com a
   camada própria, ficar no antigo o deixaria escutando um contêiner que não
   tem mais pinça nenhuma — um clique que simplesmente não acontece, sem erro
   no console. */
elPinos.addEventListener('click', function(e){
  const b = e.target.closest('.vg__bulbo');
  if (b) escreve(+b.dataset.i + 1);
});

/* ============================================================
   NO TOQUE A PINÇA É PLACA, NÃO BOTÃO  (25/08/2026)

   Abaixo de 720px ela deixa de ser o ponto de 5px na ponta de um fio e passa a
   ser a pastilha numerada sobre a torre — a resposta a "qual é qual", que é
   para o que o dono a pediu de volta.

   E AÍ ELA NÃO PODE MAIS ACIONAR NADA. Abaixo de 1025 não há pin, então a cena
   nasce inteira (`--vg-passo` já chega no total) e o botão de avançar saiu da
   tela. Tocar na pastilha 1 chamaria `escreve(1)` e APAGARIA os cards 2, 3 e 4
   — o toque em cima do rótulo faria sumir os outros três, que é o contrário do
   que um rótulo promete. Medido antes de desligar: o passo caía de 3 para 1 em
   1024, 768, 720 e 390.

   O LIMIAR É 1024 E NÃO 720, e é o mesmo da barra. Entre 721 e 1024 a pinça
   ainda é o pontinho com fio, sem número — mas continua sendo toque, continua
   rebobinando, e ali o botão de avançar também já não está na tela. Onde não
   há como avançar, não pode haver como voltar sem querer.

   `pointer-events` sai pelo CSS; `tabindex` e `aria-hidden` têm de sair daqui,
   porque nenhum dos dois é propriedade de folha de estilo. Esconder da árvore
   de acessibilidade é o certo e não uma perda: os quatro nomes estão logo
   abaixo, na lista, com os mesmos números.

   `change` no matchMedia e não `resize`: girar o aparelho atravessa o limiar
   uma vez, e é só nessa vez que há trabalho a fazer. */
(function(){
  function aplica(){
    const placa = ESTREITO.matches;
    elPinos.querySelectorAll('.vg__bulbo').forEach(function(b, k){
      if (placa){
        b.setAttribute('aria-hidden', 'true');
        b.setAttribute('tabindex', '-1');
      } else {
        b.removeAttribute('aria-hidden');
        /* só a primeira pinça de cada card volta à ordem de leitura — a regra
           é a mesma de quando elas são montadas, ver o laço dos PONTOS */
        if (b.dataset.dup === '1') b.setAttribute('tabindex', '-1');
        else b.removeAttribute('tabindex');
      }
    });
  }
  aplica();
  if (ESTREITO.addEventListener) ESTREITO.addEventListener('change', aplica);
  else if (ESTREITO.addListener) ESTREITO.addListener(aplica);
})();

palco.addEventListener('keydown', function(e){
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown'){ e.preventDefault(); escreve(passo + 1); }
  if (k === 'ArrowLeft'  || k === 'ArrowUp'  ){ e.preventDefault(); escreve(passo - 1); }
  if (k === 'Home'){ e.preventDefault(); escreve(0); }
  if (k === 'End' ){ e.preventDefault(); escreve(N); }
});

escreve(0);
})();