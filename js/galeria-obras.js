/* ==========================================================================
   Galeria de Obras (#empreendimentos) — JS do componente, NAO MODIFICADO.
   A unica alteracao e o campo `img` do array OBRAS, que era '' e agora aponta
   para as fotos em assets/img/obras/ (948x1185, 4:5), extraidas dos originais
   de altissima resolucao que estavam dentro de 'WTC 2026.pptx'.
   Carregue DEPOIS da <section class="gal"> — le getElementById('gal') no topo.
   ========================================================================== */
(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   DIMENSÃO DA FOTO: 948 × 1185 px (4:5).
   Esse número não é gosto — é o card no teto (316px CSS) vezes o
   maior dpr real (3). Medido nas configs:
     1920×946 dpr1 ......... 316 × 395   px reais
     1536×750 @125% ........ 393 × 492
     MacBook retina dpr2 ... 632 × 790   <- pior caso que acontece
     390×844 dpr3 .......... 534 × 668
   948×1185 cobre todos com folga e nunca pede reexportação.
   Mínimo aceitável: 632 × 790. Abaixo disso borra em tela retina.
   Enquadre com o prédio no terço central: a base da foto dissolve
   nos últimos 14% da altura (≈166px do master) e o que estiver ali
   some.

   nome   : caixa alta acima da foto. <b> deixa o trecho mais leve.
   selo   : texto da faixa embaixo.
   pronto : true = obra entregue (o ponto para de pulsar).
   img    : caminho da foto. Vazio ('') = o componente desenha um
            placeholder autoral no lugar. Nada de foto de banco.
   ============================================================ */
/* `logo` é CAMPO NOVO (23/08/2026): a marca de cada empreendimento entra no
   lugar do nome em texto, na faixa acima da foto. O nome continua no `nome` —
   ele vira o `alt` do logo e o rótulo lido por leitor de tela, então nada se
   perde para quem não vê a imagem. Logo vazio ('') volta a mostrar o texto.

   As fotos e os logos vieram de assets/img/3-Slide (material do dono) e foram
   recortadas para 4:5 aqui: Soleil já era 4:5 exato; Cittadella, Leme e Ecopark
   são 16:9 e ganharam recorte vertical no trecho que carrega o assunto — o
   pórtico de entrada, a fachada com o letreiro e a avenida central. */
const OBRAS = [
  { nome:'Cittadella <b>57</b>', selo:'1º módulo entregue', pronto:false,
    img:'assets/img/obras/cittadella-57.jpg',
    logo:'assets/img/obras/logo-cittadella-57.png' },
  { nome:'Leme do Praia',        selo:'Obra entregue',      pronto:true,
    img:'assets/img/obras/leme-do-praia.jpg',
    logo:'assets/img/obras/logo-leme-do-praia.png' },
  { nome:'Soleil Résidence',     selo:'Em obra',            pronto:false,
    img:'assets/img/obras/soleil-residence.jpg',
    logo:'assets/img/obras/logo-soleil-residence.png' },
  { nome:'Ecopark',              selo:'Obra entregue',      pronto:true,
    img:'assets/img/obras/ecopark.jpg',
    logo:'assets/img/obras/logo-ecopark.png' }
];

const FOTO_W = 948, FOTO_H = 1185;   /* declarados na tag: lazy sem
   width/height numa img de container absoluto cria caixa de altura
   zero — o navegador nunca a considera perto da tela e ela nunca
   carrega. Some sem erro nenhum. Já apagou um fundo inteiro. */

/* ---------- palco ---------- */
const palco   = document.getElementById('gal');
const fila    = document.getElementById('gal-fila');
const trilho  = document.getElementById('gal-trilho');
const btnAnt  = document.getElementById('gal-ant');
const btnProx = document.getElementById('gal-prox');
const elAtual = document.getElementById('gal-num');
const N   = OBRAS.length;
const MAX = Math.max(0, N - 1);
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

document.getElementById('gal-den').textContent = String(N).padStart(2,'0');

/* Silhueta do placeholder derivada do NOME, não de índice fixo.
   Índice fixo é a armadilha nº 1 do padrão: adiciona-se um item e
   ele nasce sem desenho. Hash do nome → sempre o mesmo prédio para
   a mesma obra, qualquer que seja a quantidade. */
function silhueta(nome){
  let h = 0;
  for (let i=0;i<nome.length;i++) h = (h*31 + nome.charCodeAt(i)) >>> 0;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  let torres = '';
  const n = 4 + Math.floor(rnd()*3);
  for (let i=0;i<n;i++){
    const w = 12 + rnd()*16;
    const x = (i/n)*100 + rnd()*4;
    const alt = 34 + rnd()*46;
    torres += '<rect x="'+x.toFixed(1)+'" y="'+(100-alt).toFixed(1)+'" width="'+w.toFixed(1)+
              '" height="'+alt.toFixed(1)+'" rx="1.2" fill="url(#gal-g'+(i%2)+')" opacity="'+(0.5+rnd()*0.4).toFixed(2)+'"/>';
    for (let j=0;j<Math.floor(alt/9);j++){
      torres += '<rect x="'+(x+2.4).toFixed(1)+'" y="'+(100-alt+5+j*9).toFixed(1)+
                '" width="'+(w-4.8).toFixed(1)+'" height="2.6" rx=".6" fill="var(--gal-acc)" opacity=".1"/>';
    }
  }
  /* SVG INLINE (não data-uri) resolve var() do :root. Foi por isso
     que gerei o placeholder no DOM em vez de embutir como background
     image: com data-uri as quatro cores ficariam presas no JS e a
     troca de tema teria que caçá-las aqui dentro. */
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+
    '<defs>'+
      '<linearGradient id="gal-g0" x1="0" y1="0" x2="0" y2="1">'+
        '<stop offset="0" stop-color="var(--gal-ph-alto)"/><stop offset="1" stop-color="var(--gal-ph-baixo)"/></linearGradient>'+
      '<linearGradient id="gal-g1" x1="0" y1="0" x2="0" y2="1">'+
        '<stop offset="0" stop-color="var(--gal-ph-alto)" stop-opacity=".72"/>'+
        '<stop offset="1" stop-color="var(--gal-ph-baixo)"/></linearGradient>'+
      '<radialGradient id="gal-luz" cx=".5" cy=".16" r=".72">'+
        '<stop offset="0" stop-color="var(--gal-acc)" stop-opacity=".26"/>'+
        '<stop offset="1" stop-color="var(--gal-acc)" stop-opacity="0"/></radialGradient>'+
    '</defs>'+
    '<rect width="100" height="100" fill="var(--gal-ph-baixo)"/>'+
    '<rect class="gal__ph-luz" width="100" height="100" fill="url(#gal-luz)"/>'+
    torres +
    '</svg>';
}

/* ---------- monta ---------- */
fila.innerHTML = OBRAS.map(function(o,i){
  const rotulo = o.nome.replace(/<[^>]+>/g,'') + ' — ' + o.selo;
  const dim = ' width="'+FOTO_W+'" height="'+FOTO_H+'" loading="lazy" decoding="async"';
  const foto = o.img
    ? '<img class="gal__img gal__img--pb"  src="'+o.img+'" alt="'+rotulo+'"'+dim+'>'+
      '<img class="gal__img gal__img--cor" src="'+o.img+'" alt="" aria-hidden="true"'+dim+'>'
    : '';
  /* A MARCA: logo quando existe, nome em texto quando não. O `.gal__nome`
     continua no DOM nos dois casos — com logo ele fica só para leitor de tela
     (`.sr-only`), porque o `alt` de uma imagem decorativa dentro de um card já
     rotulado se tornaria repetição. Sem logo, ele volta a ser o que sempre foi. */
  const marca = o.logo
    ? '<img class="gal__logo" src="'+o.logo+'" alt="" aria-hidden="true" ' +
      'loading="lazy" decoding="async">' +
      '<span class="gal__nome sr-only">'+o.nome+'</span>'
    : '<span class="gal__nome">'+o.nome+'</span>';

  return '<li class="gal__item" style="--i:'+i+'" data-i="'+i+'" data-pronto="'+(o.pronto?1:0)+'"'+
         ' role="button" tabindex="0" aria-label="Ver '+rotulo+'">'+
           '<div class="gal__marca">'+marca+'</div>'+
           '<div class="gal__quadro">'+
             '<div class="gal__ph">'+silhueta(o.nome)+'</div>'+ foto +
             '<div class="gal__aro" aria-hidden="true"></div>'+
           '</div>'+
           '<div class="gal__status"><i class="gal__ponto" aria-hidden="true"></i>'+o.selo+'</div>'+
         '</li>';
}).join('');

/* A PROPORÇÃO DE CADA LOGO VIRA VARIÁVEL, e o CSS decide a altura a partir
   dela. Sem isto, altura comum para todos faz o Cittadella (6,5:1) virar uma
   faixa larga e o Leme do Praia (0,93:1, quase quadrado) virar um selo de 31px
   ao lado dele — mesma altura, presença visual completamente diferente.
   Marca quadrada precisa de mais altura para pesar o mesmo que um wordmark.

   Lido do arquivo em vez de declarado nos dados: o dia em que um logo novo
   entrar, ele se ajusta sozinho. */
fila.querySelectorAll('.gal__logo').forEach(function(img){
  const poe = function(){
    if (img.naturalWidth && img.naturalHeight)
      img.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(3));
  };
  if (img.complete) poe(); else img.addEventListener('load', poe, { once:true });
});

/* foto que não carrega não pode deixar o card vazio: o placeholder
   já está atrás, basta a <img> sumir. Sem console, sem caixa preta. */
fila.querySelectorAll('.gal__img').forEach(function(img){
  img.addEventListener('error', function(){ img.style.display = 'none'; });
});

/* ============================================================
   A ÚNICA GRANDEZA: pos. O JS escreve --gal-pos e mais nada por quadro.
   ============================================================ */
let pos = 0, ultimoInteiro = -1;

function escreve(p){
  pos = Math.max(0, Math.min(MAX, p));
  palco.style.setProperty('--gal-pos', pos.toFixed(4));

  const inteiro = Math.round(pos);
  if (inteiro !== ultimoInteiro){        /* texto e ARIA só na virada, nunca por quadro */
    ultimoInteiro = inteiro;
    elAtual.textContent = String(inteiro+1).padStart(2,'0');
    btnAnt.disabled  = inteiro === 0;
    btnProx.disabled = inteiro === MAX;
  }
}

/* ---------- a curva da casa em JS ----------
   cubic-bezier(.16,1.1,.3,1) por busca binária: 18 iterações dão erro
   < 4e-6, abaixo de um pixel em qualquer curso de tela.
   Newton-Raphson convergiria em 4, mas o y=1.1 passa de 1 e a
   derivada negativa perto do fim faz Newton oscilar. Binária não. */
function bezier(x1,y1,x2,y2){
  const bx = t => 3*(1-t)*(1-t)*t*x1 + 3*(1-t)*t*t*x2 + t*t*t;
  const by = t => 3*(1-t)*(1-t)*t*y1 + 3*(1-t)*t*t*y2 + t*t*t;
  return function(x){
    let lo=0, hi=1, t=x;
    for (let i=0;i<18;i++){ t=(lo+hi)/2; (bx(t) < x) ? lo=t : hi=t; }
    return by(t);
  };
}
const curva = bezier(.16,1.1,.3,1);

/* ---------- tween: rAF só enquanto anda ---------- */
let raf = 0;
function vaiPara(alvo, ms){
  alvo = Math.max(0, Math.min(MAX, Math.round(alvo)));
  cancelAnimationFrame(raf);
  if (reduzido.matches){ escreve(alvo); return; }

  const de = pos, d = alvo - de;
  if (Math.abs(d) < .001){ escreve(alvo); return; }

  /* 620ms para um passo. Testei 380 (seco: o olho não acompanha a
     foto ganhando cor, que é o ponto da peça) e 900 (a galeria
     parece lenta ao clicar na seta). Deslocamento curto ganha 380
     para não arrastar depois que o dedo já soltou. */
  const dur = ms || (Math.abs(d) < .55 ? 380 : 620);
  const t0 = performance.now();

  (function passo(agora){
    const k = Math.min(1, (agora - t0) / dur);
    escreve(de + d * curva(k));
    if (k < 1) raf = requestAnimationFrame(passo);
  })(t0);
}
const anda = n => vaiPara(Math.round(pos) + n, null);

/* ---------- arrasto horizontal na fila ---------- */
let arrastando = null, arrastou = false;

/* offsetLeft e não getBoundingClientRect: o card carrega scale() de
   foco e o rect já vem multiplicado por ele — o passo oscilava entre
   316 e 299px conforme o card estivesse aceso, e o arrasto descolava
   do dedo. offsetLeft ignora transform. */
function passoPx(){
  const c = fila.children;
  if (c.length > 1) return c[1].offsetLeft - c[0].offsetLeft;
  return c.length ? c[0].offsetWidth : 1;
}

trilho.addEventListener('pointerdown', function(e){
  if (e.button !== 0) return;
  /* âncora (x0) e amostra de velocidade (xv/tv) são referências
     DIFERENTES. Quando eram a mesma variável, atualizar a amostra
     transformava o delta absoluto em incremental e o card andava
     ~1/8 do dedo. */
  arrastando = { x0:e.clientX, pos0:pos, xv:e.clientX, tv:performance.now(), v:0, moveu:false };
  cancelAnimationFrame(raf);
  palco.dataset.arrastando = '1';
  trilho.dataset.arrasto = '1';
  trilho.setPointerCapture(e.pointerId);
});

trilho.addEventListener('pointermove', function(e){
  if (!arrastando) return;
  if (Math.abs(e.clientX - arrastando.x0) > 4) arrastando.moveu = true;
  escreve(arrastando.pos0 + (arrastando.x0 - e.clientX) / passoPx());

  const agora = performance.now(), dt = agora - arrastando.tv;
  if (dt > 8){
    arrastando.v = (e.clientX - arrastando.xv) / dt;
    arrastando.xv = e.clientX; arrastando.tv = agora;
  }
});

function soltar(){
  if (!arrastando) return;
  const a = arrastando; arrastando = null;
  arrastou = a.moveu;
  palco.dataset.arrastando = '0';
  trilho.dataset.arrasto = '0';

  /* projeção de inércia: 0,16s de velocidade, limitada a UM passo.
     Sem o limite, um flick no mobile atravessava as 4 obras e a
     galeria virava roleta — ninguém vê o que passou. */
  const proj = -(a.v * 160) / passoPx();
  vaiPara(pos + Math.max(-1, Math.min(1, proj)), null);
}
trilho.addEventListener('pointerup', soltar);
trilho.addEventListener('pointercancel', soltar);

/* ---------- clique no card ---------- */
fila.addEventListener('click', function(e){
  /* 4px de tolerância: soltar o dedo depois de arrastar 200px não é
     "escolhi este card" — o card sob o dedo ao soltar quase nunca é
     o que a pessoa queria. */
  if (arrastou){ arrastou = false; return; }
  const li = e.target.closest('.gal__item');
  if (li) vaiPara(+li.dataset.i, null);
});
fila.addEventListener('keydown', function(e){
  const li = e.target.closest('.gal__item');
  if (li && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); vaiPara(+li.dataset.i, null); }
});

btnAnt .addEventListener('click', () => anda(-1));
btnProx.addEventListener('click', () => anda(+1));

/* ---------- teclado: os quatro sentidos ----------
   ↑/← recuam, ↓/→ avançam. O eixo vertical existe porque o gesto
   mental de "próximo" numa lista é para baixo tanto quanto para a
   direita, e quem navega por teclado não deveria adivinhar qual dos
   dois esta peça aceita. */
palco.addEventListener('keydown', function(e){
  const k = e.key;
  if (k === 'ArrowLeft'  || k === 'ArrowUp'  ){ e.preventDefault(); anda(-1); }
  if (k === 'ArrowRight' || k === 'ArrowDown'){ e.preventDefault(); anda(+1); }
  if (k === 'Home'){ e.preventDefault(); vaiPara(0, null); }
  if (k === 'End' ){ e.preventDefault(); vaiPara(MAX, null); }
});

/* ---------- roda / trackpad ----------
   SÓ o eixo horizontal (deltaX dominante) passa a obra, e só ele
   ganha preventDefault. Sequestrar deltaY travaria a rolagem da
   página numa seção que não é pin: a pessoa gira a roda para
   descer, a página não anda, e ela acha que o site quebrou.
   Se você quiser mesmo que a roda vertical passe as obras, o
   caminho é pin de scroll (ScrollTrigger) — outra coreografia,
   ~80 linhas, e o mobile precisa de tratamento próprio. */
let travaRoda = 0;
trilho.addEventListener('wheel', function(e){
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault();
  const agora = performance.now();
  if (agora - travaRoda < 420) return;   /* 420ms ≈ o tempo do tween curto:
     abaixo disso o trackpad dispara em rajada e pula 3 obras num gesto */
  travaRoda = agora;
  anda(e.deltaX > 0 ? +1 : -1);
}, { passive:false });

/* ============================================================
   A PORTA DE SAÍDA — uma só, e de propósito.

   Única adição fora do bloco OS DADOS. Não muda geometria, curva,
   duração nem comportamento: só torna alcançável de fora o que o
   componente já faz por dentro.

   Existe porque a seção ganhou pin de rolagem (js/galeria-pin.js):
   enquanto a seção está travada, quem manda na posição da fila é o
   scroll, quadro a quadro. Isso não cabe em clique sintético — e a
   alternativa seria o integrador manter uma SEGUNDA ideia de "onde
   a fila está", que diverge da primeira no primeiro arrasto. Uma
   fonte da verdade, uma porta.
   ============================================================ */
window.__galFila = {
  escreve: escreve,          /* posição contínua (0..N-1), sem tween */
  vaiPara: vaiPara,          /* posição inteira, com o tween da casa */
  pos:     () => pos,
  total:   N
};

/* ---------- reveal por visibilidade, não por scroll ----------
   Cascata de CSS custa zero por quadro; amarrar ao scroll obrigaria
   a pessoa a rolar devagar para ver a entrada acontecer. */
new IntersectionObserver(function(ent, obs){
  ent.forEach(function(x){
    if (x.isIntersecting){
      palco.classList.add('gal--vivo'); obs.disconnect();
      setTimeout(function(){ palco.classList.add('gal--pronta'); }, N*80 + 700);
    }
  });
}, { threshold:.22 }).observe(palco);

escreve(0);
})();
