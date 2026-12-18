/* ==========================================================================
   Informações comerciais (#comercial) — o motor da grade bento.

   Vindo de components/Sec23-Informacoes comerciais, sem reescrita: o
   JavaScript é intocável por contrato do PROMPT, exceto o bloco OS DADOS.
   As quatro mudanças da integração estão comentadas onde acontecem:

     1. As quatro fotos entraram no bloco OS DADOS (era placeholder autoral).
     2. SITE_PIN desliga o captador de roda — colisão 7e do próprio PROMPT.
     3. O auto-avanço para o bloco 1 sai quando o pin manda.
     4. window.__bento publica escreve/passo/total.

   O que NÃO foi tocado, e por quê está no PROMPT: a grade em `fr`, o
   quadrado de 200% do chasing, a máscara que subtrai, o `rotate()` em vez de
   @property, os anéis em SVG com dashoffset, o contador lendo
   `performance.now()` dentro do laço, o `tabular-nums`, os dois
   requestAnimationFrame e o segundo IntersectionObserver — o sem disconnect,
   que é quem pausa o chasing fora da tela.
   ========================================================================== */
(function(){
'use strict';

/* ============================================================
   OS DADOS — troque só isto.

   ─── AS IMAGENS ─────────────────────────────────────────────

   Quatro cards recebem foto. A conta é a mesma para todos: largura
   do card em CSS px no teto do palco, vezes 2 (retina de desktop).

     card              área do palco      no teto (1920)   master
     hero              2 col × 2 row       924 × 502      1848 × 1004
     oportunidade      2 col × 1 row       932 × 216      1864 ×  432
     vgv               2 col × 1 row       932 × 282      1864 ×  564
     comissões         2 col × 1 row       932 × 204      1864 ×  408

   Mínimo aceitável: metade do master (o dpr 1 do notebook).
   Sirva <picture> AVIF q52 → WebP q76 → JPG, com width/height
   declarados. A do hero leva fetchpriority="high" e NADA de lazy —
   ela é visível no primeiro quadro; as outras entram com lazy.

   ENQUADRAMENTO: cada card tem um véu que escurece o lado onde o
   texto vive (--veu-ang). Ponha o assunto da foto no lado OPOSTO ao
   texto, senão ele some sob a cortina.

   img vazio ('') = placeholder autoral e o arquivo abre sozinho.

   ─── OS BLOCOS ──────────────────────────────────────────────

   area   : [coluna, linha] no formato do grid-area, 4 colunas × 4 linhas.
   tipo   : 'hero' | 'anel' | 'destaque' | 'fluxo' | 'numero' | 'frase'
   A ordem do array É a ordem da apresentação. Mover um bloco de
   lugar no array muda a sequência; mover a `area` muda só onde ele
   aparece na tela.
   ============================================================ */
/* ==========================================================================
   DOIS BLOCOS, E NÃO OITO  (25/08/2026, decisão do dono)

   A lâmina passa a ser o FLUXO PADRÃO do slide 81, com a frase de fecho
   embaixo. Saíram seis blocos, e é honesto listar o que saiu com eles, porque
   é dado comercial e não enfeite:

     hero "Investimento Inteligente" · 40% durante a obra · 60% no habite-se ·
     condição especial de 6% à vista · VGV de R$ 380 mi · R$ 19 mi em comissões

   O conteúdo continua no histórico do arquivo; devolver qualquer um é
   reinserir o objeto no array e dar a ele uma `area`.

   A GRADE ENCOLHEU JUNTO. Eram 4 colunas × 4 fileiras com pesos medidos da
   referência; com dois blocos ela vira uma fileira flexível para o fluxo e uma
   automática para a frase — ver `.bt__grade` em css/bento.css. Manter as
   quatro fileiras deixaria os dois cards achatados no topo de uma grade
   desenhada para oito.
   ========================================================================== */
const CARDS = [
  { id:'fluxo', area:'1/1/2/5', tipo:'fluxo',
    kicker:'Fluxo padrão',
    itens:[ {ic:'baixo',  v:'15%', r:'De ato'},
            /* 12/11/2026, pedido do cliente: "no outro 15% colocar em baixo
               'até a entrega'". Era 'Em até 30x'. */
            {ic:'agenda', v:'15%', r:'Até a entrega'},
            {ic:'barras', v:'10%', r:'Em balões semestrais ou anuais'},
            {ic:'check',  v:'60%', r:'No habite-se'} ],
    /* A NOTA VIROU BLOCO (24/08/2026 — correção 31 do roteiro: "seguir igual
       referência do slide 81"). Lá o "CORREÇÃO PELO INCC" não é uma legenda
       em cinza no rodapé do card: é uma tarja laranja, do mesmo peso das
       quatro porcentagens. `destaque:true` é o que liga essa forma. */
    nota:'Correção pelo INCC', notaDestaque:true },

  { id:'posicao', area:'2/1/3/5', tipo:'frase', ic:'trofeu',
    titulo:'Posicione seu patrimônio no topo da',
    destaque:'cadeia alimentar imobiliária corporativa.' }
];

/* Ícones autorais de traço. Nenhum pacote, nenhum SVG de banco.
   viewBox 24×24, stroke herdando currentColor: a cor sai do token,
   não de dentro do desenho. */
const ICONES = {
  guindaste:'<path d="M4 21h10M6 21V6l12 3M6 6h13M18 9v4M18 13h-3M13 13v3"/>',
  agenda:   '<rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4"/>',
  raio:     '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  baixo:    '<circle cx="12" cy="12" r="9"/><path d="M12 7v9M8.5 12.5 12 16l3.5-3.5"/>',
  barras:   '<rect x="3" y="4" width="18" height="16" rx="2.4"/><path d="M8 16v-4M12 16V9M16 16v-6"/>',
  check:    '<circle cx="12" cy="12" r="9"/><path d="M8 12.5 11 15.5 16.5 9"/>',
  trofeu:   '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M10 20h4M12 13v7"/>',
  pizza:    '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M14 3.4A9 9 0 0 1 20.6 10H14z"/>'
};

/* ---------- palco ---------- */
const palco  = document.getElementById('bt');
const grade  = document.getElementById('bt-grade');
const N = CARDS.length;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');

function ico(nome, cls){
  return '<span class="' + (cls || 'bt__ic') + '" aria-hidden="true">' +
         '<svg viewBox="0 0 24 24">' + (ICONES[nome] || '') + '</svg></span>';
}

/* placeholder autoral, para o arquivo abrir sozinho sem asset. O
   desenho sai de uma semente derivada do id: cada card tem o seu,
   sempre o mesmo, e nenhum foi digitado à mão. */
function placeholder(seed){
  let h = 2166136261;
  for (let i=0;i<seed.length;i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  const rnd = () => ((h = (h*1103515245 + 12345) >>> 0) % 1000) / 1000;
  let t = '';
  for (let i=0;i<34;i++){
    const w = 2 + rnd()*4, x = (i/34)*106 - 3 + rnd()*1.6, alt = 12 + rnd()*54;
    t += '<rect x="'+x.toFixed(2)+'" y="'+(100-alt).toFixed(2)+'" width="'+w.toFixed(2)+
         '" height="'+alt.toFixed(2)+'" fill="var(--bt-ph-baixo)" opacity="'+(0.5+rnd()*0.5).toFixed(2)+'"/>';
    for (let j=0;j<Math.floor(alt/5);j++){
      if (rnd() > .5) continue;
      t += '<rect x="'+(x+w*.22).toFixed(2)+'" y="'+(100-alt+3+j*5).toFixed(2)+
           '" width="'+(w*.56).toFixed(2)+'" height="1.5" fill="var(--bt-acc)" opacity="'+
           (0.1+rnd()*0.45).toFixed(2)+'"/>';
    }
  }
  return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
    '<defs><linearGradient id="bt-g-'+seed+'" x1="0" y1="0" x2=".3" y2="1">'+
      '<stop offset="0" stop-color="var(--bt-ph-alto)"/>'+
      '<stop offset="1" stop-color="var(--bt-ph-baixo)"/></linearGradient></defs>'+
    '<rect width="100" height="100" fill="url(#bt-g-'+seed+')"/>' + t + '</svg>';
}

function fundo(c){
  if (c.img === undefined) return '';
  /* width/height declarados: sem eles, lazy numa img de container
     absoluto cria caixa de altura zero — o navegador nunca a
     considera perto da tela e ela nunca carrega. Some sem erro. */
  const im = c.img
    ? '<img src="'+c.img+'" alt="" width="1864" height="1004" decoding="async"' +
      (c.id === 'hero' ? ' fetchpriority="high"' : ' loading="lazy"') + '>'
    : placeholder(c.id);
  return '<span class="bt__img" aria-hidden="true">' + im + '</span>' +
         '<span class="bt__veu" aria-hidden="true" style="--veu-ang:' + (c.veu||'90deg') + '"></span>';
}

/* ---------- monta ----------
   Uma string, um innerHTML: montar dezenas de nós com createElement
   dispara uma inserção por nó; assim é uma só. */
grade.innerHTML = CARDS.map(function(c,i){
  let corpo = '';

  if (c.tipo === 'hero'){
    corpo =
      '<div class="bt__marca">' + ico('guindaste') +
        '<span>' + c.marca + '<small>' + c.marcaSub + '</small></span></div>' +
      '<h2 class="bt__h1">' + c.titulo + '<b>' + c.destaque + '</b></h2>' +
      '<p class="bt__lead">' + c.lead + '</p>' +
      '<div class="bt__selos">' +
        c.selos.map(function(s,k){
          return (k ? '<i class="bt__div" aria-hidden="true"></i>' : '') +
                 '<div class="bt__selo">' + ico(s.ic) +
                 '<span><b class="bt__sk">' + s.k + '</b>' +
                 '<span class="bt__sv">' + s.v + '</span></span></div>';
        }).join('') +
      '</div>';
  }

  else if (c.tipo === 'anel'){
    /* r=45 num viewBox 100: circunferência 2πr = 282,7. O valor vai
       para --circ e o CSS deriva o dashoffset — se alguém mudar o
       raio e esquecer disto, o arco passa de 100% ou nunca fecha. */
    corpo =
      '<p class="bt__kicker">' + c.kicker + '</p>' +
      '<div class="bt__linha" style="flex:1 1 auto">' +
        '<div class="bt__anel" style="--pct:' + (c.pct/100) + ';--circ:282.7">' +
          '<svg viewBox="0 0 100 100" aria-hidden="true">' +
            '<circle class="trilho" cx="50" cy="50" r="45"/>' +
            '<circle class="arco"   cx="50" cy="50" r="45"/></svg>' +
          '<b>' + c.pct + '%</b></div>' +
        '<div><p class="bt__t">' + c.titulo + '</p>' +
             '<p class="bt__p">' + c.texto + '</p></div>' +
      '</div>';
  }

  else if (c.tipo === 'destaque'){
    corpo =
      '<p class="bt__kicker">' + c.kicker + '</p>' +
      '<div class="bt__linha" style="flex:1 1 auto">' + ico(c.ic) +
        '<div><p class="bt__t">' + c.titulo + '</p>' +
             '<p class="bt__p">' + c.texto + '</p></div></div>';
  }

  else if (c.tipo === 'fluxo'){
    corpo =
      '<p class="bt__kicker">' + c.kicker + '</p>' +
      '<div class="bt__fluxo">' +
        c.itens.map(function(f,j){
          return '<div class="bt__f" style="--j:' + j + '">' + ico(f.ic) +
                 '<span><b class="bt__fv">' + f.v + '</b>' +
                 '<span class="bt__fr">' + f.r + '</span></span></div>';
        }).join('') +
      '</div>' +
      '<p class="bt__nota' + (c.notaDestaque ? ' bt__nota--bloco' : '') + '">' + c.nota + '</p>';
  }

  else if (c.tipo === 'numero'){
    corpo =
      '<p class="bt__kicker">' + c.kicker + '</p>' +
      (c.ic ? '<div class="bt__linha" style="flex:1 1 auto">' + ico(c.ic) + '<div>' : '<div style="flex:1 1 auto">') +
        '<p class="bt__num">' + c.prefixo +
          '<span data-conta="' + c.valor + '">0</span>' + c.sufixo + '</p>' +
        '<p class="bt__p">' + c.texto + '</p>' +
      (c.ic ? '</div></div>' : '</div>');
  }

  else if (c.tipo === 'frase'){
    corpo =
      '<div class="bt__linha" style="flex:1 1 auto">' + ico(c.ic) +
        '<h3 class="bt__t" style="font-size:clamp(14px,1.87cqw,36px);line-height:1.22;font-weight:400">' +
          c.titulo + '<br><b style="color:var(--gold-txt);font-weight:400">' + c.destaque + '</b></h3>' +
      '</div>';
  }

  /* `data-id` é o gancho de CSS por bloco. O fluxo precisa dele: a disposição
     2/1/1 das caixas e a largura da tarja do INCC valem SÓ nele, e um seletor
     por posição (`:nth-child`) quebraria na primeira vez que a ordem mudasse. */
  return '<article class="bt__c" data-id="' + c.id + '" style="--i:' + i + ';grid-area:' + c.area + '">' +
           fundo(c) +
           '<div class="bt__corpo">' + corpo + '</div>' +
           '<span class="bt__aro" aria-hidden="true"></span>' +
         '</article>';
}).join('');

const cards = Array.from(grade.children);

/* ============================================================
   A ÚNICA GRANDEZA: passo. Inteiro, 0..N.
   ACUMULA: no fim os oito blocos estão visíveis, que é a leitura do
   material impresso de onde a peça veio. O que muda com o passo é
   QUAL está em foco.
   ============================================================ */
let passo = 0;

function escreve(p){
  const antes = passo;
  passo = Math.max(0, Math.min(N, p));
  palco.style.setProperty('--bt-passo', passo);
  palco.style.setProperty('--p', (passo / N).toFixed(4));

  if (passo !== antes && passo > 0) conta(passo - 1);
}

/* ---------- os contadores ----------
   O único lugar da peça em que o JS escreve por quadro — e escreve
   TEXTO, que o CSS não sabe gerar. Roda por 1,1s quando o card entra
   em foco e para sozinho; nunca há dois contadores vivos ao mesmo
   tempo porque o anterior é cancelado.
   Fora daqui, o loop de gesto escreve uma custom property e o CSS
   deriva o resto. */
let rafConta = 0;
function conta(idx){
  cancelAnimationFrame(rafConta);
  const el = cards[idx] && cards[idx].querySelector('[data-conta]');
  if (!el) return;
  const alvo = +el.dataset.conta;
  if (reduzido.matches){ el.textContent = alvo; return; }
  const t0 = performance.now(), dur = 1100;
  /* o relógio é lido DENTRO do loop, e não vem do argumento do rAF.
     Os dois costumam ter a mesma origem, mas "costumam" não é
     garantia: se o timestamp do rAF vier de uma origem anterior a
     t0, k nasce negativo e o loop nunca chega em 1 — o contador roda
     para sempre, gastando um quadro por vez, sem nada na tela
     denunciando. Uma fonte só elimina a hipótese. */
  (function passoConta(){
    const k = Math.min(1, Math.max(0, (performance.now() - t0) / dur));
    /* saída cúbica: o número desacelera no fim, que é onde o olho
       está tentando ler o valor final */
    el.textContent = Math.round(alvo * (1 - Math.pow(1 - k, 3)));
    if (k < 1) rafConta = requestAnimationFrame(passoConta);
  })();
}

/* ============================================================
   MODO APRESENTAÇÃO — cada scroll é UM movimento.

   A seção captura a roda enquanto tem para onde ir, e SÓ enquanto
   tem. Passou do último bloco (ou antes do primeiro), ela solta e a
   página rola normalmente. Sem essa liberação a pessoa fica presa na
   seção e acha que o site travou — que é a razão pela qual eu não
   fazia isto por padrão antes.

   TRAVA DE 620ms: um gesto de trackpad dispara uma rajada de dezenas
   de eventos wheel. Sem a trava, um único movimento do dedo
   atravessaria a apresentação inteira.

   O ACUMULADOR existe porque roda de mouse manda deltas de ~100 e
   trackpad manda de ~3: contar eventos favoreceria o trackpad e
   contar delta bruto favoreceria o mouse. Acumular até um limiar
   trata os dois como o mesmo gesto.
   ============================================================ */
/* ============================================================
   O CAPTADOR DE RODA DESTA PEÇA FICA DESLIGADO NO SITE.

   É a colisão 7e do próprio PROMPT, marcada lá como teste obrigatório: o
   site roda ScrollSmoother, o `preventDefault` disputa o evento de roda com
   ele, e a inércia continua depois que devolvemos o controle. O PROMPT já
   apontava a saída — "a correção pode exigir trocar o captador de wheel por
   pin de scroll".

   E a casa tem esse motor pronto, em uso em seis seções
   (js/secao-passos.js): a seção trava por ScrollTrigger, cada rolagem
   escreve o próximo passo, e no último ela solta. É a MESMA coreografia que
   a seção 2 do PROMPT descreve — inclusive a liberação nas duas pontas, que
   lá é chamada de item nº 1.

   Então aqui não se reescreve navegação: desliga-se a de dentro e publica-se
   a porta para a de fora. Teclado, clique e o passador arrastável continuam
   de pé — nenhum deles disputa a rolagem.

   A TRAVA (620ms) e o LIMIAR (42) ficam com os valores que o autor estimou.
   No desktop eles nunca chegam a rodar; abaixo de 1025px o pin não existe e
   eles voltam a valer, com o toque.
   ============================================================ */
const SITE_PIN = !!(window.matchMedia &&
                    window.matchMedia('(min-width:1025px)').matches &&
                    window.ScrollTrigger);

const LIMIAR = 42, TRAVA = 620;
let acumulado = 0, ultimoGesto = 0;

palco.addEventListener('wheel', function(e){
  if (SITE_PIN) return;              /* quem prende a seção é o pin do site */
  const hor = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const d = hor ? e.deltaX : e.deltaY;
  if (!d) return;

  /* Nunca deixa o wheel atravessar a seção e rolar o documento. */
  e.preventDefault();

  const agora = performance.now();
  if (agora - ultimoGesto < TRAVA) return;

  acumulado += d;
  if (Math.abs(acumulado) < LIMIAR) return;
  ultimoGesto = agora;

  const dir = acumulado > 0 ? 1 : -1;
  const proximo = Math.max(0, Math.min(N, passo + dir));
  if (proximo !== passo) escreve(proximo);
  acumulado = 0;
}, { passive:false });

/* toque: mesma lógica, com o dedo. touch-action:pan-y no palco deixa
   o navegador rolar a página quando a gente não previne. */
let toqueY = null, toqueX = null;
palco.addEventListener('touchstart', function(e){
  toqueY = e.touches[0].clientY; toqueX = e.touches[0].clientX;
}, { passive:true });

palco.addEventListener('touchmove', function(e){
  if (toqueY === null) return;
  const dy = toqueY - e.touches[0].clientY;
  const dx = toqueX - e.touches[0].clientX;
  const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
  if (Math.abs(d) < 46) return;
  e.preventDefault();
  const agora = performance.now();
  if (agora - ultimoGesto < TRAVA) return;
  ultimoGesto = agora;
  const proximo = Math.max(0, Math.min(N, passo + (d > 0 ? 1 : -1)));
  if (proximo !== passo) escreve(proximo);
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


/* ---------- entrada por visibilidade ----------
   O primeiro bloco entra sozinho quando a seção aparece: uma
   apresentação que começa vazia parece quebrada, e a pessoa não sabe
   que precisa rolar para dentro dela. */
new IntersectionObserver(function(ent, obs){
  ent.forEach(function(x){
    if (!x.isIntersecting) return;
    obs.disconnect();
    palco.classList.add('bt--vivo');
    /* dois quadros antes de escrever o primeiro passo: os cards
       acabaram de entrar no DOM e o navegador ainda não computou
       estilo para eles. Sem isso a transição não tem estado inicial
       de onde partir e o bloco aparece pronto, sem revelar. */
    /* O AUTO-AVANÇO PARA O BLOCO 1 SAI QUANDO O PIN DO SITE MANDA.

       Ele existe porque "uma apresentação que começa vazia parece quebrada" —
       verdade quando a peça é solta na página e ninguém sabe que precisa
       rolar DENTRO dela. Com o pin não é o caso: a seção prende sozinha e a
       primeira rolagem já revela o bloco 1. Mantido, ele só apagaria o
       estado 0 — e o scrub escreveria 0 no quadro seguinte, dando o
       pisca-pisca que a anatomia teve pelo mesmo motivo.

       Os dois requestAnimationFrame continuam onde estão: sem eles a
       transição não tem estado inicial e o bloco aparece pronto.

       `Math.max(passo, 1)` E NÃO `escreve(1)`  (25/08/2026)

       O trabalho desta linha é "nunca começar vazio", e não "ficar no bloco 1".
       Desde que o js/secao-passos.js passou a entregar a cena PRONTA no
       estreito (`prontoNoEstreito`), ela chega aqui já em 2 de 2 — e um
       `escreve(1)` cravado desfazia isso, escondendo a segunda carta.

       O sintoma era discreto e por isso enganava: a carta não sumia, ficava a
       0,14 de opacidade. Um fantasma de texto claro sobre branco, que se lê
       como falha de renderização e não como "falta rolar".

       Com o `max` as duas intenções convivem: quem chegou em zero sobe para 1,
       quem já veio pronto fica onde está. */
    if (!SITE_PIN) requestAnimationFrame(function(){
      requestAnimationFrame(function(){ escreve(Math.max(passo, 1)); });
    });
  });
}, { threshold:.4 }).observe(palco);

/* PAUSA FORA DA TELA.
   Observador separado do de entrada, e sem disconnect: o de entrada
   dispara uma vez e some; este vive enquanto a página viver, porque
   a pessoa rola para cima e para baixo. O chasing é a única animação
   infinita da peça — sem isto ela continua girando numa seção que
   ninguém está vendo, e é o tipo de custo que não aparece em teste,
   só na máquina modesta do dia a dia. */
new IntersectionObserver(function(ent){
  ent.forEach(function(x){
    palco.classList.toggle('bt--pausa', !x.isIntersecting);
  });
}, { threshold:0 }).observe(palco);

/* ============================================================
   OS PONTOS DE POSIÇÃO — não vinham no arquivo.

   O PROMPT fala do "passador arrastável" em três lugares (seção 2, seção 10
   item 9, e a nota de ajustes: "o passador arrastável continua sendo a
   navegação visual"), e proíbe setas e o contador 8/8. Mas o arquivo entregue
   não tem passador nenhum — nem na marcação, nem no script. Ficou só um
   `</div>` órfão na marcação, sem div aberta correspondente, que é a marca de
   algo removido à mão.

   Aqui a navegação visual são oito pontos, no mesmo desenho do `.dotnav` da
   casa: mostram a posição e deixam pular, que é o que o PROMPT pede do
   passador, sem virar contador nem seta.

   ELES SOMEM NO DESKTOP. Com o pin de pé quem percorre é a rolagem, e um
   controle clicável seria um segundo dono da mesma variável — o passo
   aconteceria e o quadro seguinte de rolagem o desfaria. No celular, onde não
   há pin, eles voltam e são a única navegação além do dedo.
   ============================================================ */
(function(){
  const ol = document.getElementById('bt-pontos');
  if (!ol) return;
  ol.innerHTML = CARDS.map(function(c,i){
    return '<li><button class="bt__ponto" type="button" data-i="' + i +
           '" aria-label="Bloco ' + (i+1) + ' de ' + N + '"></button></li>';
  }).join('');
  const bts = [].slice.call(ol.querySelectorAll('.bt__ponto'));
  bts.forEach(function(b,i){
    /* cala no modo apresentação — ver a auditoria no bloco de js/rotas.js.
       A lâmina virou uma parada com os dois cards acesos; um clique num ponto
       apagaria o card de baixo, que é metade do argumento. */
    b.addEventListener('click', function(e){
      e.stopPropagation();
      if (document.documentElement.classList.contains('pmode-active')) return;
      escreve(i+1);
    });
  });
  /* o ponto aceso deriva do MESMO `passo`, num observador da custom property:
     nada de segunda contagem. Como o CSS não tem gatilho para custom property,
     a leitura acontece no clique e no escreve — que é o único lugar que muda. */
  const marca = function(){
    const p = parseInt(palco.style.getPropertyValue('--bt-passo'), 10) || 0;
    bts.forEach(function(b,i){
      b.classList.toggle('is-ativo', i === p - 1);
      b.setAttribute('aria-current', i === p - 1 ? 'true' : 'false');
    });
  };
  new MutationObserver(marca).observe(palco, { attributes:true, attributeFilter:['style'] });
  marca();
})();

/* ============================================================
   A PORTA — mesma família de __villaGavea, __hubWtc, __anatomia,
   __epicentro, __assinaturas, __tripleA, __comparativo, __nomesDePeso
   e __plantas. js/secao-passos.js chama este mesmo `escreve` que o
   passador chama; a contagem continua morando aqui, num lugar só.
   ============================================================ */
window.__bento = {
  escreve: escreve,
  passo:   function(){ return passo; },
  total:   N
};

escreve(0);
})();
