/* ==========================================================================
   Ferramenta de ajuste da ASSINATURA — de autor, não peça do site.

   Só liga com `?marca` na URL (ou Ctrl+Shift+M). Sem a flag este arquivo testa
   uma string e volta: nada é criado, nada é observado, nada é escrito. Por
   isso pode ficar no index sem condicional de build — é a mesma regra de
   js/gradiente-tune.js, e de propósito: duas ferramentas de autor que se
   comportam igual são uma ferramenta só de aprender.

   FLAG PRÓPRIA, E NÃO A `?ajuste`. O gate da outra é /[?&]ajuste\b/, e `\b`
   casa antes de um hífen — `?ajuste-marca` abriria os DOIS painéis, um por
   cima do outro. `?marca` não colide com nada.

   O QUE ELA FAZ

     Altura      o tamanho da marca, em px. O rodapé mostra a conversão em vw
       para a largura atual da janela, que é o que permite transformar o
       número numa `clamp()` depois — um px cravado numa peça que roda de 375
       a 2560 não é resposta, é foto de uma largura só.
     Horizontal  e VERTICAL: deslocamento fino, em px. Escrito em `translate`,
       que não mexe no layout: a marca sai do lugar sem empurrar o texto e sem
       reflow. Também se arrasta com o mouse, direto na marca.
     Opacidade   0 a 1.

   O BLOCO EXPORTADO é o que vale. Ele sai pronto para colar em css/site.css,
   com as quatro variáveis e a largura em que foram medidas anotada em
   comentário. O botão "Copiar" põe no clipboard.

   PERSISTE EM localStorage. Ajuste ao vivo que some no F5 não serve para
   nada: quem está mexendo compara, recarrega, compara de novo.
   ========================================================================== */
(function(){
  'use strict';

  var LIGADO = /[?&]marca(=|&|$)/.test(location.search);

  var ALVO  = '.shead__marca';
  var CHAVE = 'wtc:marca-tune';

  var CAMPOS = [
    { v:'--marca-alt', rot:'Altura',     un:'px', min:14,   max:180, passo:1,   casas:0 },
    { v:'--marca-dx',  rot:'Horizontal', un:'px', min:-500, max:500, passo:1,   casas:0 },
    { v:'--marca-dy',  rot:'Vertical',   un:'px', min:-400, max:400, passo:1,   casas:0 },
    { v:'--marca-op',  rot:'Opacidade',  un:'',   min:0,    max:1,   passo:.02, casas:2 }
  ];

  var marcas = [], atual = null, estado = {};

  function ligar(){
    marcas = Array.prototype.slice.call(document.querySelectorAll(ALVO));
    if (!marcas.length){
      console.warn('[marca-tune] nenhum ' + ALVO + ' na página.');
      return;
    }
    atual = marcas[0];
    estado = leSalvo();
    injetaEstilo();
    montaPainel();
    aplica();
    arrasta();
  }

  /* ------------------------------------------------------------------ estado */
  function leSalvo(){
    try {
      var s = JSON.parse(localStorage.getItem(CHAVE) || '{}');
      return (s && typeof s === 'object') ? s : {};
    } catch(e){ return {}; }
  }
  function salva(){
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch(e){}
  }

  /* O VALOR DE PARTIDA VEM DO CSS, NÃO DE UM PADRÃO ESCRITO AQUI.
     `--marca-alt` nasce como `clamp(26px,2.6vw,40px)`: o texto da variável não
     é um número, mas a ALTURA RENDERIZADA é. Ler a caixa em vez da declaração
     é o que faz o slider começar exatamente onde a peça está, em qualquer
     largura de janela — e é também o que impede o primeiro toque no controle
     de dar um salto. */
  function partida(campo){
    if (estado[campo.v] != null) return estado[campo.v];
    var cs = getComputedStyle(atual);
    if (campo.v === '--marca-alt') return Math.round(atual.getBoundingClientRect().height);
    if (campo.v === '--marca-op')  return parseFloat(cs.opacity) || 1;
    var t = cs.translate;                       /* "0px 0px" | "none" */
    if (!t || t === 'none') return 0;
    var pt = t.split(/\s+/);
    return parseFloat(campo.v === '--marca-dx' ? pt[0] : (pt[1] || 0)) || 0;
  }

  function aplica(){
    marcas.forEach(function(m){
      CAMPOS.forEach(function(c){
        var v = estado[c.v];
        if (v == null) return;
        m.style.setProperty(c.v, c.un ? (v + c.un) : String(v));
      });
    });
    escreveSaida();
  }

  /* ------------------------------------------------------------------ painel */
  var painel, saida, medida;

  function montaPainel(){
    painel = document.createElement('div');
    painel.id = 'mtune';
    painel.innerHTML =
      '<header><b>Assinatura</b><button type="button" data-fecha aria-label="Fechar">×</button></header>' +
      '<div data-campos></div>' +
      '<p class="m-dica">Arraste a marca com o mouse para posicionar.</p>' +
      '<div class="m-med" data-medida></div>' +
      '<pre data-saida></pre>' +
      '<footer>' +
        '<button type="button" data-copia>Copiar CSS</button>' +
        '<button type="button" data-zera>Zerar</button>' +
        '<button type="button" data-ir>Ir até a marca</button>' +
      '</footer>';
    document.body.appendChild(painel);

    var caixa = painel.querySelector('[data-campos]');
    CAMPOS.forEach(function(c){
      if (estado[c.v] == null) estado[c.v] = partida(c);
      var l = document.createElement('label');
      l.innerHTML = '<span>' + c.rot + '</span><b data-n="' + c.v + '"></b>' +
        '<input type="range" min="' + c.min + '" max="' + c.max + '" step="' + c.passo + '">';
      var inp = l.querySelector('input');
      inp.value = estado[c.v];
      inp.addEventListener('input', function(){
        estado[c.v] = parseFloat(inp.value);
        salva(); aplica(); numeros();
      });
      caixa.appendChild(l);
    });

    saida  = painel.querySelector('[data-saida]');
    medida = painel.querySelector('[data-medida]');

    painel.querySelector('[data-fecha]').addEventListener('click', function(){
      painel.remove();
    });
    painel.querySelector('[data-zera]').addEventListener('click', function(){
      estado = {};
      try { localStorage.removeItem(CHAVE); } catch(e){}
      marcas.forEach(function(m){
        CAMPOS.forEach(function(c){ m.style.removeProperty(c.v); });
      });
      CAMPOS.forEach(function(c){ estado[c.v] = partida(c); });
      sincronizaControles(); aplica(); numeros();
    });
    painel.querySelector('[data-copia]').addEventListener('click', function(){
      var t = saida.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      var b = this, r = b.textContent;
      b.textContent = 'Copiado'; setTimeout(function(){ b.textContent = r; }, 1200);
    });
    painel.querySelector('[data-ir]').addEventListener('click', function(){
      atual.scrollIntoView({ block:'center', behavior:'smooth' });
    });

    numeros();
    window.addEventListener('resize', numeros);
  }

  function sincronizaControles(){
    CAMPOS.forEach(function(c){
      var inp = painel.querySelector('[data-n="' + c.v + '"]').parentNode.querySelector('input');
      inp.value = estado[c.v];
    });
  }

  function numeros(){
    CAMPOS.forEach(function(c){
      var el = painel.querySelector('[data-n="' + c.v + '"]');
      if (el) el.textContent = Number(estado[c.v]).toFixed(c.casas) + (c.un || '');
    });
    var r = atual.getBoundingClientRect();
    medida.innerHTML =
      'janela <b>' + window.innerWidth + 'px</b> · marca <b>' +
      Math.round(r.width) + '×' + Math.round(r.height) + '</b><br>' +
      'altura em vw: <b>' + (estado['--marca-alt'] / window.innerWidth * 100).toFixed(2) + 'vw</b>';
    escreveSaida();
  }

  function escreveSaida(){
    if (!saida) return;
    var vw = (estado['--marca-alt'] / window.innerWidth * 100).toFixed(2);
    saida.textContent =
      '/* medido em janela de ' + window.innerWidth + 'px */\n' +
      '.shead__marca{\n' +
      '  --marca-alt: ' + Math.round(estado['--marca-alt']) + 'px;   /* ' + vw + 'vw */\n' +
      '  --marca-dx: '  + Math.round(estado['--marca-dx']) + 'px;\n' +
      '  --marca-dy: '  + Math.round(estado['--marca-dy']) + 'px;\n' +
      '  --marca-op: '  + Number(estado['--marca-op']).toFixed(2) + ';\n' +
      '}';
  }

  /* ----------------------------------------------------------------- arrasto

     TRÊS CUIDADOS, e os três vieram de ver a coisa escorregar sozinha:

     1. `pointerup` e `pointermove` no WINDOW, não no elemento. Soltar o botão
        fora da marca — o que acontece sempre, porque arrastar é justamente
        tirar o ponteiro de onde ele estava — deixava o ouvinte de `up` sem
        ninguém para disparar nele, e o arrasto seguia grudado no cursor.

     2. LIMIAR DE 3px. Sem ele, um clique simples já escreve dx/dy e grava no
        localStorage; a marca anda um pixel e nunca mais volta ao lugar sem
        passar pelo "Zerar".

     3. SÓ O BOTÃO PRIMÁRIO. Menu de contexto e clique do meio não movem nada.
     -------------------------------------------------------------------- */
  function arrasta(){
    marcas.forEach(function(m){
      m.style.cursor = 'move';
      m.addEventListener('dragstart', function(e){ e.preventDefault(); });
      m.addEventListener('pointerdown', function(e){
        if (e.button !== 0 || !e.isPrimary) return;
        e.preventDefault();
        var x0 = e.clientX, y0 = e.clientY;
        var dx0 = estado['--marca-dx'], dy0 = estado['--marca-dy'];
        var vale = false;

        function move(ev){
          var ax = ev.clientX - x0, ay = ev.clientY - y0;
          if (!vale && Math.abs(ax) + Math.abs(ay) < 3) return;   /* limiar */
          vale = true;
          estado['--marca-dx'] = dx0 + ax;
          estado['--marca-dy'] = dy0 + ay;
          aplica(); numeros(); sincronizaControles();
        }
        function solta(){
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', solta);
          window.removeEventListener('pointercancel', solta);
          window.removeEventListener('blur', solta);
          if (vale) salva();
        }
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', solta);
        window.addEventListener('pointercancel', solta);
        window.addEventListener('blur', solta);
      });
    });
  }

  /* ------------------------------------------------------------------ estilo */
  var CSS = [
    '#mtune{position:fixed;z-index:99999;left:16px;bottom:16px;width:300px;',
    '  background:#0E1015;color:#F6F1E7;border:1px solid rgba(246,241,231,.16);border-radius:12px;',
    '  font:12px/1.45 ui-sans-serif,system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.6);',
    '  overflow:auto;max-height:calc(100vh - 32px)}',
    '#mtune header{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;',
    '  border-bottom:1px solid rgba(246,241,231,.12);font-size:11.5px;letter-spacing:.06em;text-transform:uppercase}',
    '#mtune header button{background:none;border:0;color:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0 2px}',
    '#mtune label{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;padding:7px 12px 3px}',
    '#mtune label span{font-size:10.5px;opacity:.68;letter-spacing:.04em}',
    '#mtune label b{font-size:11.5px;color:#F09F54;font-weight:600;justify-self:end;min-width:56px;text-align:right}',
    '#mtune label input{grid-column:1/-1;width:100%;accent-color:#F09F54;height:16px;margin:0}',
    '#mtune .m-dica{margin:6px 12px 0;font-size:10.5px;opacity:.6}',
    '#mtune .m-med{margin:8px 12px 0;padding:8px 10px;font-size:10.5px;line-height:1.65;',
    '  background:rgba(255,255,255,.05);border-radius:8px}',
    '#mtune .m-med b{color:#F6F1E7}',
    '#mtune pre{margin:8px 12px;padding:9px 10px;font-size:10.5px;line-height:1.55;background:#07080b;',
    '  border:1px solid rgba(246,241,231,.1);border-radius:8px;white-space:pre-wrap;',
    '  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#CFE3C6}',
    '#mtune footer{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 12px}',
    '#mtune footer button{flex:1 1 46%;padding:7px 4px;font:inherit;font-size:10.5px;cursor:pointer;',
    '  border:1px solid rgba(246,241,231,.18);border-radius:7px;background:#F09F54;color:#0A0B0F;font-weight:600}',
    '#mtune footer button:nth-child(n+2){background:rgba(255,255,255,.1);color:#F6F1E7}'
  ].join('');

  function injetaEstilo(){
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* atalho: Ctrl+Shift+M liga sem precisar mexer na URL */
  document.addEventListener('keydown', function(e){
    if (e.ctrlKey && e.shiftKey && (e.key === 'M' || e.key === 'm')){
      e.preventDefault();
      if (!document.getElementById('mtune')) ligar();
    }
  });

  if (!LIGADO) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
