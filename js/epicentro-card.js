/* ==========================================================================
   Epicentro — card wireframe (#epicentro). JS do componente de
   components/Epicentro/Epicentro-wireframe-card, integrado em 23/08/2026.

   Fora do bloco OS DADOS, três mudanças e só elas:
     · a <img> virou <video> (o fundo agora é o render em movimento);
     · a entrada deixou de ser "a seção apareceu" e passou a ser "o vídeo
       COMEÇOU A TOCAR" — com rede de segurança, ver o bloco lá embaixo;
     · window.__epicentro, para o pin de rolagem e o passador de slide.

   Carregue DEPOIS da <section class="wf">: ele faz getElementById no topo.
   ========================================================================== */

(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   ─── A FOTO ─────────────────────────────────────────────────

   DIMENSÃO: 2880 × 1735 px (proporção 1,66).
     palco no teto ........ 1440 px CSS
     × 2 (retina desktop) . 2880 px  <- o master
   Medido em pixels reais de exibição:
     1920×946 dpr1 ......... 1440 × 868
     1536×750 @125% ........ 1536 × 926
     MacBook retina dpr2 ... 2880 × 1735   <- pior caso
     390×844 dpr3 .......... 1170 × 705
   Mínimo aceitável: 1536 × 926.
   ENQUADRAMENTO: o véu escurece o lado esquerdo até 86%, porque é
   onde o texto vive. Ponha o assunto da foto à DIREITA do centro —
   o que ficar à esquerda vai sumir sob a cortina.

   ─── A MOLDURA ──────────────────────────────────────────────

   LINHAS: [x, y, comprimento, 'h'|'v', 'forte'|'fraca'] em unidades
   do palco (0..1000 na horizontal, 0..602 na vertical).

   Duas coisas para não estragar ao editar:
     · elas NÃO fecham nos cantos. Cada uma ultrapassa o card entre
       53 e 104 unidades, e cada ponta tem sobra diferente. Alinhar
       tudo transforma marcação de planta em moldura de quadro.
     · o par paralelo fica a ~21 unidades (medi 22,1 · 21,2 · 21,2).
   ============================================================ */
/* A FOTO VIROU VÍDEO (23/08/2026).

   `Epicentro-wireframe-card.mp4` — 1280×720, 5,04s a 24fps: o mesmo render
   dividido da lâmina de origem (Investor p10), com um travelling lento. Ele
   entra DENTRO do `.wf__foto`, no lugar da <img>, e não como fundo da seção:
   assim o `.wf__veu` continua fazendo o que foi desenhado para fazer, e a peça
   segue sendo uma caixa só.

   O VÍDEO É 16:9 E O PALCO AGORA TAMBÉM — por isso não há corte. Foi essa a
   razão de mexer na proporção do palco (ver o bloco PALCO no CSS).

   ATENÇÃO AO CONTRASTE: este render é CLARO (o PROMPT do componente, seção 6,
   foi calibrado sobre foto NOTURNA de mediana 19). Os números refeitos estão
   no bloco de tokens do CSS. Trocar o vídeo por outro obriga a refazer a conta.

   ─── A MOLDURA, RECONVERTIDA ────────────────────────────────

   LINHAS: [x, y, comprimento, 'h'|'v', 'forte'|'fraca'] em unidades do palco
   (0..1000 na horizontal, 0..562,5 na vertical).

   Todo `y` e todo comprimento de linha VERTICAL foi multiplicado por
   562,5/602 = 0,934385, a razão entre a altura nova e a antiga do palco. Os
   `x` e os comprimentos HORIZONTAIS não mudam. Assim a moldura ocupa a mesma
   fração do palco que ocupava na referência, e as duas propriedades que o
   PROMPT manda não estragar continuam valendo:
     · as linhas NÃO fecham nos cantos (a sobra de cada ponta foi reescalada
       junto, então continua diferente entre elas);
     · o par paralelo continua a ~21 unidades na horizontal e a ~19,8 na
       vertical, que é o mesmo 21 reescalado.
   ============================================================ */
const VIDEO   = 'assets/video/Epicentro-wireframe-card.mp4';
const VIDEO_W = 1280, VIDEO_H = 720;

const FOTO = '';        /* sem foto: quem preenche o palco é o vídeo */
const FOTO_W = 2880, FOTO_H = 1735;

const CARD = { x:104.2, y:68.49, w:791.6, h:404.50 };

/* ============================================================
   O WIREFRAME ENCOLHEU (23/08/2026)

   O card ocupava 79% da largura do palco e 72% da altura. Numa tela de
   apresentação isso é quase a cena inteira: sobrava uma faixa fina de foto de
   cada lado, e a peça deixava de ser "um card sobre o escritório" para ser
   "um painel com um pouco de escritório em volta".

   NÃO DÁ PARA ENCOLHER SÓ O CARD. As linhas do wireframe SÃO a moldura dele —
   `LINHAS` traz uma horizontal em y=68,49 (o topo do card), outra em y=472,99
   (a base: 68,49 + 404,50) e verticais em x=104,2 e x=895,8 (as laterais). Mexer
   num sem mexer nos outros dá exatamente a "moldura desalinhada sem erro
   nenhum" que o comentário do palco já avisa. Por isso a redução é uma
   HOMOTETIA: card e linhas encolhem juntos, em torno do centro do palco, e a
   geometria inteira continua concordando consigo mesma.

   O centro é (500, --wf-palco-h/2). Escalar em torno dele também resolve a
   segunda metade do pedido — o conjunto fica centralizado — sem precisar
   recalcular posição nenhuma à mão.
   ============================================================ */
const ESCALA_QUADRO = 0.82;

(function encolhe(){
  const CX = 500, CY = 562.5 / 2;
  const k = ESCALA_QUADRO;
  CARD.x = CX + (CARD.x - CX) * k;
  CARD.y = CY + (CARD.y - CY) * k;
  CARD.w *= k;
  CARD.h *= k;
})();

const LINHAS = [
  [  0.0,  68.49, 962.0, 'h', 'forte'],
  [ 44.2,  47.84, 948.7, 'h', 'fraca'],
  [ 45.9, 472.99, 934.7, 'h', 'forte'],
  [ 46.8, 492.79, 939.9, 'h', 'fraca'],
  [104.2,  15.70, 506.81, 'v', 'forte'],
  [ 83.0,   9.90, 530.73, 'v', 'fraca'],
  [895.8,   0.00, 556.33, 'v', 'forte']
];

/* A MESMA HOMOTETIA DO CARD, aplicada às linhas — ver o bloco em `ESCALA_QUADRO`
   logo acima do `CARD`. Card e moldura têm de encolher pelo MESMO fator e em
   torno do MESMO centro, senão as horizontais deixam de nascer no topo e na
   base do card e as verticais deixam de nascer nas laterais dele.

   O comprimento escala junto com a posição: é o que mantém as sobras de ponta
   (que o PROMPT manda preservar, e que são diferentes entre as linhas de
   propósito) na mesma proporção do desenho. */
(function encolheLinhas(){
  const CX = 500, CY = 562.5 / 2, k = ESCALA_QUADRO;
  LINHAS.forEach(function(l){
    l[0] = CX + (l[0] - CX) * k;
    l[1] = CY + (l[1] - CY) * k;
    l[2] = l[2] * k;
  });
})();

/* O CONTEÚDO É O DA LÂMINA, literal (Investor p10) — conferido no pente fino
   de 23/08/2026. O título e o subtítulo saíram do `.shead` que esta seção
   tinha; os quatro itens eram os cards 01..04 do split que saiu daqui. */
const TITULO = 'O epicentro do seu negócio.';
const SUB    = '102 salas comerciais desenhadas para máxima performance.';

const ITENS = [
  'Plantas a partir de 168 m² de possibilidades puras.',
  'Estrutura otimizada para médias e grandes corporações.',
  'Total versatilidade de layout: instalações sob piso elevado e forros modulares.',
  'Auditório e foyer no térreo, integrados para grandes eventos corporativos.'
];

/* ---------- palco ---------- */
const palco   = document.getElementById('wf');
const elLin   = document.getElementById('wf-linhas');
const elFoto  = document.getElementById('wf-foto');
const elLista = document.getElementById('wf-lista');
const elPassos= document.getElementById('wf-passos');
const btnAnt  = document.getElementById('wf-ant');
const btnProx = document.getElementById('wf-prox');
const N = ITENS.length;

document.getElementById('wf-titulo').textContent = TITULO;
document.getElementById('wf-sub').textContent = SUB;
/* O FATOR VAI PARA O CSS TAMBEM. O card encolheu por homotetia, mas a
   TIPOGRAFIA dele mora em `clamp(min, N cqw, max)` — e acima de ~1438px de
   palco quem manda e o `max`, que nao encolheu junto. Resultado medido em
   1522x826: card de 505px de altura com 620px de conteudo, e os dois ultimos
   itens vazando por baixo da moldura.
   Passando o fator ao CSS, as tres medidas de texto e o respiro do card
   acompanham o quadro em qualquer largura. */
palco.style.setProperty('--wf-eq', ESCALA_QUADRO);
palco.style.setProperty('--cx', CARD.x);
palco.style.setProperty('--cy', CARD.y);
palco.style.setProperty('--cw', CARD.w);
palco.style.setProperty('--ch', CARD.h);

/* a velocidade sai do token, não de um número solto no JS: quem
   ajustar o ritmo mexe no bloco das cores, junto com o resto. O
   fallback existe porque getComputedStyle devolve string vazia se a
   folha ainda não aplicou. */
const VEL = parseFloat(getComputedStyle(palco).getPropertyValue('--wf-vel')) || 190;

/* ---------- o vídeo ---------- */
/* SEM `autoplay` no elemento: quem manda tocar é o observador lá embaixo.
   Numa apresentação a pessoa pode entrar por âncora no meio da página, e 4 MB
   decodificando fora da tela é banda e bateria por nada. */
let video = null;
if (VIDEO){
  video = document.createElement('video');
  video.className = 'wf__video';
  video.src = VIDEO;
  video.width = VIDEO_W; video.height = VIDEO_H;
  video.muted = true; video.loop = true; video.playsInline = true;
  /* os ATRIBUTOS além das propriedades: alguns navegadores só liberam o
     autoplay silencioso quando eles estão no HTML, não só no objeto */
  video.setAttribute('muted','');
  video.setAttribute('playsinline','');
  video.preload = 'auto';
  video.setAttribute('aria-hidden','true');
  video.addEventListener('error', function(){ elFoto.innerHTML = fachada(); });
  elFoto.appendChild(video);
} else if (FOTO){
  elFoto.innerHTML = '<img src="'+FOTO+'" alt="" width="'+FOTO_W+'" height="'+FOTO_H+
                     '" decoding="async" fetchpriority="high">';
  const im = elFoto.querySelector('img');
  if (im) im.addEventListener('error', function(){ elFoto.innerHTML = fachada(); });
} else {
  elFoto.innerHTML = fachada();
}

/* fachada autoral, para o arquivo abrir sozinho sem asset. A grade de
   janelas sai de um gerador com semente fixa: sempre o mesmo desenho,
   e nenhuma janela foi digitada à mão. */
function fachada(){
  let h = 2166136261;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  let t = '';
  for (let c=0;c<26;c++){
    const x = c*4.1 + 1, larg = 2.6 + rnd()*.8;
    for (let l=0;l<30;l++){
      const y = l*3.4 + 2;
      if (rnd() > .34) continue;
      t += '<rect x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'" width="'+larg.toFixed(2)+
           '" height="1.9" fill="var(--wf-acc)" opacity="'+(0.06+rnd()*0.3).toFixed(2)+'"/>';
    }
  }
  return '<svg viewBox="0 0 106 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
    '<defs><linearGradient id="wf-g" x1="0" y1="0" x2=".5" y2="1">'+
      '<stop offset="0" stop-color="var(--wf-ph-alto)"/>'+
      '<stop offset="1" stop-color="var(--wf-ph-baixo)"/>'+
    '</linearGradient></defs>'+
    '<rect width="106" height="104" fill="url(#wf-g)"/>' + t + '</svg>';
}

/* ---------- a moldura ---------- */
/* uma string, um innerHTML: montar 14 nós com createElement dispara
   14 inserções; assim é uma só */
elLin.innerHTML = LINHAS.map(function(l,i){
  const [x, y, comp, eixo, peso] = l;
  /* a duração sai do comprimento dividido pela velocidade. O bloco do
     sweep tem o DOBRO do comprimento da linha e percorre um
     comprimento inteiro por ciclo, então o pico atravessa a linha uma
     vez por volta — velocidade igual em todas, e não duração igual,
     que faria a linha curta correr na metade do ritmo da longa. */
  return '<i class="wf__l wf__l--' + peso + '" data-eixo="' + eixo + '"' +
         ' style="--i:' + i + ';--x:' + x + ';--y:' + y + ';--c:' + comp +
         ';--wf-dur:' + (comp / VEL).toFixed(2) + 's">' +
           '<b class="wf__sweep"></b>' +
         '</i>';
}).join('');

/* ---------- os itens ---------- */
ITENS.forEach(function(txt,i){
  const li = document.createElement('li');
  li.className = 'wf__item';
  li.style.setProperty('--i', i);
  li.innerHTML =
    '<svg class="wf__check" viewBox="0 0 24 20" aria-hidden="true">' +
      '<path d="M2 10.5 8.5 17 22 2"/></svg>' +
    '<p>' + txt + '</p>';
  elLista.appendChild(li);

  const p = document.createElement('li');
  p.className = 'wf__passo';
  p.style.setProperty('--i', i);
  elPassos.appendChild(p);
});

/* O comprimento do traço do check. getTotalLength se justifica aqui —
   é uma polilinha, não uma reta — mas fica dentro de try/catch e com
   fallback, porque esta chamada acontece DEPOIS de montar tudo e
   ANTES de ligar o observador: se lançasse, a peça inteira ficava
   montada e invisível, sem um erro sequer na tela.
   Itero sobre os <svg> e busco o <path> dentro, em vez de pegar os
   <path> e subir por parentNode: subir amarra o código à estrutura
   exata do ícone, e trocar o desenho por um com <g> em volta
   quebraria isto sem aviso.
   O fallback 34 é o comprimento do check atual (M2 10.5 L8.5 17
   L22 2): 9,2 + 19,9 = 29,1, com folga. */
try{
  elLista.querySelectorAll('.wf__check').forEach(function(sv){
    const p = sv.querySelector('path');
    const c = p && p.getTotalLength ? p.getTotalLength() : 0;
    sv.style.setProperty('--wf-check-len', (c > 1 ? c : 34).toFixed(1));
  });
}catch(e){
  console.warn('[wireframe] não deu para medir o traço do check; usando 34.', e);
}

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   ACUMULA de propósito: no fim os três itens estão lá, que é a
   leitura do material impresso de onde a peça veio.
   ============================================================ */
let passo = 0;

function escreve(p){
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--wf-passo', passo);
  btnAnt.disabled  = passo === 0;
  btnProx.disabled = passo === N;
  palco.setAttribute('aria-label', passo === N
    ? TITULO + '. Todos os ' + N + ' itens visíveis.'
    : TITULO + '. Item ' + passo + ' de ' + N + '. Toque para revelar o próximo.');
}

const avanca = () => escreve(passo >= N ? 0 : passo + 1);

/* ============================================================
   CENA DE UMA VEZ — e então NADA de gesto  (25/08/2026)

   "aqui não precisa mais das funcionalidades dos botões, pois é tudo de uma
   vez, assim também no modo apresentação."

   `wf--tudo` crava `--wf-passo` no total com `!important` (ver o fim de
   css/epicentro-card.css). O `escreve()` daqui continua rodando e continua
   sendo sobreposto antes de chegar à tela — então clique, seta e tecla
   MEXEM NUMA VARIÁVEL QUE NÃO PINTA NADA. Não é um controle discreto: é um
   controle morto, e ao vivo ele é pior que a ausência, porque quem
   apresenta clica, não vê reação e não sabe se o problema é o passador ou a
   página.

   Por isso os ouvintes não são registrados — e não apenas ignorados lá
   dentro. Registrar um `click` no palco inteiro para não fazer nada ainda
   custa o `closest` a cada clique da cena e ainda aparece como alvo de
   evento para quem depura.

   `escreve` CONTINUA EXPORTADO. O passador de slide o chama uma vez, com o
   total, por `umQuadroDe('__epicentro')` em js/presentation-mode.js: é o que
   garante o estado certo para quem chega na seção vindo de trás.
   ============================================================ */
const TUDO = palco.classList.contains('wf--tudo');

if (!TUDO){
  /* clique em qualquer lugar avança — menos na barra, que tem ação
     própria. closest e não target: o clique pode cair num filho. */
  palco.addEventListener('click', function(e){
    if (e.target.closest('.wf__barra')) return;
    avanca();
  });
  btnProx.addEventListener('click', function(e){ e.stopPropagation(); escreve(passo+1); });
  btnAnt .addEventListener('click', function(e){ e.stopPropagation(); escreve(passo-1); });

  palco.addEventListener('keydown', function(e){
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown'){ e.preventDefault(); escreve(passo+1); }
    if (k === 'ArrowLeft'  || k === 'ArrowUp'  ){ e.preventDefault(); escreve(passo-1); }
    if (k === 'Home'){ e.preventDefault(); escreve(0); }
    if (k === 'End' ){ e.preventDefault(); escreve(N); }
  });
}

/* ---------- entrada por visibilidade, não por scroll ----------
   Cascata de CSS custa zero por quadro; amarrar ao scroll obrigaria
   a pessoa a rolar devagar para ver as linhas se desenharem.

   OS DOIS requestAnimationFrame NÃO SÃO REDUNDÂNCIA.
   As linhas acabaram de ser inseridas e o navegador ainda não
   computou estilo para elas. Se a classe entrar no mesmo tick — e
   entra, porque o IntersectionObserver dispara na primeira
   observação quando o componente já está visível no carregamento —
   a transição não tem estado inicial de onde partir: o scale vai
   direto para 1 e a moldura aparece PRONTA, sem se desenhar.
   O primeiro rAF entrega o quadro em que o estilo inicial é
   computado; o segundo é o quadro em que a mudança vira transição. */
/* A CONSTRUÇÃO PEGA CARONA NO VÍDEO (23/08/2026).

   O pedido: "o vídeo vai rodar de fundo quando a seção aparecer, e quando o
   vídeo estiver rodando o componente vai aparecer". Então a entrada deixou de
   ser "a seção está visível" e passou a ser "o vídeo COMEÇOU A TOCAR" — o
   evento `playing`, e não o `play()`, que só significa que o pedido foi feito.
   A moldura se desenha sobre uma cena que já está em movimento.

   O FALLBACK NÃO É ZELO. `play()` devolve promessa rejeitada quando o autoplay
   é barrado, e há navegador que nem dispara `playing` se o arquivo falhar no
   meio. Sem a rede de segurança, a peça ficaria montada e INVISÍVEL — todas as
   linhas em scale 0, sem erro nenhum na tela. 600ms é mais que o suficiente
   para um vídeo local começar, e curto o bastante para ninguém ver a espera. */
let construiu = false;
function constroi(){
  if (construiu) return;
  construiu = true;
  /* OS DOIS requestAnimationFrame — ver PROMPT-WIREFRAME.md, seção 2. Um só
     não basta: sem estado inicial computado, o scale vai direto para 1 e a
     moldura aparece PRONTA, sem se desenhar. */
  requestAnimationFrame(function(){
    requestAnimationFrame(function(){
      palco.classList.add('wf--vivo');
      /* o sweep e o chasing entram só quando a última linha termina
         de se desenhar: N × 90ms de cascata + 900ms de traço, mais
         80ms de folga. Antes disso a peça está CONSTRUINDO, e luz
         correndo por cima da construção apaga essa leitura. */
      setTimeout(function(){ palco.classList.add('wf--pronta'); }, LINHAS.length*90 + 900 + 80);
    });
  });
}

const REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

if (video) video.addEventListener('playing', constroi);

new IntersectionObserver(function(ent, obs){
  ent.forEach(function(x){
    if (!x.isIntersecting) return;
    obs.disconnect();
    if (!video || REDUZ){ constroi(); return; }
    const p = video.play();
    if (p && p.catch) p.catch(function(){ /* autoplay barrado: fica o 1º quadro */ });
    setTimeout(constroi, 600);          /* rede de segurança; ver acima */
  });
}, { threshold:.25 }).observe(palco);

/* PAUSA FORA DA TELA.
   Observador separado do de entrada, e sem disconnect: o de entrada
   dispara uma vez e some; este vive enquanto a página viver, porque
   a pessoa rola para cima e para baixo. Sem ele, oito animações
   infinitas continuam consumindo quadro numa seção que ninguém está
   vendo — e é o tipo de custo que não aparece em teste, só na
   máquina modesta do dia a dia. */
new IntersectionObserver(function(ent){
  ent.forEach(function(x){
    palco.classList.toggle('wf--pausa', !x.isIntersecting);
    /* o vídeo entra na mesma pausa: decodificar 24fps numa seção que ninguém
       está vendo é o mesmo desperdício das oito animações infinitas. Não zera
       o currentTime — voltar à seção continua de onde estava. */
    if (video && !REDUZ){
      if (x.isIntersecting){ const p = video.play(); if (p && p.catch) p.catch(function(){}); }
      else { try { video.pause(); } catch(e){} }
    }
  });
}, { threshold:0 }).observe(palco);

/* O ESTADO INICIAL ACOMPANHA A CENA: com `wf--tudo` ele nasce no total, e não
   em zero. O CSS já pintaria os quatro itens de qualquer jeito, mas o
   `aria-label` do palco sai do `escreve` — em zero ele anunciaria "Item 0 de 4.
   Toque para revelar o próximo" numa cena que já mostra os quatro e não aceita
   toque nenhum. */
escreve(TUDO ? N : 0);

/* handle: js/secao-passos.js (rolagem) e js/presentation-mode.js (passador de
   slide) percorrem os itens por aqui. Mesmo contrato das outras seções. */
window.__epicentro = {
  escreve: escreve,
  passo: function(){ return passo; },
  total: N
};
})();
