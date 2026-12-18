/* ==========================================================================
   Ferramenta do PALCO DO VÍDEO — de autor, não peça do site.

   Só liga com `?palco` na URL (ou Ctrl+Shift+V). Sem a flag este arquivo testa
   uma string e volta: nada é criado, nada é observado, nada é escrito. É a
   mesma regra de js/pino-tune.js, js/torre-tune.js, js/marca-tune.js e
   js/gradiente-tune.js — cinco ferramentas de autor que se comportam igual são
   uma ferramenta só de aprender.

   ── POR QUE ELA EXISTE ───────────────────────────────────────────────────

   O teto do palco desceu de 1440 para 1120 num pedido de "diminuir", e o
   número foi escolhido por conta: 58% da largura a 1920, contra os 75% de
   antes. Conta acerta a ordem de grandeza e não decide o resto — quanto do
   deck precisa aparecer em volta para o palco parecer janela, quanto o véu
   pode escurecer antes de a apresentação sumir atrás dele. Isso se vê, e ver
   exige mexer com a coisa aberta na tela.

   ── ELA ABRE O PALCO SOZINHA, E ISSO É METADE DA FERRAMENTA ──────────────

   O palco só existe depois de um clique no cartão do hero. Sem isto o autor
   teria de rolar até o topo, clicar, e só então ver o painel valer para
   alguma coisa — e cada recarga com a flag desfaria tudo de novo.

   O botão chama `window.__cartaoFilme.escreve(1)`, que é o MESMO caminho do
   clique no cartão (ver js/cartao-filme.js: o estado é um só, e mouse,
   teclado e passador entram todos por ele). A ferramenta não conhece atalho
   nenhum que o site já não use.

   ── DUAS ABAS, PORQUE SÃO DUAS PEÇAS DO MESMO FILME ─────────────────────

   `Cartão` é a oferta no canto do hero; `Palco` é o que abre quando se clica
   nela. Uma ferramenta com aba e não duas ferramentas: são a mesma peça em dois
   estados, e quem ajusta um quase sempre quer olhar o outro em seguida. Mesmo
   desenho de js/torre-tune.js, que já faz isso com a anatomia e o LEED.

   ── O CARTÃO: UMA ESCALA E DOIS AVULSOS ──────────────────────────────────

   "Preciso diminuir esse play mais, e também o cardzinho completo, para que o
   ajuste seja proporcional."

   `--cf-escala` multiplica TUDO — largura, respiro, os dois arredondamentos, o
   corpo do rótulo e o botão. É o que separa "encolher o componente" de
   "encolher a largura e deixar o resto grande", que é como um ajuste manual
   sempre denuncia que foi manual.

   A largura escalada é `clamp(232px,21vw,306px) × escala`: o `clamp` continua
   respondendo à janela e a escala é um fator SOBRE essa resposta. Trocá-lo por
   um px fixo mataria o responsivo que o pedido quer manter.

   `--cf-play` também multiplica pela escala, e ainda pode ser rebaixado à
   parte — que é o pedido literal.

   ── O PALCO ──────────────────────────────────────────────────────────────

   Os cinco tokens de `.filme-palco`. Três são tamanho e dois são o que cerca o
   tamanho:

     teto      largura máxima da caixa
     raio      arredondamento
     play      teto do botão central
     véu       alfa do fundo    ─┐ decidem quanto do deck se vê em volta,
     desfoque  blur do fundo    ─┘ e é isso que faz o palco ler como janela

   A LEITURA MEDIDA vem junto, e é o que separa esta ferramenta de cinco
   cursores: o painel mostra a caixa em px NA JANELA ATUAL e que fração da
   largura ela ocupa. "1120" não diz nada sozinho; "1120 × 630, 58% da tela"
   diz tudo, e é o número que estava na origem do pedido.
   ========================================================================== */
(function(){
  'use strict';

  var LIGA = /[?&]palco\b/.test(location.search);
  var painel = null;

  /* o teclado é a segunda porta, para quem já está com a página aberta e não
     quer perder o estado dela recarregando com a flag. V de vídeo — P já é o
     pino do mapa. */
  window.addEventListener('keydown', function(e){
    if (!(e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v'))) return;
    e.preventDefault();
    if (painel) fecha(); else abre();
  });

  if (LIGA){
    if (document.readyState !== 'loading') setTimeout(abre, 300);
    else window.addEventListener('load', function(){ setTimeout(abre, 400); });
  }

  /* ------------------------------------------------------------------ dados */
  var ALVOS = {
    cartao: {
      rot:'Cartão',
      sel:'.cartao-filme',
      css:'.cartao-filme',
      pre:'--cf-',
      controles:[
        { k:'escala', rot:'Tamanho (tudo junto)', min:.3, max:1.4, passo:.01, casas:2, un:'×'  },
        { k:'play',   rot:'Botão de play',        min:24, max:140, passo:1,   casas:0, un:'px' },
        { k:'raio',   rot:'Arredondamento',       min:0,  max:40,  passo:1,   casas:0, un:'px' },
        /* ── posição ──
           Faixas assimétricas de propósito. O cartão mora no canto inferior
           direito: para a DIREITA e para BAIXO ele sai da tela em poucos
           pixels, então lá bastam 160; para a esquerda e para cima há a lâmina
           inteira, e 640 cobre até o outro lado de uma janela larga.

           O passo é 2px e não 1: o ajuste é de enquadramento, e um pixel não
           muda enquadramento — só faz o cursor pedir o dobro de gestos. */
        { k:'x',      rot:'Horizontal (← →)',     min:-640, max:160, passo:2, casas:0, un:'px' },
        { k:'y',      rot:'Vertical (↑ ↓)',       min:-640, max:160, passo:2, casas:0, un:'px' }
      ],
      /* o cartão está sempre na tela quando o hero está; não precisa de botão */
      abre:null
    },
    palco: {
      rot:'Palco',
      sel:'.filme-palco__caixa',
      css:'.filme-palco',
      pre:'--palco-',
      controles:[
        { k:'teto',     rot:'Largura máxima', min:520, max:1920, passo:10,  casas:0, un:'px' },
        { k:'raio',     rot:'Arredondamento', min:0,   max:40,   passo:1,   casas:0, un:'px' },
        { k:'play',     rot:'Botão de play',  min:48,  max:140,  passo:2,   casas:0, un:'px' },
        { k:'veu',      rot:'Véu do fundo',   min:.5,  max:1,    passo:.01, casas:2, un:''   },
        { k:'desfoque', rot:'Desfoque',       min:0,   max:30,   passo:1,   casas:0, un:'px' }
      ],
      abre:'palco'
    }
  };

  var aba = 'cartao';
  var est = { cartao:{}, palco:{} };

  function alvo(){ return ALVOS[aba]; }
  function elCss(){ return document.querySelector(alvo().css); }
  function elMedido(){ return document.querySelector(alvo().sel); }

  /* lê o valor VIGENTE da folha, e não um padrão repetido aqui. Uma segunda
     cópia dos números viveria desatualizada a partir da primeira vez que
     alguém mexesse no CSS sem abrir a ferramenta. */
  function leAtual(nome){
    var a = ALVOS[nome];
    var el = document.querySelector(a.css);
    if (!el) return;
    var cs = getComputedStyle(el);
    a.controles.forEach(function(c){
      var v = parseFloat(cs.getPropertyValue(a.pre + c.k));
      est[nome][c.k] = isNaN(v) ? c.min : v;
    });
  }

  function aplica(){
    var a = alvo(), el = elCss();
    if (!el) return;
    a.controles.forEach(function(c){
      el.style.setProperty(a.pre + c.k, String(est[aba][c.k]));
    });
    pinta();
  }

  /* ----------------------------------------------------------------- painel */
  function abre(){
    if (!document.querySelector('.cartao-filme')){
      /* falhar em silêncio numa ferramenta de autor é pior que falhar alto: o
         autor fica ajustando um painel que não move nada. */
      alert('O cartão do vídeo não existe nesta página.');
      return;
    }

    Object.keys(ALVOS).forEach(leAtual);
    injetaEstilo();

    painel = document.createElement('div');
    painel.id = 'vtune';
    document.body.appendChild(painel);
    desenha();

    window.addEventListener('keydown', setas);
    /* as duas peças mudam de tamanho com a janela, e a leitura medida é o que a
       ferramenta tem de mais útil: sem isto ela mentiria depois do primeiro
       arrasto de borda. */
    window.addEventListener('resize', pinta, { passive:true });
  }

  /* REDESENHA O PAINEL INTEIRO AO TROCAR DE ABA, e não esconde metade dele.
     As duas abas têm contagens de cursor diferentes (3 e 5); manter as oito
     linhas no DOM e alternar `hidden` daria um painel que muda de altura por
     um motivo invisível, e mais estado para errar. */
  function desenha(){
    var a = alvo();
    painel.innerHTML =
      '<header>Filme<button type="button" data-fecha aria-label="Fechar">×</button></header>' +
      '<div class="p-abas">' +
        Object.keys(ALVOS).map(function(k){
          return '<button type="button" data-aba="' + k + '"' +
                 (k === aba ? ' class="on"' : '') + '>' + ALVOS[k].rot + '</button>';
        }).join('') +
      '</div>' +
      '<p class="p-dica">' + (aba === 'palco'
        ? 'O palco precisa estar aberto para você ver o ajuste. '
        : 'O cartão vive no rodapé da abertura. ') +
        'As setas do teclado movem um passo; com Shift, dez.</p>' +
      a.controles.map(linha).join('') +
      '<div class="p-med" data-med></div>' +
      '<pre data-saida></pre>' +
      '<footer>' +
        (a.abre ? '<button type="button" data-abre>Abrir o palco</button>' : '') +
        '<button type="button" data-copia>Copiar bloco</button>' +
      '</footer>';

    painel.querySelector('[data-fecha]').addEventListener('click', fecha);

    [].slice.call(painel.querySelectorAll('[data-aba]')).forEach(function(b){
      b.addEventListener('click', function(){
        aba = b.getAttribute('data-aba');
        desenha();
      });
    });

    painel.addEventListener('input', function(ev){
      var k = ev.target.getAttribute('data-k');
      if (!k) return;
      est[aba][k] = parseFloat(ev.target.value);
      aplica();
    });

    var bAbre = painel.querySelector('[data-abre]');
    /* o mesmo caminho do clique no cartão — ver o cabeçalho */
    if (bAbre) bAbre.addEventListener('click', function(){
      var api = window.__cartaoFilme;
      if (!api || !api.escreve){
        alert('O cartão do vídeo ainda não montou. Role até a abertura e tente de novo.');
        return;
      }
      api.escreve(document.documentElement.classList.contains('palco-aberto') ? 0 : 1);
      setTimeout(pinta, 420);   /* depois da transição, para medir a caixa de verdade */
    });

    painel.querySelector('[data-copia]').addEventListener('click', function(){
      var t = painel.querySelector('[data-saida]').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      this.textContent = 'Copiado';
      var b = this;
      setTimeout(function(){ b.textContent = 'Copiar bloco'; }, 1200);
    });

    sincroniza();
    aplica();
  }

  function fecha(){
    window.removeEventListener('keydown', setas);
    window.removeEventListener('resize', pinta);
    if (painel && painel.parentNode) painel.parentNode.removeChild(painel);
    painel = null;
  }

  function linha(c){
    return '<label><span>' + c.rot + '</span><b data-v="' + c.k + '"></b>' +
           '<input type="range" data-k="' + c.k + '" min="' + c.min + '" max="' + c.max +
           '" step="' + c.passo + '"></label>';
  }

  function sincroniza(){
    if (!painel) return;
    alvo().controles.forEach(function(c){
      var i = painel.querySelector('[data-k="' + c.k + '"]');
      if (i) i.value = est[aba][c.k];
    });
  }

  /* ---- setas: um passo, com Shift para dez ----

     SÓ AGE COM O FOCO NUM CURSOR. Capturar as setas da página inteira roubaria
     a navegação do modo apresentação, que também escuta seta — e o autor vai
     querer passar de lâmina com o painel aberto.

     `preventDefault` NÃO É OPCIONAL: o `<input type=range>` já anda um passo
     sozinho com as setas. Sem barrar o comportamento nativo, o valor andaria
     DUAS vezes — a nossa e a dele —, e o cursor pularia de dois em dois sem
     explicação. É por isso que o passo grande é escrito aqui em vez de vir de
     graça: o navegador só oferece dez passos em PageUp/PageDown, que ninguém
     tenta.

     `stopPropagation` fecha a outra ponta: sem ele, ajustar o véu com a seta
     trocaria de lâmina atrás do painel. */
  function setas(e){
    var foco = document.activeElement;
    if (!painel || !foco || !foco.getAttribute) return;
    var k = foco.getAttribute('data-k');
    if (!k) return;

    var dir = (e.key === 'ArrowUp'   || e.key === 'ArrowRight') ?  1 :
              (e.key === 'ArrowDown' || e.key === 'ArrowLeft')  ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    e.stopPropagation();

    var c = null;
    alvo().controles.forEach(function(x){ if (x.k === k) c = x; });
    if (!c) return;

    var passo = c.passo * (e.shiftKey ? 10 : 1);
    /* toFixed(4) contra a soma binária: .92 + .01 dá .9299999999999999, e o
       cursor passaria a mostrar um valor que ninguém escolheu. */
    est[aba][k] = Math.min(c.max, Math.max(c.min,
                    parseFloat((est[aba][k] + dir * passo).toFixed(4))));
    sincroniza();
    aplica();
  }

  function pinta(){
    if (!painel) return;

    var a = alvo();
    a.controles.forEach(function(c){
      var b = painel.querySelector('[data-v="' + c.k + '"]');
      if (b) b.textContent = est[aba][c.k].toFixed(c.casas) + (c.un ? ' ' + c.un : '');
    });

    /* ---- a leitura medida ----
       `getBoundingClientRect` e não a conta: o palco tem padding em clamp e a
       caixa é `min(100%, teto)`. Reproduzir essa disputa aqui seria uma
       segunda implementação do layout, que erra na primeira vez que o CSS
       mudar. Medir devolve o que está na tela. */
    var el = elMedido();
    var aberto = document.documentElement.classList.contains('palco-aberto');
    var med = painel.querySelector('[data-med]');
    var visivel = el && (aba === 'cartao' ? el.getClientRects().length : aberto);

    if (visivel){
      var r = el.getBoundingClientRect();
      var pct = r.width / window.innerWidth * 100;
      med.innerHTML =
        (aba === 'cartao' ? 'cartão ' : 'caixa ') +
        '<b>' + Math.round(r.width) + ' × ' + Math.round(r.height) + '</b> px<br>' +
        '<b>' + pct.toFixed(aba === 'cartao' ? 1 : 0) + '%</b> da largura da janela (' +
        window.innerWidth + ')' +
        (aba === 'cartao'
          /* o play é o número que o dono está perseguindo: mostrar o token não
             basta, porque ele é multiplicado pela escala antes de virar pixel */
          /* o play é o número que o dono persegue: mostrar o token não basta,
             porque a escala o multiplica antes de virar pixel. E a distância às
             bordas é o que "posição" realmente pergunta — X e Y sozinhos são
             deslocamento a partir de um canto que ninguém tem na cabeça. */
          ? '<br>play <b>' + Math.round(est.cartao.play * est.cartao.escala) + '</b> px na tela' +
            '<br>borda: <b>' + Math.round(window.innerWidth - r.right) + '</b> px à direita, ' +
            '<b>' + Math.round(window.innerHeight - r.bottom) + '</b> px abaixo'
          : '<br>sobra <b>' + Math.round((window.innerWidth - r.width) / 2) +
            '</b> px de deck de cada lado');
    } else {
      med.innerHTML = aba === 'cartao'
        ? '<em>role até a abertura para medir</em>'
        : '<em>abra o palco para medir</em>';
    }

    var a2 = alvo();
    painel.querySelector('[data-saida]').textContent =
      '/* medido com ?palco em ' + window.innerWidth + 'px */\n' +
      a2.css + '{\n' +
      a2.controles.map(function(x){
        return '  ' + a2.pre + x.k + ':' + ' '.repeat(Math.max(1, 10 - x.k.length)) +
               est[aba][x.k].toFixed(x.casas) + ';';
      }).join('\n') +
      '\n}';
  }

  /* ----------------------------------------------------------------- estilo */
  function injetaEstilo(){
    if (document.getElementById('vtune-css')) return;
    var st = document.createElement('style');
    st.id = 'vtune-css';
    st.textContent = [
      /* z-index acima do palco (960) e do rail do modo apresentação (961): a
         ferramenta que ajusta o palco não pode ficar atrás dele. */
      '#vtune{position:fixed;z-index:99999;right:16px;bottom:16px;width:306px;',
      '  max-height:calc(100vh - 32px);overflow:auto;border-radius:12px;',
      '  background:#0E1015;color:#F6F1E7;font:12px/1.35 ui-sans-serif,system-ui,sans-serif;',
      '  box-shadow:0 18px 60px rgba(0,0,0,.6);border:1px solid rgba(246,241,231,.14)}',
      '#vtune header{position:sticky;top:0;background:#0E1015;display:flex;justify-content:space-between;',
      '  align-items:center;padding:10px 12px;font-weight:600;font-size:12.5px;',
      '  border-bottom:1px solid rgba(246,241,231,.12);z-index:1}',
      '#vtune header button{background:none;border:0;color:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0 2px}',
      '#vtune label{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;padding:6px 12px 2px}',
      '#vtune label span{font-size:10.5px;opacity:.68;letter-spacing:.04em}',
      '#vtune label b{font-size:11.5px;color:#F09F54;font-weight:600;justify-self:end;min-width:56px;text-align:right}',
      '#vtune label input{grid-column:1/-1;width:100%;accent-color:#F09F54;height:16px;margin:0}',
      '#vtune .p-abas{display:flex;gap:6px;padding:9px 12px 2px}',
      '#vtune .p-abas button{flex:1;padding:6px 8px;border-radius:7px;cursor:pointer;font-size:11px;',
      '  background:rgba(246,241,231,.07);color:rgba(246,241,231,.6);border:1px solid transparent}',
      '#vtune .p-abas button.on{background:rgba(240,159,84,.16);color:#F09F54;border-color:rgba(240,159,84,.4)}',
      '#vtune .p-dica{margin:9px 12px 2px;font-size:10.5px;line-height:1.5;opacity:.6}',
      '#vtune .p-med{margin:8px 12px 0;padding:8px 10px;font-size:10.5px;line-height:1.7;',
      '  background:rgba(246,241,231,.06);border-radius:8px}',
      '#vtune .p-med b{color:#F09F54}',
      '#vtune .p-med em{opacity:.5;font-style:normal}',
      '#vtune pre{margin:9px 12px;padding:9px 10px;background:#07080B;border-radius:8px;',
      '  font:10.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre;overflow:auto}',
      '#vtune footer{display:flex;gap:8px;padding:0 12px 12px}',
      '#vtune footer button{flex:1;padding:7px 8px;border-radius:8px;cursor:pointer;font-size:11px;',
      '  background:rgba(240,159,84,.16);color:#F09F54;border:1px solid rgba(240,159,84,.4)}'
    ].join('\n');
    document.head.appendChild(st);
  }
})();
