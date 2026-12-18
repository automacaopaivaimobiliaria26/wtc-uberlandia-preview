/* ==========================================================================
   TOM DO CROMO — o que é fixo precisa saber o que está passando por baixo.

   A navbar, o rail de pontos e a barra do modo apresentação são `fixed`:
   ficam fora das seções e por isso NÃO herdam o `data-tom` de ninguém. Com
   a página em papel e as faixas de mídia e grafite escuras, um cromo pintado
   uma vez só está errado em metade do deck — logomarca positiva sumindo no
   escuro, pontos de grafite invisíveis sobre a faixa grafite, e um véu branco
   virando uma tarja no topo de toda seção escura.

   A solução é um observador de UMA FAIXA DE 1px logo abaixo da navbar. Quem
   cruza essa faixa é, por definição, o que está debaixo do cromo agora. O tom
   dessa seção sobe para o <html> como `data-tom-cromo`, e o CSS faz o resto.

   Por que uma faixa e não `elementFromPoint` num listener de scroll: o
   IntersectionObserver não roda por quadro nem força layout — ele só avisa
   quando a fronteira é cruzada. Em 24 seções isso é um punhado de eventos na
   apresentação inteira, contra um `elementFromPoint` (que sincroniza layout)
   a cada evento de rolagem.

   Ler junto: o bloco "OS TRÊS TONS" em css/site.css.
   ========================================================================== */
(function(){
  'use strict';
  var raiz = document.documentElement;

  /* a altura real do cromo: a navbar é fixa e a faixa tem de ficar logo
     abaixo dela, senão o observador reporta a seção anterior. */
  function alturaNav(){
    var nav = document.querySelector('.site-nav');
    return nav ? Math.round(nav.getBoundingClientRect().height) : 66;
  }

  /* candidatos: tudo que declara tom, mais as slides (que são o padrão papel).
     A ordem importa — o `closest` mais específico ganha. */
  function alvos(){
    return Array.prototype.slice.call(
      document.querySelectorAll('[data-tom], section.slide'));
  }

  var io = null;
  var naFaixa = [];

  function decide(){
    /* o mais fundo na árvore vence: um componente de mídia dentro de uma
       seção de papel (o .vg, o .hub) precisa mandar sobre a seção. */
    var melhor = null, prof = -1;
    naFaixa.forEach(function(el){
      var d = 0, n = el;
      while ((n = n.parentElement)) d++;
      if (d > prof){ prof = d; melhor = el; }
    });
    var tom = 'papel';
    if (melhor){
      var comTom = melhor.matches('[data-tom]') ? melhor : melhor.closest('[data-tom]');
      if (comTom) tom = comTom.getAttribute('data-tom');
    }
    if (raiz.getAttribute('data-tom-cromo') !== tom){
      raiz.setAttribute('data-tom-cromo', tom);
    }
  }

  function monta(){
    if (io) io.disconnect();
    naFaixa = [];
    var h = alturaNav();
    /* a faixa: do topo + altura da navbar até 1px abaixo dela. O recorte de
       baixo é o que sobra da janela. */
    var baixo = Math.max(0, window.innerHeight - h - 1);
    io = new IntersectionObserver(function(entradas){
      entradas.forEach(function(e){
        var i = naFaixa.indexOf(e.target);
        if (e.isIntersecting){ if (i < 0) naFaixa.push(e.target); }
        else if (i >= 0){ naFaixa.splice(i, 1); }
      });
      decide();
    }, { rootMargin: '-' + h + 'px 0px -' + baixo + 'px 0px', threshold: 0 });

    alvos().forEach(function(el){ io.observe(el); });

    /* PRIMEIRA LEITURA À MÃO, e não pelo observador.

       O callback do IntersectionObserver é assíncrono: no instante em que
       `monta()` termina, `naFaixa` ainda está vazio e `decide()` responderia
       "papel" — o tom errado, porque a abertura é o hero, que é mídia. Em
       navegador normal a correção chega no quadro seguinte e ninguém vê; mas
       "ninguém vê" não é o mesmo que "está certo", e num ambiente onde o
       observador não roda (aba em segundo plano, painel de preview, rAF
       congelado) o cromo ficaria claro sobre o vídeo escuro para sempre.

       Uma medição geométrica única, aqui, resolve os dois casos. É uma
       varredura sobre ~30 elementos, uma vez por montagem — não é o caminho
       quente que o observador existe para evitar. */
    var faixa = Math.round(h);
    alvos().forEach(function(el){
      var r = el.getBoundingClientRect();
      if (r.top <= faixa + 1 && r.bottom >= faixa && naFaixa.indexOf(el) < 0){
        naFaixa.push(el);
      }
    });
    decide();
  }

  /* o modo apresentação troca de seção sem rolagem contínua; o observador
     continua valendo, mas a altura do cromo muda quando a barra aparece. */
  var t = null;
  function remonta(){ clearTimeout(t); t = setTimeout(monta, 150); }
  window.addEventListener('resize', remonta, { passive:true });

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', monta, { once:true });
  } else { monta(); }

  window.__tomCromo = { remonta: monta, atual: function(){ return raiz.getAttribute('data-tom-cromo'); } };
})();
