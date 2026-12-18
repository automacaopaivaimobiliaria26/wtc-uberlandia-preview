(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   ─── A TORRE ────────────────────────────────────────────────

   O arquivo que veio tem 1024 × 1536 px, PNG com alpha (47,4% do
   quadro é transparente). Medido em pixels reais de exibição:

     1920×1080 dpr1 ....  689 px de largura
     1536×750 @125% ....  552
     MacBook retina dpr2 1034   <- passa por 9 px
     390×844 dpr3 ......  420

   Ou seja: o arquivo cobre tudo, e falha por NOVE PIXELS no retina
   de desktop. Na prática é imperceptível; se quiser folga, peça
   1400 × 2100. Mínimo real: 1034 × 1551.

   ALPHA É OBRIGATÓRIO e o formato tem de ser LOSSLESS ou WebP com
   alpha: AVIF lossy destrói o canal alfa e a torre vira uma caixa
   preta. O WebP q88 que gerei ficou em 240 kB contra 2,2 MB do PNG.

   POSIÇÃO: left 4,25% · top 5,86% · largura 35,9% · altura 95,38%.
   Não foi posicionada no olho — aliniei a imagem limpa dentro da
   cena anotada com SIFT + RANSAC (42 inliers, escala 0,6994) e
   converti o resultado para porcentagem do palco.

   ─── OS PONTOS ──────────────────────────────────────────────

   em    : [u, v] NORMALIZADO na imagem da torre, 0..1. Não é
           coordenada do palco: é a posição DENTRO do PNG. Foi assim
           que saiu da matriz de alinhamento, e é assim que deve
           ficar — se a torre mudar de tamanho ou de lugar, os pontos
           acompanham a arquitetura em vez de flutuar.
   fio   : vértices da polilinha, em unidades do palco (0..1000 /
           0..562,5). O primeiro ponto é a âncora na torre; os demais
           são o cotovelo e a chegada. Cotovelo ortogonal, nunca
           diagonal: é ficha técnica, não mapa.

           A ALTURA DO CARD SAI DAQUI — do último ponto do fio — e
           não existe mais um campo separado para ela.
           Existia, e eu converti errado: dividi por 1125 (a altura
           em PIXELS da referência) em vez de 562,5 (a altura do
           viewBox). Cinco cards ficaram até 257 unidades longe do
           próprio fio, e os dois primeiros eu "ajustei" movendo o
           FIO para bater com o card errado — piorando, porque
           escondeu o erro nos outros cinco.
           Com uma fonte só, isso não pode voltar a acontecer: mover
           o fim do fio move o card junto, sempre.
   ============================================================ */
const TITULO  = 'Anatomia da Cidade Vertical';
const CHAMADA = 'Sete decisões de projeto que separam um endereço corporativo de um prédio de escritórios.';

/* A FOTO DA SEÇÃO (24/08/2026 — correção 15 do roteiro). Era o recorte
   `torre-wtc.webp`, com fundo transparente e a torre de frente; agora é a
   cena aérea do fim de tarde que o cliente mandou. O arquivo antigo continua
   em assets/img/ — é ele que volta se alguém tirar a classe `an--prancha`,
   porque os conectores foram medidos NELE. */
const TORRE = 'assets/img/fachada-golden-hour.webp';
const TORRE_W = 1920, TORRE_H = 2400;

/* a caixa da torre no palco, em % — o mesmo que está no CSS. Fica
   aqui também porque as âncoras dependem dela para virar coordenada
   de palco, e ter os dois números em lugares diferentes é como eles
   dessincronizam. */
const CAIXA = { x:4.25, y:5.86, w:35.9, h:95.38 };

const PONTOS = [
  { ic:'predio',   t:'Heliponto Homologado:', p:'Conexão VIP direta.',
    em:[0.4997,0.0313], fio:[[221.5,49.5],[416,49.5],[416,114],[495,114]] },

  { ic:'camadas',  t:'Rooftop Premium:',      p:'O topo do mundo corporativo local.',
    em:[0.5443,0.0826], fio:[[237.5,77],[388,77],[388,180.5],[495,180.5]] },

  { ic:'torres',   t:'36 Andares Corporativos:', p:'Plantas inteligentes para Cap Rate máximo.',
    em:[0.7013,0.3993], fio:[[294,247],[495,247]] },

  { ic:'auditorio',t:'Auditório e Business Center:', p:'Infraestrutura sem custo extra no m² da sala.',
    em:[0.7021,0.6041], fio:[[294.5,357],[364,357],[364,313],[495,313]] },

  { ic:'garagem',  t:'Até 15 Vagas de Garagem:', p:'Raridade absoluta em prédios comerciais locais.',
    em:[0.7006,0.6450], fio:[[294,379],[495,379]] },

  { ic:'passarela',t:'Passarela para o Shopping:', p:'Mobilidade e conveniência climática.',
    em:[0.9140,0.7672], fio:[[370.5,444.5],[495,444.5]] },

  { ic:'garfo',    t:'Gastronomia no Térreo:', p:'Ecossistema autossuficiente.',
    em:[0.7194,0.9420], fio:[[301,538.5],[400.5,538.5],[400.5,509.5],[495,509.5]] }
];

/* Ícones autorais de traço. Nenhum pacote, nenhum SVG de banco.
   viewBox 24×24, stroke herdando currentColor: a cor sai do token,
   não de dentro do desenho. */
const ICONES = {
  predio:   '<path d="M6 21V6l7-3v18M13 21h5V10l-5-2M9 9h1M9 13h1M9 17h1M15.5 12h1M15.5 16h1M3 21h18"/>',
  camadas:  '<path d="m12 3 9 4.5-9 4.5-9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
  torres:   '<path d="M4 21V8l5-2v15M9 21h6V4l-6 2M15 21h5V12l-5-2M3 21h18M6 11h1M6 15h1M11.5 9h1M11.5 13h1M11.5 17h1"/>',
  auditorio:'<rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M7 20h10M9.5 16v4M14.5 16v4M7 8h4M7 11h6"/>',
  garagem:  '<path d="m3 10 9-5 9 5v10H3z"/><path d="M7 20v-4h10v4M8 16l1-3h6l1 3"/><circle cx="9" cy="18" r=".6"/><circle cx="15" cy="18" r=".6"/>',
  passarela:'<path d="M4 21V7l5-2v16M15 21V9l5-2v14M3 21h18"/><path d="M9 13h6"/><path d="M9 11h6v4H9z"/>',
  garfo:    '<path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z"/><path d="M12 13V9M9 4v3a3 3 0 0 0 6 0V4"/>'
};

/* ---------- palco ---------- */
const palco  = document.getElementById('an');
const svg    = document.getElementById('an-svg');
const elLista= document.getElementById('an-lista');
const elTorre= document.getElementById('an-torre');
const pista  = document.getElementById('an-pista');
const thumb  = pista.querySelector('.an__thumb');
const N = PONTOS.length;
const SVGNS = 'http://www.w3.org/2000/svg';
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

document.getElementById('an-titulo').textContent = TITULO;
/* a chamada e o convite "toque para percorrer" saíram do DOM com a capa
   (correção 13); a guarda é o que evita escrever em `null`. */
var elChamada = document.getElementById('an-chamada');
if (elChamada) elChamada.textContent = CHAMADA;
pista.setAttribute('aria-valuemax', N);

/* a velocidade e a cauda saem dos tokens, não de números soltos no
   JS: quem ajustar o ritmo mexe no bloco das cores, junto com o
   resto. O fallback existe porque getComputedStyle devolve string
   vazia se a folha ainda não aplicou. */
const VEL = parseFloat(getComputedStyle(palco).getPropertyValue('--an-vel')) || 210;

/* ---------- a torre ---------- */
if (TORRE){
  /* width/height declarados: sem eles, uma img de container absoluto
     tem caixa de altura zero e o navegador nunca a considera perto
     da tela. Some sem erro nenhum.
     fetchpriority alto e SEM lazy: é o primeiro quadro. */
  elTorre.innerHTML = '<img src="'+TORRE+'" alt="" width="'+TORRE_W+'" height="'+TORRE_H+
                      '" decoding="async" fetchpriority="high">';
  /* querySelector com guarda, e não firstChild direto: firstChild é
     null se o innerHTML não render o que se espera, e aqui o script
     morreria ANTES de montar os fios, os cards e a navegação — a
     peça inteira ficava em branco por causa de uma imagem. */
  const imgTorre = elTorre.querySelector('img');
  if (imgTorre) imgTorre.addEventListener('error', function(){ elTorre.innerHTML = silhueta(); });
} else {
  elTorre.innerHTML = silhueta();
}

/* silhueta autoral, para o arquivo abrir sozinho sem asset. O desenho
   sai de um gerador com semente fixa: sempre o mesmo, e nenhuma
   janela foi digitada à mão. */
function silhueta(){
  let h = 2166136261;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  let t = '';
  for (let l=0;l<44;l++){
    const y = 8 + l*2.05;
    for (let c=0;c<11;c++){
      if (rnd() > .55) continue;
      t += '<rect x="'+(26+c*4.2).toFixed(1)+'" y="'+y.toFixed(1)+
           '" width="3" height="1.2" fill="var(--an-luz)" opacity="'+(0.1+rnd()*0.45).toFixed(2)+'"/>';
    }
  }
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+
    '<defs><linearGradient id="an-ph" x1="0" y1="0" x2=".6" y2="1">'+
      '<stop offset="0" stop-color="#3B4652"/><stop offset="1" stop-color="#1B2028"/></linearGradient></defs>'+
    '<path d="M24 6h30v88H24z" fill="url(#an-ph)"/>'+
    '<path d="M54 14h18v80H54z" fill="#242A32"/>'+
    '<path d="M20 92h60v6H20z" fill="#2A313A"/>' + t + '</svg>';
}

/* ---------- os fios, os pontos e os cards ----------
   A âncora vem do PNG: converto [u,v] normalizado para % do palco
   usando a caixa da torre. object-fit:contain preserva a proporção,
   então a conversão é linear nos dois eixos — e continua certa se a
   caixa mudar. */
function ancora(em){
  return { x: CAIXA.x + em[0] * CAIXA.w, y: CAIXA.y + em[1] * CAIXA.h };
}

let htmlCards = '';
PONTOS.forEach(function(pt,i){
  const d = 'M' + pt.fio.map(v => v[0] + ' ' + v[1]).join('L');

  /* comprimento por ARITMÉTICA, somando os segmentos. Para uma
     polilinha isso é exato, e chamar getTotalLength() trocaria
     certeza por dependência de API. */
  let comp = 0;
  for (let k=1;k<pt.fio.length;k++)
    comp += Math.hypot(pt.fio[k][0]-pt.fio[k-1][0], pt.fio[k][1]-pt.fio[k-1][1]);

  ['an__fio','an__sweep'].forEach(function(cls){
    const el = document.createElementNS(SVGNS,'path');
    el.setAttribute('class', cls);
    el.setAttribute('d', d);
    el.style.setProperty('--i', i);
    el.style.setProperty('--len', comp.toFixed(1));
    if (cls === 'an__sweep'){
      /* o traço é 30% do fio, com piso: num fio de 100 unidades um
         traço de 70 cobriria quase tudo e o efeito viraria a linha
         inteira piscando. */
      const tr = Math.max(24, Math.min(comp * .3, 90));
      el.style.setProperty('--tr', tr.toFixed(1));
      el.style.setProperty('--dur', (comp / VEL).toFixed(2) + 's');
    }
    svg.appendChild(el);
  });

  const a = ancora(pt.em);
  htmlCards +=
    '<span class="an__pt" style="--i:'+i+';--px:'+a.x.toFixed(3)+';--py:'+a.y.toFixed(3)+'" aria-hidden="true"></span>';

  /* a altura do card SAI DO FIM DO FIO, não de um campo próprio.
     O último ponto da polilinha é onde o fio encosta no card, então
     ele já é a posição — ter os dois separados era ter duas fontes
     para o mesmo número, e elas dessincronizaram. */
  const fim = pt.fio[pt.fio.length - 1];
  const cy = (fim[1] / 562.5 * 100).toFixed(3);

  htmlCards +=
    '<article class="an__c" style="--i:'+i+';--cy:'+cy+'">' +
      '<span class="an__ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + (ICONES[pt.ic]||'') + '</svg></span>' +
      '<i class="an__bar" aria-hidden="true"></i>' +
      '<div class="an__tx">' +
        '<p class="an__t">' + pt.t + '</p>' +
        '<p class="an__p">' + pt.p + '</p>' +
      '</div>' +
      '<span class="an__aro" aria-hidden="true"></span>' +
    '</article>';
});
/* uma string, um innerHTML: montar dezenas de nós com createElement
   dispara uma inserção por nó; assim é uma só */
elLista.innerHTML = htmlCards;

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   ACUMULA: no fim os sete pontos estão marcados, que é a leitura do
   material impresso de onde a peça veio. O que muda com o passo é
   QUAL está em foco.
   ============================================================ */
let passo = 0;

function escreve(p){
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--an-passo', passo);
  palco.style.setProperty('--p', (passo / N).toFixed(4));
  pista.setAttribute('aria-valuenow', passo);
  pista.setAttribute('aria-valuetext', passo === 0
    ? 'Início' : 'Ponto ' + passo + ' de ' + N + ': ' + PONTOS[passo-1].t.replace(':',''));
}

/* ============================================================
   MODO APRESENTAÇÃO — cada scroll é UM movimento.

   A seção captura a roda ENQUANTO TEM PARA ONDE IR, e só. Passou do
   último ponto (ou antes do primeiro), ela solta e a página rola.
   Sem essa liberação a pessoa fica presa e acha que o site travou.

   TRAVA DE 620ms: um gesto de trackpad dispara uma rajada de dezenas
   de eventos wheel. Sem a trava, um movimento do dedo atravessa a
   apresentação inteira.

   O ACUMULADOR existe porque roda de mouse manda deltas de ~100 e
   trackpad manda ~3: contar eventos favoreceria o trackpad e contar
   delta bruto favoreceria o mouse. Acumular até um limiar trata os
   dois como o mesmo gesto.
   ============================================================ */
const LIMIAR = 42, TRAVA = 620;
let acumulado = 0, ultimoGesto = 0;
/* O CAPTADOR SÓ LIGA DEPOIS QUE A SEÇÃO SE REVELA.
   Sem esta trava o wheel era prevenido desde o carregamento: quem
   parasse de rolar com a seção meio fora da tela ficava PRESO numa
   peça que ainda não tinha mostrado nada — a página não andava, o
   título não aparecia, e a impressão era de que não havia
   funcionalidade nenhuma. Capturar o gesto antes de existir algo
   para navegar é pior que não capturar. */
let vivo = false;

/* ============================================================
   O CAPTADOR DE RODA SAI DO AR NESTE SITE — e isto é a colisão que a
   seção 9a do PROMPT-ANATOMIA previu como "a mais provável desta peça".

   O site roda ScrollSmoother: a página não rola, o #smooth-content é
   TRANSLADADO. Nesse arranjo o captador não tem como funcionar bem —
   o `preventDefault` no wheel briga com quem já consome o evento, o
   `scrollIntoView` disputa com a posição que o smoother persegue, e a
   inércia do plugin continua andando depois que devolvemos o controle.

   O próprio prompt aponta a saída: "a correção pode exigir trocar o
   captador por pin". O site já tem esse motor pronto e em uso em quatro
   seções (js/secao-passos.js): a seção trava, cada rolagem escreve o
   próximo passo, e no último ela solta. É a MESMA coreografia que esta
   peça queria — só que implementada por quem entende do scroll da casa.

   Então aqui não se reescreve navegação: desliga-se a daqui e publica-se
   a porta para a de lá. `vivo` continua governando teclado e clique, que
   não brigam com nada.
   ============================================================ */
const SITE_PIN = !!(window.matchMedia && window.matchMedia('(min-width:1025px)').matches
                    && window.ScrollTrigger);

const podeCapturar = d => !SITE_PIN && vivo &&
                          ((d > 0 && passo < N) || (d < 0 && passo > 0));

palco.addEventListener('wheel', function(e){
  const hor = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const d = hor ? e.deltaX : e.deltaY;
  if (!podeCapturar(d)) return;          /* solta e deixa a página rolar */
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

/* ---------- o passador arrastável ---------- */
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
function soltar(){ arrastando = false; pista.dataset.arrasto = '0'; }
pista.addEventListener('pointerup', soltar);
pista.addEventListener('pointercancel', soltar);
pista.addEventListener('keydown', function(e){
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown'){ e.preventDefault(); escreve(passo+1); }
  if (k === 'ArrowLeft'  || k === 'ArrowUp'  ){ e.preventDefault(); escreve(passo-1); }
});

/* CLIQUE NA CENA AVANÇA. É o gesto principal da peça: na capa ele
   troca o título grande pelos detalhes, e daí em diante percorre os
   pontos. O passador e os cards têm ação própria e ficam de fora —
   closest e não target, porque o clique pode cair num filho. */
palco.addEventListener('click', function(e){
  if (e.target.closest('.an__nav')) return;
  if (e.target.closest('.an__c')) return;
  escreve(passo >= N ? 0 : passo + 1);
});

/* clicar num card leva direto até ele: quem já viu tudo e quer rever
   um item não deveria passar por todos de novo */
elLista.addEventListener('click', function(e){
  const c = e.target.closest('.an__c');
  if (c) escreve(+c.style.getPropertyValue('--i') + 1);
});

/* curso do thumb: medido no resize, nunca por quadro */
function mede(){
  const r = pista.getBoundingClientRect();
  const t = thumb.getBoundingClientRect().width;
  palco.style.setProperty('--curso', Math.max(0, r.width - t) + 'px');
}
new ResizeObserver(mede).observe(pista);
mede();

/* ---------- entrada por visibilidade ----------
   O primeiro ponto entra sozinho: uma apresentação que começa vazia
   parece quebrada, e a pessoa não sabe que precisa rolar dentro dela. */
new IntersectionObserver(function(ent, obs){
  ent.forEach(function(x){
    if (!x.isIntersecting) return;
    obs.disconnect();
    palco.classList.add('an--vivo');
    palco.style.setProperty('--an-vivo', 1);

    /* O PIN — sem sticky, e por escolha.
       A peça segura o gesto em vez de grudar numa seção alta: sticky
       exigiria várias telas de altura só para dar curso à rolagem, e
       com N passos isso vira uma barra de rolagem absurda.
       Mas segurar o gesto tem um preço que sticky não tem: se a
       pessoa para de rolar com a seção meio fora e nós capturamos a
       roda, ela fica PRESA olhando metade da peça, sem conseguir
       centralizar. Por isso a entrada centraliza UMA vez, e só
       depois disso o captador liga.
       scrollend quando existe (Chrome 114+); timeout como rede,
       porque sem o evento a peça nunca ligaria. */
    const centralizado = function(){ vivo = true; };
    /* com o pin do site no comando, centralizar aqui é disputar a posição
       com quem já está segurando a seção — e o `scrollIntoView` nativo
       ignora o transform do ScrollSmoother, então ele erraria o alvo */
    if (SITE_PIN){
      centralizado();
    } else if (reduzido.matches){
      palco.scrollIntoView({ block:'center' });
      centralizado();
    } else {
      let fechou = false;
      const uma = function(){ if (!fechou){ fechou = true; centralizado(); } };
      if ('onscrollend' in window) window.addEventListener('scrollend', uma, { once:true });
      setTimeout(uma, 900);
      palco.scrollIntoView({ block:'center', behavior:'smooth' });
    }
    /* dois quadros antes do primeiro passo: os cards e os fios
       acabaram de entrar no DOM e o navegador ainda não computou
       estilo para eles. Sem isso a transição não tem estado inicial
       de onde partir e tudo aparece pronto, sem revelar. */
    /* O AUTO-AVANÇO PARA O PONTO 1 SAI QUANDO O PIN DO SITE MANDA.

       Ele existe porque "uma apresentação que começa vazia parece quebrada" —
       verdade quando a peça é solta na página e ninguém sabe que precisa rolar
       DENTRO dela. Com o pin não é o caso: a seção prende sozinha e a primeira
       rolagem já revela o ponto 1, então o auto-avanço só serve para APAGAR a
       capa — que é um estado desenhado (o título grande que encolhe e sobe no
       primeiro gesto), e que ninguém veria nunca.

       Medido: com o auto-avanço, chegar na seção mostrava o passo 1 mesmo com
       o scrub escrevendo 0. */
    if (!SITE_PIN) requestAnimationFrame(function(){
      requestAnimationFrame(function(){ escreve(1); });
    });
  });
}, {
   /* .18 e não .4: com 40% a seção só acordava quase inteira na tela,
      e uma peça alta num scroll lento passava metade do tempo morta.
      O rootMargin negativo de 12% no topo evita o outro extremo —
      acordar quando ela mal apareceu na borda inferior. */
   threshold:.18, rootMargin:'-12% 0px -12% 0px'
}).observe(palco);

/* PAUSA FORA DA TELA.
   Observador separado do de entrada, e sem disconnect: o de entrada
   dispara uma vez e some; este vive enquanto a página viver, porque
   a pessoa rola para cima e para baixo. Sem ele, o sweep e o chasing
   continuam consumindo quadro numa seção que ninguém vê. */
new IntersectionObserver(function(ent){
  ent.forEach(function(x){ palco.classList.toggle('an--pausa', !x.isIntersecting); });
}, { threshold:0 }).observe(palco);

/* ============================================================
   A PORTA — mesma família das outras seções que contam passos
   (__villaGavea, __hubWtc, __galFila). js/secao-passos.js chama este
   mesmo `escreve` que o clique na cena chama; a contagem continua
   morando aqui, num lugar só.
   ============================================================ */
window.__anatomia = {
  escreve: escreve,
  passo:   () => passo,
  total:   N
};

escreve(0);
})();
