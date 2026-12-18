/* ==========================================================================
   Hub WTC Tower (#ecossistema) — JS do componente, NÃO MODIFICADO fora do bloco OS DADOS.

   Carregue DEPOIS da <section>: ele lê getElementById no topo do arquivo.
   ========================================================================== */
(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   ─── DIMENSÃO DAS IMAGENS ───────────────────────────────────

   FUNDO (a foto aérea): 2880 × 1434 px, proporção 2,01.
   A conta aqui é slot no teto × 2, não × 3 como é a regra:
     palco no teto ......... 1440 px CSS
     × 2 (retina desktop) .. 2880 px  <- o master
     × 3 daria ............. 4320 px, ~2,25× os bytes
   Abri exceção porque esta foto entra a 42% de opacidade sob uma
   vinheta que fecha em 26% do raio: o detalhe que o ×3 compraria é
   exatamente o que o véu come. Mínimo aceitável: 1440 × 717.
   Enquadre com o prédio à direita do centro — o núcleo cobre a
   faixa central e a vinheta escurece tudo fora de 60% do raio.

   LOGO (dentro do disco branco): 280 × 280 px, quadrado.
     disco no teto ......... 112 unidades = 161 px CSS em palco 1440
     logo ocupa 46% dele ... 74 px CSS
     × 3 ................... 222 px → arredondei para 280
   PNG com alpha ou SVG. Fundo transparente: o disco já é branco.
   Mínimo: 160 × 160.

   ─── OS PONTOS ──────────────────────────────────────────────

   caixa : [x, y, largura, altura mínima] em unidades do palco
           (0..1000 na horizontal, 0..498 na vertical).
   liga  : [x,y] onde o feixe encosta no card.
   lado  : 'esq'  ícone à esquerda do texto
           'dir'  ícone à direita
           'topo' ícones em cima, texto embaixo e centralizado
   icones: um ou mais nomes de ICONES. Três é o teto — no card do
           meio eles ocupam 44% da largura.
   texto : HTML. <b> destaca, <span> vira a linha secundária.
   ============================================================ */
/* A FOTO É UM RECORTE, e o recorte foi medido, não estimado. O que existe no
   acervo é o slide ppt-32-villa-gavea-aereo.jpg (2001×1125), com barra de
   título, logos e moldura branca. Passando o slide por ffmpeg em escala de
   cinza e lendo a fração de pixels quase-brancos linha a linha, a foto começa
   exatamente em y=311 e termina em y=1108 — daí o crop 2000×798.

   Fica abaixo do mínimo do autor para retina de desktop (ele pede 2880 de
   largura; temos 2000), e acima do mínimo aceitável dele (1440×717). A perda
   é pequena aqui porque esta foto entra a 34% de opacidade sob uma vinheta
   que fecha em 26% do raio — o detalhe que o ×3 compraria é justamente o que
   o véu come. Registrado como dívida no DESIGN.md.

   O LOGO fica vazio de propósito. O arquivo da marca (assets/img/logo-wtc.svg)
   é o lockup horizontal 328×46, e o disco pede um quadrado de 280×280 — a
   marca deitada ficaria ilegível dentro de um círculo de 161px. O componente
   cai então no glifo de prédio que ele mesmo desenha, que é exatamente o que
   a referência do slide (inv-13) mostra dentro do círculo dourado. */
/* O FUNDO VIROU VÍDEO (23/08/2026).

   A foto aérea saiu e entrou `fundo-localizacao.mp4`: um anel de luz que
   cresce, gira e some, 13,6s a 24fps, em fundo PRETO CHAPADO.

   POR QUE `mix-blend-mode:screen` E NÃO SÓ UMA MÁSCARA. O quadro é preto com
   um traço aceso — em `screen`, preto é o elemento neutro (a + 0 = a), então o
   fundo do vídeo simplesmente não existe na composição e só a luz soma. Isso
   resolve a borda do retângulo na raiz, em vez de escondê-la. A máscara radial
   continua por cima como segunda linha: se um dia entrar um vídeo com fundo
   não-preto, ela é quem segura o corte.

   O ANEL É CENTRADO NO NÚCLEO, não no palco. Medido nos quadros de 5 a 10s,
   onde o anel está cheio: bbox x 430..845, y 154..585 num quadro de 1280×720,
   ou seja centro (637,5 / 369,5) contra o centro do quadro (640 / 360). O anel
   JÁ é concêntrico ao quadro — então basta centrar o vídeo no disco branco, e
   é isso que o CSS faz, com as mesmas duas linhas que posicionam o `.hub__nucleo`.

   O TAMANHO É GOVERNADO PELO RAIO DO ANEL, não pela largura do vídeo. `ANEL_R`
   é o raio que se quer na cena, em unidades do palco; a largura do vídeo sai
   dele. Assim, trocar o vídeo por outro só pede remedir `ANEL_NO_QUADRO`, e o
   enquadramento continua de pé. 170 não é chute: o núcleo está em cy=188 e o
   palco tem 498 de altura, então o maior anel que não estoura pelo topo tem
   raio 188 — 170 deixa 18 unidades de folga e dá um halo de 2× o raio do disco. */
const VIDEO = 'assets/video/fundo-localizacao.mp4';
const VIDEO_W = 1280, VIDEO_H = 720;
const ANEL_NO_QUADRO = 211 / 1280;   /* raio do anel como fração da largura do quadro */
const ANEL_R = 150;                  /* raio desejado, em unidades do palco (0..1000) */
/* 150 e não 170: com o cabeçalho agora POR CIMA da cena, o topo do anel passou
   a ser o teto do texto. Núcleo em cy=188, então o arco começa em y = 188−R.
   Em 170 isso dava y=18, e a faixa livre entre a navbar e o arco ficava com
   9px — o título caía em cima do traço aceso e sumia. Em 150 o arco começa em
   y=38 e a faixa vai a ~110px, que é o que o cabeçalho compacto ocupa. O halo
   continua bem maior que o disco (1,79× contra os 2,02× de antes). */

const FUNDO = '';        /* a foto aérea saiu; '' cai no skyline se não houver vídeo */
const LOGO  = '';        /* vazio: cai no glifo autoral. Ver acima. */
const FUNDO_W = 2000, FUNDO_H = 798;

/* Núcleo: centro e raio, medidos por perfil radial de 720 ângulos
   sobre a referência — não pelo bounding box, que vinha inflado
   pelo glow e me deu 74 de raio na primeira tentativa.
     centro do disco branco .. 964,5 / 388,7 px → 466 / 188
     aro externo ............. raio 175 px      → 84
   O aro em si vai de 144 a 175 px: 31 px de espessura, ou 17,7% do
   raio externo. Ver a máscara do .hub__aro. */
const NUCLEO = { cx:466, cy:188, r:84 };

/* A ORDEM DE REVELAÇÃO É HORÁRIA E SAI DO ÂNGULO — mas o ponto de
   PARTIDA é o primeiro deste array. Só isso se escolhe à mão.
   Começando no BRT (superior direito), o giro horário entrega
   exatamente a sequência pedida:
     Acesso imediato → Ao lado do principal → Encontro de alto fluxo
     → A 1 km do Anel Viário → Avenida Monumental
   Para mudar a sequência, mova o card de partida para o topo do
   array. Não existe número de ordem escrito em lugar nenhum. */
const PONTOS = [
  { caixa:[655,32,293,80],  liga:[655,100], lado:'dir',  icones:['brt'],
    texto:'<b>Acesso imediato</b><span>por largas avenidas e BRT (linha expressa).</span>' },

  { caixa:[655,260,246,80], liga:[655,295], lado:'esq',  icones:['shopping'],
    texto:'<b>Ao lado do principal</b><span>Shopping Center da Zona Sul.</span>' },

  { caixa:[344,359,245,117],liga:[466,359], lado:'topo', icones:['capelo','saude','casa'],
    texto:'<b>Encontro de alto fluxo</b><span>universidade, hub de saúde e áreas residenciais premium.</span>' },

  { caixa:[33,260,246,80],  liga:[279,295], lado:'dir',  icones:['anel'],
    texto:'<b>A 1 km do Anel Viário</b><span>Logística perfeita.</span>' },

  { caixa:[33,32,246,80],   liga:[279,100], lado:'esq',  icones:['via'],
    texto:'<b>Avenida Monumental</b><span>do Villa Gávea.</span>' }
];

/* Ícones autorais de traço. Nenhum pacote, nenhum SVG de banco.
   viewBox 24×24, stroke herdando currentColor: a cor sai do token,
   não de dentro do desenho. */
const ICONES = {
  via:     '<path d="M4 21 8 3M20 21 16 3M12 5v3M12 12v3M12 19v1"/>',
  brt:     '<path d="M3 21 7 3M21 21 17 3M12 4v3M12 11v3M12 18v2"/><rect x="9" y="9" width="6" height="8" rx="1.4"/>',
  anel:    '<path d="M3 8h18M3 16h18M7 5 4 8l3 3M17 13l3 3-3 3"/>',
  shopping:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/><path d="M10 12h4"/>',
  capelo:  '<path d="M12 4 2 9l10 5 10-5zM6 11.5V17c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/>',
  saude:   '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  casa:    '<path d="M3 11 12 4l9 7v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M10 21v-6h4v6"/>'
};

/* ---------- palco ---------- */
const palco  = document.getElementById('hub');
const svg    = document.getElementById('hub-svg');
const elPtos = document.getElementById('hub-pontos');
const nucleo = document.getElementById('hub-nucleo');
const elFundo= document.getElementById('hub-fundo');
const elLogo = document.getElementById('hub-logo');
const elDica = document.getElementById('hub-dica');
const N = PONTOS.length;
const SVGNS = 'http://www.w3.org/2000/svg';
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

palco.style.setProperty('--cx', NUCLEO.cx);
palco.style.setProperty('--cy', NUCLEO.cy);
palco.style.setProperty('--rr', NUCLEO.r);

/* ---------- fundo ---------- */
if (VIDEO){
  /* a largura sai do raio pedido: unidades de palco = ANEL_R / (fração do
     quadro que o anel ocupa). Escrita como custom property porque quem
     posiciona é o CSS, com as mesmas contas do núcleo. */
  palco.style.setProperty('--hub-video-w', (ANEL_R / ANEL_NO_QUADRO).toFixed(1));

  var v = document.createElement('video');
  v.className = 'hub__video';
  v.src = VIDEO;
  v.width = VIDEO_W; v.height = VIDEO_H;
  v.muted = true; v.loop = true; v.playsInline = true;
  v.setAttribute('muted','');            /* o atributo, além da propriedade:
                                            alguns navegadores só liberam o
                                            autoplay se ele estiver no HTML */
  v.setAttribute('playsinline','');
  v.preload = 'auto';
  v.setAttribute('aria-hidden','true');
  /* SEM `autoplay`: quem manda tocar é o IntersectionObserver lá embaixo. Numa
     apresentação a pessoa pode entrar por âncora no meio da página, e um vídeo
     de 5 MB decodificando fora da tela é banda e bateria por nada. */
  v.addEventListener('error', function(){ elFundo.innerHTML = skyline(); });
  elFundo.appendChild(v);

  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (REDUZ){
    /* sem movimento: congela num quadro em que o anel está CHEIO (medido entre
       5 e 10s). Parar no 0 deixaria a cena preta — o repouso desta peça é o
       anel aceso, não a ausência dele. */
    v.addEventListener('loadedmetadata', function(){
      try { v.currentTime = Math.min(7, (v.duration || 8) - 0.1); } catch(e){}
    }, { once:true });
  } else if ('IntersectionObserver' in window){
    /* toca ao entrar, pausa ao sair. Não zera o currentTime na saída: voltar à
       seção deve continuar de onde estava, não recomeçar com a tela preta. */
    new IntersectionObserver(function(ent){
      ent.forEach(function(x){
        if (x.isIntersecting){
          var p = v.play();
          if (p && p.catch) p.catch(function(){ /* autoplay barrado: fica o quadro */ });
        } else {
          try { v.pause(); } catch(e){}
        }
      });
    }, { threshold: .12 }).observe(palco);
  } else {
    var p0 = v.play(); if (p0 && p0.catch) p0.catch(function(){});
  }
} else if (FUNDO){
  /* width/height declarados: sem eles, lazy numa img de container
     absoluto cria caixa de altura zero — o navegador nunca a
     considera perto da tela e ela nunca carrega. Some sem erro. */
  elFundo.innerHTML = '<img src="'+FUNDO+'" alt="" width="'+FUNDO_W+'" height="'+FUNDO_H+
                      '" decoding="async" fetchpriority="high">';
  elFundo.firstChild.addEventListener('error', function(){ elFundo.innerHTML = skyline(); });
} else {
  elFundo.innerHTML = skyline();
}

/* skyline autoral para o arquivo abrir sozinho sem foto nenhuma.
   As alturas saem de um gerador com semente fixa: o desenho é
   sempre o mesmo, mas não foi digitado torre a torre. */
function skyline(){
  let h = 2166136261;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  let t = '';
  for (let i=0;i<46;i++){
    const w = 1.4 + rnd()*2.8;
    const x = (i/46)*104 - 2 + rnd()*1.2;
    const alt = 8 + rnd()*30;
    t += '<rect x="'+x.toFixed(2)+'" y="'+(100-alt).toFixed(2)+'" width="'+w.toFixed(2)+
         '" height="'+alt.toFixed(2)+'" fill="#12150F" opacity="'+(0.4+rnd()*0.5).toFixed(2)+'"/>';
    for (let j=0;j<Math.floor(alt/3.2);j++){
      if (rnd() > .62) continue;
      t += '<rect x="'+(x+w*.24).toFixed(2)+'" y="'+(100-alt+2+j*3.2).toFixed(2)+
           '" width="'+(w*.5).toFixed(2)+'" height=".9" fill="var(--hub-acc)" opacity="'+
           (0.1+rnd()*0.3).toFixed(2)+'"/>';
    }
  }
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+
    '<rect width="100" height="100" fill="#0B0C0A"/>'+
    '<rect width="100" height="100" fill="url(#hub-ceu)"/>'+
    '<defs><linearGradient id="hub-ceu" x1="0" y1="0" x2="0" y2="1">'+
      '<stop offset="0" stop-color="#1A1D16"/><stop offset="1" stop-color="#080907"/>'+
    '</linearGradient></defs>' + t + '</svg>';
}

/* ---------- logo ----------
   O DESENHO DA TORRE SAIU DO DOM (24/08/2026 — correção 11 do roteiro): no
   lugar dele o núcleo passou a mostrar a marca quadrada do WTC, que vem em
   duas polaridades direto no index.html. Este bloco continua aqui porque o
   fallback ainda serve se alguém devolver o `#hub-logo`; a guarda é o que
   impede o `innerHTML` em `null` agora que o elemento não existe. */
if (elLogo) elLogo.innerHTML = LOGO
  ? '<img src="'+LOGO+'" alt="" width="280" height="280" decoding="async">'
  : '<svg viewBox="0 0 48 44" aria-hidden="true">'+
      '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+
      '<path d="M15 42V14l9-6 9 6v28"/><path d="M9 42V24l6-4M39 42V24l-6-4"/>'+
      '<path d="M20 20h8M20 26h8M20 32h8"/></g></svg>';

/* ============================================================
   FEIXES
   Cada ligação é um leque de 3 fios: um quente no meio e dois de
   rastro. Eles saem quase do mesmo ponto na borda do aro e ABREM
   no destino — é isso que dá a leitura de energia projetada, em vez
   de três linhas paralelas, que leem como cabo.
   ============================================================ */
function leque(de, ate, abertura){
  const vx = ate[0]-de[0], vy = ate[1]-de[1];
  const d  = Math.hypot(vx,vy) || 1;
  const ux = vx/d, uy = vy/d;
  /* o fio nasce na BORDA do aro, não no centro: saindo do centro ele
     atravessaria o disco branco por baixo e apareceria cruzando o
     logo em telas onde o disco é semitransparente */
  const ox = de[0] + ux*NUCLEO.r*.94, oy = de[1] + uy*NUCLEO.r*.94;
  const px = -uy, py = ux;   /* perpendicular */
  return [-1,0,1].map(function(k){
    /* ABRE NA ORIGEM, CONVERGE NO DESTINO — não o contrário.
       Medido na referência: os fios saem espalhados na borda do aro
       e se encontram num ponto só no card. Feito ao contrário (leque
       abrindo no destino) o desenho lê como cabo se ramificando, que
       é o oposto de energia projetada num alvo. */
    const sx = ox + px*k*abertura, sy = oy + py*k*abertura;
    /* uma curva rasa, não uma reta: a reta pura ficava dura e os três
       fios viravam um triângulo chapado. O controle sai 5% da
       distância na perpendicular, no sentido do próprio fio. */
    const mx = (sx+ate[0])/2 + px*k*d*.05, my = (sy+ate[1])/2 + py*k*d*.05;
    return { d:'M'+sx.toFixed(1)+' '+sy.toFixed(1)+
                'Q'+mx.toFixed(1)+' '+my.toFixed(1)+' '+ate[0].toFixed(1)+' '+ate[1].toFixed(1),
             k:k };
  });
}

/* ============================================================
   ORDEM HORÁRIA — calculada, não digitada.

   A sequência de revelação sai do ÂNGULO de cada ponto em volta do
   núcleo, girando no sentido horário a partir do primeiro item do
   array. Quem escreve os dados escolhe por onde começa (põe esse
   ponto em primeiro) e o resto se ordena sozinho.

   Digitar a ordem à mão seria a armadilha nº 1 do padrão: bastaria
   mover um card de lugar na tela para a energia sair fora de ordem,
   e nada no código reclamaria.

   atan2 cresce no sentido horário porque em coordenadas de tela o Y
   aponta para baixo — o mesmo giro que seria anti-horário na
   matemática do colégio.
   ============================================================ */
const ang = p => Math.atan2(p.liga[1]-NUCLEO.cy, p.liga[0]-NUCLEO.cx);
const ang0 = PONTOS.length ? ang(PONTOS[0]) : 0;
const TAU = Math.PI*2;
const ORDEM = PONTOS
  .map(function(p,i){ return { p:p, i:i, giro:((ang(p)-ang0)%TAU+TAU)%TAU }; })
  .sort(function(a,b){ return a.giro - b.giro; });

ORDEM.forEach(function(o,ordem){
  const p = o.p, i = ordem;
  /* 11 unidades de abertura na borda do aro: em 6 os três fios colam
     e viram um só; em 18 o leque encosta no leque vizinho — com 5
     pontos em volta de um núcleo de raio 74 os setores têm 72° de
     folga e não sobra margem. */
  const fios = leque([NUCLEO.cx,NUCLEO.cy], p.liga, 11);
  fios.forEach(function(f){
    /* o fio do meio é desenhado TRÊS vezes, do mais largo e apagado
       ao mais fino e claro: é assim que a luz cai com a distância do
       eixo. Os laterais são rastro e levam uma camada só. */
    const camadas = f.k === 0 ? ['halo','medio','centro','pulso'] : ['lado'];
    camadas.forEach(function(nome){
      const el = document.createElementNS(SVGNS,'path');
      el.setAttribute('class','hub__fio hub__fio--' + nome);
      el.setAttribute('d', f.d);
      el.style.setProperty('--i', i);
      svg.appendChild(el);
      /* comprimento medido UMA vez, na montagem: o CSS deriva o
         dashoffset a partir dele e o JS não volta a tocar no fio */
      el.style.setProperty('--hub-len', el.getTotalLength().toFixed(1));
    });
  });

  const [x,y,w,h] = p.caixa;
  const card = document.createElement('article');
  card.className = 'hub__ponto';
  card.style.setProperty('--i', i);
  card.style.setProperty('--x', x); card.style.setProperty('--y', y);
  card.style.setProperty('--w', w); card.style.setProperty('--h', h);
  /* vetor unitário núcleo→card: o card entra empurrado na direção
     em que a energia chegou nele */
  const vx = p.liga[0]-NUCLEO.cx, vy = p.liga[1]-NUCLEO.cy;
  const d = Math.hypot(vx,vy) || 1;
  card.style.setProperty('--dx', (vx/d).toFixed(3));
  card.style.setProperty('--dy', (vy/d).toFixed(3));
  card.dataset.lado = p.lado;

  const icones = '<span class="hub__icones" aria-hidden="true">' +
    p.icones.map(function(nome){
      return '<svg class="hub__icone" viewBox="0 0 24 24">' + (ICONES[nome]||'') + '</svg>';
    }).join('') + '</span>';
  card.innerHTML = icones + '<p class="hub__texto">' + p.texto + '</p>';
  elPtos.appendChild(card);

  const m = document.createElement('span');
  m.className = 'hub__marcador';
  m.style.setProperty('--i', i);
  m.style.setProperty('--mx', p.liga[0]);
  m.style.setProperty('--my', p.liga[1]);
  m.setAttribute('aria-hidden','true');
  elPtos.appendChild(m);
});

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   ============================================================ */
let passo = 0;

function escreve(p){
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--hub-passo', passo);
  palco.style.setProperty('--hub-fim', passo >= N ? 1 : 0);

  const fim = passo >= N;
  nucleo.setAttribute('aria-label', fim ? 'Recomeçar' : 'Revelar próximo ponto');
  /* aria-live no elemento errado anuncia a cada quadro; aqui o texto
     só muda no clique, então o próprio botão carrega o estado */
  elDica.textContent = fim ? 'Toque para recomeçar' : 'Toque no centro para revelar';
}

function avanca(){
  escreve(passo >= N ? 0 : passo + 1);
  if (reduzido.matches) return;
  /* reinicia a onda: remove o atributo, força o navegador a
     recalcular, devolve. O offsetWidth é leitura de layout
     deliberada — acontece UMA vez por clique, nunca por quadro. */
  nucleo.dataset.pulsa = '0';
  void nucleo.offsetWidth;
  nucleo.dataset.pulsa = '1';
}

/* CALA NO MODO APRESENTAÇÃO — ver o bloco equivalente em js/rotas.js, que
   explica a auditoria inteira. Aqui a lâmina virou uma parada com cascata
   (js/presentation-mode.js), e o núcleo continuava avançando um ponto por
   clique: o gesto de passar de lâmina desfazia a cascata que a chegada tinha
   acabado de tocar. */
nucleo.addEventListener('click', function(){
  if (document.documentElement.classList.contains('pmode-active')) return;
  avanca();
});
palco.addEventListener('keydown', function(e){
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown'){ e.preventDefault(); if (passo < N) avanca(); }
  if (k === 'ArrowLeft'  || k === 'ArrowUp'  ){ e.preventDefault(); escreve(passo - 1); }
  if (k === 'Home'){ e.preventDefault(); escreve(0); }
  if (k === 'End' ){ e.preventDefault(); escreve(N); }
});

/* ============================================================
   A PORTA — mesma história do Villa Gávea: a seção agora trava e
   revela um ponto por rolagem (js/secao-passos.js), e de fora se
   chama o mesmo `escreve` que o núcleo chama no clique. Uma fonte
   da verdade, uma porta.
   ============================================================ */
/* ============================================================
   CASCATA — acende os cinco de uma vez, em fila  (25/08/2026)

   Chamada pelo passador de slide (ver `#ecossistema` em
   js/presentation-mode.js). Não substitui `escreve`: é `escreve` duas vezes,
   com um recálculo de layout no meio.

   O `void palco.offsetWidth` NÃO É SUPERSTIÇÃO. Sem ele o navegador junta as
   duas escritas do mesmo quadro e vê uma só — `--hub-passo` sai de N para N, e
   não há mudança nenhuma para transicionar. A leitura de layout obriga o
   estilo do estado zero a existir, e é dele que a transição parte. É a mesma
   mecânica do `avanca` logo acima, e a de `formasCena.entra`.

   `escreve(0)` antes: sem voltar ao zero não há de onde animar. Quem chega na
   lâmina pela segunda vez veria os cards já postos.
   ============================================================ */
function cascata(){
  palco.classList.remove('hub--cascata');
  escreve(0);
  void palco.offsetWidth;
  palco.classList.add('hub--cascata');
  escreve(N);
}

window.__hubWtc = {
  escreve: escreve,
  cascata: cascata,
  passo:   () => passo,
  total:   N
};

escreve(0);
})();