/* ==========================================================================
   Cenas com passos (#heliponto e #rooftop) — o motor da revelação.

   Um arquivo para as duas seções: a mecânica é idêntica e só o conteúdo muda.
   Quem quiser entrar na família é só marcar a seção com `data-cena-passos` e
   pôr `.cn__item` nos filhos que se revelam.

   O JS ESCREVE UMA COISA SÓ: `--cn-passo` na seção, inteiro de 0 a N. Cada
   item resolve o próprio estado a partir do `--i` dele, em CSS. É o idioma da
   casa — o mesmo do epicentro, do Triple A e do bento — e existe para que não
   haja duas contagens: uma no JS e outra no DOM.

   POR QUE NÃO HÁ CAPTADOR DE ROLAGEM AQUI: quem prende a seção e conta os
   gestos é o js/secao-passos.js, como nas outras nove. Este arquivo só publica
   a porta.
   ========================================================================== */
(function(){
  'use strict';

  /* ==========================================================================
     O ATRIBUTO FALTOU POR DOIS DIAS, E O SINTOMA ERA OUTRO  (25/08/2026)

     O #heliponto e o #rooftop tinham `data-cena` (o vídeo) e NÃO tinham
     `data-cena-passos`. Este arquivo saía aqui, `window.__cenaPassos` nunca
     era publicado, e a partir daí caiu tudo em cascata:

       · js/secao-passos.js pede a porta em `registra()` e desiste sem ela —
         então as duas seções NÃO PRENDIAM. Cada uma mede 238svh e o pin mede
         100: sobravam **138svh de fundo da seção e mais nada**, duas vezes no
         deck. Era a "seção cinza, sem nada" que o dono via;
       · `--sp-n` nunca era escrito, e o curso de 238svh vinha do fallback
         `var(--sp-n,3)` do CSS — que por acaso dá o mesmo número, o que
         escondeu o rastro;
       · o passador de slide também ficava sem paradas: `cenaEstados()` em
         js/presentation-mode.js lê a mesma porta;
       · e o clique na cena não avançava nada.

     POR QUE NADA DISSO APARECEU NA REVELAÇÃO. `.cn__item` calcula
     `--acesa: clamp(0, calc(var(--cn-passo,0) - var(--i)), 1)`. Sem este
     arquivo rodar, `--cn-passo` não existe (e cai no 0 do fallback) mas `--i`
     também não existe — e `--i` NÃO TEM fallback. O `calc` inteiro fica
     inválido no cálculo do valor, `opacity:var(--acesa)` vai junto, e a
     propriedade volta ao valor inicial: **1**.

     Ou seja: duas falhas que se cancelavam na tela. Os itens apareciam todos
     acesos, como se a peça estivesse funcionando, e o único sintoma visível
     era o vazio depois dela.

     O AVISO ABAIXO É PARA A PRÓXIMA VEZ. Se houver `.cn-pin` na página e
     nenhum `[data-cena-passos]`, alguém esqueceu o atributo — e o console
     passa a dizer isso em vez de deixar a página sair no ar meia.
     ========================================================================== */
  var secoes = [].slice.call(document.querySelectorAll('[data-cena-passos]'));
  if (!secoes.length){
    if (document.querySelector('.cn-pin')){
      console.warn('[cena-passos] há .cn-pin na página e nenhuma seção com ' +
        '`data-cena-passos`. As seções não vão prender, o passador fica sem ' +
        'paradas e sobra o curso de rolagem vazio. Falta o atributo na <section>.');
    }
    return;
  }

  var portas = {};

  secoes.forEach(function(sec){
    var itens = [].slice.call(sec.querySelectorAll('.cn__item'));
    if (!itens.length) return;

    /* o `--i` de cada item vem do DOM e não do HTML: escrever `style="--i:0"`
       em cada <li> é um número repetido em dois lugares, e o dia em que
       alguém reordenar a lista os dois discordam em silêncio */
    itens.forEach(function(el, i){ el.style.setProperty('--i', i); });

    var N = itens.length;
    var passo = 0;

    function escreve(k){
      passo = Math.max(0, Math.min(N, Math.round(k)));
      sec.style.setProperty('--cn-passo', passo);
    }

    /* o clique na cena avança — com o pin de pé o js/secao-passos.js
       intercepta e vira rolagem; sem pin (celular, apresentação) anda aqui */
    sec.addEventListener('click', function(e){
      if (e.target.closest('a, button')) return;
      escreve(passo >= N ? 0 : passo + 1);
    });

    escreve(0);
    portas[sec.id] = { escreve: escreve, passo: function(){ return passo; }, total: N };
  });

  window.__cenaPassos = portas;
})();
