(function(){
  "use strict";

  /* ---------------------------------------------------------------
     Reveal on scroll (IntersectionObserver, cascata de 80ms)
     --------------------------------------------------------------- */
  var revealables = document.querySelectorAll(".inview");
  if("IntersectionObserver" in window && revealables.length){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold:.01, rootMargin:"0px 0px 25% 0px" });
    revealables.forEach(function(el){ io.observe(el); });
  } else {
    revealables.forEach(function(el){ el.classList.add("is-visible"); });
  }

  /* ---------------------------------------------------------------
     Contadores de KPI (conta até o valor quando entra em vista)
     --------------------------------------------------------------- */
  var counters = document.querySelectorAll("[data-count-to]");
  if("IntersectionObserver" in window && counters.length){
    var cio = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(!entry.isIntersecting) return;
        cio.unobserve(entry.target);
        var el = entry.target;
        var to = parseFloat(el.getAttribute("data-count-to"));
        var decimals = (el.getAttribute("data-count-to").split(".")[1] || "").length;
        var suffix = el.getAttribute("data-count-suffix") || "";
        var prefix = el.getAttribute("data-count-prefix") || "";
        var dur = 1400, start = null;
        function step(ts){
          if(!start) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          var val = to * eased;
          el.textContent = prefix + val.toLocaleString("pt-BR", {minimumFractionDigits:decimals, maximumFractionDigits:decimals}) + suffix;
          if(p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold:.5 });
    counters.forEach(function(el){ cio.observe(el); });
  }

  /* ---------------------------------------------------------------
     Dot navigation (scroll normal, fora do modo apresentação)
     --------------------------------------------------------------- */
  var dotnav = document.getElementById("dotnav");
  if(dotnav){
    var slides = document.querySelectorAll(".slide[id]");
    var dotLinks = Array.prototype.slice.call(dotnav.querySelectorAll("a"));
    if("IntersectionObserver" in window){
      var nio = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          var id = entry.target.id;
          var link = dotnav.querySelector('a[href="#' + id + '"]');
          if(!link) return;
          if(entry.isIntersecting){
            dotLinks.forEach(function(l){ l.classList.remove("active"); });
            link.classList.add("active");
          }
        });
      }, { threshold:.5 });
      slides.forEach(function(s){ nio.observe(s); });
    }

    /* ====================================================================
       O CLIQUE PRECISA DE UM DONO  (25/08/2026)

       Os pontos eram `<a href="#secao">` e nada mais — a rolagem ficava por
       conta do salto nativo do navegador. Só que esta página roda ScrollSmoother,
       que aplica `transform` no `#smooth-content` e mantém a POSIÇÃO REAL de
       rolagem sob controle dele. O salto nativo mexe na posição do documento; o
       smoother, no quadro seguinte, devolve para onde ele achava que estava.

       Resultado: clicar no ponto não ia a lugar nenhum. E era silencioso — o
       link existe, o cursor vira mão, o hash entra na URL, e a página fica.

       `scrollTo(alvo, true)` — o `true` é `smooth`, e é o mesmo caminho que
       todas as outras navegações internas do deck já usam. O `preventDefault`
       tem de vir antes: sem ele o salto nativo acontece junto e as duas
       rolagens brigam.
       ==================================================================== */
    dotLinks.forEach(function(link){
      link.addEventListener("click", function(e){
        var alvo = document.querySelector(link.getAttribute("href"));
        if (!alvo) return;
        e.preventDefault();
        escondeDica();
        if (window.__smoother) window.__smoother.scrollTo(alvo, true);
        else alvo.scrollIntoView({ behavior:"smooth", block:"start" });
      });
    });

    /* ====================================================================
       A DICA — qual seção é esta, antes de clicar

       UM elemento para os dezenove pontos, reposicionado no hover: dezenove
       nós absolutos parados no DOM custariam mais do que a dica vale.

       ELA ABRE PARA A ESQUERDA porque a trilha mora na borda DIREITA da tela
       (`right:26px`). Um balão para a direita nasceria fora da janela.

       O `title` nativo saiu do HTML (virou `data-nome`) e isso é parte da
       correção, não arrumação: o balão do navegador aparece depois de ~1s, com
       a tipografia do sistema, e apareceria POR CIMA deste. Dois balões
       dizendo a mesma coisa em fontes diferentes é pior que nenhum.
       ==================================================================== */
    var dica = document.createElement("div");
    dica.className = "dot-dica";
    dica.setAttribute("aria-hidden", "true");
    document.body.appendChild(dica);

    function escondeDica(){ dica.classList.remove("is-on"); }

    /* A MINIATURA VEM DA PRÓPRIA LÂMINA.

       Catorze das dezenove saem do pôster ou da foto que a seção já usa,
       recortadas em 16:9 — a mesma imagem que a pessoa vai ver ao chegar lá.
       As cinco que não têm foto (a trilha da Inconew, o mapa da presença
       global, a órbita, a matriz e o fluxo comercial) foram desenhadas com a
       geometria e a paleta da própria cena: a curva com os quatro marcos, a
       rede saindo de um ponto, os três anéis com os selos, a tabela laranja com
       a coluna escura, as quatro caixas afuniladas com a tarja.

       Não é ilustração genérica: é o esquema da lâmina. Quem reconhece a forma
       reconhece a tela — que é a pergunta que a dica existe para responder.

       O `src` é montado a partir do href, sem tabela: `#villa-gavea` vira
       `assets/img/trilha/villa-gavea.webp`. Uma lista aqui seria uma segunda
       fonte da verdade, e a primeira vez que uma seção mudasse de id a dica
       apontaria para o nada em silêncio. O `onerror` cuida do resto — a dica
       vira só número e nome, que é o que ela era antes de ter miniatura. */
    var CAMINHO = "assets/img/trilha/";

    dotLinks.forEach(function(link, i){
      link.addEventListener("mouseenter", function(){
        var nome = link.getAttribute("data-nome") || "";
        if (!nome) return;
        var id = (link.getAttribute("href") || "").replace("#", "");
        dica.innerHTML =
          '<span class="dot-dica__quadro">' +
            '<img src="' + CAMINHO + id + '.webp" alt="" width="256" height="144" ' +
                 'onerror="this.parentNode.hidden=true">' +
          '</span>' +
          '<span class="dot-dica__linha">' +
            '<b>' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</b>' +
            '<span>' + nome + '</span>' +
          '</span>';
        var r = link.getBoundingClientRect();
        /* a dica é alta agora: prendê-la no meio do ponto a jogaria para fora
           da janela nos extremos da trilha. `max/min` a mantém dentro, e o
           ponto continua alinhado com ela em todo o miolo. */
        var alt = 172;
        var meio = r.top + r.height / 2;
        var topo = Math.max(12 + alt / 2, Math.min(window.innerHeight - 12 - alt / 2, meio));
        dica.style.top   = Math.round(topo) + "px";
        dica.style.right = Math.round(window.innerWidth - r.left + 16) + "px";
        dica.classList.add("is-on");
      });
      link.addEventListener("mouseleave", escondeDica);
    });
    dotnav.addEventListener("mouseleave", escondeDica);
    window.addEventListener("scroll", escondeDica, { passive:true });
  }
})();
