/* ==========================================================================
   Pin do mapa (#presenca-global) — camada de INTEGRAÇÃO, não do componente.

   O PROMPT-MAPA (seção 6b) avisa: ancestral com `transform` quebra
   `position:sticky`. Este site tem três, e cada um sozinho já basta:

     #smooth-content   transform do ScrollSmoother
     #smooth-wrapper   position:fixed + overflow:hidden
     .section          overflow:hidden  (este eu troquei por `clip` — era o
                       único dos três que era escolha do site e não da
                       arquitetura de rolagem)

   Os dois primeiros não são negociáveis: são como o ScrollSmoother funciona.
   Com ele, a página não rola — o conteúdo é transladado. O "scrollport" do
   sticky é o #smooth-wrapper, cujo scrollTop fica em 0 para sempre, então o
   deslocamento nunca engata e o miolo passa reto junto com o resto.

   A troca é o pin do ScrollTrigger, que é a solução que o próprio GSAP indica
   para este caso e que o site já carrega — nenhuma biblioteca nova.

   O que NÃO mudou: o `progresso()` do componente lê
   `sec.getBoundingClientRect()` contra `innerHeight`, e com o smoother esse
   retângulo já reflete a posição VISUAL. A conta da etapa sobrevive inteira —
   só o grude precisava de outro mecanismo. É por isso que o JS do componente
   não foi tocado.

   No mobile (≤1024px) o smoother não inicializa, o #smooth-content não recebe
   transform, e o `position:sticky` original funciona sozinho. Aqui não fazemos
   nada — daí o gate por `window.__smoother`.
   ========================================================================== */
(function(){
  'use strict';

  var sec = document.getElementById('wtc');
  if (!sec) return;
  var pin = sec.querySelector('.wtc__pin');
  if (!pin) return;

  /* sem smoother não há transform no caminho: o sticky nativo dá conta */
  if (!window.__smoother || !window.ScrollTrigger) return;

  /* o sticky sai do caminho para não disputar com o transform do pin */
  pin.style.position = 'relative';
  pin.style.top = 'auto';

  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: 'bottom bottom',
    pin: pin,
    /* pinSpacing:false porque a altura extra do curso JÁ é o
       `min-height:calc((n+1) * 74svh)` da própria seção. Deixar o
       ScrollTrigger inserir o espaçador dele somaria uma segunda altura e o
       curso dobraria. */
    pinSpacing: false,
    anticipatePin: 1
  });
})();
