/* ==========================================================================
   Ferramenta de ajuste dos GRADIENTES SOBRE VÍDEO — de autor, não peça do site.

   Só liga com `?ajuste` na URL (ou Ctrl+Shift+V). Sem a flag, este arquivo
   testa uma string e volta: nada é criado, nada é observado, nada é escrito.
   Por isso pode ficar no index sem condicional de build.

   Nasceu só para o hero (era js/hero-tune.js). Passou a valer para os três
   lugares onde há gradiente sobre vídeo, porque o problema é o mesmo nos três
   e a resposta também:

     Hero          uma MÁSCARA de duas camadas recorta o vídeo. Ajusta-se o
                   enquadramento (x, y, tamanho), onde a rampa horizontal abre
                   e fecha, e onde a queda da base começa.
     Assinaturas   uma CORTINA (.scrim-heavy) é pintada por cima do vídeo.
                   Ajustam-se o ângulo e as quatro paradas.
     Rooftop       idem, com .scrim-bottom.

   O QUE ELA MOSTRA, em ordem de importância:

     contraste   o número que decide. Reconstrói o quadro num canvas, refaz a
                 composição (vídeo → máscara ou cortina → texto) e mede a
                 luminância do pixel MAIS CLARO sob cada linha de texto.
     réguas (R)  onde o texto acaba e onde a rampa abre e fecha.
     geometria   tamanho e posição da caixa.

   O pior pixel, e não a média: 30px de nuvem branca arruínam a palavra que
   estiver ali e somem numa média sobre a linha inteira. Referências: 7,38 é o
   teto (texto sobre o --bg puro), 7,0 é AAA, 4,5 é AA.

   E SOBRE MEDIR O VÍDEO INTEIRO: o pior quadro quase nunca é o primeiro nem o
   último. No Rivaben é o 77 de 121. O botão "Varrer vídeo" percorre o clipe
   parando de meio em meio segundo e guarda o pior — é a diferença entre
   "parece ok" e saber.
   ========================================================================== */
(function(){
  'use strict';

  var LIGADO = /[?&]ajuste\b/.test(location.search);

  /* ---------------------------------------------------------------------
     OS ALVOS. `campos` é o que aparece como slider; `tipo` decide como o
     contraste é composto e o que o bloco CSS exportado diz.
     --------------------------------------------------------------------- */
  var ALVOS = [
    /* `sec` é a seção medida, `onde` é o elemento que CARREGA O GRADIENTE, e
       os dois não são o mesmo no hero: as variáveis moram em #hero (para o
       CSS derivar --hv-r0/--hv-r1 lá) mas a máscara é aplicada no
       .hero-video, uma camada abaixo. Apontar `onde` para a seção fazia
       `getComputedStyle(el).maskImage` voltar vazio, e o contraste inteiro
       vinha nulo — sem erro nenhum no console. */
    { id:'hero', rot:'Hero — vídeo', sec:'#hero', tipo:'mascara',
      onde:'#hero .hero-video', texto:['h1', '.lead-hero', '.badge'],
      campos:[
        { v:'--hv-x',    rot:'Horizontal',            un:'px', min:-600, max:600, passo:2, casas:0 },
        { v:'--hv-y',    rot:'Vertical',              un:'px', min:-400, max:400, passo:2, casas:0 },
        { v:'--hv-larg', rot:'Tamanho',               un:'%',  min:40,   max:160, passo:1, casas:0 },
        { v:'--hv-ini',  rot:'Rampa — início',        un:'%',  min:0,    max:100, passo:1, casas:0 },
        { v:'--hv-fim',  rot:'Rampa — fim',           un:'%',  min:0,    max:100, passo:1, casas:0 },
        { v:'--hv-base',     rot:'Base — início da queda', un:'%', min:20, max:100, passo:1, casas:0 },
        /* o FIM da queda é campo próprio: terminar na borda (100) deixa o vídeo
           com ~20% de alfa a 90% da altura, e é essa sobra que vira mancha
           quente encostando na seção seguinte. */
        { v:'--hv-base-fim', rot:'Base — fim da queda',    un:'%', min:30, max:100, passo:1, casas:0 },
        { v:'--hv-op',   rot:'Opacidade',             un:'',   min:0,    max:1,   passo:.02, casas:2 }
      ] },
    { id:'assinaturas', rot:'Assinaturas — cortina', sec:'#assinaturas', tipo:'cortina',
      onde:'#assinaturas .slide-media',
      texto:['.asn__texto[data-ativo] .kicker', '.asn__texto[data-ativo] h2',
             '.asn__texto[data-ativo] .lead-hero', '.asn__prox-txt'],
      campos:null },
    /* ROOFTOP E HELIPONTO — os dois vídeos de cena (23/08/2026)

       O registro do rooftop existia desde que a seção era UMA TELA. Ela deixou
       de ser: com `cena-passos`, a seção mede 1.904px numa janela de 800 e o
       `sec` apontado para ela punha a caixa de medição em 238% da tela — o
       canvas compunha um retângulo que ninguém vê e o contraste saía de lá.
       `sec` passou a ser o PIN, que continua sendo uma tela.

       `caixa` fica explícito: a busca implícita procura `.slide-media` DENTRO
       de `sec`, e isso só continua certo enquanto `sec` for o pin.

       O heliponto é gêmeo e não estava na lista — mesma estrutura, mesma
       cortina, mesmo motor. Entrou junto. */
    { id:'rooftop', rot:'Rooftop — cortina', sec:'#rooftop .cn-pin', tipo:'cortina',
      onde:'#rooftop .cn__veu', saida:'#rooftop .cn__veu',
      caixa:'#rooftop .slide-media', midia:'#rooftop .slide-media video',
      texto:['.kicker', 'h2', '.cn__item b', '.cn__item .body-sm'],
      campos:null },

    /* O HELIPONTO NÃO ENTRA, e é decisão e não esquecimento: a cortina dele tem
       CINCO paradas mais um reforço lateral em 100°, e o primitivo desta
       ferramenta é de quatro paradas e um ângulo. Um alvo aqui mostraria oito
       sliders que não descrevem o que está na tela. Ver a nota em
       css/cena-passos.css. */

    /* PLANTAS — a fachada atrás da ficha técnica. Três ajustes de rota em
       relação às duas cortinas de cima, e os três pela mesma razão: esta
       seção não é uma tela, é um pin com curso de rolagem.

       1. `sec` é o PIN, e não a seção. `#plantas` mede 100svh + 3 × 64svh no
          modo site; o retângulo dela como caixa de medição poria o canvas em
          292% da tela e o contraste sairia de um lugar que ninguém vê.
       2. `caixa` precisa ser dito. O padrão procura `.hero-video__quadro` ou
          `.slide-media` DENTRO de `sec` — e aqui o `.slide-media` é irmão do
          conteúdo, dentro do pin, então o padrão até acharia; fica explícito
          porque a busca implícita depende de `sec` continuar sendo o pin.
       3. O texto medido é o do PRIMEIRO estado, com `.px__e1` no seletor. Os
          outros três não têm mais vídeo atrás (ver `--px-passo` em
          css/plantas.css) e medir um `h2` qualquer pegaria o da ficha técnica
          por acidente de ordem no DOM — certo pelo motivo errado. */
    { id:'plantas', rot:'Plantas — cortina (ficha técnica)',
      sec:'#plantas .px-pin', tipo:'cortina',
      onde:'#plantas .px__midia', saida:'.px__midia',
      caixa:'#plantas .px__midia', midia:'#plantas .px__video',
      texto:['.px__e1 .px__eyebrow', '.px__e1 h2',
             '.px__e1 .px__metrica strong', '.px__e1 .px__metrica span'],
      /* `midiaAjustavel` acrescenta os seis campos de enquadramento e luz aos
         nove da cortina (25/08/2026). Só as plantas por enquanto: os tokens
         `--mid-*` estão declarados em css/plantas.css, e ligar a bandeira num
         alvo sem eles daria seis sliders que não movem nada. */
      campos:null, midiaAjustavel:true },

    /* VILLA GÁVEA — enquadramento da FOTO, não de vídeo. Três diferenças que
       obrigaram um tipo próprio:

       1. A mídia é um <img>, não um <video>: não há quadro a varrer, e a
          medição pode acontecer assim que a imagem decodifica.
       2. As variáveis moram no `.vg__foto` (que carrega a máscara) e é lá que
          se escreve — daí `escreve` separado de `sec`.
       3. O texto medido não está sobre a foto crua: está sobre um CARD DE
          VIDRO. Sem compor esse véu antes, o contraste sairia catastrófico e
          falso. `veu` diz qual ancestral do texto carrega esse fundo. */
    { id:'villa-gavea', rot:'Villa Gávea — imagem', sec:'#villa-gavea', tipo:'imagem',
      onde:'#vg .vg__foto', escreve:'#vg .vg__foto', saida:'.vg__foto',
      midia:'#vg .vg__foto img', caixa:'#vg .vg__foto', veu:'.vg__card',
      texto:['.vg__card .vg__nome', '.vg__card .vg__sub'],
      campos:[
        { v:'--vgi-x',        rot:'Horizontal',            un:'px', min:-600, max:600, passo:2, casas:0 },
        { v:'--vgi-y',        rot:'Vertical',              un:'px', min:-400, max:400, passo:2, casas:0 },
        { v:'--vgi-esc',      rot:'Tamanho',               un:'%',  min:60,   max:200, passo:1, casas:0 },
        { v:'--vgi-op',       rot:'Opacidade',             un:'',   min:0,    max:1,   passo:.02, casas:2 },
        { v:'--vgi-topo-ini', rot:'Topo — início da subida',   un:'%', min:0,  max:60,  passo:1, casas:0 },
        { v:'--vgi-topo-fim', rot:'Topo — fim da subida',      un:'%', min:0,  max:60,  passo:1, casas:0 },
        { v:'--vgi-base-ini', rot:'Base — início da queda',    un:'%', min:40, max:100, passo:1, casas:0 },
        { v:'--vgi-base-fim', rot:'Base — fim da queda',       un:'%', min:40, max:100, passo:1, casas:0 },
        /* o eixo horizontal é o que dissolve as bordas laterais — e é o que
           faltava: com a foto em 1581px numa tela de 1920, esquerda e direita
           terminavam num corte reto contra o fundo da seção */
        { v:'--vgi-esq-ini',  rot:'Esquerda — início da subida',un:'%', min:0,  max:60,  passo:1, casas:0 },
        { v:'--vgi-esq-fim',  rot:'Esquerda — fim da subida',   un:'%', min:0,  max:60,  passo:1, casas:0 },
        { v:'--vgi-dir-ini',  rot:'Direita — início da queda',  un:'%', min:40, max:100, passo:1, casas:0 },
        { v:'--vgi-dir-fim',  rot:'Direita — fim da queda',     un:'%', min:40, max:100, passo:1, casas:0 }
      ] }
  ];

  /* os campos de cortina são os mesmos para as duas — quatro paradas e o
     ângulo. Gerados aqui para não repetir dezoito linhas iguais. */
  function camposDeCortina(){
    var c = [{ v:'--sc-ang', rot:'Ângulo', un:'°', min:0, max:360, passo:1, casas:0 }];
    for (var i = 0; i < 4; i++){
      c.push({ v:'--sc-a'+i, rot:'Parada '+i+' — opacidade', un:'', min:0, max:1, passo:.01, casas:2 });
      c.push({ v:'--sc-p'+i, rot:'Parada '+i+' — posição',   un:'%', min:0, max:100, passo:1, casas:0 });
    }
    return c;
  }
  /* ==========================================================================
     ENQUADRAMENTO E LUZ DA MÍDIA  (25/08/2026)

     A cortina responde "quanto escurece e onde"; estes seis respondem "onde
     está o vídeo" e "quanta luz ele tem". São os `--mid-*` declarados no CSS
     da seção — ver o bloco em css/plantas.css.

     OS LIMITES DOS TRÊS DE LUZ SÃO ESTREITOS DE PROPÓSITO. Brilho até 2,2 e
     contraste até 1,8 já é muito mais do que uma correção de exposição precisa,
     e passar disso não clareia: satura o alto da curva e o céu vira uma chapa
     branca sem desenho. O piso em 0,4 existe pelo lado oposto — "mais sem luz"
     é um pedido legítimo, e abaixo disso o quadro deixa de ter imagem.
     ========================================================================== */
  function camposDeMidia(){
    return [
      { v:'--mid-x',         rot:'Vídeo — horizontal', un:'px', min:-600, max:600, passo:2,   casas:0 },
      { v:'--mid-y',         rot:'Vídeo — vertical',   un:'px', min:-400, max:400, passo:2,   casas:0 },
      { v:'--mid-esc',       rot:'Vídeo — tamanho',    un:'%',  min:100,  max:180, passo:1,   casas:0 },
      { v:'--mid-luz',       rot:'Luz',                un:'',   min:.4,   max:2.2, passo:.02, casas:2 },
      { v:'--mid-contraste', rot:'Contraste',          un:'',   min:.5,   max:1.8, passo:.02, casas:2 },
      { v:'--mid-cor',       rot:'Saturação',          un:'',   min:0,    max:2,   passo:.02, casas:2 }
    ];
  }
  ALVOS.forEach(function(a){
    if (!a.campos) a.campos = camposDeCortina();
    /* a mídia vem ANTES da cortina na lista: quem abre o painel para consertar
       um quadro apagado mexe na luz primeiro, e o que se mexe primeiro fica em
       cima. */
    if (a.midiaAjustavel) a.campos = camposDeMidia().concat(a.campos);
  });

  var CHAVE = 'wtc:gradiente-tune';

  /* ======================================================================
     LEITURA DE GRADIENTES
     ====================================================================== */

  /* separa por vírgulas de PRIMEIRO NÍVEL: `rgba(0, 0, 0, 0) 750px` tem três
     vírgulas dentro dos parênteses que não separam nada */
  function divideVirgulas(txt){
    var partes = [], nivel = 0, atual = '';
    for (var i = 0; i < txt.length; i++){
      var ch = txt[i];
      if (ch === '(') nivel++;
      else if (ch === ')') nivel--;
      if (ch === ',' && nivel === 0){ partes.push(atual); atual = ''; }
      else atual += ch;
    }
    partes.push(atual);
    return partes;
  }
  function paradasDoGradiente(g){
    return divideVirgulas(g.slice(g.indexOf('(') + 1, g.lastIndexOf(')')));
  }
  /* mask-image e background-image podem ter VÁRIAS camadas */
  function camadas(txt){
    return divideVirgulas(txt || '').map(function(t){ return t.trim(); })
      .filter(function(t){ return t.indexOf('linear-gradient') === 0; });
  }

  /* de "rgb(0, 0, 0) min(1170px, 100%)" tirar cor e posição separadas.
     Cortar pelo ÚLTIMO `)` funciona para `rgba(0,0,0,0) 750px` e falha
     justamente na parada que interessa, porque a posição também pode ser uma
     função e o último parêntese é o dela. O jeito certo é fechar a função da
     COR: casar o parêntese de abertura dela e ir até o que o fecha. */
  function partesDaParada(t){
    t = t.trim();
    var m = /^[a-zA-Z-]+\(/.exec(t);
    if (m){
      var n = 0, i = m[0].length - 1;
      for (; i < t.length; i++){
        if (t[i] === '(') n++;
        else if (t[i] === ')'){ n--; if (n === 0){ i++; break; } }
      }
      return { cor: t.slice(0, i), pos: t.slice(i).trim() };
    }
    var sp = t.indexOf(' ');
    return sp === -1 ? { cor:t, pos:'' } : { cor:t.slice(0, sp), pos:t.slice(sp + 1).trim() };
  }

  /* resolve QUALQUER cor CSS pintando 1px e lendo de volta. Parser de string
     aqui foi o que já me deu #F6F1E7 como [6,1,7]. */
  var cv1 = document.createElement('canvas'); cv1.width = cv1.height = 1;
  var g1 = cv1.getContext('2d', { willReadFrequently:true });
  function cor(str){
    g1.clearRect(0,0,1,1); g1.fillStyle = '#000'; g1.fillStyle = str; g1.fillRect(0,0,1,1);
    var d = g1.getImageData(0,0,1,1).data;
    return [d[0], d[1], d[2], d[3]/255];
  }

  /* Comprimentos resolvidos PELO BROWSER, não por regex.
     O computed devolve `min(1170px, 100%)` literal, e um regex pegaria 1170 —
     o valor ANTES do clamp. Uma div de medição dentro do próprio elemento
     recebe a expressão como `width` e o browser resolve calc(), min(), var()
     e porcentagem. A base é o COMPRIMENTO DA LINHA do gradiente: num
     gradiente vertical, `40%` é 40% da altura. */
  var caixaRegua = null, regua = null;
  function resolvePx(el, expr, base){
    if (!regua || !regua.isConnected || regua.parentNode.parentNode !== el){
      if (caixaRegua) caixaRegua.remove();
      caixaRegua = document.createElement('div');
      caixaRegua.style.cssText = 'position:absolute;left:0;top:0;height:0;visibility:hidden;pointer-events:none';
      regua = document.createElement('div');
      regua.style.cssText = 'height:0';
      caixaRegua.appendChild(regua);
      el.appendChild(caixaRegua);
    }
    caixaRegua.style.width = base + 'px';
    regua.style.width = '0px';
    regua.style.width = expr;
    var w = regua.getBoundingClientRect().width;
    return isFinite(w) ? w : 0;
  }

  /* ---------------------------------------------------------------------
     UMA CAMADA como função (x,y) -> [r,g,b,a].

     A primeira versão assumia 90deg e olhava só o x. Bastava enquanto a
     máscara era horizontal em toda parte, e passou a mentir no dia em que o
     mobile ganhou máscara VERTICAL. Como este número é a única coisa aqui que
     decide, uma medição que só vale para um caso é pior que nenhuma.

     Geometria: a linha do gradiente passa pelo centro da caixa na direção
     (sin θ, −cos θ) — θ=0 aponta para cima, 90 para a direita — e mede
     |W·sin θ| + |H·cos θ|. A posição de um pixel na linha é a projeção dele
     nessa direção, deslocada de meio comprimento.
     --------------------------------------------------------------------- */
  function camadaComoFuncao(el, g, W, H){
    if (g.indexOf('linear-gradient') === -1) return null;
    var ma = /linear-gradient\(\s*(-?[\d.]+)deg/.exec(g);
    var rad = (ma ? parseFloat(ma[1]) : 180) * Math.PI / 180;
    var dx = Math.sin(rad), dy = -Math.cos(rad);
    var L = Math.abs(W*Math.sin(rad)) + Math.abs(H*Math.cos(rad));
    if (!(L > 0)) return null;

    var paradas = paradasDoGradiente(g)
      .filter(function(t){ return !/^\s*-?[\d.]+deg\s*$/.test(t); })
      .map(partesDaParada)
      .map(function(b, i, arr){
        return { t: b.pos ? resolvePx(el, b.pos, L) : (i === 0 ? 0 : L), c: cor(b.cor) };
      });
    if (paradas.length < 2) return null;

    return function(x, y){
      var t = (x - W/2)*dx + (y - H/2)*dy + L/2;
      if (t <= paradas[0].t) return paradas[0].c;
      for (var i = 1; i < paradas.length; i++){
        if (t <= paradas[i].t){
          var d = paradas[i].t - paradas[i-1].t;
          var k = d > 0 ? (t - paradas[i-1].t) / d : 1;
          var a = paradas[i-1].c, b = paradas[i].c;
          return [a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k,
                  a[2]+(b[2]-a[2])*k, a[3]+(b[3]-a[3])*k];
        }
      }
      return paradas[paradas.length-1].c;
    };
  }

  /* MÁSCARA: o alfa é o PRODUTO das camadas, porque elas são combinadas por
     `mask-composite:intersect` — e interseção de máscaras é multiplicação.
     Ler só a primeira diria "o vídeo está cheio aqui" na faixa de baixo, onde
     a segunda já o apagou. */
  function mascaraComoAlpha(el, W, H){
    var cs = getComputedStyle(el);
    var fs = camadas(cs.maskImage || cs.webkitMaskImage)
      .map(function(g){ return camadaComoFuncao(el, g, W, H); }).filter(Boolean);
    if (!fs.length) return null;
    return function(x, y){
      var a = 1;
      for (var i = 0; i < fs.length; i++) a *= fs[i](x, y)[3];
      return a;
    };
  }
  /* CORTINA: uma camada só, e o que importa é a cor inteira, não só o alfa */
  function cortinaComoCor(el, W, H){
    var g = camadas(getComputedStyle(el, '::after').backgroundImage)[0];
    return g ? camadaComoFuncao(el, g, W, H) : null;
  }

  function lum(r, g, b){
    function f(c){ c /= 255; return c <= .03928 ? c/12.92 : Math.pow((c + .055)/1.055, 2.4); }
    return .2126*f(r) + .7152*f(g) + .0722*f(b);
  }
  function contraste(a, b){
    var A = lum(a[0],a[1],a[2]) + .05, B = lum(b[0],b[1],b[2]) + .05;
    return Math.max(A,B) / Math.min(A,B);
  }
  function sobre(fg, bg){
    return [fg[0]*fg[3] + bg[0]*(1-fg[3]),
            fg[1]*fg[3] + bg[1]*(1-fg[3]),
            fg[2]*fg[3] + bg[2]*(1-fg[3])];
  }

  /* ======================================================================
     CONTRASTE — o número que decide.

     Canvas não tem mask-image nem ::after, então a composição é refeita à
     mão: desenha-se o vídeo com o mesmo object-fit:cover, aplica-se a
     máscara (ou a cortina) pixel a pixel, e o resultado é composto sobre o
     --bg. Depois, para cada LINHA de texto, mede-se a luminância do pixel
     mais claro sob ela e calcula-se o contraste WCAG contra a cor do texto —
     já achatada contra o fundo, porque o corpo do texto é rgba com alpha.
     ====================================================================== */
  var FUNDO = [10, 11, 15];

  function medeContraste(alvo){
    var sec = document.querySelector(alvo.sec);
    if (!sec) return null;
    /* A MÍDIA pode ser vídeo ou imagem. O que muda entre os dois é só de onde
       saem as dimensões naturais — o resto da composição é idêntico. */
    var v = alvo.midia ? document.querySelector(alvo.midia) : sec.querySelector('video');
    if (!v) return null;
    var mw = v.videoWidth || v.naturalWidth, mh = v.videoHeight || v.naturalHeight;
    if (!mw || !mh) return null;

    var hb = sec.getBoundingClientRect();
    var W = Math.max(1, Math.round(hb.width)), H = Math.max(1, Math.round(hb.height));
    if (W < 4 || H < 4) return null;

    /* a caixa da mídia: no hero é o .hero-video__quadro, que se move; nas
       cortinas é a própria .slide-media; na imagem, o alvo diz qual é */
    var caixa = (alvo.caixa && document.querySelector(alvo.caixa)) ||
                sec.querySelector('.hero-video__quadro') || sec.querySelector('.slide-media');
    var qb = caixa.getBoundingClientRect();
    var esc = Math.max(qb.width/mw, qb.height/mh);
    var sw = mw*esc, sh = mh*esc;
    /* o `scale`/`translate` do enquadramento vive no <img> e não entra no
       rect da caixa; sem aplicá-lo aqui, o canvas mediria a foto no lugar
       antigo e o número não teria relação com o que está na tela */
    /* DOIS PREFIXOS PARA A MESMA PERGUNTA. O enquadramento da Villa Gávea nasceu
       com `--vgi-*` (é imagem, e os tokens já estavam publicados); o das cenas
       de vídeo é `--mid-*`. Ler os dois aqui é o que evita um terceiro caminho
       de medição — a conta é idêntica, só o nome do token muda. */
    var cs = getComputedStyle(v);
    function num(a, b){
      var x = parseFloat(cs.getPropertyValue(a));
      if (!isNaN(x)) return x;
      x = parseFloat(cs.getPropertyValue(b));
      return isNaN(x) ? null : x;
    }
    var zoom = num('--vgi-esc', '--mid-esc');
    if (zoom !== null && zoom > 0){
      var k = zoom/100;
      sw *= k; sh *= k;
    }
    var dx = num('--vgi-x', '--mid-x') || 0;
    var dy = num('--vgi-y', '--mid-y') || 0;

    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d', { willReadFrequently:true });
    /* A LUZ ENTRA NA MEDIÇÃO, e não entrar seria pior que não medir. O
       `filter` do CSS muda a luminância de cada pixel do vídeo; sem repeti-lo
       aqui, o número diria o contraste de um quadro que não está na tela — e
       diria com toda a confiança de um número. `ctx.filter` faz exatamente a
       mesma conta do CSS.

       Dentro de try: navegador que não suporta `ctx.filter` ignora a atribuição
       em silêncio, e aí o número volta a ser o do arquivo cru. Melhor um número
       conservador que nenhum. */
    try {
      var luz = num('--mid-luz', '--nada'), ctr = num('--mid-contraste', '--nada'),
          sat = num('--mid-cor', '--nada');
      if (luz !== null || ctr !== null || sat !== null){
        g.filter = 'brightness(' + (luz === null ? 1 : luz) + ') ' +
                   'contrast('   + (ctr === null ? 1 : ctr) + ') ' +
                   'saturate('   + (sat === null ? 1 : sat) + ')';
      }
    } catch(e){}
    try {
      g.drawImage(v, (qb.left - hb.left) + (qb.width - sw)/2 + dx,
                     (qb.top  - hb.top ) + (qb.height - sh)/2 + dy, sw, sh);
    } catch(e){ return null; }
    try { g.filter = 'none'; } catch(e){}
    var d = g.getImageData(0, 0, W, H).data;

    var alvoEl = document.querySelector(alvo.onde);
    var fAlpha = (alvo.tipo === 'mascara' || alvo.tipo === 'imagem')
                 ? mascaraComoAlpha(alvoEl, W, H) : null;
    var fCor   = alvo.tipo === 'cortina' ? cortinaComoCor(alvoEl, W, H)   : null;
    if (!fAlpha && !fCor) return null;
    var op = alvo.tipo === 'mascara'
      ? (parseFloat(getComputedStyle(sec).getPropertyValue('--hv-op')) || 1)
      : alvo.tipo === 'imagem'
      ? (parseFloat(getComputedStyle(v).getPropertyValue('--vgi-op')) || 1) : 1;

    var LFUNDO = lum(FUNDO[0], FUNDO[1], FUNDO[2]);
    var pior = { cr: 1e9 };

    alvo.texto.forEach(function(sel){
      var el = sec.querySelector(sel);
      if (!el) return;
      var m = cor(getComputedStyle(el).color);
      var Lt = lum.apply(null, sobre(m, FUNDO));

      /* O VÉU — o fundo do card de vidro, quando existe. Sem compor esta
         camada o número sairia catastrófico e FALSO: o texto do Villa Gávea
         nunca encosta na foto crua, ele mora sobre `--vg-card-bg` (preto a
         62%). O `backdrop-filter: blur` do card fica de fora da conta de
         propósito — borrar SUAVIZA o pior pixel, então ignorá-lo erra para o
         lado seguro: o número medido é um pouco pior do que a realidade. */
      var veuEl = alvo.veu ? el.closest(alvo.veu) : null;
      var veu = veuEl ? cor(getComputedStyle(veuEl).backgroundColor) : null;
      if (veu && veu[3] === 0) veu = null;

      var rg = document.createRange(); rg.selectNodeContents(el);
      [].slice.call(rg.getClientRects()).forEach(function(r){
        if (r.width <= 1 || r.height <= 1) return;
        var x0 = Math.max(0, Math.floor(r.left - hb.left)), x1 = Math.min(W, Math.ceil(r.right  - hb.left));
        var y0 = Math.max(0, Math.floor(r.top  - hb.top )), y1 = Math.min(H, Math.ceil(r.bottom - hb.top ));
        if (x1 <= x0 || y1 <= y0) return;
        var maxL = LFUNDO, pix = FUNDO;
        for (var y = y0; y < y1; y += 2){
          for (var x = x0; x < x1; x += 2){
            var i = (y*W + x)*4;
            var comp;
            if (fAlpha){
              var a = fAlpha(x, y) * op;
              if (a <= 0) continue;
              comp = [FUNDO[0]*(1-a) + d[i]*a, FUNDO[1]*(1-a) + d[i+1]*a, FUNDO[2]*(1-a) + d[i+2]*a];
            } else {
              comp = sobre(fCor(x, y), [d[i], d[i+1], d[i+2]]);
            }
            if (veu) comp = sobre(veu, comp);
            var l = lum(comp[0], comp[1], comp[2]);
            if (l > maxL){ maxL = l; pix = comp; }
          }
        }
        var cr = contraste(sobre(m, pix), pix);
        if (cr < pior.cr) pior = { cr:cr, sel:sel, dir:Math.round(r.right - hb.left),
                                   fundo:pix.map(Math.round) };
      });
    });
    return pior.cr === 1e9 ? null : pior;
  }

  /* ======================================================================
     PAINEL
     ====================================================================== */
  var ESTILO = [
  '#gtune{position:fixed;z-index:99999;right:16px;top:16px;width:318px;max-height:calc(100vh - 32px);',
    'overflow:auto;font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;color:#F6F1E7;',
    'background:rgba(12,13,18,.95);border:1px solid rgba(240,159,84,.34);border-radius:10px;',
    'box-shadow:0 18px 48px rgba(0,0,0,.6);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}',
  '#gtune header{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;',
    'background:rgba(240,159,84,.12);letter-spacing:.06em;text-transform:uppercase;font-size:10.5px;color:#F09F54;',
    'position:sticky;top:0;z-index:2}',
  '#gtune header button{background:none;border:0;color:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0 2px}',
  '#gtune select{width:calc(100% - 24px);margin:10px 12px 2px;padding:6px 8px;font:inherit;font-size:11px;',
    'color:#F6F1E7;background:#14161d;border:1px solid rgba(255,255,255,.14);border-radius:6px}',
  '#gtune label{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;padding:6px 12px 3px}',
  '#gtune label span{font-size:10.5px;opacity:.68;letter-spacing:.04em}',
  '#gtune label b{font-size:11.5px;color:#F09F54;font-weight:600;justify-self:end;min-width:52px;text-align:right}',
  '#gtune label input{grid-column:1/-1;width:100%;accent-color:#F09F54;height:16px;margin:0}',
  '#gtune .g-med{margin:8px 12px 0;padding:8px 10px;font-size:10.5px;line-height:1.65;',
    'background:rgba(255,255,255,.045);border-radius:6px;opacity:.92}',
  '#gtune .g-med b{color:#F6F1E7}',
  '#gtune .g-med b.bom{color:#7BD88F}',
  '#gtune .g-med b.ruim{color:#FF8A6B}',
  '#gtune pre{margin:8px 12px;padding:9px 10px;font-size:10.5px;line-height:1.55;background:#07080b;',
    'border:1px solid rgba(255,255,255,.09);border-radius:6px;white-space:pre;overflow-x:auto;',
    'color:#CDE3FF;user-select:all}',
  '#gtune footer{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 12px}',
  '#gtune footer button{flex:1 1 46%;padding:7px 4px;font:inherit;font-size:10.5px;cursor:pointer;',
    'color:#0A0B0F;background:#F09F54;border:0;border-radius:5px}',
  '#gtune footer button:nth-child(n+2){background:rgba(255,255,255,.1);color:#F6F1E7}',
  '#gtune-reguas{position:fixed;inset:0;z-index:99998;pointer-events:none;opacity:0;transition:opacity .15s}',
  '#gtune-reguas[data-on]{opacity:1}',
  '#gtune-reguas i{position:absolute;top:0;bottom:0;width:1px;background:#F09F54}',
  '#gtune-reguas i[data-r="texto"]{background:#7BD88F}',
  '#gtune-reguas i[data-r="fim"]{background:#6BA8FF}',
  '#gtune-reguas em{position:absolute;bottom:14px;left:5px;font:10px/1 ui-monospace,monospace;',
    'font-style:normal;white-space:nowrap;color:#0A0B0F;background:#F09F54;padding:3px 5px;border-radius:3px}',
  '#gtune-reguas i[data-r="texto"] em{background:#7BD88F}',
  '#gtune-reguas i[data-r="fim"] em{background:#6BA8FF;left:auto;right:5px}'
  ].join('');

  function poeEstilo(){
    if (document.getElementById('gtune-css')) return;
    var st = document.createElement('style');
    st.id = 'gtune-css'; st.textContent = ESTILO;
    document.head.appendChild(st);
  }

  function abre(){
    if (document.getElementById('gtune')) return;
    poeEstilo();

    var p = document.createElement('div');
    p.id = 'gtune';
    p.innerHTML =
      '<header>Gradientes sobre vídeo <button type="button" data-fecha aria-label="Fechar">×</button></header>' +
      '<select data-alvo></select>' +
      '<div data-campos></div>' +
      '<div class="g-med" data-med></div>' +
      '<pre data-saida></pre>' +
      '<footer>' +
        '<button type="button" data-copia>Copiar CSS</button>' +
        '<button type="button" data-varre>Varrer vídeo</button>' +
        '<button type="button" data-reguas>Réguas (R)</button>' +
        '<button type="button" data-zera>Zerar</button>' +
      '</footer>';
    document.body.appendChild(p);

    var reguas = document.createElement('div');
    reguas.id = 'gtune-reguas';
    reguas.innerHTML = '<i data-r="texto"><em>fim do texto</em></i>' +
                       '<i data-r="ini"><em>rampa começa</em></i>' +
                       '<i data-r="fim"><em>rampa cheia</em></i>';
    document.body.appendChild(reguas);

    var sel      = p.querySelector('[data-alvo]');
    var elCampos = p.querySelector('[data-campos]');
    var elMed    = p.querySelector('[data-med]');
    var elSaida  = p.querySelector('[data-saida]');

    var disponiveis = ALVOS.filter(function(a){ return document.querySelector(a.sec); });
    disponiveis.forEach(function(a, i){
      var o = document.createElement('option');
      o.value = a.id; o.textContent = a.rot; sel.appendChild(o);
    });

    var alvo = disponiveis[0], estado = {}, ultimo = null;

    function elDoAlvo(){ return document.querySelector(alvo.onde); }

    function leEstado(){
      estado = {};
      var el = elDoAlvo();
      var cs = getComputedStyle(document.querySelector(alvo.escreve) ||
                                (alvo.tipo === 'mascara' ? document.querySelector(alvo.sec) : el));
      alvo.campos.forEach(function(c){
        estado[c.v] = parseFloat(cs.getPropertyValue(c.v));
        if (isNaN(estado[c.v])) estado[c.v] = 0;
      });
      try {
        var salvo = JSON.parse(localStorage.getItem(CHAVE) || '{}')[alvo.id];
        if (salvo) alvo.campos.forEach(function(c){
          if (typeof salvo[c.v] === 'number') estado[c.v] = salvo[c.v];
        });
      } catch(e){}
    }

    function montaCampos(){
      elCampos.innerHTML = '';
      alvo.campos.forEach(function(c){
        var l = document.createElement('label');
        l.innerHTML = '<span>' + c.rot + '</span>' +
          '<input type="range" min="' + c.min + '" max="' + c.max + '" step="' + c.passo + '"><b></b>';
        var r = l.querySelector('input'), b = l.querySelector('b');
        r.value = estado[c.v];
        b.textContent = fmt(c, estado[c.v]);
        r.addEventListener('input', function(){
          estado[c.v] = parseFloat(r.value);
          b.textContent = fmt(c, estado[c.v]);
          aplica();
        });
        elCampos.appendChild(l);
      });
    }
    function fmt(c, n){ return (isNaN(n) ? 0 : n).toFixed(c.casas) + c.un; }

    /* o alvo do WRITE: no hero as variáveis moram na seção (#hero); nas
       cortinas, no .slide-media, que é quem carrega a classe .scrim-* */
    function alvoDeEscrita(){
      return document.querySelector(alvo.escreve) ||
             (alvo.tipo === 'mascara' ? document.querySelector(alvo.sec) : elDoAlvo());
    }

    function aplica(){
      var el = alvoDeEscrita();
      alvo.campos.forEach(function(c){ el.style.setProperty(c.v, String(estado[c.v])); });
      try {
        var tudo = JSON.parse(localStorage.getItem(CHAVE) || '{}');
        tudo[alvo.id] = estado;
        localStorage.setItem(CHAVE, JSON.stringify(tudo));
      } catch(e){}

      var seletor = alvo.saida || (alvo.tipo === 'mascara' ? alvo.sec
                  : '.' + [].slice.call(el.classList).filter(function(k){ return k.indexOf('scrim-') === 0; })[0]);
      elSaida.textContent = seletor + '{\n' + alvo.campos.map(function(c){
        return '  ' + (c.v + ':').padEnd(11) + estado[c.v].toFixed(c.casas) + ';' +
               (c.un ? '  /* ' + c.un + ' */' : '');
      }).join('\n') + '\n}';

      relata();
    }

    function relata(){
      var sec = document.querySelector(alvo.sec);
      var hb = sec.getBoundingClientRect();

      /* O QUE CONTA É A LINHA MAIS LONGA DE TODO O TEXTO, não a caixa dos
         elementos: cada um tem max-width e a última linha costuma ser bem
         mais curta. E são vários elementos: no hero, até ~1600px quem chega
         mais à direita é o parágrafo (a 1440: 791px contra 740 do título), e
         só acima disso o título assume. Medir um só erra metade da faixa. */
      var fim = 0;
      alvo.texto.forEach(function(s){
        var el = sec.querySelector(s);
        if (!el) return;
        var rg = document.createRange(); rg.selectNodeContents(el);
        [].slice.call(rg.getClientRects()).forEach(function(r){
          if (r.width > 1) fim = Math.max(fim, r.right - hb.left);
        });
      });

      var elG = elDoAlvo();
      var horizontal = false, r0 = 0, r1 = 0;
      /* NA IMAGEM NÃO HÁ RÉGUA HORIZONTAL a desenhar: o gradiente é vertical e
         o que importa não é onde o texto acaba, e sim onde a foto está. Sai a
         geometria da rampa, entra a geometria do enquadramento. */
      var g = alvo.tipo === 'imagem' ? null
            : alvo.tipo === 'mascara'
        ? camadas(getComputedStyle(elG).maskImage)[0]
        : camadas(getComputedStyle(elG, '::after').backgroundImage)[0];
      if (g){
        var ma = /linear-gradient\(\s*(-?[\d.]+)deg/.exec(g);
        var ang = ma ? parseFloat(ma[1]) : 180;
        horizontal = Math.abs(Math.cos(ang*Math.PI/180)) < .45;
        var L = Math.abs(hb.width*Math.sin(ang*Math.PI/180)) + Math.abs(hb.height*Math.cos(ang*Math.PI/180));
        var pos = paradasDoGradiente(g)
          .filter(function(t){ return !/^\s*-?[\d.]+deg\s*$/.test(t); })
          .map(partesDaParada).map(function(b){ return b.pos; }).filter(Boolean);
        if (pos.length >= 3){ r0 = resolvePx(elG, pos[1], L); r1 = resolvePx(elG, pos[2], L); }
      }
      /* as réguas são linhas VERTICAIS: só fazem sentido com gradiente
         horizontal. Numa cortina de baixo elas sairiam do lugar sem avisar. */
      reguas.style.display = horizontal ? '' : 'none';
      põe('texto', hb.left + fim);
      põe('ini',   hb.left + r0);
      põe('fim',   hb.left + r1);

      var ct = medeContraste(alvo);
      ultimo = ct;
      var sobra = Math.round(r0 - fim);

      /* log da imagem: onde ela está e de que tamanho ficou na tela — que é o
         que se precisa saber para decidir os números, e o que nenhum slider
         sozinho diz. */
      var geo = '';
      if (alvo.tipo === 'imagem'){
        var im = document.querySelector(alvo.midia);
        var cx = document.querySelector(alvo.caixa);
        if (im && cx){
          var ib = cx.getBoundingClientRect();
          var k = (parseFloat(getComputedStyle(im).getPropertyValue('--vgi-esc')) || 100)/100;
          var natural = (im.naturalWidth || 0) + '×' + (im.naturalHeight || 0);
          var cobre = Math.max(ib.width/(im.naturalWidth||1), ib.height/(im.naturalHeight||1)) * k;
          geo = '<br>foto <b>' + natural + '</b> em caixa <b>' +
                Math.round(ib.width) + '×' + Math.round(ib.height) + '</b>' +
                ' &nbsp;·&nbsp; na tela <b>' + Math.round((im.naturalWidth||0)*cobre) + '×' +
                Math.round((im.naturalHeight||0)*cobre) + '</b>' +
                '<br><span style="opacity:.6">amostragem por pixel: ' + cobre.toFixed(2) + '× o original' +
                (cobre > 1.05 ? ' — acima de 1 a foto está sendo ESTICADA' : '') + '</span>';
        }
      }

      elMed.innerHTML =
        'seção <b>' + Math.round(hb.width) + '×' + Math.round(hb.height) + '</b>' +
        (alvo.tipo === 'imagem' ? '' : ' &nbsp;·&nbsp; texto até <b>' + Math.round(fim) + 'px</b>') +
        geo +
        (horizontal ? '<br>rampa <b>' + Math.round(r0) + '→' + Math.round(r1) + 'px</b>' +
          ' &nbsp;·&nbsp; sobra <b class="' + (sobra < 12 ? 'ruim' : 'bom') + '">' + sobra + 'px</b>' : '') +
        (ct
          ? '<br>contraste do pior pixel: <b class="' +
            (ct.cr >= 7 ? 'bom' : ct.cr >= 4.5 ? '' : 'ruim') + '">' + ct.cr.toFixed(2) +
            '</b> <span style="opacity:.6">(' +
            /* o teto de 7,38 é texto sobre o --bg puro. Com o card de vidro por
               cima da foto o fundo pode ficar MAIS escuro que a página, e aí o
               contraste passa de 7,38 — anunciar um teto que o próprio número
               ultrapassa faria a régua parecer quebrada. */
            (alvo.tipo === 'imagem' ? '' : 'teto 7,38 · ') + 'AAA 7 · AA 4,5)</span>' +
            '<br><span style="opacity:.6">pior: ' + ct.sel + ', fundo rgb(' + ct.fundo.join(',') + ')</span>'
          : '<br><span style="opacity:.6">contraste: aguardando ' +
            (alvo.tipo === 'imagem' ? 'a foto decodificar' : 'quadro do vídeo') + '</span>');
    }
    function põe(nome, x){
      var el = reguas.querySelector('[data-r="' + nome + '"]');
      if (el) el.style.left = Math.round(x) + 'px';
    }

    /* ---------- varrer o vídeo ----------
       O pior quadro quase nunca é o primeiro nem o último: no Rivaben é o 77
       de 121. Sem percorrer, "parece ok" é tudo o que se consegue dizer. */
    function varre(botao){
      var sec = document.querySelector(alvo.sec);
      var v = sec.querySelector('video');
      if (!v || !v.duration){ botao.textContent = 'sem vídeo'; return; }
      var passo = .5, t = 0, pior = null;
      var estavaPausado = v.paused;
      v.pause();
      botao.disabled = true;
      (function proximo(){
        if (t > v.duration - .05){
          botao.disabled = false;
          botao.textContent = pior ? 'pior: ' + pior.cr.toFixed(2) : 'Varrer vídeo';
          if (pior) elMed.innerHTML += '<br><b class="' + (pior.cr >= 4.5 ? 'bom' : 'ruim') +
            '">varredura: pior ' + pior.cr.toFixed(2) + ' aos ' + pior.t.toFixed(1) + 's</b>';
          if (!estavaPausado) v.play();
          return;
        }
        v.currentTime = t;
        setTimeout(function(){
          var c = medeContraste(alvo);
          if (c && (!pior || c.cr < pior.cr)) pior = { cr:c.cr, t:t, sel:c.sel };
          botao.textContent = Math.round(t/v.duration*100) + '%';
          t += passo;
          proximo();
        }, 120);
      })();
    }

    function troca(){
      alvo = disponiveis.filter(function(a){ return a.id === sel.value; })[0] || disponiveis[0];
      leEstado(); montaCampos(); aplica();
      var s = document.querySelector(alvo.sec);
      if (s && window.__smoother && window.__smoother.scrollTo) window.__smoother.scrollTo(s, true);
      else if (s) s.scrollIntoView({ behavior:'smooth', block:'start' });
    }
    sel.addEventListener('change', troca);

    p.querySelector('[data-fecha]').addEventListener('click', fecha);
    p.querySelector('[data-reguas]').addEventListener('click', function(){ reguas.toggleAttribute('data-on'); });
    p.querySelector('[data-varre]').addEventListener('click', function(e){ varre(e.currentTarget); });
    p.querySelector('[data-copia]').addEventListener('click', function(e){
      var b = e.currentTarget;
      navigator.clipboard.writeText(elSaida.textContent).then(function(){
        b.textContent = 'Copiado ✓';
        setTimeout(function(){ b.textContent = 'Copiar CSS'; }, 1400);
      }, function(){ b.textContent = 'Selecione o bloco'; });
    });
    p.querySelector('[data-zera]').addEventListener('click', function(){
      try { localStorage.removeItem(CHAVE); } catch(e){}
      location.reload();
    });
    document.addEventListener('keydown', function(e){
      if (e.target.matches('input, textarea, select')) return;
      if (e.key === 'r' || e.key === 'R') reguas.toggleAttribute('data-on');
    });
    window.addEventListener('resize', relata, { passive:true });

    /* ---------- a API do console ----------
       Mexer em sliders por tentativa e erro é o modo humano. Do console
       preciso do modo direto: escrever um conjunto e ler a medição de volta
       num objeto, para comparar candidatos sem depender de olhar. */
    window.__tune = {
      alvos: disponiveis.map(function(a){ return a.id; }),
      usa: function(id){ sel.value = id; troca(); return window.__tune.get(); },
      set: function(o){
        Object.keys(o).forEach(function(k){
          var v = k.indexOf('--') === 0 ? k : (alvo.tipo === 'mascara' ? '--hv-' : '--sc-') + k;
          if (estado.hasOwnProperty(v)) estado[v] = parseFloat(o[k]);
        });
        montaCampos(); aplica();
        return window.__tune.get();
      },
      get: function(){
        relata();
        return { alvo: alvo.id, valores: JSON.parse(JSON.stringify(estado)),
                 contraste: ultimo, medida: elMed.textContent, css: elSaida.textContent };
      },
      varre: function(){ return new Promise(function(res){
        var sec = document.querySelector(alvo.sec), v = sec.querySelector('video');
        if (!v || !v.duration) return res(null);
        var t = 0, pior = null; v.pause();
        (function passo(){
          if (t > v.duration - .05) return res(pior);
          v.currentTime = t;
          setTimeout(function(){
            var c = medeContraste(alvo);
            if (c && (!pior || c.cr < pior.cr)) pior = { cr:+c.cr.toFixed(2), t:+t.toFixed(1), sel:c.sel };
            t += .5; passo();
          }, 120);
        })();
      }); }
    };

    leEstado(); montaCampos(); aplica();
    reguas.setAttribute('data-on','');
  }

  function fecha(){
    ['gtune','gtune-reguas','gtune-css'].forEach(function(id){
      var el = document.getElementById(id); if (el) el.remove();
    });
    delete window.__tune;
  }

  if (LIGADO){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', abre);
    else abre();
  }
  document.addEventListener('keydown', function(e){
    if (e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v')){
      e.preventDefault();
      document.getElementById('gtune') ? fecha() : abre();
    }
  });
})();
