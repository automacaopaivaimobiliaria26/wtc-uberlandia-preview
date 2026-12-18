/* ==========================================================================
   Encerramento (#obrigada) — a cortina sai de cena quando a marca entra.

   QUEM TOCA O VÍDEO NÃO É ESTE ARQUIVO. O `data-cena` da seção é atendido
   pelo js/cena-video.js, que toca uma vez ao entrar em foco e trava no último
   quadro. Aqui só se observa o relógio dele.

   POR QUE ISSO EXISTE. O filme termina no logotipo do World Trade Center —
   branco sobre preto. A cortina que protege o texto durante os 29 segundos de
   filme claro derrubaria justamente esse branco: qualquer véu uniforme mexe
   no claro e não mexe no escuro. Medido quadro a quadro, a média do quadro
   cai para ~0,02 a partir de 29,5s e não sobe mais — dali em diante não há
   nada claro atrás do texto, e a cortina perdeu a função. Então ela sai.

   O ponto vem do HTML (`data-assina`, em segundos) e não daqui: ele é uma
   propriedade DAQUELE arquivo de vídeo, e quem trocar o arquivo tem de ver o
   número ao lado dele. Sem o atributo, o padrão é o fim do vídeo, que é o
   comportamento seguro — nunca cedo demais.

   `timeupdate` basta: ele dispara a cada ~250ms e a transição do CSS dura 1s,
   então o erro de fase é invisível. `requestVideoFrameCallback` seria
   precisão sem uso, e custaria um callback por quadro durante 33 segundos.
   ========================================================================== */
(function(){
  'use strict';

  var sec = document.getElementById('obrigada');
  if (!sec) return;
  var v = sec.querySelector('.enc__midia video');
  if (!v) return;

  function limiar(){
    var d = parseFloat(sec.getAttribute('data-assina'));
    if (isFinite(d) && d > 0) return d;
    /* sem atributo: só no fim. `duration` pode ser NaN antes dos metadados —
       aí Infinity mantém a cortina, que é o lado certo de errar. */
    return isFinite(v.duration) ? v.duration : Infinity;
  }

  function ve(){
    sec.classList.toggle('enc--assina', (v.currentTime || 0) >= limiar());
  }

  v.addEventListener('timeupdate', ve);
  v.addEventListener('seeked', ve);
  /* rede de segurança: se o vídeo terminar sem um `timeupdate` depois do
     limiar (aba em segundo plano, por exemplo), a marca já está na tela */
  v.addEventListener('ended', function(){ sec.classList.add('enc--assina'); });
  /* e o js/cena-video.js volta o tempo a 0 quando a seção reentra em foco */
  v.addEventListener('play', ve);
})();
