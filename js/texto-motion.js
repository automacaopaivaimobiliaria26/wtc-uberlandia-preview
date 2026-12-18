/* ==========================================================================
   ENTRADA DE TEXTO EM MOLA — o "Framer Motion" desta casa

   O PEDIDO foi "adicione framer motion nos textos, no modo apresentação e no
   modo site". Framer Motion é uma biblioteca de React, e este deck é HTML e JS
   de mão, com GSAP já carregado — trazer React para animar um título seria
   trocar a fundação por causa do acabamento.

   O QUE SE PEGA EMPRESTADO É A LINGUAGEM, que é o que se vê: a palavra sobe
   um pouco, desfoca e assenta com leve ultrapassagem, uma atrás da outra. Aqui
   isso é `@keyframes` mais `animation-delay` por palavra — sem dependência
   nova, sem laço por quadro e sem nada rodando quando ninguém está olhando.

   ── A INVERSÃO QUE IMPORTA ──────────────────────────────────────────────

   O primitivo antigo da página (`.inview`) nasce em `opacity:0` e depende de
   um observador para acender. Em 25/08/2026 isso custou caro: no modo
   apresentação o observador nem sempre dispara — o salto de lâmina é um
   `scrollTo` seguido de tween, e seção atravessada no meio do caminho pode
   nunca intersectar. O resultado foi "os textos nos fundos brancos, alguns não
   aparecem".

   Aqui a lógica é a OPOSTA, e de propósito: **o texto nasce visível**. A
   classe `.mot-play` não revela — ela TOCA a entrada. Se o gatilho falhar, o
   pior que acontece é o título aparecer sem animação. Falha em texto visível,
   nunca em texto ausente.

   `animation-fill-mode: both` fecha a outra ponta: durante o atraso a palavra
   segura o quadro inicial (é isso que produz o escalonamento) e no fim segura
   o final. Não há quadro em que ela fique num limbo.

   ── POR QUE PALAVRA E NÃO LETRA ─────────────────────────────────────────

   Letra a letra é o efeito que todo mundo reconhece e quase ninguém deveria
   usar em peça institucional: um título de 40 caracteres vira 40 atrasos, a
   leitura só começa quando a animação termina, e o olho lê "carregando" em vez
   de "chegando". Palavra é a menor unidade que ainda se LÊ enquanto entra.

   E o passo é decrescente (ver `--mot-passo`): com passo fixo, um título de
   três palavras termina em 0,2s e um de doze em 1,1s — a mesma peça com dois
   ritmos. O passo cai conforme a contagem para que o conjunto termine sempre
   perto do mesmo tempo.

   OS NÚMEROS SUBIRAM EM 25/08/2026 ("deixe o framer motion mais suave nos
   textos, ele está muito rápido"): o teto da cascata passou de 420ms para 640,
   o passo de 22–58ms para 34–86 e a duração de cada palavra de 0,58s para 0,95.
   O conjunto fecha entre 1,0 e 1,6s, contra 0,6 a 1,0 de antes.

   Junto com isso a MOLA PERDEU PARTE DA ULTRAPASSAGEM (ver css/texto-motion.css).
   Numa animação curta o repique é o que dá vida; numa longa ele fica visível
   COMO repique, e o que era mola vira gelatina. Alongar sem baixar o salto
   deixaria o texto mais lento e mais agitado ao mesmo tempo.

   As duas pontas do clamp subiram juntas, e não só o teto: o ritmo não pode
   mudar de caráter entre um kicker de duas palavras e um lead de dezoito.
   ========================================================================== */
(function(){
  'use strict';

  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ALVOS = '.title-hero, .title-display, .title-section, .lead-hero, .lead, .kicker';

  /* ------------------------------------------------------------------------
     A QUEBRA EM PALAVRAS

     Percorre só NÓS DE TEXTO, e é isso que preserva a marcação interna: o
     `<span class="hl">` do destaque, o `<b>`, o `<br>` das quebras manuais.
     Trocar o `innerHTML` por uma string montada com regex mataria os três — e
     o `.hl` é justamente o que carrega a cor da marca em metade dos títulos.

     `TreeWalker` e não recursão à mão porque a lista de nós precisa ser colhida
     ANTES de qualquer troca: substituir um nó de texto enquanto se caminha
     sobre a árvore invalida a caminhada.
     ------------------------------------------------------------------------ */
  function quebra(el){
    if (el.dataset.motPronto) return 0;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nos = [], n;
    while ((n = w.nextNode())) if (n.nodeValue && n.nodeValue.trim()) nos.push(n);
    if (!nos.length) return 0;

    var i = 0;
    nos.forEach(function(no){
      var frag = document.createDocumentFragment();
      /* mantém o espaço como TEXTO entre os spans: virar `margin` quebraria a
         justificação e o `text-wrap:pretty` que os leads usam. */
      no.nodeValue.split(/(\s+)/).forEach(function(pedaco){
        if (!pedaco) return;
        if (!pedaco.trim()){ frag.appendChild(document.createTextNode(pedaco)); return; }
        var s = document.createElement('span');
        s.className = 'mot-w';
        s.style.setProperty('--i', i++);
        s.textContent = pedaco;
        frag.appendChild(s);
      });
      no.parentNode.replaceChild(frag, no);
    });

    el.classList.add('mot');
    el.dataset.motPronto = '1';
    /* passo decrescente: 3 palavras andam a 58ms, 12 a 26ms. O teto de 0,42s de
       cascata é o que mantém dois títulos de tamanhos diferentes com o mesmo
       tempo de chegada. */
    el.style.setProperty('--mot-passo', Math.max(34, Math.min(86, Math.round(640 / Math.max(1, i)))) + 'ms');
    return i;
  }

  var todos = [].slice.call(document.querySelectorAll(ALVOS));
  todos.forEach(quebra);

  function toca(el){
    if (!el.classList.contains('mot')) return;
    /* reiniciar exige tirar a classe, forçar o layout e devolver: sem o
       `offsetWidth` no meio, o navegador agrupa as duas escritas e a animação
       não recomeça. */
    el.classList.remove('mot-play');
    void el.offsetWidth;
    el.classList.add('mot-play');
  }

  function tocaDentro(raiz){
    if (!raiz) return;
    var l = raiz.querySelectorAll('.mot');
    for (var i = 0; i < l.length; i++) toca(l[i]);
    if (raiz.classList && raiz.classList.contains('mot')) toca(raiz);
  }

  /* ---------------------------------------------------------------- modo site
     Observador próprio, com `unobserve`: a entrada é uma vez só. Ele NÃO
     substitui o `.inview` da página — os dois convivem, e é por isso que a
     classe daqui é `mot-play` e não `is-visible`. */
  if ('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return;
        toca(e.target);
        io.unobserve(e.target);
      });
    }, { threshold:.15, rootMargin:'0px 0px -8% 0px' });
    todos.forEach(function(el){ if (el.classList.contains('mot')) io.observe(el); });
  } else {
    todos.forEach(toca);
  }

  /* ---------------------------------------------------- modo apresentação
     Aqui o gatilho não pode ser o observador — é o mesmo motivo que derrubou
     os textos em 25/08/2026. Quem avisa é o próprio motor do deck, que sabe
     qual lâmina acabou de chegar. */
  window.__textoMotion = { toca: toca, tocaDentro: tocaDentro };
})();
