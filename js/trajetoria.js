/* ==========================================================================
   Trajetória Inconew (#inconew) — o motor da linha do tempo.

   Portado do projeto iGreen (Apn-referencia/igreen-apresentacao), onde vivia
   solto dentro do index.html de 504 KB, misturado com o resto do site. Aqui
   veio só o que é da trajetória, num arquivo próprio.

   Duas implementações, como no original:

     DESKTOP  a curva é um seno desenhado em SVG que cresce com o scroll
              (ScrollTrigger scrub). Cada marco acende quando a PONTA da curva
              passa o ponto dele, e a foto entra com um offset próprio.
     MOBILE   sem ScrollTrigger: a curva some (o CSS troca por um trilho reto),
              os pontos são alinhados ao ano por JS, e o preenchimento é uma
              custom property escrita num rAF de scroll.

   O gate é o mesmo 1024px do resto do site — o mesmo que decide se o
   ScrollSmoother e o modo apresentação ligam.
   ========================================================================== */
(function(){
  'use strict';

  var jwrap  = document.querySelector('.jwrap');
  var jitems = [].slice.call(document.querySelectorAll('.jitem'));
  if (!jwrap || !jitems.length) return;

  var MOBILE = window.matchMedia('(max-width:1024px)');
  var REDUZ  = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------------------
     Estado final: tudo aceso, sem animação. Serve ao reduced-motion e ao
     modo apresentação, que salta a rolagem e não pode depender do scrub.
     --------------------------------------------------------------------- */
  function assentar(){
    var fill = document.querySelector('.jfillp');
    var spark = document.querySelector('.jspark');
    jitems.forEach(function(it){
      /* `jvisto`, e NÃO `inview` — ver a nota grande em css/trajetoria.css,
         "A TRAJETÓRIA SUMIA NO CELULAR". `inview` é o primitivo de revelação da
         PÁGINA, e quem o carrega nasce em `opacity:0` esperando `is-visible`. */
      it.classList.add('on', 'jvisto');
      var card = it.querySelector('.jcard');
      if (card){ card.style.opacity = '1'; card.style.visibility = 'visible'; card.style.transform = 'none'; }
      var ph = it.querySelector('.jphoto');
      if (ph){
        ph.__on = true;
        ph.style.opacity = '.82'; ph.style.visibility = 'visible';
        ph.style.transform = 'rotate(' + (parseFloat(ph.getAttribute('data-rot')) || 0) + 'deg)';
      }
    });
    if (fill)  fill.style.strokeDashoffset = '0';
    if (spark) spark.style.display = 'none';
    var itemsEl = document.querySelector('.jitems');
    if (itemsEl) itemsEl.style.setProperty('--jp', '1');
  }
  /* `redesenha` é preenchido no ramo desktop (a curva só existe lá). O modo
     apresentação comprime o ritmo vertical da linha do tempo para o slide
     caber inteiro, e comprimir MOVE os cards — a curva e os pontos, que foram
     desenhados a partir das posições antigas, precisam ser refeitos. Sem isso
     os pontos ficam pendurados longe dos marcos, sem erro nenhum. */
  window.__trajetoria = { assentar: assentar, redesenha: null };

  if (REDUZ.matches){ assentar(); return; }

  /* =====================================================================
     MOBILE — sem ScrollTrigger
     ===================================================================== */
  if (MOBILE.matches){
    var itemsEl = document.querySelector('.jitems');

    function topDentro(el, anc){ var t=0; while(el && el!==anc){ t+=el.offsetTop; el=el.offsetParent; } return t; }

    /* âncora do ponto: o ano quando existe; senão o TÍTULO. Marco sem ano
       (o WTC, aqui) ficaria com o dot no top:12px do CSS — desalinhado, e
       sem erro nenhum. O fallback é do original, pelo mesmo motivo. */
    function posicionaPontos(){
      jitems.forEach(function(it){
        var dot = it.querySelector('.jdot');
        var alvo = it.querySelector('.jyear') || it.querySelector('.jname');
        if (dot && alvo){
          dot.style.left = '';
          dot.style.top = (topDentro(alvo, it) + alvo.offsetHeight/2 - 11) + 'px';
        }
      });
    }
    /* A CAUDA DO TRILHO, medida em vez de cravada.
       O CSS de origem tinha `padding-bottom:230px` no .jitems e o mesmo 230 no
       `bottom` do ::before e no calc() do ::after — três lugares acoplados, e o
       número era a distância do último ponto até a base no layout DELE, que
       tinha foto pendurada abaixo do último card. Aqui não há foto: o 230 virou
       vão vazio. Trocar por outro número fixo só adiaria o problema, porque a
       altura do último card muda com a largura da tela e com o texto. Então o
       valor sai da régua: distância do último ponto até a base do último card. */
    function mideCauda(){
      var ultimo = jitems[jitems.length - 1];
      if (!ultimo || !itemsEl) return;
      var dot = ultimo.querySelector('.jdot');
      if (!dot) return;
      var base = itemsEl.getBoundingClientRect();
      var d = dot.getBoundingClientRect();
      var pb = parseFloat(getComputedStyle(itemsEl).paddingBottom) || 0;
      var conteudo = base.height - pb;
      var dotY = (d.top - base.top) + d.height/2;
      itemsEl.style.setProperty('--jcauda', Math.max(0, Math.round(conteudo - dotY)) + 'px');
    }

    function assenta(){ posicionaPontos(); mideCauda(); }
    requestAnimationFrame(assenta);
    window.addEventListener('resize', assenta, { passive:true });
    setTimeout(assenta, 600);   /* depois das fontes assentarem */

    if ('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(ent){
        ent.forEach(function(x){
          if (x.isIntersecting){ x.target.classList.add('jvisto','on'); io.unobserve(x.target); }
        });
      }, { threshold:.3 });
      jitems.forEach(function(it){ io.observe(it); });
    } else {
      jitems.forEach(function(it){ it.classList.add('jvisto','on'); });
    }

    /* preenchimento da linha: equivale a start 'top 78%' / end 'bottom 72%' */
    var tk = false;
    function preenche(){
      tk = false;
      var r = jwrap.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh*.78 - r.top) / (r.height + vh*.06);
      p = Math.max(0, Math.min(1, p));
      if (itemsEl) itemsEl.style.setProperty('--jp', p.toFixed(4));
    }
    window.addEventListener('scroll', function(){
      if (!tk){ tk = true; requestAnimationFrame(preenche); }
    }, { passive:true });
    preenche();
    return;
  }

  /* =====================================================================
     DESKTOP — a curva de energia
     ===================================================================== */
  if (!window.gsap || !window.ScrollTrigger){ assentar(); return; }

  var jsvg  = document.querySelector('.jsvg');
  var trackP= document.querySelector('.jtrackp');
  var fillP = document.querySelector('.jfillp');
  var spark = document.querySelector('.jspark');
  if (!jsvg || !trackP || !fillP) { assentar(); return; }

  /* CX/AMP/WAVE são a forma da onda, medidos no original: meia largura do
     SVG, amplitude e comprimento de onda. Mexer aqui muda o desenho todo. */
  var CX = 110, AMP = 46, WAVE = 780, svgLeft = 0, ultimo = 0;

  /* base fixa em 0,0 e posição por transform: escrever left/top por quadro
     é escrita de LAYOUT no meio do scrub. transform vai para o compositor. */
  if (spark){ spark.style.left = '0'; spark.style.top = '0'; }

  function poeFaisca(p){
    if (!fillP.getAttribute('d') || !spark) return;
    var len = fillP.getTotalLength();
    var pt = fillP.getPointAtLength(Math.max(0, Math.min(1, p)) * len);
    spark.style.transform = 'translate(' + (svgLeft + pt.x) + 'px,' + pt.y + 'px) translate(-50%,-50%)';
  }

  function desenhaCurva(){
    var H = jwrap.offsetHeight, W = jwrap.offsetWidth;
    svgLeft = W/2 - CX;
    jsvg.setAttribute('viewBox', '0 0 220 ' + H);
    var pts = [];
    for (var y = 0; y <= H + 96; y += 12){
      pts.push((CX + AMP * Math.sin(y / WAVE * Math.PI * 2)).toFixed(1) + ' ' + y);
    }
    var d = 'M' + pts.join(' L');
    trackP.setAttribute('d', d);
    fillP.setAttribute('d', d);
    /* cada ponto migra para cima da curva, na altura em que o card dele está */
    jitems.forEach(function(it){
      var dot = it.querySelector('.jdot');
      if (!dot) return;
      var wr = jwrap.getBoundingClientRect(), ir = it.getBoundingClientRect();
      var yC = (ir.top - wr.top) + 12 + 11;
      var xW = svgLeft + CX + AMP * Math.sin(yC / WAVE * Math.PI * 2);
      dot.style.left = (xW - (ir.left - wr.left) - 11) + 'px';
      dot.style.right = 'auto';
    });
    poeFaisca(ultimo);
  }

  function confere(p){
    ultimo = p;
    poeFaisca(p);
    if (!fillP.getAttribute('d')) return;
    var len = fillP.getTotalLength();
    var pontaY = fillP.getPointAtLength(p * len).y;
    var wr = jwrap.getBoundingClientRect();

    jitems.forEach(function(it){
      var d = it.querySelector('.jdot').getBoundingClientRect();
      var dotY = d.top - wr.top + d.height/2;
      var card = it.querySelector('.jcard');
      var aceso = it.classList.contains('on');

      if (p > 0 && pontaY >= dotY && !aceso){
        it.classList.add('on');
        gsap.to(card, { autoAlpha:1, x:0, duration:.75, ease:'power3.out', overwrite:'auto' });
      } else if (pontaY < dotY && aceso){
        it.classList.remove('on');
        gsap.to(card, { autoAlpha:0, x:(it.classList.contains('jl') ? -46 : 46),
                        duration:.5, ease:'power2.in', overwrite:'auto' });
      }

      /* a foto tem limiar próprio (data-off): ela entra antes ou depois do
         card, e é isso que evita os dois aparecerem no mesmo instante */
      var ph = it.querySelector('.jphoto');
      if (!ph) return;
      var th = dotY + (parseFloat(ph.getAttribute('data-off')) || 0);
      if (p > 0 && pontaY >= th && !ph.__on){
        ph.__on = true;
        var rot = parseFloat(ph.getAttribute('data-rot')) || 0;
        var dx  = parseFloat(ph.getAttribute('data-dx'))  || 0;
        var dy  = parseFloat(ph.getAttribute('data-dy'))  || -120;
        gsap.fromTo(ph, { autoAlpha:0, x:dx, y:dy, rotation:rot*3.2, scale:1.1 },
                        { autoAlpha:.82, x:0, y:0, rotation:rot, scale:1,
                          duration:.85, ease:'power3.out', overwrite:'auto' });
      } else if (pontaY < th && ph.__on){
        ph.__on = false;
        gsap.to(ph, { autoAlpha:0, y:-70, duration:.4, ease:'power2.in', overwrite:'auto' });
      }
    });
  }

  desenhaCurva();
  window.__trajetoria.redesenha = desenhaCurva;
  window.addEventListener('resize', desenhaCurva, { passive:true });

  var prog = { p: 0 };
  var tw = gsap.to(prog, {
    p: 1, ease: 'none',
    /* end 'bottom 90%' e não 62%: com 62% a curva só terminava de crescer
       quando a base do .jwrap chegava a 62% da tela, e em tela alta isso é
       muito scroll — o último marco só era revelado depois de o card já ter
       saído por cima. Correção medida no projeto de origem. */
    scrollTrigger: { trigger: '.jwrap', start: 'top 70%', end: 'bottom 90%', scrub: .5 },
    onUpdate: function(){
      fillP.style.strokeDashoffset = String(1 - prog.p);
      confere(prog.p);
      if (spark) spark.style.opacity = prog.p > .94 ? String(Math.max(0, (1 - prog.p) / .06)) : '1';
    }
  });

  /* ==========================================================================
     CONGELAR PARA A APRESENTAÇÃO  (25/08/2026)

     `assentar()` sempre existiu para isto — o comentário dela, escrito em
     agosto, já dizia "serve ao reduced-motion e ao MODO APRESENTAÇÃO, que salta
     a rolagem e não pode depender do scrub". Só que ninguém a chamava de lá.

     E chamar não bastaria. O ScrollTrigger deste arquivo continua vivo em
     apresentação, e o modo apresentação ROLA — ele salta de lâmina em lâmina
     com um tween de GSAP. Cada salto dispara o `onUpdate` daqui, que reescreve
     `strokeDashoffset` e o estado dos marcos por cima do que a `assentar`
     acabou de pôr. O resultado é o que o dono viu ao descer para a seção: a
     curva desenhada para um progresso qualquer, dois pontos pendurados e os
     cards apagados.

     Por isso são DUAS coisas, e nesta ordem: desliga o gatilho, e só então
     assenta. `disable(false)` — o `false` é `revert`, e reverter aqui
     devolveria os estilos de origem logo antes de a `assentar` escrever os
     finais, num vai-e-vem visível.

     `descongela` limpa o inline que a `assentar` deixou. As classes `on` e
     `inview` FICAM: no modo site elas também são definitivas (o
     IntersectionObserver faz `unobserve` no primeiro cruzamento), então
     removê-las apagaria marcos que a pessoa já tinha visto.
     ========================================================================== */
  function limpaAssentado(){
    jitems.forEach(function(it){
      var card = it.querySelector('.jcard');
      if (card){ card.style.opacity=''; card.style.visibility=''; card.style.transform=''; }
      var ph = it.querySelector('.jphoto');
      if (ph){ ph.style.opacity=''; ph.style.visibility=''; ph.style.transform=''; }
    });
    if (fillP) fillP.style.strokeDashoffset = '';
    if (spark) spark.style.display = '';
  }

  window.__trajetoria.congela = function(){
    var st = tw.scrollTrigger;
    if (st) st.disable(false);
    assentar();
    desenhaCurva();
  };
  window.__trajetoria.descongela = function(){
    limpaAssentado();
    var st = tw.scrollTrigger;
    if (st){ st.enable(); st.refresh(); }
    desenhaCurva();
  };
})();
