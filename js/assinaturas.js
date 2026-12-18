/* ==========================================================================
   Assinaturas (#assinaturas) — pixel swap entre as três cenas.

   O EFEITO: a cena que entra aparece em blocos, num varrido diagonal com
   sorteio, sobre a cena que está saindo. Ao fim, os blocos cobrem a tela
   inteira e o <video> real assume.

   POR QUE O CANVAS COMEÇA TRANSPARENTE, e não com uma cópia da cena de saída.

   O caminho óbvio seria: copiar o quadro atual de A para o canvas, esconder os
   vídeos, e ir trocando blocos de A por blocos de B. Ele tem um defeito que só
   aparece em tela retina: o canvas nasceria com uma cópia rasterizada de A e,
   no fim, o <video> B voltaria a ser exibido — dois momentos em que a
   nitidez muda de um quadro para o outro, no começo e no fim da transição.

   Aqui o vídeo A continua visível por baixo o tempo todo e o canvas só ganha
   os blocos de B. No fim ele é uma cópia integral de B, e aí sim o <video> B
   assume — a troca acontece entre duas imagens idênticas. O canvas é escalado
   por devicePixelRatio justamente para que essa última troca seja invisível.

   E ISSO TAMBÉM É O QUE TORNA O EFEITO BARATO: como nada é redesenhado, o
   trabalho total da transição é UM quadro cheio, repartido em ~820ms. Cada
   requestAnimationFrame só pinta os blocos que viraram desde o anterior.

   A ORDEM DOS BLOCOS não é sorteio puro: sorteio puro lê como chuvisco. A
   chave de ordenação é `posição diagonal + ruído`, o que dá um varrido com
   textura — a cena entra de um lado, mas com a borda desmanchada em pixels.
   ========================================================================== */
(function(){
  'use strict';

  var sec = document.getElementById('assinaturas');
  if (!sec) return;

  var palco   = sec.querySelector('.asn__palco');
  var canvas  = sec.querySelector('.asn__canvas');
  var videos  = [].slice.call(sec.querySelectorAll('.asn__v'));
  var textos  = [].slice.call(sec.querySelectorAll('.asn__texto'));
  var passos  = [].slice.call(sec.querySelectorAll('.asn__passo'));
  var botao   = sec.querySelector('.asn__prox');
  if (!palco || !canvas || videos.length < 2) return;

  var N = videos.length;
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');

  var atual = 0, trocando = false, visivel = false;
  /* ALVO PENDENTE. `vaiPara` recusa pedidos enquanto uma troca corre — o
     que é certo para clique e errado para rolagem. Com o pin de pé
     (js/secao-passos.js) o pedido chega a cada quadro; se o dedo passar
     por cima de uma cena durante os 820ms da anterior, o pedido é
     descartado, a rolagem para, e ninguém chama de novo — a seção fica
     uma cena atrás para sempre. Guardando o último pedido, a troca que
     termina puxa o que ficou. */
  var desejado = 0;

  /* ---------------------------------------------------------------------
     CARGA — mesma política das outras cenas: o caminho fica em data-src e só
     vira src quando a seção se aproxima. São 3,7 MB somados; declarados de
     saída, competiriam com o vídeo do hero na primeira tela.
     O vizinho seguinte é carregado assim que o atual começa, para o clique
     não esperar download.
     --------------------------------------------------------------------- */
  function carrega(i){
    var v = videos[i];
    if (!v || v.getAttribute('src')) return;
    var s = v.getAttribute('data-src');
    if (s){ v.setAttribute('src', s); v.load(); }
  }

  /* ---------------------------------------------------------------------
     TRAVA NO ÚLTIMO QUADRO — por requestVideoFrameCallback, não por
     timeupdate + seek. O porquê está em js/cena-video.js, no comentário de
     vigiaFim: timeupdate é grosso demais (~250ms) para decidir "falta um
     quadro", e o seek de correção é o que faz piscar.
     --------------------------------------------------------------------- */
  var TEM_RVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  function vigiaFim(v){
    if (!TEM_RVFC) return;
    var fps = parseFloat(v.getAttribute('data-fps')) || 24;
    function passo(agora, meta){
      if (v.paused) return;
      var d = v.duration;
      if (d && isFinite(d) && meta.mediaTime >= d - 1.5 / fps){ v.pause(); return; }
      v.requestVideoFrameCallback(passo);
    }
    v.requestVideoFrameCallback(passo);
  }

  function toca(i){
    var v = videos[i];
    carrega(i);
    function vai(){
      try { v.currentTime = 0; } catch(e){}
      var p = v.play();
      if (p && p.catch) p.catch(function(){});
      vigiaFim(v);
    }
    if (v.readyState >= 2) vai();
    else v.addEventListener('loadeddata', vai, { once:true });
  }

  /* ---------------------------------------------------------------------
     GEOMETRIA — o mesmo object-fit:cover que o CSS aplica aos <video>,
     refeito à mão porque o canvas precisa desenhar o vídeo exatamente onde o
     elemento o mostraria. Errar isto faz a cena "pular" no instante da troca.
     --------------------------------------------------------------------- */
  function cobre(v, W, H){
    var vw = v.videoWidth || 16, vh = v.videoHeight || 9;
    var e = Math.max(W/vw, H/vh);
    return { dx:(W - vw*e)/2, dy:(H - vh*e)/2, dw:vw*e, dh:vh*e };
  }

  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function dimensiona(){
    var r = palco.getBoundingClientRect();
    canvas.width  = Math.max(1, Math.round(r.width  * DPR));
    canvas.height = Math.max(1, Math.round(r.height * DPR));
  }

  /* ---------------------------------------------------------------------
     A TROCA
     --------------------------------------------------------------------- */
  var DURACAO = 820;      /* ms */
  var LADO_ALVO = 46;     /* blocos na horizontal; o vertical sai da proporção */

  function vaiPara(i, semEfeito){
    i = ((i % N) + N) % N;
    desejado = i;
    if (trocando || i === atual) return;

    var vSai  = videos[atual];
    var vEnt  = videos[i];
    carrega(i);

    function comeca(){
      marcaTexto(i);
      if (REDUZ || semEfeito || !visivel){
        aplica(i);
        return;
      }
      trocando = true;
      sec.setAttribute('data-trocando', '');
      dimensiona();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      var W = canvas.width, H = canvas.height;
      var lado = Math.max(8, Math.round(W / LADO_ALVO));
      var cols = Math.ceil(W / lado), lins = Math.ceil(H / lado);
      var g = cobre(vEnt, W, H);

      /* ordem: diagonal + ruído. Sorteio puro vira chuvisco; diagonal pura
         vira uma persiana. A mistura é o que lê como "pixel". */
      var celulas = [];
      for (var y = 0; y < lins; y++)
        for (var x = 0; x < cols; x++)
          celulas.push({ x:x, y:y, k:(x/cols)*0.62 + (y/lins)*0.18 + Math.random()*0.55 });
      celulas.sort(function(a,b){ return a.k - b.k; });

      var t0 = null, pintadas = 0, total = celulas.length;

      function quadro(t){
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / DURACAO);
        /* easeInOutQuad: o meio da transição é onde os blocos mais aparecem;
           acelerar e desacelerar nas pontas evita o começo "pipocando" */
        var e = p < .5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2)/2;
        var alvo = Math.round(e * total);

        for (; pintadas < alvo; pintadas++){
          var c = celulas[pintadas];
          var dx = c.x * lado, dy = c.y * lado;
          /* recorte no espaço do VÍDEO, para o bloco mostrar exatamente o
             pedaço que estaria ali se o vídeo estivesse visível */
          var sx = (dx - g.dx) / g.dw * (vEnt.videoWidth  || 1);
          var sy = (dy - g.dy) / g.dh * (vEnt.videoHeight || 1);
          var sw = lado / g.dw * (vEnt.videoWidth  || 1);
          var sh = lado / g.dh * (vEnt.videoHeight || 1);
          try { ctx.drawImage(vEnt, sx, sy, sw, sh, dx, dy, lado, lado); } catch(err){}
        }

        if (p < 1){ requestAnimationFrame(quadro); return; }
        aplica(i);
        sec.removeAttribute('data-trocando');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        trocando = false;
        if (desejado !== atual) vaiPara(desejado);
      }
      requestAnimationFrame(quadro);
    }

    /* o vídeo que entra precisa de UM quadro decodificado antes de virar
       fonte de drawImage — sem isso os primeiros blocos saem pretos */
    if (vEnt.readyState >= 2){
      try { vEnt.currentTime = 0; } catch(e){}
      comeca();
    } else {
      vEnt.addEventListener('loadeddata', function(){
        try { vEnt.currentTime = 0; } catch(e){}
        comeca();
      }, { once:true });
    }

    try { vSai.pause(); } catch(e){}
  }

  function aplica(i){
    atual = i;
    videos.forEach(function(v, k){
      if (k === i) v.setAttribute('data-ativo',''); else v.removeAttribute('data-ativo');
    });
    passos.forEach(function(b, k){
      if (k === i) b.setAttribute('data-ativo',''); else b.removeAttribute('data-ativo');
      b.setAttribute('aria-current', k === i ? 'true' : 'false');
    });
    sec.style.setProperty('--asn-i', i);
    rotulaBotao();
    /* O VIZINHO SÓ DEPOIS DO ATUAL, e a ordem importa. Na primeira versão o
       `carrega(i+1)` ficava solto aqui, e como `aplica(0)` roda na montagem
       — quando a seção ainda está longe e `visivel` é falso —, o resultado
       media do avesso: o vídeo do Burle Marx baixava na carga da página e o
       do Rivaben, que é o que aparece primeiro, só ia buscar o arquivo
       quando a seção chegasse. */
    if (visivel){ toca(i); carrega((i + 1) % N); }
  }

  function marcaTexto(i){
    textos.forEach(function(t, k){
      if (k === i) t.setAttribute('data-ativo',''); else t.removeAttribute('data-ativo');
    });
  }

  /* o rótulo diz PARA ONDE VAI. Num deck apresentado ao vivo, quem clica
     precisa saber o que vai aparecer antes de aparecer. */
  function rotulaBotao(){
    if (!botao) return;
    var prox = (atual + 1) % N;
    var t = textos[prox];
    var nome = t ? t.getAttribute('data-rotulo') : '';
    var alvo = botao.querySelector('.asn__prox-txt');
    if (alvo && nome) alvo.textContent = nome;
  }

  /* ---------------------------------------------------------------------
     Gatilhos
     --------------------------------------------------------------------- */
  if (botao) botao.addEventListener('click', function(e){
    e.stopPropagation();
    vaiPara(atual + 1);
  });
  passos.forEach(function(b, k){
    b.addEventListener('click', function(e){ e.stopPropagation(); vaiPara(k); });
  });
  /* o palco inteiro avança — menos onde há texto e controles, para não
     roubar o clique de quem quer selecionar uma frase */
  sec.addEventListener('click', function(e){
    if (e.target.closest('.wrap')) return;
    vaiPara(atual + 1);
  });

  /* ---------------------------------------------------------------------
     Entrada e saída de cena: mesma política das outras cenas em vídeo — o
     vídeo toca quando a seção passa a ser a da vez, e pausa quando sai.
     --------------------------------------------------------------------- */
  if ('IntersectionObserver' in window){
    /* O ALVO É O PIN, NÃO A SEÇÃO, e a diferença passou a ser tudo.
       Com o curso de rolagem a seção mede 100svh + 2 × 56svh = 212svh: 55%
       dela nunca cabe na tela, então este observador diria "fora de cena"
       para sempre e o vídeo nunca tocaria. O pin continua sendo uma tela —
       ele é a pergunta certa. (Fica `sec` de reserva para o caso de a
       marcação mudar; abaixo de 1025px não há pin, mas também não há curso,
       e aí os dois medem a mesma coisa.) */
    var alvoEmCena = sec.querySelector('.asn-pin') || sec;
    new IntersectionObserver(function(es){
      es.forEach(function(e){
        visivel = e.isIntersecting;
        /* o VIZINHO junto com o atual: `aplica()` só pede o vizinho quando já
           está visível, e na montagem ele não está — sem esta linha o primeiro
           avanço da seção é o único que espera download. */
        if (visivel){ carrega(atual); toca(atual); carrega((atual + 1) % N); }
        else videos.forEach(function(v){ try { v.pause(); } catch(err){} });
      });
    }, { threshold: 0.55 }).observe(alvoEmCena);

    new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) carrega(atual); });
    }, { rootMargin: '150% 0px' }).observe(sec);
  } else {
    visivel = true; carrega(0); toca(0);
  }

  window.addEventListener('resize', function(){ if (trocando) dimensiona(); }, { passive:true });

  /* estado inicial, sem efeito */
  marcaTexto(0);
  aplica(0);

  /* handle de depuração, no mesmo espírito de window.__cenas e __pmode */
  /* A PORTA DO COMPONENTE — a mesma forma de __villaGavea / __hubWtc /
     __epicentro, para js/secao-passos.js e js/presentation-mode.js falarem com
     ele sem saber nada daqui.

     `total` é N-1 e não N: lá o passo vai de 0 a `total` inclusive, ou seja
     `total+1` estados. Aqui cada estado é uma cena, e são três — logo 2. */
  window.__assinaturas = {
    vaiPara: vaiPara,
    escreve: function(k){ vaiPara(Math.max(0, Math.min(N - 1, k | 0))); },
    passo:   function(){ return desejado; },
    total:   N - 1,
    estado: function(){
      return { atual: atual, trocando: trocando, visivel: visivel,
               videos: videos.map(function(v){
                 return { src: (v.getAttribute('src')||'').split('/').pop() || null,
                          readyState: v.readyState, t: +(v.currentTime||0).toFixed(2),
                          pausado: v.paused, ativo: v.hasAttribute('data-ativo') };
               }) };
    }
  };
})();
