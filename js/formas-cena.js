/* ==========================================================================
   FORMAS DE CENA — motor (integrado em 25/08/2026)

   Arquivo do componente, de components/formas/formas cenas/formas-cena.html,
   com UMA adição no fim: o conjunto `pontual`, para as seções cheias. O resto
   é o original, e o PROMPT-FORMAS.md de lá é quem explica o algoritmo.

   POR QUE ELE NÃO FOI REESCRITO: o motor mede o conteúdo real da seção e
   escolhe onde há espaço livre. Quem mexe nele sem refazer a simulação dos
   sete cenários troca uma garantia por um palpite.
   ========================================================================== */
(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   AS POSIÇÕES NÃO SÃO DECLARADAS, e essa é a mudança que importa.
   O autor diz a ZONA de preferência; o motor mede o conteúdo real da
   seção e escolhe o lugar livre mais próximo dela. A mesma forma cai
   em lugares diferentes em seções diferentes, porque o texto está em
   lugares diferentes.

   Cada forma é uma linha:

     w    : largura, em % do overlay
     r    : proporção (largura ÷ altura). 1 é quadrado.
     tipo : 'cheio' ou 'linha'
     cor  : 'laranja' ou 'branco'
     zona : de onde ela GOSTARIA de ficar perto. Um dos nove:
            'topo-esq'  'topo'    'topo-dir'
            'esq'       'centro'  'dir'
            'baixo-esq' 'baixo'   'baixo-dir'
     lado : de onde ela entra. 'esq', 'dir', ou 'auto' — auto escolhe
            a borda mais próxima do lugar onde ela pousou, que é o
            caminho mais curto e o que menos atravessa a cena.

   A ORDEM DO ARRAY É A ORDEM DA ENTRADA, com 110ms entre uma e a
   seguinte. E também a ordem de PRIORIDADE na busca: a primeira
   escolhe o melhor lugar da zona dela, e as seguintes desviam do que
   já foi ocupado.

   As proporções vieram das capturas: 1,43 · 1,56 · 2,15 · 0,99.
   Nenhuma é 16/9 nem 4/3 — são retângulos de diagramação, e é isso
   que os faz parecer marcação de layout em vez de moldura de foto.
   ============================================================ */
const CONJUNTOS = {
  hero: [
    { w:20, r:2.93, tipo:'cheio', cor:'laranja', zona:'topo-dir', lado:'auto' },
    { w:10, r:1.35, tipo:'linha', cor:'laranja', zona:'esq',      lado:'auto' },
    { w:16, r:2.15, tipo:'linha', cor:'branco',  zona:'baixo-esq',lado:'auto' },
    { w: 5, r:0.99, tipo:'linha', cor:'branco',  zona:'dir',      lado:'auto' }
  ],

  apoio: [
    { w:13, r:1.43, tipo:'cheio', cor:'laranja', zona:'esq',       lado:'auto' },
    { w:16, r:2.15, tipo:'linha', cor:'branco',  zona:'baixo-esq', lado:'auto' },
    { w: 6, r:0.99, tipo:'linha', cor:'laranja', zona:'topo-dir',  lado:'auto' }
  ],

  /* PONTUAL — duas formas, para seção cheia (adicionado na integração).

     A anatomia tem sete cards e uma fotografia de borda a borda; a órbita das
     esferas ocupa o palco inteiro com doze selos girando. Nas duas, o conjunto
     `apoio` pediria três lugares livres que não existem — e o motor, corretamente,
     deixaria formas de fora avisando no console.

     Pedir menos é melhor que pedir três e receber uma: o que sobra de `apoio`
     numa seção cheia é a primeira forma da lista, sempre a mesma, sempre no
     mesmo canto. Duas formas escolhidas para caber leem como composição; uma
     sobrevivente lê como sobra.

     As duas são de CONTORNO, sem preenchida: numa cena densa, um bloco cheio
     compete com o conteúdo mesmo respeitando a distância mínima. */
  pontual: [
    { w: 7, r:0.99, tipo:'linha', cor:'laranja', zona:'topo-dir', lado:'auto' },
    { w:12, r:2.15, tipo:'linha', cor:'branco',  zona:'baixo-esq', lado:'auto' }
  ]
};

/* o ponto de referência de cada zona, em % do overlay */
const ZONAS = {
  'topo-esq':[15,15], 'topo':[50,12],   'topo-dir':[85,15],
  'esq':     [12,50], 'centro':[50,50], 'dir':     [88,50],
  'baixo-esq':[15,85],'baixo':[50,88],  'baixo-dir':[85,85]
};

/* a busca varre uma grade. 48×32 numa seção de 1440×700 dá células
   de 30×22px: fino o bastante para achar frestas entre um título e
   um parágrafo, grosso o bastante para os 1.536 testes por forma
   serem instantâneos. */
const COLS = 48, ROWS = 32;

/* ============================================================
   O MOTOR
   ============================================================ */

/* O que conta como conteúdo a ser respeitado: qualquer elemento que
   tenha texto próprio, mais imagens, vídeos, svg e canvas.
   Percorro os DESCENDENTES e fico com os folhas de texto — pegar só
   os filhos diretos daria um retângulo gigante que engole a seção
   inteira, e nenhuma forma caberia em lugar nenhum. */
function obstaculos(overlay, pai){
  const cx = overlay.getBoundingClientRect();
  if (!cx.width || !cx.height) return [];
  const fora = [];
  pai.querySelectorAll('*').forEach(function(el){
    if (el === overlay || overlay.contains(el)) return;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return;

    const midia = /^(IMG|PICTURE|VIDEO|SVG|CANVAS)$/.test(el.tagName);
    /* "texto próprio" = tem nó de texto direto não vazio. Um <div>
       que só contém outros elementos não é obstáculo por si; quem é
       obstáculo é o <p> lá dentro. */
    let proprio = false;
    for (const n of el.childNodes)
      if (n.nodeType === 3 && n.nodeValue.trim()) { proprio = true; break; }
    if (!midia && !proprio) return;

    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    fora.push({
      x: (r.left - cx.left) / cx.width * 100,
      y: (r.top  - cx.top ) / cx.height * 100,
      w: r.width  / cx.width  * 100,
      h: r.height / cx.height * 100
    });
  });
  return fora;
}

function monta(el){
  const set = CONJUNTOS[el.dataset.set];
  if (!set){
    /* nome errado no data-set não pode virar um overlay vazio e mudo:
       quem escreveu precisa saber por que nada apareceu */
    console.warn('[formas] conjunto "' + el.dataset.set + '" não existe. ' +
                 'Disponíveis: ' + Object.keys(CONJUNTOS).join(', '));
    return;
  }

  /* o overlay é absoluto: sem pai posicionado ele escapa para o
     ancestral posicionado mais próximo e cobre meia página. Promover
     é menos surpreendente do que falhar em silêncio. */
  const pai = el.parentElement;
  if (pai && getComputedStyle(pai).position === 'static') pai.style.position = 'relative';

  const cs = getComputedStyle(el);
  const num = (n,d) => parseFloat(cs.getPropertyValue(n)) || d;
  const margem = num('--fmz-margem',3.5), respiro = num('--fmz-respiro',2.6);
  const folga  = num('--fmz-folga',6);

  const cx = el.getBoundingClientRect();
  /* a proporção do overlay converte % de largura em % de altura: uma
     margem de 3,5% da largura precisa valer o MESMO tanto de pixels
     na vertical, senão a composição fica torta em seção larga e
     baixa. */
  const k = cx.height ? (cx.width / cx.height) : 1;
  /* TETO de 10% na margem e no respiro verticais. A conversão por
     proporção mantém a margem com o mesmo tanto de PIXELS nos dois
     eixos, que é o certo em seção de proporção normal. Mas numa
     seção de 1920×420 (proporção 4,57) ela vira 16% da altura em
     cima e embaixo: 32% da altura útil comidos por margem, e a maior
     forma do conjunto passa a disputar espaço com ela mesma.
     10% é onde a margem ainda se lê como margem e sobram 80% de
     altura para compor. */
  const mY = Math.min(margem * k, 10), rY = Math.min(respiro * k, 7);

  /* ---------- o mapa de ocupação ----------
     Uma célula é proibida se toca conteúdo (mais o respiro) ou se cai
     na margem. Marco tudo de uma vez e depois só consulto. */
  const proibido = new Uint8Array(COLS * ROWS);
  const cw = 100 / COLS, ch = 100 / ROWS;
  const marca = (x,y,w,h) => {
    const c0 = Math.max(0, Math.floor(x / cw)), c1 = Math.min(COLS-1, Math.ceil((x+w) / cw));
    const r0 = Math.max(0, Math.floor(y / ch)), r1 = Math.min(ROWS-1, Math.ceil((y+h) / ch));
    for (let r=r0; r<=r1; r++) for (let c=c0; c<=c1; c++) proibido[r*COLS+c] = 1;
  };
  /* as quatro margens. As de cima e de baixo usam mY, as dos lados
     usam margem — e a de cima usava `margem` por engano, o que
     deixava a faixa superior menor que a inferior. Numa seção de
     proporção 4,57 a diferença era de 6,5% da altura, e uma forma
     pousava acima do limite. */
  marca(-5, -5, 110, mY + 5);        marca(-5, 100 - mY, 110, mY + 5);
  marca(-5, -5, margem + 5, 110);    marca(100 - margem, -5, margem + 5, 110);
  /* o conteúdo, inflado pelo respiro */
  const obst = obstaculos(el, pai);
  obst.forEach(o => marca(o.x - respiro, o.y - rY, o.w + respiro*2, o.h + rY*2));

  const livre = (x,y,w,h) => {
    if (x < 0 || y < 0 || x+w > 100 || y+h > 100) return false;
    const c0 = Math.floor(x / cw), c1 = Math.min(COLS-1, Math.floor((x+w-0.01) / cw));
    const r0 = Math.floor(y / ch), r1 = Math.min(ROWS-1, Math.floor((y+h-0.01) / ch));
    for (let r=r0; r<=r1; r++) for (let c=c0; c<=c1; c++) if (proibido[r*COLS+c]) return false;
    return true;
  };

  /* ---------- coloca cada forma ----------
     Varro a grade inteira e fico com a posição livre mais PRÓXIMA do
     ponto da zona pedida. Varrer tudo e escolher o melhor, em vez de
     parar no primeiro que couber, é o que faz a forma ficar onde o
     autor pediu quando há espaço lá, e migrar suavemente quando não
     há — em vez de saltar para o outro canto. */
  const postas = [];
  set.forEach(function(f){
    const h = f.w / f.r * k;                    /* altura em % da ALTURA do overlay */
    const alvo = ZONAS[f.zona] || ZONAS.centro;
    let melhor = null, dist = Infinity;
    for (let r=0; r<ROWS; r++){
      for (let c=0; c<COLS; c++){
        const x = c*cw, y = r*ch;
        if (!livre(x,y,f.w,h)) continue;
        const dx = (x + f.w/2) - alvo[0], dy = (y + h/2) - alvo[1];
        const d = dx*dx + dy*dy;
        if (d < dist){ dist = d; melhor = {x,y,h}; }
      }
    }
    if (!melhor){
      /* uma forma decorativa a menos é melhor que uma em cima do
         texto. Avisa para quem escreveu poder folgar a composição. */
      console.warn('[formas] sem espaço livre para uma forma de ' + f.w +
                   '% na zona "' + f.zona + '" — ela não foi montada.');
      return;
    }
    /* o lugar ocupado vira obstáculo para as próximas: duas formas
       encostadas leem como uma forma só, mal desenhada */
    marca(melhor.x - respiro, melhor.y - rY, f.w + respiro*2, melhor.h + rY*2);
    postas.push({ f:f, x:melhor.x, y:melhor.y, h:melhor.h });
  });

  /* ---------- monta ----------
     Uma string, um innerHTML: montar os nós com createElement dispara
     uma inserção por nó; assim é uma só. */
  const debug = el.dataset.debug === '1'
    ? obst.map(o => '<i class="fmz__o" style="--x:'+o.x.toFixed(2)+';--y:'+o.y.toFixed(2)+
                    ';--w:'+o.w.toFixed(2)+';--h:'+o.h.toFixed(2)+'"></i>').join('')
    : '';

  el.innerHTML = debug + postas.map(function(p,i){
    const f = p.f;
    /* lado 'auto': entra pela borda mais próxima de onde pousou. É o
       caminho mais curto, e o que menos atravessa a cena por cima do
       conteúdo — atravessar seria contrariar a mesma regra, só que
       durante a animação em vez de no fim dela. */
    const dir = f.lado === 'auto' ? (p.x + f.w/2 > 50) : (f.lado === 'dir');
    const curso = (dir ? (100 - p.x) : (p.x + f.w)) + folga;
    return '<i class="fmz__f fmz__f--' + f.tipo + ' fmz__f--' + f.cor + '"' +
           ' style="--i:' + i + ';--x:' + p.x.toFixed(2) + ';--y:' + p.y.toFixed(2) +
           ';--w:' + f.w + ';--h:' + p.h.toFixed(2) +
           ';--curso:' + curso.toFixed(1) +
           ';--lado:' + (dir ? 1 : -1) + '"></i>';
  }).join('');

  el.setAttribute('aria-hidden','true');   /* decoração pura: um leitor de
     tela anunciando retângulos vazios é ruído que impede a pessoa de
     chegar no que importa */

  /* DOIS requestAnimationFrame antes de ligar a classe. Um só não
     basta: as formas acabaram de entrar no DOM e o navegador ainda
     não computou estilo para elas — a transição não tem estado
     inicial de onde partir, e elas aparecem já no lugar, sem
     deslizar. É o bug clássico de "a animação não roda na primeira
     vez". */
  requestAnimationFrame(function(){
    requestAnimationFrame(function(){ el.classList.add('fmz--vivo'); });
  });
}

/* ---------- entrada por visibilidade, não por scroll ----------
   Cascata de CSS custa zero por quadro; amarrar ao scroll obrigaria
   a pessoa a rolar devagar para ver a entrada acontecer.
   threshold .25: com 0 as formas entram quando o primeiro pixel da
   seção aparece, e numa seção alta a coreografia inteira acontece
   antes de a pessoa ver a cena. */
const io = new IntersectionObserver(function(ent, obs){
  ent.forEach(function(x){
    if (!x.isIntersecting) return;
    obs.unobserve(x.target);
    /* o mesmo marcador que o `acendeTudo` usa: os dois caminhos montam a
       mesma coisa, e o segundo a chegar não pode montar de novo. */
    if (x.target.dataset.montado) return;
    x.target.dataset.montado = '1';
    monta(x.target);
  });
}, { threshold:.25 });

/* ---------- recalcular quando a seção muda de tamanho ----------
   O texto reflui e os lugares livres mudam de lugar. Recalculo com
   180ms de espera: durante um arrasto de janela chegam dezenas de
   eventos, e recalcular em todos travaria a página.
   As formas são reposicionadas SEM reanimar — a classe --vivo
   continua lá, então elas deslizam para o lugar novo em vez de
   entrar de fora outra vez. */
const espera = new WeakMap();
const ro = new ResizeObserver(function(ent){
  ent.forEach(function(x){
    const el = x.target;
    if (!el.classList.contains('fmz--vivo')) return;
    clearTimeout(espera.get(el));
    espera.set(el, setTimeout(function(){
      const vivo = el.classList.contains('fmz--vivo');
      monta(el);
      if (vivo) el.classList.add('fmz--vivo');
    }, 180));
  });
});

function ligar(raiz){
  (raiz || document).querySelectorAll('.fmz:not([data-pronto])').forEach(function(el){
    el.dataset.pronto = '1';
    io.observe(el);
    ro.observe(el);
  });
}
ligar();
/* ==========================================================================
   ACENDER TUDO — para o modo apresentação  (adicionado na integração)

   A entrada das formas depende de um IntersectionObserver, e em apresentação
   observador não é confiável: o salto de lâmina é `scrollTo` mais tween, e
   seção atravessada no meio do caminho pode nunca intersectar. Foi assim que
   os textos sumiram em 25/08/2026.

   Aqui a falha seria menos grave — decoração que não aparece é decoração que
   não aparece —, mas a lâmina ficaria diferente de si mesma conforme o caminho
   que a pessoa fez para chegar nela, e isso é pior que não ter forma nenhuma.

   `ligar` NÃO SERVE AQUI, e vale dizer por quê: ele só registra os
   observadores. Quem mede a seção e cria as formas é `monta`, e é ele que
   precisa acontecer para a lâmina ter decoração ao chegar.

   `data-montado` é o guarda contra montar duas vezes — `monta` escreve as
   formas no overlay, e chamá-lo de novo duplicaria tudo. Ele é escrito mesmo
   quando NENHUMA forma coube (seção cheia, comportamento correto do motor),
   senão cada entrada no modo apresentação refaria a medição inteira de uma
   seção que já respondeu "não cabe". */
function acendeTudo(){
  document.querySelectorAll('.fmz').forEach(function(el){
    if (!el.dataset.montado){
      el.dataset.montado = '1';
      io.unobserve(el);          /* não deixar o observador montar de novo */
      monta(el);                 /* `monta` liga o `fmz--vivo` sozinho, em rAF */
      return;
    }
    el.classList.add('fmz--vivo');
  });
}

/* ==========================================================================
   ENTRAR NUMA SEÇÃO — a versão ANIMADA, para o modo apresentação

   `acendeTudo` monta as dezenove de uma vez e serve ao modo captura, onde o que
   se quer é o quadro final. Em apresentação isso estava errado: as formas
   apareciam JÁ NO LUGAR, e a peça inteira existe para elas ENTRAREM.

   `entra` faz o que o IntersectionObserver faz no modo site, só que com o
   gatilho certo para lá: quem avisa é o motor do deck, na chegada da lâmina.
   Observador não serve em apresentação — o salto é `scrollTo` mais tween, e
   seção atravessada no caminho pode nunca intersectar.

   DUAS SITUAÇÕES, e as duas terminam animando:

     nunca montada  ->  `monta` mede, cria as formas e liga a classe em rAF
     já montada     ->  tira a classe, força o layout, devolve. Sem o
                        `offsetWidth` no meio o navegador agrupa as duas
                        escritas e a transição não recomeça — é a mesma
                        mecânica do `toca` em js/texto-motion.js.
   ========================================================================== */
function entra(raiz){
  (raiz || document).querySelectorAll('.fmz').forEach(function(el){
    if (!el.dataset.montado){
      el.dataset.montado = '1';
      io.unobserve(el);
      monta(el);
      return;
    }
    el.classList.remove('fmz--vivo');
    void el.offsetWidth;
    el.classList.add('fmz--vivo');
  });
}

window.formasCena = { ligar: ligar, acendeTudo: acendeTudo, entra: entra };
})();
