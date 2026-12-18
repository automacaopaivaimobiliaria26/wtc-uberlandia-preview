/* ==========================================================================
   Padrão Triple A (#leed) — o motor do edifício desenhado.

   Vindo de components/TripleA/triple-a.html sem reescrita: o JavaScript é
   intocável por contrato do PROMPT, exceto o bloco OS DADOS. As três
   mudanças da integração estão comentadas onde acontecem:

     1. SITE_PIN desliga o captador de roda desta peça — quem prende a seção
        é o js/secao-passos.js, como em #anatomia.
     2. A entrada não centraliza quando o pin manda.
     3. window.__tripleA publica escreve/passo/total.

   O que NÃO foi tocado, e por quê está no PROMPT: o sorteio determinístico
   (semente fixa), o comprimento dos fios por aritmética (getTotalLength não
   existe fora de <path> em navegador velho), os dois IntersectionObserver, e
   o segundo SEM disconnect — é ele que pausa tudo fora da tela.
   ========================================================================== */
(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   Nenhuma imagem: a torre é DESENHADA. São ~330 traços gerados a
   partir da geometria abaixo, e trocar um número aqui redesenha o
   edifício inteiro.

   CHAMADAS: a ordem do array é a ordem da apresentação.
     ax, ay : onde o ponto encosta na torre, em unidades do viewBox
              (0..1920 / 0..1080).
     tx     : onde o fio termina e o card começa.
   O REMATE é o passo 4, o último.
   ============================================================ */
/* "Padrão Triple A" saiu do título por pedido do cliente (correção 19):
   a seção passa a se chamar pela certificação que ela de fato apresenta. */
/* O LARANJA MUDOU DE PALAVRA  (25/08/2026, pedido do dono: "Certificação de
   laranja"). Ele estava em "Sustentabilidade", a última palavra — que é o
   padrão do deck, onde o `.hl` fecha a frase. Aqui ele passa para a PRIMEIRA,
   e a mudança tem lógica: o título já não é "Padrão Triple A", é o nome de uma
   certificação, e é a palavra "Certificação" que carrega o argumento.

   E "SUSTENTABILIDADE" FICOU LARANJA TAMBÉM (pedido do dono, na sequência).
   São as duas pontas do título: a primeira palavra e a última. Isso muda o que
   o destaque faz — deixa de apontar UMA palavra e passa a ENQUADRAR a frase,
   com o miolo em marfim. Funciona porque as duas são substantivos de mesmo
   peso ("Certificação", "Sustentabilidade") e porque não há uma terceira: dois
   destaques emolduram, três viram texto pintado.

   O SEGUNDO <br> SAIU. Ele quebrava depois de "e" e deixava "Sustentabilidade"
   sozinha numa linha — órfã de quinze letras. A coluna tem 600px e o título
   32px no teto: "Inteligência e Sustentabilidade" ocupa ~470px e cabe numa
   linha só, que é como o dono escreveu no pedido. */
const TITULO = '<b>Certificação</b> Global LEED:<br>Inteligência e <b>Sustentabilidade</b>';
const SUB    = 'Quatro decisões de engenharia que aparecem no custo operacional todo mês, e não na planta.';

/* A TORRE DEIXOU DE SER GERADA (23/08/2026): agora é o desenho real do
   WTC, em assets/img/triple-a-torre.png. Com FOTO preenchido, as seções 1
   a 7 do gerador não rodam — nem os 466 traços entram no DOM.

   O PNG É USADO COMO MÁSCARA, não como imagem colorida, e é por isso que
   ele é BRANCO sobre transparente: a `<mask>` do SVG mede LUMINÂNCIA, e o
   arquivo que veio (assets/img/TripleA.png) tem traço preto — luminância
   zero, máscara vazia, torre invisível. O branco é gerado do original
   trocando só o RGB e preservando o alfa.

   O ganho de mascarar em vez de desenhar a imagem direto: a cor continua
   saindo do gradiente `#tri-pele`, ou seja, dos tokens --tri-p1..p4. Mexer
   no dourado do site recolore a torre inteira, como antes.

   CAIXA: os quatro números abaixo encaixam o CORPO do prédio (x 236..935,
   y 13..1296 no PNG) exatamente na caixa que a geometria antiga ocupava —
   1272,7 a 1767,3 na horizontal e 104 a 1012 na vertical. O centro cai em
   1520, que é o G.CX de onde o halo, a nebulosa e a vinheta já miravam:
   por isso NENHUM DOS TRÊS precisou se mover. */
/* A FOTO DA SEÇÃO (correção 19): "usar esta imagem da fachada
   INCONEW_WTC_06-05_IMG05_NOITE". O arquivo antigo era uma MÁSCARA — branco
   sobre transparente, recolorida pelo gradiente da marca. A nova é uma
   fotografia, e por isso o modo prancha (css/triple-a.css) a trata como chão
   da cena, e não como máscara. O caminho antigo continua no repositório e
   volta a valer se alguém tirar a classe `tri--prancha`. */
const FOTO = {
  src:'assets/img/triple-a-torre.png',
  x:1105.6, y:94.8, w:829.4, h:949.8,
  /* a caixa do CORPO dentro daquela imagem — é ela que a varredura recorta */
  cx:1520, topo:104, meia:248, solo:956, base:1012
};

/* ax/ay REANCORADOS ao desenho novo: a borda esquerda da fachada nas duas
   primeiras alturas, e o poço central de elevadores na terceira — a mesma
   intenção dos números antigos (1314 / 1296 na face, 1514 no núcleo).
   Conferido pixel a pixel: os três caem sobre traço, com alfa 232, 255 e
   243 na vizinhança de 6px. */
const CHAMADAS = [
  { h:'Certificação LEED:',
    p:'Menor consumo de água e energia, menor impacto ambiental. Exigência mandatória para sedes de corporações multinacionais.',
    ax:1300, ay:372, tx:1104 },

  /* "Pele de Vidro Termoacústica" SAIU em 12/11/2026, a pedido do cliente
     ("Retirar a parte que fala termoacústica"). Era:
     { h:'Pele de Vidro Termoacústica:',
       p:'Conforto térmico e acústico garantido, reduzindo drasticamente o consumo de sistemas de ar-condicionado.',
       ax:1290, ay:556, tx:1104 }, */

  { h:'Elevadores Atlas Schindler Regenerativos:',
    p:'80% da energia consumida pelos elevadores é produzida pelo próprio movimento das máquinas.',
    ax:1520, ay:730, tx:1104 },

  /* OS DOIS ÚLTIMOS VIERAM DA CORREÇÃO 20 e não têm âncora na torre — são
     consequência econômica, não peça de engenharia, e não há ponto do prédio
     para onde apontar. Isso deixou de ser problema quando a seção virou
     prancha (`tri--prancha`) e os fios saíram: ax/ay ficam com o valor do
     item anterior só para o array continuar homogêneo, e ninguém os lê. */
  { h:'Custo Operacional Otimizado:',
    p:'O condomínio fica significativamente mais barato para as empresas inquilinas.',
    ax:1520, ay:730, tx:1104 },

  { h:'Premium Rent:',
    p:'O proprietário tem margem para cobrar um aluguel superior por m², aumentando seu cap rate.',
    ax:1520, ay:730, tx:1104 }
];

const REMATE = 'Menos custo operacional.<br>Maior valor líquido de locação.';

/* ---------- a geometria da torre — fonte única ---------- */
const G = {
  /* COM `FOTO` PREENCHIDO, SÓ CX / TOP / HW_MID / GY AINDA IMPORTAM: são
     eles que dão a caixa que a varredura recorta (seção 8). O resto —
     CROWN, HW_TOP, HW_BOT, MID_F, K1..K4, FLOORS, BALANCO, ARESTA — só
     alimentava o gerador de traços, que não roda mais. Ficam aqui porque
     apagar FOTO devolve o prédio desenhado inteiro, e é bom que devolva. */
  CX:1520,        // eixo vertical do edifício — o mesmo centro do PNG
  TOP:104,        // topo da estrutura
  CROWN:336,      // fim da treliça da coroa (TOP + 232)
  GY:956,         // linha do solo — era 940; medida no desenho novo
  PODIUM:1012,    // base do embasamento
  /* HW_MID 248 e não 232: o corpo do PNG dá 495,4 de largura na caixa. É a
     meia-largura que dimensiona o recorte da varredura — curta demais e a
     banda de luz não cobre a fachada inteira. */
  HW_TOP:212, HW_MID:248, HW_BOT:214, MID_F:.55,   // silhueta quase reta
  K1:1462, K2:1502, K3:1534, K4:1562,              // núcleo e poço
  FLOORS:14,

  /* BALANÇO — quanto a laje avança PARA FORA do prumo.
     No desenho original a aresta de trás, o gusset e a viga partiam
     da ponta externa e corriam para DENTRO: é a leitura de laje
     vista de baixo, com a face traseira escondida atrás da fachada.
     Para fora, a laje passa a ler como bandeja em balanço — a
     estrutura avança além do prumo e a sombra fica embaixo.

     18 + 10 = 28 unidades de avanço, e não 46 + 30 = 76.
     Com 76 são 15 andares × 2 lados = 30 bicos projetando, formando
     uma faixa de 76 unidades por toda a altura — mais larga que o
     poço de elevadores inteiro (100 un). O contorno da torre
     desaparecia atrás da própria estrutura, e a leitura virava
     cerca de degraus.
     28 é 12% da meia-largura: lê como bandeja em balanço sem
     competir com a silhueta.
     Os dois precisam ser DIFERENTES entre si — é a diferença que dá
     a espessura da bandeja. Iguais, ela fica sem aresta. */
  BALANCO:18, ARESTA:10
};

/* ---------- palco ---------- */
const palco  = document.getElementById('tri');
const svg    = document.getElementById('tri-svg');
const gFill  = document.getElementById('tri-fills');
const gTorre = document.getElementById('tri-torre');
const gSw    = document.getElementById('tri-sw');
const gLead  = document.getElementById('tri-lead');
const elLista= document.getElementById('tri-lista');
const pista  = document.getElementById('tri-pista');
const thumb  = pista.querySelector('.tri__thumb');
const NS = 'http://www.w3.org/2000/svg';
const N = CHAMADAS.length + 1;   /* as chamadas mais o remate */
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

document.getElementById('tri-titulo').innerHTML = TITULO;
document.getElementById('tri-sub').textContent = SUB;
document.getElementById('tri-box-t').innerHTML = REMATE;
document.getElementById('tri-box').style.setProperty('--i', N - 1);
pista.setAttribute('aria-valuemax', N);

/* ---------- silhueta ---------- */
function meia(y){
  const f = (y - G.TOP) / (G.GY - G.TOP);
  if (f <= G.MID_F) return G.HW_TOP + (G.HW_MID - G.HW_TOP) * Math.sin((f / G.MID_F) * Math.PI/2);
  return G.HW_MID + (G.HW_BOT - G.HW_MID) * Math.sin(((f - G.MID_F) / (1 - G.MID_F)) * Math.PI/2);
}
const eL = y => G.CX - meia(y);
const eR = y => G.CX + meia(y);
const passoAndar = (G.GY - G.CROWN) / G.FLOORS;

/* ---------- sorteio DETERMINÍSTICO ----------
   O original usava Math.random() no atraso dos montantes. Com random
   verdadeiro o edifício se desenha diferente a cada carregamento, e
   qualquer bug de timing vira impossível de reproduzir. Aqui a
   semente é fixa: o desenho é sempre o mesmo, e ainda assim nenhuma
   variação foi digitada à mão. */
let semente = 2166136261;
const rnd = () => ((semente = (semente * 1103515245 + 12345) >>> 0) % 100000) / 100000;

/* ---------- helpers de desenho ---------- */
function no(tag, attrs, pai){
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  (pai || gTorre).appendChild(e);
  return e;
}
/* traçado: pathLength=1 faz o dashoffset ir de 1 a 0 qualquer que
   seja o comprimento real. É o que permite desenhar ~330 linhas de
   tamanhos diferentes com o mesmo par de números, sem medir nenhuma. */
function traca(e, t){
  e.setAttribute('pathLength', 1);
  e.setAttribute('class', 'tri__d');
  e.style.setProperty('--t', t.toFixed(2));
  return e;
}
function linha(x1,y1,x2,y2,o,w,t,frio,cor){
  return traca(no('line',{ x1:x1, y1:y1, x2:x2, y2:y2,
    stroke: cor || (frio ? 'url(#tri-pele-dim)' : 'url(#tri-pele)'),
    'stroke-width': w || 1, opacity:o }), t);
}
function caminho(d,o,w,t,frio){
  return traca(no('path',{ d:d, fill:'none',
    stroke: frio ? 'url(#tri-pele-dim)' : 'url(#tri-pele)',
    'stroke-width': w || 1, opacity:o }), t);
}
function curva(fn,y0,y1,n){
  const p = [];
  for (let i=0;i<=n;i++){
    const y = y0 + (y1-y0) * i/n;
    p.push((i?'L':'M') + fn(y).toFixed(1) + ',' + y.toFixed(1));
  }
  return p.join(' ');
}
/* entra por opacity, não por traçado */
function surge(e,o,t){
  e.setAttribute('class','tri__f');
  e.style.setProperty('--o', o);
  e.style.setProperty('--t', t.toFixed(2));
  return e;
}

/* ============ 1 a 7, OU A FOTO ============
   Com FOTO preenchido o gerador de traços não roda. No lugar dele entram
   três nós: a máscara com o PNG, a máscara do levantamento, e um retângulo
   pintado com o mesmo `#tri-pele` que os traços usavam.

   O LEVANTAMENTO substitui o desenho traço a traço. Um PNG não tem
   `stroke-dashoffset` — não há o que "desenhar". O que dá para preservar é
   a coreografia: o prédio aparecia de cima para baixo em ~3,3s, e é isso
   que a segunda máscara faz. É um retângulo do DOBRO da altura da torre,
   branco na metade de cima e transparente na de baixo, que desce uma altura
   inteira. Só `transform` anima, então vai para o compositor.

   A borda do levantamento é uma faixa de 8% e não um corte seco: corte seco
   lê como persiana descendo, faixa lê como a estrutura ganhando corpo.
   ============ */
function desenhaFoto(){
  const defs = svg.querySelector('defs');
  const H = FOTO.base - FOTO.topo;

  const mFoto = no('mask',{ id:'tri-foto-m', maskUnits:'userSpaceOnUse',
    x:FOTO.x, y:FOTO.y, width:FOTO.w, height:FOTO.h }, defs);
  const img = no('image',{ x:FOTO.x, y:FOTO.y, width:FOTO.w, height:FOTO.h }, mFoto);
  img.setAttribute('href', FOTO.src);
  /* href sem namespace não pega em navegador antigo; o xlink continua
     válido e é ignorado pelos novos */
  img.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', FOTO.src);

  const g = no('linearGradient',{ id:'tri-ergue-g', x1:'0', y1:'0', x2:'0', y2:'1' }, defs);
  no('stop',{ offset:'0%',  'stop-color':'#fff' }, g);
  no('stop',{ offset:'50%', 'stop-color':'#fff' }, g);
  no('stop',{ offset:'58%', 'stop-color':'#fff', 'stop-opacity':'0' }, g);
  no('stop',{ offset:'100%','stop-color':'#fff', 'stop-opacity':'0' }, g);

  const mErgue = no('mask',{ id:'tri-ergue-m', maskUnits:'userSpaceOnUse',
    x:FOTO.x, y:FOTO.topo - H, width:FOTO.w, height:H*2 }, defs);
  const r = no('rect',{ x:FOTO.x, y:FOTO.topo - H, width:FOTO.w, height:H*2,
    fill:'url(#tri-ergue-g)', class:'tri__ergue' }, mErgue);
  r.style.setProperty('--erguer', H + 'px');

  const grupo = no('g',{ mask:'url(#tri-ergue-m)' }, gTorre);
  no('rect',{ x:FOTO.x, y:FOTO.y, width:FOTO.w, height:FOTO.h,
    fill:'url(#tri-pele)', mask:'url(#tri-foto-m)', class:'tri__foto' }, grupo);
}

if (FOTO) desenhaFoto();
else {

/* ============ 1. núcleo ============ */
[[G.K1,G.K2],[G.K3,G.K4]].forEach(function(b){
  surge(no('rect',{ x:b[0], y:G.TOP, width:b[1]-b[0], height:G.PODIUM-G.TOP,
    fill:'var(--tri-nucleo)' }, gFill), .55, .6);
});

/* ============ 2. montantes da pele ============ */
for (let fi=0; fi<G.FLOORS; fi++){
  const y0 = G.CROWN + passoAndar*fi, y1 = G.CROWN + passoAndar*(fi+1);
  [false,true].forEach(function(dir){
    let lo, hi;
    if (!dir){ lo = eL(y1); hi = lo + (G.K1 - lo)*.66; }
    else     { hi = eR(y1); lo = hi - (hi - G.K4)*.66; }
    /* os montantes descem 67% do vão, não o vão inteiro.
       Medido na referência: vão de 15px com montante até 10px. Com
       o vão cheio eles encostam na laje de baixo e a pele vira uma
       grade fechada — some a leitura de montante suspenso entre
       lajes, que é o que a pele de vidro é. */
    const fim = y0 + (y1 - y0) * .67;
    for (let x = lo+10; x < hi-4; x += 12){
      surge(no('line',{ x1:x, y1:y0+5, x2:x, y2:fim,
        stroke: dir ? 'url(#tri-pele-dim)' : 'url(#tri-pele)',
        'stroke-width':.7 }), .2, 1.5 + fi*.04 + rnd()*.4);
    }
  });
}

/* ============ 3. montantes de canto ============ */
[0,8,17].forEach(function(off,i){
  caminho(curva(y => eL(y)+off, G.TOP, G.GY, 28), .85-i*.18, i?.85:1.2, .3+i*.12);
  caminho(curva(y => eR(y)-off, G.TOP, G.GY, 28), .85-i*.18, i?.85:1.2, .3+i*.12, true);
});

/* ============ 4. coroa ============ */
linha(eL(G.TOP), G.TOP, eR(G.TOP), G.TOP, .95, 1.3, .25);
linha(eL(G.TOP)+26, G.TOP+22, eR(G.TOP)-26, G.TOP+22, .55, 1, .35);
linha(G.K1-140, G.TOP+46, G.K4+140, G.TOP+46, .45, 1, .45);
linha(G.K1-100, G.TOP+78, G.K4+100, G.TOP+78, .35, 1, .5);
[0,1].forEach(function(lado){
  const sgn = lado === 0 ? -1 : 1;
  const ax = G.CX + sgn*(G.HW_TOP-14), ay = G.TOP+8;
  const bx = G.CX + sgn*46, by = G.CROWN-16;
  const dx = bx-ax, dy = by-ay, ln = Math.hypot(dx,dy);
  const px = -dy/ln, py = dx/ln;              /* perpendicular ao feixe */
  for (let d=0; d<4; d++){
    const o = -d*12*sgn;
    linha(ax+px*o, ay+py*o, bx+px*o, by+py*o, .8-d*.11, d?.85:1.1, .55+d*.08, lado===1);
  }
  linha(bx, by, bx, by+34, .5, .9, 1.0, lado===1);
});
linha(eL(G.CROWN), G.CROWN, G.K1, G.CROWN, .7, 1.1, 1.05);
linha(G.K4, G.CROWN, eR(G.CROWN), G.CROWN, .7, 1.1, 1.05, true);

/* ============ 5. lajes ============ */
for (let i=0; i<=G.FLOORS; i++){
  const y = G.CROWN + passoAndar*i;
  const t = 1.15 + i*.05;
  const op = .46 + .24*(1 - i/G.FLOORS);
  [[false, eL(y), G.K1],[true, G.K4, eR(y)]].forEach(function(seg){
    const frio = seg[0], x0 = seg[1], x1 = seg[2];
    const xo = frio ? x1 : x0;      /* ponta externa, no prumo */
    const xi = frio ? x0 : x1;      /* ponta interna, no núcleo */
    const sg = frio ? -1 : 1;       /* sentido PARA DENTRO */
    const sf = -sg;                 /* sentido PARA FORA */
    const bal = xo + sf * G.BALANCO;   /* a ponta em balanço */

    /* a laje corre do balanço até o núcleo, caindo levemente na
       ponta livre — a curva Q mantém o controle do lado de dentro
       para a barriga da bandeja continuar apontando para baixo */
    caminho('M '+bal.toFixed(1)+','+(y+7)+' Q '+(xo+sg*46).toFixed(1)+','+y+' '+xi.toFixed(1)+','+y,
            op+.24, 1.2, t, frio);
    /* a aresta de trás agora sai PARA FORA do prumo, e é ela que
       revela a espessura da bandeja */
    caminho('M '+(bal + sf*G.ARESTA).toFixed(1)+','+(y-9)+' Q '+(xo+sg*70).toFixed(1)+','+(y-13)+' '+xi.toFixed(1)+','+(y-13),
            op*.75, .9, t+.05, frio);
    /* o gusset fecha o bico da bandeja, ligando a face de baixo à
       aresta de cima */
    linha(bal, y+7, bal + sf*G.ARESTA, y-9, op*.8, .9, t+.05, frio);
    /* a viga transversal sob a laje corre PARA DENTRO, na direção do
       núcleo: é ela que sustenta o balanço, e uma viga apontando
       para o vazio não sustentaria nada */
    if (i < G.FLOORS) linha(bal, y+14, xo+sg*116, y+14, op*.4, .8, t+.1, frio);
  });
}

/* ============ 6. poço de elevadores ============ */
[G.K1,G.K2,G.K3,G.K4].forEach(function(x,i){
  const borda = (i === 0 || i === 3);
  linha(x, G.TOP, x, G.PODIUM, borda?.9:.6, borda?1.1:.85, .7);
});
for (let yr = G.TOP+14; yr < G.GY; yr += 18){
  surge(no('line',{ x1:G.K2, y1:yr, x2:G.K3, y2:yr,
    stroke:'var(--tri-acc)', 'stroke-width':.85 }), .6, 1.0 + (yr-G.TOP)*.00055);
}

/* ============ 7. solo e embasamento ============ */
linha(G.CX-640, G.GY, G.CX+640, G.GY, .5, 1, 2.0);
linha(eL(G.GY)-2, G.GY-100, G.CX-610, G.GY, .4, .9, 2.05);
linha(eR(G.GY)+2, G.GY-100, G.CX+610, G.GY, .4, .9, 2.05, true);
const pl = eL(G.GY)-8, pr = eR(G.GY)+8;
linha(pl, G.GY, pl, G.PODIUM, .65, 1.1, 2.15);
linha(pr, G.GY, pr, G.PODIUM, .65, 1.1, 2.15, true);
linha(pl, G.PODIUM, pr, G.PODIUM, .65, 1.2, 2.25);
linha(pl+22, G.GY+46, G.K1, G.GY+46, .35, .9, 2.3);
linha(G.K4, G.GY+46, pr-22, G.GY+46, .35, .9, 2.3, true);

/* O EMBASAMENTO É UMA CAIXA, não três linhas soltas.
   Medi na referência: entre o solo e a base há duas horizontais
   (uma logo abaixo do solo, outra no pé) e 47 colunas com traço
   vertical contínuo. São os pilares do pódio — sem eles a base fica
   aberta e a torre parece flutuar sobre um risco.
   O passo de 26 unidades sai da própria contagem: 47 colunas numa
   largura de 535px de referência dão uma a cada 11px, que em
   unidades do palco é 26. */
(function(){
  const y1 = G.GY + 46, y2 = G.PODIUM;
  linha(pl, y1, pr, y1, .4, .9, 2.35);
  for (let x = pl + 26; x < pr - 10; x += 26){
    const frio = x > G.CX;
    linha(x, y1, x, y2, .3, .8, 2.4 + Math.abs(x - G.CX) * .0004, frio);
  }
})();

}

/* ============ 8. a varredura ============ */
const clipR = document.getElementById('tri-clip-r');
clipR.setAttribute('x', G.CX - G.HW_MID - 24);
clipR.setAttribute('y', G.TOP - 10);
clipR.setAttribute('width', 2*G.HW_MID + 48);
clipR.setAttribute('height', G.GY - G.TOP + 10);
/* a máscara horizontal tem a mesma caixa da banda: as duas quedas se
   multiplicam e o resultado é uma mancha de luz com centro, e não um
   retângulo com gradiente. */
(function(){
  const bx = G.CX - G.HW_MID - 24, bw = 2*G.HW_MID + 48, bh = 320;
  const mr = document.getElementById('tri-sweep-mr');
  mr.setAttribute('x', bx); mr.setAttribute('y', G.GY);
  mr.setAttribute('width', bw); mr.setAttribute('height', bh);
  const b = no('rect',{ x:bx, y:G.GY, width:bw, height:bh,
    fill:'url(#tri-sweep)', mask:'url(#tri-sweep-m)', class:'tri__sweep' }, gSw);
  /* a banda NASCE fora do recorte e MORRE fora dele: o curso é a
     altura da torre mais uma banda inteira em cada ponta. Antes o
     keyframe acendia a opacity de 0 para .8 em 784ms e apagava em
     840ms — um pisca visível nas duas pontas do trajeto. Saindo por
     fora, não há o que acender. */
  b.style.setProperty('--curso', (G.GY - G.TOP + bh*2).toFixed(0));
})();

/* ============ 9. as chamadas ============ */
let html = '';
CHAMADAS.forEach(function(c,i){
  const comp = Math.abs(c.tx - c.ax);
  const fio = no('line',{ x1:c.tx, y1:c.ay, x2:c.ax, y2:c.ay, class:'tri__fio' }, gLead);
  fio.style.setProperty('--i', i);
  /* comprimento por ARITMÉTICA: para uma reta é a diferença de x, e
     chamar getTotalLength() trocaria certeza por dependência de API —
     ela pertence a SVGGeometryElement e em navegador mais velho só
     existe em <path>. Se lançasse, o script morria na montagem com
     um sintoma traiçoeiro: tudo no DOM, nada visível, erro nenhum. */
  fio.style.setProperty('--len', comp.toFixed(1));

  const pt = no('circle',{ cx:c.ax, cy:c.ay, r:6, class:'tri__pt' }, gLead);
  pt.style.setProperty('--i', i);
  const anel = no('circle',{ cx:c.ax, cy:c.ay, r:6, class:'tri__anel' }, gLead);
  anel.style.setProperty('--i', i);

  html += '<article class="tri__c" style="--i:'+i+';--tx:'+c.tx+';--cy:'+c.ay+'">' +
            '<h3>' + c.h + '</h3><p>' + c.p + '</p>' +
            '<span class="tri__aro" aria-hidden="true"></span>' +
          '</article>';
});
/* uma string, um innerHTML: montar dezenas de nós com createElement
   dispara uma inserção por nó; assim é uma só */
elLista.innerHTML = html;

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   ACUMULA: no fim as três chamadas e o remate estão lá. O que muda
   com o passo é QUAL está em foco.
   ============================================================ */
let passo = 0;

function escreve(p){
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--tri-passo', passo);
  palco.style.setProperty('--p', (passo / N).toFixed(4));
  pista.setAttribute('aria-valuenow', passo);
  pista.setAttribute('aria-valuetext', passo === 0 ? 'Início'
    : (passo <= CHAMADAS.length ? CHAMADAS[passo-1].h.replace(':','') : 'Conclusão'));
}

/* ============================================================
   MODO APRESENTAÇÃO — cada scroll é UM movimento.

   A seção captura a roda ENQUANTO TEM PARA ONDE IR, e só. Passou do
   último passo (ou antes da capa), ela solta e a página rola. Sem
   essa liberação a pessoa fica presa e acha que o site travou.

   E o captador SÓ LIGA depois que a seção acorda E se centraliza:
   capturar o gesto antes de existir algo para navegar é pior que não
   capturar, e capturar com a seção meio fora da tela prende a pessoa
   olhando metade da peça.

   TRAVA de 620ms: um gesto de trackpad dispara uma rajada de dezenas
   de eventos wheel.
   LIMIAR de 42 no acumulador: roda de mouse manda deltas de ~100 e
   trackpad manda ~3 — contar eventos favoreceria o trackpad, contar
   delta bruto favoreceria o mouse.
   ============================================================ */
/* ============================================================
   O CAPTADOR DE RODA DESTA PEÇA FICA DESLIGADO NO SITE.

   O PROMPT já apontava (colisão 9a) que scroll suavizado é a briga mais
   provável — e o site roda ScrollSmoother. Mas o problema não é só de
   compatibilidade: a casa JÁ TEM esse motor, em cinco seções
   (js/secao-passos.js). A seção trava por ScrollTrigger, cada rolagem
   escreve o próximo passo, e no último ela solta. É a MESMA coreografia
   que este componente queria — implementada por quem entende do scroll
   daqui, e sem `preventDefault` disputando o evento com o smoother.

   Foi a mesma decisão tomada na anatomia, pelo mesmo motivo.

   Então aqui não se reescreve navegação: desliga-se a de dentro e
   publica-se a porta para a de fora. Teclado, clique e o passador
   arrastável continuam de pé — nenhum deles disputa a rolagem.

   Por isso a TRAVA e o LIMIAR seguem com os valores que o autor estimou:
   nunca chegam a rodar no desktop. Abaixo de 1025px o pin não existe e
   eles voltam a valer, com o toque.
   ============================================================ */
const SITE_PIN = !!(window.matchMedia && window.matchMedia('(min-width:1025px)').matches
                    && window.ScrollTrigger);

const LIMIAR = 42, TRAVA = 620;
let acumulado = 0, ultimoGesto = 0, vivo = false;
const podeCapturar = d => !SITE_PIN && vivo &&
                          ((d > 0 && passo < N) || (d < 0 && passo > 0));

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

/* clique na cena avança: na capa troca o título grande pelos
   detalhes, e daí em diante percorre. O passador e os cards têm ação
   própria e ficam de fora — closest e não target, porque o clique
   pode cair num filho. */
palco.addEventListener('click', function(e){
  if (e.target.closest('.tri__nav')) return;
  if (e.target.closest('.tri__c')) return;
  escreve(passo >= N ? 0 : passo + 1);
});
elLista.addEventListener('click', function(e){
  const c = e.target.closest('.tri__c');
  if (c) escreve(+c.style.getPropertyValue('--i') + 1);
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
    palco.classList.add('tri--vivo');

    /* o sweep entra só DEPOIS que a torre terminou de se desenhar.
       O último traço tem --t 2,3 e leva 0,9s, então 3,3s cobre com
       folga. Luz correndo por cima da construção apaga a leitura de
       "está sendo construído". */
    setTimeout(function(){ palco.classList.add('tri--pronta'); }, 3300);

    /* A ENTRADA CENTRALIZA A SEÇÃO, e o captador liga só depois.
       Sem isso, quem para de rolar com a peça meio fora fica olhando
       metade dela sem conseguir enquadrar — a roda já está
       capturada. scrollend quando existe (Chrome 114+); timeout como
       rede, porque sem o evento a peça nunca ligaria. */
    const liga = function(){ vivo = true; };
    /* com o pin do site no comando, centralizar aqui é disputar a posição
       com quem já está segurando a seção — e o `scrollIntoView` nativo
       ignora o transform que o ScrollSmoother põe no #smooth-content, então
       ele erraria o alvo além de brigar. */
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
   a pessoa rola para cima e para baixo. Sem ele, o sweep, o halo e o
   chasing continuam consumindo quadro numa seção que ninguém vê. */
new IntersectionObserver(function(ent){
  ent.forEach(function(x){ palco.classList.toggle('tri--pausa', !x.isIntersecting); });
}, { threshold:0 }).observe(palco);

/* ============================================================
   A PORTA — mesma família de __villaGavea, __hubWtc, __anatomia,
   __epicentro e __assinaturas. js/secao-passos.js chama este mesmo
   `escreve` que o clique na cena chama; a contagem continua morando
   aqui, num lugar só.
   ============================================================ */
window.__tripleA = {
  escreve: escreve,
  passo:   function(){ return passo; },
  total:   N
};

escreve(0);
})();
