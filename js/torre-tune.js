/* ==========================================================================
   Ferramenta de ajuste das FOTOS DE PRANCHA — de autor, não peça do site.

   Só liga com `?torre` na URL (ou Ctrl+Shift+T). Sem a flag este arquivo testa
   uma string e volta: nada é criado, nada é observado, nada é escrito. É a
   mesma regra de js/marca-tune.js e de js/gradiente-tune.js, e de propósito —
   três ferramentas de autor que se comportam igual são uma ferramenta só de
   aprender.

   FLAG PRÓPRIA. O gate da primeira é /[?&]ajuste\b/ e o `\b` casa antes de um
   hífen, então `?ajuste-torre` abriria dois painéis empilhados. `?torre` não
   colide com nada.

   DUAS FOTOS, UM PAINEL. A anatomia e a certificação LEED resolvem o mesmo
   problema — foto à direita, texto à esquerda, dissolução entre os dois — e
   ganharam a mesma superfície de ajuste. O seletor do topo troca o alvo; cada
   um guarda o próprio estado, tem os próprios campos e exporta o próprio
   bloco.

   E OS CAMPOS DOS DOIS NÃO SÃO IGUAIS, de propósito:

     ANATOMIA  a caixa tem largura própria (`--torre-larg`, em % do palco) e a
       rampa é medida em % DESSA CAIXA. Ali a cena tem sempre a largura da
       janela, então porcentagem e pixel andam juntos.

     LEED      a cena é `width:min(100%, altura × 16/9)` — numa janela de
       1915×964 ela tem 1714px enquanto o `--pad-conteudo`, que sai de `100vw`,
       continua valendo 346. Porcentagem da caixa deixaria de bater com a
       coluna de texto exatamente onde mais importa, que é em apresentação. Por
       isso lá a caixa NASCE a `--foto-recuo` pixels à esquerda do fim da
       coluna e a máscara é transparente por esses mesmos pixels: os dois
       termos são o mesmo número, e a foto fica fora do texto por construção.

   O ESTADO DE PARTIDA VEM DO CSS. As variáveis estão declaradas nas folhas, e
   `getComputedStyle().getPropertyValue()` devolve o que está escrito lá. As
   duas do LEED nascem como `clamp()` e por isso foram registradas com
   `@property` como `<length>` — sem o registro, a leitura devolveria o TEXTO
   `clamp(360px, 29cqw, 620px)` e o painel não teria de onde partir.

   O BLOCO EXPORTADO é o que vale: sai pronto para colar, com a janela em que
   foi medido anotada. "Copiar" põe no clipboard.

   PERSISTE EM localStorage, por alvo. Ajuste ao vivo que some no F5 não serve
   para nada: quem está mexendo compara, recarrega, compara de novo.
   ========================================================================== */
(function(){
  'use strict';

  var LIGADO = /[?&]torre(=|&|$)/.test(location.search);

  var ALVOS = [
    {
      id:'anatomia',
      rot:'Anatomia',
      sel:'.an--prancha .an__torre',
      regra:'.an--prancha .an__torre',
      cena:'.an',
      secao:'anatomia',
      chave:'wtc:torre-tune',
      dx:'--torre-dx', dy:'--torre-dy',
      rampa:['--torre-g0','--torre-g1'],
      campos:[
        { v:'--torre-larg',   rot:'Largura da caixa',  un:'%',  min:30,   max:110, passo:.5,  casas:1 },
        { v:'--torre-dx',     rot:'Horizontal',        un:'px', min:-600, max:600, passo:1,   casas:0 },
        { v:'--torre-dy',     rot:'Vertical',          un:'px', min:-400, max:400, passo:1,   casas:0 },
        { v:'--torre-escala', rot:'Escala',            un:'',   min:.6,   max:2.4, passo:.01, casas:2 },
        { v:'--torre-fx',     rot:'Foco X',            un:'%',  min:0,    max:100, passo:1,   casas:0 },
        { v:'--torre-fy',     rot:'Foco Y',            un:'%',  min:0,    max:100, passo:1,   casas:0 },
        { v:'--torre-g0',     rot:'Gradiente: início', un:'%',  min:0,    max:100, passo:1,   casas:0 },
        { v:'--torre-g1',     rot:'Gradiente: fim',    un:'%',  min:0,    max:100, passo:1,   casas:0 },
        { v:'--torre-op',     rot:'Opacidade',         un:'',   min:0,    max:1,   passo:.02, casas:2 }
      ]
    },
    {
      id:'leed',
      rot:'LEED',
      sel:'.tri--prancha .tri__foto',
      regra:'.tri--prancha .tri__foto',
      cena:'.tri',
      secao:'leed',
      chave:'wtc:foto-tune-leed',
      dx:'--foto-dx', dy:'--foto-dy',
      rampa:null,     /* aqui a rampa é um par recuo/comprimento, não duas alças */
      campos:[
        { v:'--foto-recuo',    rot:'Avanço à esquerda', un:'px', min:120,  max:1000, passo:5,   casas:0 },
        { v:'--foto-dissolve', rot:'Dissolução',        un:'px', min:80,   max:1000, passo:5,   casas:0 },
        { v:'--foto-dx',       rot:'Horizontal',        un:'px', min:-600, max:600,  passo:1,   casas:0 },
        { v:'--foto-dy',       rot:'Vertical',          un:'px', min:-400, max:400,  passo:1,   casas:0 },
        { v:'--foto-escala',   rot:'Escala',            un:'',   min:.6,   max:2.4,  passo:.01, casas:2 },
        { v:'--foto-fx',       rot:'Foco X',            un:'%',  min:0,    max:100,  passo:1,   casas:0 },
        { v:'--foto-fy',       rot:'Foco Y',            un:'%',  min:0,    max:100,  passo:1,   casas:0 },
        { v:'--foto-op',       rot:'Opacidade',         un:'',   min:0,    max:1,    passo:.02, casas:2 }
      ]
    }
  ];

  /* a rampa de duas alças precisa de um vão: com fim ≤ início o
     `linear-gradient` degenera numa aresta dura, e com fim < início ele
     INVERTE — a foto dissolve para o lado errado, que parece defeito de
     máscara e não valor errado. Dois pontos é o menor vão que ainda lê como
     transição. */
  var VAO = 2;

  var vivos = [], alvo = null, painel, saida, medida, caixaCampos;

  function ligar(){
    vivos = ALVOS.filter(function(a){
      a.el = document.querySelector(a.sel);
      return !!a.el;
    });
    if (!vivos.length){
      console.warn('[torre-tune] nenhuma foto de prancha na página. ' +
        'A anatomia e o LEED só recebem as variáveis nas versões `an--prancha` ' +
        'e `tri--prancha`; sem elas as cenas usam a torre pequena do desenho ' +
        'original e estes tokens não são lidos.');
      return;
    }
    vivos.forEach(function(a){ a.estado = leSalvo(a); });
    injetaEstilo();
    montaPainel();
    seleciona(vivos[0]);
    vivos.forEach(arrasta);
  }

  /* ------------------------------------------------------------------ estado */
  function leSalvo(a){
    try {
      var s = JSON.parse(localStorage.getItem(a.chave) || '{}');
      return (s && typeof s === 'object') ? s : {};
    } catch(e){ return {}; }
  }
  function salva(a){
    try { localStorage.setItem(a.chave, JSON.stringify(a.estado)); } catch(e){}
  }

  function partida(a, campo){
    if (a.estado[campo.v] != null) return a.estado[campo.v];
    var n = parseFloat(getComputedStyle(a.el).getPropertyValue(campo.v));
    return isNaN(n) ? campo.min : n;
  }

  function aplica(a){
    a.campos.forEach(function(c){
      var v = a.estado[c.v];
      if (v == null) return;
      a.el.style.setProperty(c.v, c.un ? (v + c.un) : String(v));
    });
    if (a === alvo) escreveSaida();
  }

  /* ------------------------------------------------------------------ painel */
  function montaPainel(){
    painel = document.createElement('div');
    painel.id = 'ttune';
    painel.innerHTML =
      '<header><b>Foto de prancha</b><button type="button" data-fecha aria-label="Fechar">×</button></header>' +
      '<div class="t-abas" data-abas></div>' +
      '<div data-campos></div>' +
      '<p class="t-dica">Arraste a foto com o mouse para posicionar.</p>' +
      '<div class="t-med" data-medida></div>' +
      '<pre data-saida></pre>' +
      '<footer>' +
        '<button type="button" data-copia>Copiar CSS</button>' +
        '<button type="button" data-zera>Zerar</button>' +
        '<button type="button" data-ir>Ir até a seção</button>' +
      '</footer>';
    document.body.appendChild(painel);

    var abas = painel.querySelector('[data-abas]');
    vivos.forEach(function(a){
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = a.rot; b.dataset.aba = a.id;
      b.addEventListener('click', function(){ seleciona(a); });
      abas.appendChild(b);
    });
    /* uma aba só não é escolha, é rótulo — e rótulo já existe no cabeçalho */
    if (vivos.length < 2) abas.style.display = 'none';

    caixaCampos = painel.querySelector('[data-campos]');
    saida  = painel.querySelector('[data-saida]');
    medida = painel.querySelector('[data-medida]');

    painel.querySelector('[data-fecha]').addEventListener('click', function(){
      painel.remove();
    });
    painel.querySelector('[data-zera]').addEventListener('click', function(){
      alvo.estado = {};
      try { localStorage.removeItem(alvo.chave); } catch(e){}
      alvo.campos.forEach(function(c){ alvo.el.style.removeProperty(c.v); });
      alvo.campos.forEach(function(c){ alvo.estado[c.v] = partida(alvo, c); });
      montaCampos(); aplica(alvo); numeros();
    });
    painel.querySelector('[data-copia]').addEventListener('click', function(){
      var t = saida.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      var b = this, r = b.textContent;
      b.textContent = 'Copiado'; setTimeout(function(){ b.textContent = r; }, 1200);
    });
    /* `__smoother.scrollTo` E NÃO `scrollIntoView`. O site roda ScrollSmoother,
       que interpola a rolagem real: um `scrollIntoView` briga com a
       interpolação e para num lugar que não é o pedido. */
    painel.querySelector('[data-ir]').addEventListener('click', function(){
      var sec = document.getElementById(alvo.secao);
      if (!sec) return;
      if (window.__smoother) window.__smoother.scrollTo(sec, true);
      else sec.scrollIntoView({ block:'center', behavior:'smooth' });
    });

    window.addEventListener('resize', numeros);
  }

  function seleciona(a){
    alvo = a;
    Array.prototype.forEach.call(painel.querySelectorAll('[data-aba]'), function(b){
      b.classList.toggle('on', b.dataset.aba === a.id);
    });
    montaCampos();
    aplica(a);
    numeros();
  }

  function montaCampos(){
    caixaCampos.innerHTML = '';
    alvo.campos.forEach(function(c){
      if (alvo.estado[c.v] == null) alvo.estado[c.v] = partida(alvo, c);
      var l = document.createElement('label');
      l.innerHTML = '<span>' + c.rot + '</span><b data-n="' + c.v + '"></b>' +
        '<input type="range" min="' + c.min + '" max="' + c.max + '" step="' + c.passo + '">';
      var inp = l.querySelector('input');
      inp.value = alvo.estado[c.v];
      inp.addEventListener('input', function(){
        alvo.estado[c.v] = parseFloat(inp.value);
        guardaRampa(c.v);
        salva(alvo); aplica(alvo); numeros(); sincronizaControles();
      });
      caixaCampos.appendChild(l);
    });
  }

  /* mexeu numa alça, a outra cede o necessário para o vão sobreviver.
     Só o alvo de duas alças tem isto; o do LEED não pode inverter, porque a
     rampa dele é um começo e um COMPRIMENTO, e comprimento não fica negativo. */
  function guardaRampa(qual){
    if (!alvo.rampa) return;
    var g0 = alvo.rampa[0], g1 = alvo.rampa[1], e = alvo.estado;
    if (qual === g0 && e[g1] < e[g0] + VAO) e[g1] = Math.min(100, e[g0] + VAO);
    if (qual === g1 && e[g0] > e[g1] - VAO) e[g0] = Math.max(0, e[g1] - VAO);
  }

  function sincronizaControles(){
    alvo.campos.forEach(function(c){
      var m = painel.querySelector('[data-n="' + c.v + '"]');
      if (m) m.parentNode.querySelector('input').value = alvo.estado[c.v];
    });
  }

  function numeros(){
    if (!alvo) return;
    alvo.campos.forEach(function(c){
      var el = painel.querySelector('[data-n="' + c.v + '"]');
      if (el) el.textContent = Number(alvo.estado[c.v]).toFixed(c.casas) + (c.un || '');
    });
    var r = alvo.el.getBoundingClientRect();
    var linha;
    if (alvo.rampa){
      var g0 = alvo.estado[alvo.rampa[0]], g1 = alvo.estado[alvo.rampa[1]];
      linha = 'rampa: some em <b>' + Math.round(r.left + r.width * g0 / 100) + 'px</b> · ' +
              'cheia em <b>' + Math.round(r.left + r.width * g1 / 100) + 'px</b> ' +
              '(<b>' + Math.round(r.width * (g1 - g0) / 100) + 'px</b> de dissolução)';
    } else {
      var rec = alvo.estado['--foto-recuo'], dis = alvo.estado['--foto-dissolve'];
      linha = 'rampa: some em <b>' + Math.round(r.left + rec) + 'px</b> · ' +
              'cheia em <b>' + Math.round(r.left + rec + dis) + 'px</b><br>' +
              'a coluna de texto termina em <b>' + Math.round(r.left + rec) + 'px</b> — ' +
              'os dois são o mesmo número, por construção';
    }
    /* ------------------------------------------------------------------
       A LARGURA DA CENA ENTROU NO PAINEL  (25/08/2026)

       O motivo é um diagnóstico que já custou uma volta. A caixa da foto é
       sempre medida a partir da CENA — `--foto-fim-col` e `--torre-larg`
       falam de porcentagens dela —, e a cena nem sempre tem a largura da
       janela: quando ela é `min(100%, altura × 16/9)`, numa janela que não
       seja 16:9 exata ela encolhe e leva a foto junto.

       Sem este número, o painel mostrava uma caixa de 1260px numa janela de
       1920 sem dizer por quê, e a pergunta "a foto não chega na borda"
       ficava sem resposta possível olhando só para os controles. Com ele, a
       causa está escrita: cena 1712, e não 1920.

       O aviso aparece com folga de 2px porque `getBoundingClientRect`
       devolve fracionário e comparar com `===` acusaria diferença onde não
       há nenhuma. */
    var cena = alvo.cena && alvo.el.closest(alvo.cena);
    var linhaCena = '';
    if (cena){
      var rc = cena.getBoundingClientRect();
      var estreita = rc.width < window.innerWidth - 2;
      linhaCena = 'cena <b' + (estreita ? ' style="color:#FF7A6B"' : '') + '>' +
        Math.round(rc.width) + '×' + Math.round(rc.height) + '</b>' +
        (estreita
          ? ' — <b style="color:#FF7A6B">' + Math.round(window.innerWidth - rc.width) +
            'px mais estreita que a janela</b>, e a foto encolhe junto'
          : '') + '<br>';
    }
    medida.innerHTML =
      'janela <b>' + window.innerWidth + '×' + window.innerHeight + '</b> · ' +
      'caixa <b>' + Math.round(r.width) + '×' + Math.round(r.height) + '</b><br>' +
      linhaCena + linha;
    escreveSaida();
  }

  function escreveSaida(){
    if (!saida || !alvo) return;
    var l = ['/* medido em janela de ' + window.innerWidth + '×' + window.innerHeight + 'px */',
             alvo.regra + '{'];
    alvo.campos.forEach(function(c){
      l.push('  ' + c.v + ': ' + Number(alvo.estado[c.v]).toFixed(c.casas) + (c.un || '') + ';');
    });
    l.push('}');
    saida.textContent = l.join('\n');
  }

  /* ----------------------------------------------------------------- arrasto

     Os mesmos três cuidados da ferramenta da assinatura, e os três vieram de
     ver a coisa escorregar sozinha:

     1. `pointerup`/`pointermove` no WINDOW. Soltar o botão fora do elemento —
        o que acontece sempre, porque arrastar é justamente tirar o ponteiro de
        onde ele estava — deixaria o ouvinte de `up` sem ninguém para disparar.
     2. LIMIAR DE 3px, senão um clique simples já grava dx/dy no localStorage e
        a foto anda um pixel sem volta que não passe pelo "Zerar".
     3. SÓ O BOTÃO PRIMÁRIO.
     -------------------------------------------------------------------- */
  function arrasta(a){
    a.el.style.cursor = 'move';
    a.el.addEventListener('dragstart', function(e){ e.preventDefault(); });
    a.el.addEventListener('pointerdown', function(e){
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      if (alvo !== a) seleciona(a);        /* arrastar uma foto também a escolhe */
      var x0 = e.clientX, y0 = e.clientY;
      var dx0 = a.estado[a.dx], dy0 = a.estado[a.dy];
      var vale = false;

      function move(ev){
        var ax = ev.clientX - x0, ay = ev.clientY - y0;
        if (!vale && Math.abs(ax) + Math.abs(ay) < 3) return;
        vale = true;
        a.estado[a.dx] = dx0 + ax;
        a.estado[a.dy] = dy0 + ay;
        aplica(a); numeros(); sincronizaControles();
      }
      function solta(){
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', solta);
        window.removeEventListener('pointercancel', solta);
        window.removeEventListener('blur', solta);
        if (vale) salva(a);
      }
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', solta);
      window.addEventListener('pointercancel', solta);
      window.addEventListener('blur', solta);
    });
  }

  /* ------------------------------------------------------------------ estilo */
  var CSS = [
    '#ttune{position:fixed;z-index:99999;right:16px;bottom:16px;width:306px;',
    '  background:#0E1015;color:#F6F1E7;border:1px solid rgba(246,241,231,.16);border-radius:12px;',
    '  font:12px/1.45 ui-sans-serif,system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.6);',
    '  overflow:auto;max-height:calc(100vh - 32px)}',
    '#ttune header{position:sticky;top:0;background:#0E1015;display:flex;justify-content:space-between;',
    '  align-items:center;padding:9px 12px;border-bottom:1px solid rgba(246,241,231,.12);',
    '  font-size:11.5px;letter-spacing:.06em;text-transform:uppercase}',
    '#ttune header button{background:none;border:0;color:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0 2px}',
    '#ttune .t-abas{display:flex;gap:6px;padding:9px 12px 2px}',
    '#ttune .t-abas button{flex:1;padding:6px 4px;font:inherit;font-size:10.5px;cursor:pointer;',
    '  border:1px solid rgba(246,241,231,.18);border-radius:7px;background:rgba(255,255,255,.06);color:#F6F1E7}',
    '#ttune .t-abas button.on{background:#F09F54;color:#0A0B0F;font-weight:600;border-color:#F09F54}',
    '#ttune label{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;padding:6px 12px 2px}',
    '#ttune label span{font-size:10.5px;opacity:.68;letter-spacing:.04em}',
    '#ttune label b{font-size:11.5px;color:#F09F54;font-weight:600;justify-self:end;min-width:56px;text-align:right}',
    '#ttune label input{grid-column:1/-1;width:100%;accent-color:#F09F54;height:16px;margin:0}',
    '#ttune .t-dica{margin:6px 12px 0;font-size:10.5px;opacity:.6}',
    '#ttune .t-med{margin:8px 12px 0;padding:8px 10px;font-size:10.5px;line-height:1.65;',
    '  background:rgba(255,255,255,.05);border-radius:8px}',
    '#ttune .t-med b{color:#F6F1E7}',
    '#ttune pre{margin:8px 12px;padding:9px 10px;font-size:10.5px;line-height:1.55;background:#07080b;',
    '  border:1px solid rgba(246,241,231,.1);border-radius:8px;white-space:pre-wrap;',
    '  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#CFE3C6}',
    '#ttune footer{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 12px}',
    '#ttune footer button{flex:1 1 46%;padding:7px 4px;font:inherit;font-size:10.5px;cursor:pointer;',
    '  border:1px solid rgba(246,241,231,.18);border-radius:7px;background:#F09F54;color:#0A0B0F;font-weight:600}',
    '#ttune footer button:nth-child(n+2){background:rgba(255,255,255,.1);color:#F6F1E7}'
  ].join('');

  function injetaEstilo(){
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* atalho: Ctrl+Shift+T liga sem precisar mexer na URL */
  document.addEventListener('keydown', function(e){
    if (e.ctrlKey && e.shiftKey && (e.key === 'T' || e.key === 't')){
      e.preventDefault();
      if (!document.getElementById('ttune')) ligar();
    }
  });

  if (!LIGADO) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
