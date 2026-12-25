(function () {
  'use strict';

  /* Guía de certificación: al llegar a un paso por enlace (#paso-1-5), lo abre.
     Sin JS, cada paso se abre igual con un clic (son <details>). */
  function abrirPaso() {
    var id = location.hash.slice(1);
    var paso = id && document.getElementById(id);
    if (paso && paso.tagName === 'DETAILS') {
      paso.open = true;
      paso.scrollIntoView();
      paso.querySelector('summary').focus({ preventScroll: true });
    }
  }
  window.addEventListener('hashchange', abrirPaso);
  // Volver a apretar el mismo enlace no dispara hashchange.
  document.querySelectorAll('a[href^="#paso-"]').forEach(function (a) {
    a.addEventListener('click', function () { setTimeout(abrirPaso, 0); });
  });
  abrirPaso();
})();
