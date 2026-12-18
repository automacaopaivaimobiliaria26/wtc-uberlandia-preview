/* ==========================================================================
   Ferramenta do PINO DO MAPA — de autor, não peça do site.

   Só liga com `?pino` na URL (ou Ctrl+Shift+P). Sem a flag este arquivo testa
   uma string e volta: nada é criado, nada é observado, nada é escrito. É a
   mesma regra de js/torre-tune.js, js/marca-tune.js e js/gradiente-tune.js —
   quatro ferramentas de autor que se comportam igual são uma ferramenta só de
   aprender.

   ── POR QUE ELA EXISTE ───────────────────────────────────────────────────

   "A pinça está no lugar errado, na localização errada."

   O mapa do componente não declara projeção. A que está em js/mapa-mundo.js
   foi AJUSTADA contra o próprio desenho e acerta 10 de 11 cidades — o erro que
   sobra cai no oceano e ninguém vê. Em Uberlândia ele cai no litoral, e aí a
   lâmina afirma uma coisa falsa sobre o assunto dela.

   Corrigir a projeção para acertar UMA cidade estragaria as outras doze. O que
   se faz com um ponto que precisa estar exatamente certo num desenho impreciso
   é medir e cravar — e é isso que esta ferramenta produz.

   ── COMO SE USA ──────────────────────────────────────────────────────────

   CLICAR NO MAPA É O GESTO PRINCIPAL, e os cursores são o ajuste fino. Um
   painel com dois cursores de 0 a 1000 exigiria que o autor convertesse
   "aquele ponto ali" em dois números antes de poder tentar — que é exatamente
   o trabalho que a ferramenta existe para tirar dele.

   O clique é lido no espaço do viewBox, com a conta de `preserveAspectRatio
   xMidYMid meet` feita à mão: a caixa do <svg> na tela não tem a proporção do
   viewBox, então há barras de sobra num dos eixos, e ignorá-las erraria o
   ponto por dezenas de unidades justamente em janela larga.

   ── A ROTA E O PONTO SEGUEM ──────────────────────────────────────────────

   `window.__pinoMapa.coloca` (em js/mapa-mundo.js) redesenha a curva vinda de
   Nova York, os dois traços do cometa e o ponto de destino. Um pino cravado e
   uma rota terminando 40 unidades ao lado seriam dois marcadores discordando
   sobre onde fica a cidade.

   ── O QUE ELA DEVOLVE ────────────────────────────────────────────────────

   O bloco pronto para colar em js/mapa-mundo.js, mais a leitura em GRAUS: um
   par x/y não diz a ninguém se o pino caiu em Minas ou no mar, e a conferência
   contra a coordenada real da cidade (-18,92 / -48,28) é o que transforma
   "parece certo" em "está certo".
   ========================================================================== */
(function(){
  'use strict';

  var LIGA = /[?&]pino\b/.test(location.search);
  var painel = null, alvo = null, svg = null;

  /* o teclado é a segunda porta, para quem já está com a página aberta e não
     quer perder o estado dela recarregando com a flag */
  window.addEventListener('keydown', function(e){
    if (!(e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p'))) return;
    e.preventDefault();
    if (painel) fecha(); else abre();
  });

  if (LIGA) {
    if (document.readyState === 'complete') setTimeout(abre, 400);
    else window.addEventListener('load', function(){ setTimeout(abre, 400); });
  }

  /* ------------------------------------------------------------------ estado */
  var VB_W = 1000, VB_H = 503;
  var est = { x:0, y:0, escala:1 };

  function api(){ return window.__pinoMapa || null; }

  function aplica(){
    var a = api();
    if (a) a.coloca(est.x, est.y, est.escala);
    pinta();
  }

  /* ------------------------------------------------------------------- painel */
  function abre(){
    var a = api();
    if (!a){
      /* falhar em silêncio numa ferramenta de autor é pior que falhar alto: o
         autor fica ajustando um painel que não move nada. */
      alert('O mapa ainda não montou. Role até "Presença local, negócios globais" e abra de novo.');
      return;
    }
    svg = document.getElementById('wtc-svg');
    var e0 = a.estado();
    est.x = e0.x != null ? e0.x : e0.projetado[0];
    est.y = e0.y != null ? e0.y : e0.projetado[1];
    est.escala = e0.escala || 1;

    injetaEstilo();
    painel = document.createElement('div');
    painel.id = 'ptune';
    painel.innerHTML =
      '<header>Pino do mapa<button type="button" data-fecha aria-label="Fechar">×</button></header>' +
      '<p class="p-dica">Clique no mapa para cravar o pino. Os cursores são o ajuste fino; ' +
      'as setas do teclado movem 1 unidade de cada vez.</p>' +
      linha('x', 'X (leste ⇢)', 0, VB_W, 0.5) +
      linha('y', 'Y (sul ⇣)',  0, VB_H, 0.5) +
      linha('escala', 'Escala do pino', 0.5, 3, 0.05) +
      '<div class="p-med" data-med></div>' +
      '<pre data-saida></pre>' +
      '<footer>' +
        '<button type="button" data-copia>Copiar bloco</button>' +
        '<button type="button" data-projeta>Voltar à projeção</button>' +
      '</footer>';
    document.body.appendChild(painel);

    painel.querySelector('[data-fecha]').addEventListener('click', fecha);
    painel.addEventListener('input', function(ev){
      var k = ev.target.getAttribute('data-k');
      if (!k) return;
      est[k] = parseFloat(ev.target.value);
      aplica();
    });
    painel.querySelector('[data-copia]').addEventListener('click', function(){
      var t = painel.querySelector('[data-saida]').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      this.textContent = 'Copiado';
      var b = this;
      setTimeout(function(){ b.textContent = 'Copiar bloco'; }, 1200);
    });
    painel.querySelector('[data-projeta]').addEventListener('click', function(){
      var p = api().estado().projetado;
      est.x = p[0]; est.y = p[1];
      sincroniza(); aplica();
    });

    /* ---- o clique no mapa ----
       `capture` porque as âncoras do mapa param a propagação do clique delas, e
       o autor vai querer cravar o pino em cima de uma âncora tanto quanto em
       cima do oceano. */
    if (svg) svg.addEventListener('click', doMapa, true);

    /* ---- setas: 1 unidade, com Shift para 10 ---- */
    window.addEventListener('keydown', setas);

    marcaAlvo();
    sincroniza();
    aplica();
  }

  function fecha(){
    if (svg) svg.removeEventListener('click', doMapa, true);
    window.removeEventListener('keydown', setas);
    if (alvo && alvo.parentNode) alvo.parentNode.removeChild(alvo);
    if (painel && painel.parentNode) painel.parentNode.removeChild(painel);
    painel = null; alvo = null;
  }

  function linha(k, rot, min, max, passo){
    return '<label><span>' + rot + '</span><b data-v="' + k + '"></b>' +
           '<input type="range" data-k="' + k + '" min="' + min + '" max="' + max +
           '" step="' + passo + '"></label>';
  }

  function sincroniza(){
    ['x','y','escala'].forEach(function(k){
      var i = painel.querySelector('[data-k="' + k + '"]');
      if (i) i.value = est[k];
    });
  }

  function pinta(){
    if (!painel) return;
    painel.querySelector('[data-v="x"]').textContent = est.x.toFixed(1);
    painel.querySelector('[data-v="y"]').textContent = est.y.toFixed(1);
    painel.querySelector('[data-v="escala"]').textContent = est.escala.toFixed(2) + '×';

    var g = api().grausDe(est.x, est.y);
    var p = api().estado().projetado;
    var d = Math.hypot(est.x - p[0], est.y - p[1]);
    painel.querySelector('[data-med]').innerHTML =
      'lat <b>' + g.lat.toFixed(2) + '</b> · lon <b>' + g.lon.toFixed(2) + '</b><br>' +
      'Uberlândia de verdade: lat <b>-18,92</b> · lon <b>-48,28</b><br>' +
      'distância do ponto projetado: <b>' + d.toFixed(1) + '</b> un.';

    painel.querySelector('[data-saida]').textContent =
      '/* medido com ?pino em ' + window.innerWidth + 'px */\n' +
      'const PINO = { x: ' + est.x.toFixed(1) +
      ', y: ' + est.y.toFixed(1) +
      ', escala: ' + est.escala.toFixed(2) + ' };';

    if (alvo){
      alvo.setAttribute('cx', est.x.toFixed(1));
      alvo.setAttribute('cy', est.y.toFixed(1));
    }
  }

  /* uma cruz de mira no próprio SVG: o pino tem 16 unidades de altura e a ponta
     dele é o que importa — sem a mira o autor mira no corpo da gota e crava a
     cidade 10 unidades ao norte. */
  function marcaAlvo(){
    if (!svg) return;
    alvo = document.createElementNS('http://www.w3.org/2000/svg','circle');
    alvo.setAttribute('r', '2.2');
    alvo.setAttribute('fill', 'none');
    alvo.setAttribute('stroke', '#22C55E');
    alvo.setAttribute('stroke-width', '1');
    alvo.setAttribute('pointer-events', 'none');
    svg.appendChild(alvo);
  }

  /* ---------------------------------------------------- clique → viewBox */
  function doMapa(ev){
    if (!painel || !svg) return;
    var r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    /* `xMidYMid meet`: a escala é a MENOR das duas, e o que sobra vira barra
       centrada no eixo folgado. */
    var k = Math.min(r.width / VB_W, r.height / VB_H);
    var folgaX = (r.width  - VB_W * k) / 2;
    var folgaY = (r.height - VB_H * k) / 2;
    var x = (ev.clientX - r.left - folgaX) / k;
    var y = (ev.clientY - r.top  - folgaY) / k;
    if (x < 0 || y < 0 || x > VB_W || y > VB_H) return;
    est.x = Math.round(x * 2) / 2;
    est.y = Math.round(y * 2) / 2;
    sincroniza(); aplica();
    ev.preventDefault(); ev.stopPropagation();
  }

  function setas(e){
    if (!painel) return;
    var d = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[e.key];
    if (!d) return;
    /* se o foco está num cursor, o navegador já move o valor: dois donos do
       mesmo número dariam passo dobrado */
    if (document.activeElement && document.activeElement.type === 'range') return;
    var passo = e.shiftKey ? 10 : 1;
    est.x = Math.max(0, Math.min(VB_W, est.x + d[0] * passo));
    est.y = Math.max(0, Math.min(VB_H, est.y + d[1] * passo));
    sincroniza(); aplica();
    e.preventDefault();
  }

  /* ------------------------------------------------------------------ estilo */
  var CSS = [
    '#ptune{position:fixed;z-index:99999;right:16px;bottom:16px;width:306px;',
    '  background:#0E1015;color:#F6F1E7;border:1px solid rgba(246,241,231,.16);border-radius:12px;',
    '  font:12px/1.45 ui-sans-serif,system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.6);',
    '  overflow:auto;max-height:calc(100vh - 32px)}',
    '#ptune header{position:sticky;top:0;background:#0E1015;display:flex;justify-content:space-between;',
    '  align-items:center;padding:9px 12px;border-bottom:1px solid rgba(246,241,231,.12);',
    '  font-size:11.5px;letter-spacing:.06em;text-transform:uppercase}',
    '#ptune header button{background:none;border:0;color:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0 2px}',
    '#ptune label{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;padding:6px 12px 2px}',
    '#ptune label span{font-size:10.5px;opacity:.68;letter-spacing:.04em}',
    '#ptune label b{font-size:11.5px;color:#F09F54;font-weight:600;justify-self:end;min-width:56px;text-align:right}',
    '#ptune label input{grid-column:1/-1;width:100%;accent-color:#F09F54;height:16px;margin:0}',
    '#ptune .p-dica{margin:9px 12px 2px;font-size:10.5px;line-height:1.5;opacity:.6}',
    '#ptune .p-med{margin:8px 12px 0;padding:8px 10px;font-size:10.5px;line-height:1.7;',
    '  background:rgba(255,255,255,.05);border-radius:8px}',
    '#ptune .p-med b{color:#F09F54}',
    '#ptune pre{margin:8px 12px;padding:9px 10px;font-size:10.5px;line-height:1.55;background:#07080b;',
    '  border:1px solid rgba(246,241,231,.1);border-radius:8px;white-space:pre-wrap;',
    '  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#CFE3C6}',
    '#ptune footer{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 12px}',
    '#ptune footer button{flex:1 1 46%;padding:7px 4px;font:inherit;font-size:10.5px;cursor:pointer;',
    '  border:1px solid rgba(246,241,231,.18);border-radius:7px;background:#F09F54;color:#0A0B0F;font-weight:600}',
    '#ptune footer button:nth-child(n+2){background:rgba(255,255,255,.1);color:#F6F1E7}'
  ].join('');

  function injetaEstilo(){
    if (document.getElementById('ptune-css')) return;
    var st = document.createElement('style');
    st.id = 'ptune-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
})();
