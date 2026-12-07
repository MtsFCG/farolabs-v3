(function () {
  'use strict';

  /* ======================
     Mobile Menu
     ====================== */
  const menuBtn = document.querySelector('[data-menu-btn]');
  const menu = document.querySelector('[data-menu]');

  if (menuBtn && menu) {
    function toggleMenu(force) {
      const isOpen = force !== undefined ? force : menuBtn.getAttribute('aria-expanded') === 'false';
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menu.classList.toggle('open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }
    menuBtn.addEventListener('click', function () { toggleMenu(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        toggleMenu(false);
        menuBtn.focus();
      }
    });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { toggleMenu(false); });
    });
  }

  /* ======================
     Hero reveal (panel de contacto)
     ====================== */
  const hero = document.querySelector('.hero');
  const helpToggle = document.querySelector('[data-help-toggle]');
  const helpPanel = document.querySelector('[data-help-panel]');
  const helpForm = document.querySelector('[data-help-form]');

  if (hero && helpToggle && helpPanel && helpForm) {
    let firstField = helpForm.querySelector('input, select, textarea');

    // Duración de la apertura en CSS (--hero-dur); se usa para el foco y
    // para quitar el overflow:hidden del form una vez desplegado.
    var OPEN_MS = 500;
    var settleTimer = null;

    // La visibilidad del form y del faro la maneja el CSS con
    // opacity + visibility (no `hidden`), para que puedan animarse.
    function setOpen(open) {
      if (open === hero.classList.contains('is-open')) return;
      clearTimeout(settleTimer);
      hero.classList.add('has-toggled');
      hero.classList.remove('is-settled');
      hero.classList.toggle('is-open', open);
      helpToggle.setAttribute('aria-expanded', String(open));
      helpToggle.textContent = open ? 'Cerrar ×' : 'Necesito ayuda';
      if (open) {
        settleTimer = setTimeout(function () {
          hero.classList.add('is-settled');
          // Foco al terminar el despliegue: evita que el navegador haga
          // scroll a un campo que todavía se está moviendo.
          if (firstField) firstField.focus({ preventScroll: true });
        }, OPEN_MS);
      } else {
        helpToggle.focus();
        // Aviso para el bloque del formulario (limpia advertencias al cerrar).
        hero.dispatchEvent(new CustomEvent('help:close'));
      }
    }

    helpToggle.addEventListener('click', function () {
      setOpen(!hero.classList.contains('is-open'));
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hero.classList.contains('is-open')) {
        setOpen(false);
      }
    });

    // Link "Contacto" del menú superior abre el mismo formulario.
    var contactLink = document.querySelector('[data-help-open]');
    if (contactLink) {
      contactLink.addEventListener('click', function (e) {
        e.preventDefault();
        setOpen(true);
        if (window.matchMedia('(max-width: 767px)').matches && menuBtn) {
          // Cierra el menú móvil si está abierto para ver el formulario.
          toggleMenu(false);
        }
      });
    }
  }

  /* ======================
     Año en footer
     ====================== */
  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ======================
     Formulario (validación + envío a Google Sheets)
     ====================== */
  var form = document.querySelector('#form-hero');
  if (form) {
    var submitBtn = form.querySelector('[data-form-submit]');
    var statusEl = form.querySelector('[data-form-status]');
    var ENDPOINT = window.FAROLABS_FORM_ENDPOINT || '/api/leads';

    var consentimiento = form.querySelector('[name="consentimiento"]');
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Reglas por campo: devuelven el mensaje de error, o '' si está bien.
    var reglas = {
      // RN-01: Nombre obligatorio
      nombre: function (v) { return v ? '' : 'Ingresa tu nombre.'; },
      // RN-02 (simplificado): Contacto siempre email
      valor_contacto: function (v) {
        if (!v) return 'Ingresa tu correo.';
        return emailRe.test(v) ? '' : 'Correo no válido.';
      },
      // RN-03: Descripción mínimo 10 caracteres
      descripcion: function (v) { return v.length >= 10 ? '' : 'Mínimo 10 caracteres.'; }
      // RN-04: Urgencia tiene default, no se valida
    };

    function errorEl(input) {
      var group = input.closest('.form__group');
      return group ? group.querySelector('.form__error') : null;
    }

    // estado: 'error' | 'valid' | 'none' (sin marcar)
    function marcar(input, estado, msg) {
      var errEl = errorEl(input);
      if (errEl) errEl.textContent = estado === 'error' ? msg : '';
      input.classList.toggle('error', estado === 'error');
      input.classList.toggle('valid', estado === 'valid');
    }

    function vacio(input) { return !input.value.trim(); }

    // Revisa un campo. Con `estricto` (al enviar) los vacíos también son
    // error; sin él (al salir del campo o al escribir), un campo vacío no
    // se marca: no se le reclama a nadie lo que aún no escribió. Si ya
    // tenía error (de un intento de envío), lo conserva hasta corregirlo.
    function revisar(input, estricto) {
      var regla = reglas[input.name];
      if (!regla) return true;
      if (!estricto && vacio(input)) {
        if (!input.classList.contains('error')) marcar(input, 'none');
        return true;
      }
      var msg = regla(input.value.trim());
      marcar(input, msg ? 'error' : 'valid', msg);
      return !msg;
    }

    // RN-06: Consentimiento de política de privacidad obligatorio
    function revisarConsentimiento(estricto) {
      if (!consentimiento) return true;
      var errEl = errorEl(consentimiento);
      var ok = consentimiento.checked;
      if (errEl) errEl.textContent = (!ok && estricto) ? 'Debes aceptar la política de privacidad.' : '';
      return ok;
    }

    function campos() { return form.querySelectorAll('.form__input'); }

    function limpiarEstado() {
      if (statusEl && !(submitBtn && submitBtn.disabled)) {
        statusEl.textContent = '';
        statusEl.className = 'form__status';
      }
    }

    // Validación en vivo: al salir del campo, y mientras escribe si ya
    // tenía error (para que el rojo desaparezca apenas se corrige).
    campos().forEach(function (inp) {
      inp.addEventListener('blur', function () { revisar(inp, false); });
      inp.addEventListener('input', function () {
        if (inp.classList.contains('error')) revisar(inp, false);
      });
    });
    if (consentimiento) {
      consentimiento.addEventListener('change', function () { revisarConsentimiento(false); });
    }

    // Al cerrar el panel: se conserva lo escrito, pero se quitan las
    // advertencias de campos vacíos (p. ej. las de un intento de envío) y
    // el aviso general. Un campo con texto mal escrito sigue advertido.
    if (hero) {
      hero.addEventListener('help:close', function () {
        campos().forEach(function (inp) { if (vacio(inp)) marcar(inp, 'none'); });
        revisarConsentimiento(false);
        limpiarEstado();
      });
    }

    // Al recargar la página el formulario debe quedar vacío (Firefox y la
    // caché de "atrás" restauran lo escrito). Solo si el panel está cerrado,
    // para no borrar a quien alcanzó a escribir antes del evento.
    function vaciarFormulario() {
      form.reset();
      campos().forEach(function (inp) { marcar(inp, 'none'); });
      revisarConsentimiento(false);
      limpiarEstado();
    }
    window.addEventListener('pageshow', function () {
      if (!hero || !hero.classList.contains('is-open')) vaciarFormulario();
    });

    function validar() {
      var ok = true;
      campos().forEach(function (inp) { if (!revisar(inp, true)) ok = false; });
      if (!revisarConsentimiento(true)) ok = false;
      var urgencia = form.querySelector('[name="urgencia"]');
      return { ok: ok, data: {
        nombre: form.querySelector('[name="nombre"]').value.trim(),
        contacto: form.querySelector('[name="valor_contacto"]').value.trim(),
        descripcion: form.querySelector('[name="descripcion"]').value.trim(),
        urgencia: urgencia ? urgencia.value : 'media',
        consentimiento: consentimiento ? consentimiento.checked : false
      } };
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var res = validar();
      if (!res.ok) {
        if (statusEl) { statusEl.textContent = 'Revisa los campos marcados.'; statusEl.className = 'form__status error'; }
        // Lleva el cursor al primer campo con problema
        var primero = form.querySelector('.form__input.error') || (consentimiento && !consentimiento.checked ? consentimiento : null);
        if (primero) primero.focus();
        return;
      }
      // RN-05: deshabilitar botón durante el envío
      if (submitBtn) { submitBtn.disabled = true; submitBtn.classList.add('loading'); }
      if (statusEl) { statusEl.textContent = 'Enviando…'; statusEl.className = 'form__status'; }

      // La fecha y hora las pone el servidor (Apps Script), en hora de Chile.
      var payload = res.data;

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      })
        .then(function () { return { ok: true }; })
        .catch(function () { return { ok: false }; })
        .then(function (r) {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.classList.remove('loading'); }
          if (r.ok) {
            if (statusEl) { statusEl.textContent = '¡Gracias! Te contactaremos pronto.'; statusEl.className = 'form__status success'; }
            form.reset();
            form.querySelectorAll('.form__input').forEach(function (i) { i.classList.remove('valid', 'error'); });
          } else {
            if (statusEl) { statusEl.textContent = 'Ocurrió un error. Inténtalo de nuevo.'; statusEl.className = 'form__status error'; }
          }
        });
    });
  }

  /* ======================
     Carrusel «¿Te suena alguna de estas?» (bajo el faro, panel abierto)
     Ejemplos ilustrativos en js/ejemplos.js, en orden aleatorio en cada
     visita. Avanza solo mientras el panel está abierto; se pausa con el
     mouse encima o con foco; sin avance automático con reduced-motion.
     ====================== */
  var ejemplosEl = document.querySelector('[data-ejemplos]');
  var listaEjemplos = window.FAROLABS_EJEMPLOS;
  if (ejemplosEl && listaEjemplos && listaEjemplos.length) {
    var heroCar = document.querySelector('.hero');
    var itemEl = ejemplosEl.querySelector('[data-ejemplos-item]');
    var textoEl = ejemplosEl.querySelector('[data-ejemplos-texto]');
    var rubroEl = ejemplosEl.querySelector('[data-ejemplos-rubro]');
    var sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var INTERVALO_MS = 7000;

    // Mezcla aleatoria (Fisher-Yates) de una copia de la lista.
    var orden = listaEjemplos.slice();
    for (var m = orden.length - 1; m > 0; m--) {
      var n = Math.floor(Math.random() * (m + 1));
      var tmp = orden[m]; orden[m] = orden[n]; orden[n] = tmp;
    }
    var actualEj = 0, pausado = false, cambioTimer = null;

    function pintar(i) {
      textoEl.textContent = orden[i].texto;
      rubroEl.textContent = 'Situación típica · ' + orden[i].rubro;
    }
    function mostrar(i) {
      actualEj = (i + orden.length) % orden.length;
      if (sinMovimiento) { pintar(actualEj); return; }
      clearTimeout(cambioTimer);
      itemEl.classList.add('is-cambiando');
      cambioTimer = setTimeout(function () {
        pintar(actualEj);
        itemEl.classList.remove('is-cambiando');
      }, 300);
    }

    pintar(0);
    ejemplosEl.hidden = false;

    var reloj = null;
    function reiniciarReloj() {
      clearInterval(reloj);
      if (sinMovimiento) return;
      reloj = setInterval(function () {
        if (!pausado && heroCar && heroCar.classList.contains('is-open') && !document.hidden) {
          mostrar(actualEj + 1);
        }
      }, INTERVALO_MS);
    }
    reiniciarReloj();

    ejemplosEl.querySelector('[data-ejemplos-prev]').addEventListener('click', function () {
      mostrar(actualEj - 1); reiniciarReloj();
    });
    ejemplosEl.querySelector('[data-ejemplos-next]').addEventListener('click', function () {
      mostrar(actualEj + 1); reiniciarReloj();
    });
    ejemplosEl.addEventListener('mouseenter', function () { pausado = true; });
    ejemplosEl.addEventListener('mouseleave', function () { pausado = false; });
    ejemplosEl.addEventListener('focusin', function () { pausado = true; });
    ejemplosEl.addEventListener('focusout', function () { pausado = false; });
  }

  /* ======================
     Hero: fondo animado «Constelación al orden»
     Puntos libres unidos como constelación que, de izquierda a derecha, se
     acomodan en una red de flujos (el proceso ordenado); pulsos de luz
     recorren las filas completas transmitiendo «FAROLABS» en morse (la
     automatización). Luego se dispersa y el ciclo se repite.
     Para no competir con el texto, la red ordenada va en baja intensidad y
     el efecto se desvanece en un óvalo detrás del título y el subtítulo.
     Los prototipos que se compararon están en el tag de git
     `prototipo-efectos-hero` (ver SPEC.md).
     ====================== */
  var canvas = document.querySelector('[data-hero-canvas]');
  if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var ctx = canvas.getContext('2d');
    var heroEl = document.querySelector('.hero');
    var introEl = document.querySelector('.hero__intro-text');
    var W = 0, H = 0, rafId = null, running = true, t0 = 0;
    var BLANCO = '#FFFFFF', AZUL_LINEA = '#9DB2F2';
    var nodos = [], cols = 0, rows = 0, dmax = 0, zonaTexto = null;

    var isMobile = function () { return window.matchMedia('(max-width: 767px)').matches; };
    var rand = function (a, b) { return a + Math.random() * (b - a); };
    var smooth = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

    var ALFA_LINEA = 0.2;     // opacidad de la red ordenada (baja: no compite con el texto)
    var ESCALA_PULSO = 0.65;  // tamaño/brillo de los pulsos

    /* ---- Morse de «FAROLABS» (tiempos estándar: punto 1, raya 3,
       separación interna 1, entre letras 3, fin de palabra 7) ---- */
    var MORSE_UNIDAD = 110;                                  // ms por unidad
    var MORSE = (function () {
      var letras = ['..-.', '.-', '.-.', '---', '.-..', '.-', '-...', '...'];
      var tramos = [];                                        // [encendido?, unidades]
      letras.forEach(function (l, i) {
        l.split('').forEach(function (s, j) {
          tramos.push([true, s === '.' ? 1 : 3]);
          if (j < l.length - 1) tramos.push([false, 1]);
        });
        tramos.push([false, i < letras.length - 1 ? 3 : 7]);
      });
      return tramos;
    })();
    var MORSE_TOTAL = MORSE.reduce(function (s, tr) { return s + tr[1]; }, 0);   // 88 unidades
    function morseEncendido(ms) {
      var u = (ms / MORSE_UNIDAD) % MORSE_TOTAL;
      for (var i = 0; i < MORSE.length; i++) {
        if (u < MORSE[i][1]) return MORSE[i][0];
        u -= MORSE[i][1];
      }
      return false;
    }

    function size() {
      if (!heroEl) return;
      W = heroEl.clientWidth;
      H = heroEl.clientHeight;
      var dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (introEl) {
        var h = heroEl.getBoundingClientRect(), r = introEl.getBoundingClientRect();
        zonaTexto = { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height };
      }
    }

    function init() {
      var movil = isMobile();
      var x0 = W * 0.06, x1 = W * 0.94, y0 = H * 0.18, y1 = H * 0.9;
      cols = movil ? 4 : 8;
      rows = movil ? 6 : 5;
      dmax = movil ? 110 : 150;
      nodos = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          nodos.push({
            x: Math.random() * W, y: Math.random() * H,          // posición libre (deriva)
            vx: rand(-0.35, 0.35), vy: rand(-0.35, 0.35),
            tx: x0 + (x1 - x0) * c / (cols - 1),                  // posición en la red
            ty: y0 + (y1 - y0) * r / (rows - 1),
            r: rand(1.2, 2.2), row: r, col: c, f: rand(0, 6),
            d: (c / (cols - 1)) * 0.7 + rand(0, 0.08)             // retardo: el orden avanza como ola
          });
        }
      }
    }

    function dibujar(t) {
      // Ciclo de 30 s: constelación (0-4) → ordenándose (4-13) → orden (13-24) → dispersión (24-30).
      // El orden dura 11 s para que alcance a transmitirse «FAROLABS» completo (9,7 s).
      var c = (t / 1000) % 30, i, j, a, b, p, k;
      var K = [], P = [];
      for (i = 0; i < nodos.length; i++) {
        p = nodos[i];
        if (c < 4) k = 0;
        else if (c < 13) k = smooth(((c - 4) / 9 - p.d) / 0.22);
        else if (c < 24) k = 1;
        else k = 1 - smooth(((c - 24) / 6 - (0.78 - p.d)) / 0.22);   // el último en llegar sale primero
        p.x += p.vx * (1 - k); p.y += p.vy * (1 - k);
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        K.push(k);
        P.push({ x: p.x + (p.tx - p.x) * k, y: p.y + (p.ty - p.y) * k });
      }

      ctx.lineWidth = 1;
      // Constelación: solo entre puntos aún libres y cercanos (sin líneas largas).
      ctx.strokeStyle = BLANCO;
      for (i = 0; i < P.length; i++) {
        if (K[i] > 0.6) continue;
        for (j = i + 1; j < P.length; j++) {
          if (K[j] > 0.6) continue;
          var dist = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y);
          if (dist < dmax) {
            ctx.globalAlpha = (1 - dist / dmax) * 0.35 * (1 - Math.max(K[i], K[j]) / 0.6);
            ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
          }
        }
      }

      // Enlaces de la red: crecen de un punto al otro cuando ambos llegaron.
      ctx.strokeStyle = AZUL_LINEA;
      function enlace(ia, ib) {
        var g = smooth((Math.min(K[ia], K[ib]) - 0.8) / 0.2);
        if (g <= 0) return;
        ctx.globalAlpha = ALFA_LINEA * g;
        ctx.beginPath();
        ctx.moveTo(P[ia].x, P[ia].y);
        ctx.lineTo(P[ia].x + (P[ib].x - P[ia].x) * g, P[ia].y + (P[ib].y - P[ia].y) * g);
        ctx.stroke();
      }
      for (i = 0; i < nodos.length; i++) {
        a = nodos[i];
        if (a.col < cols - 1) enlace(i, i + 1);
        if (a.row < rows - 1 && (a.col + a.row) % 3 === 1) enlace(i, i + cols);
      }

      // Pulsos: recorren las filas completas y transmiten «FAROLABS» en morse,
      // todos al unísono, desde que la red queda completa (13,3 s del ciclo).
      var encendido = c >= 13.3 && morseEncendido((c - 13.3) * 1000);
      for (var r = 0; r < rows; r++) {
        var filaK = 1;
        for (j = 0; j < cols; j++) filaK = Math.min(filaK, K[r * cols + j]);
        if (filaK < 0.99) continue;
        var prog = ((t / 1000) * 0.12 + r * 0.37) % 1;
        var seg = prog * (cols - 1), s0 = Math.floor(seg), fr = seg - s0;
        a = P[r * cols + s0]; b = P[r * cols + Math.min(s0 + 1, cols - 1)];
        var px = a.x + (b.x - a.x) * fr, py = a.y + (b.y - a.y) * fr;
        var radio = (encendido ? 11 : 5) * ESCALA_PULSO;
        var gr = ctx.createRadialGradient(px, py, 0, px, py, radio);
        gr.addColorStop(0, 'rgba(255,255,255,' + (encendido ? 0.95 : 0.25) * ESCALA_PULSO + ')');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(px, py, radio, 0, Math.PI * 2); ctx.fill();
      }

      // Puntos.
      ctx.fillStyle = BLANCO;
      for (i = 0; i < P.length; i++) {
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 0.002 + nodos[i].f) * (1 - K[i]) + 0.3 * K[i];
        ctx.beginPath(); ctx.arc(P[i].x, P[i].y, nodos[i].r + K[i] * 0.6, 0, Math.PI * 2); ctx.fill();
      }

      // Zona despejada: borra suavemente el efecto detrás del texto.
      if (zonaTexto) {
        var cx = zonaTexto.x + zonaTexto.w / 2, cy = zonaTexto.y + zonaTexto.h / 2;
        var rx = zonaTexto.w * 0.75, ry = zonaTexto.h * 0.85;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.translate(cx, cy);
        ctx.scale(rx, ry);
        var m = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        m.addColorStop(0, 'rgba(0,0,0,1)');
        m.addColorStop(0.6, 'rgba(0,0,0,0.9)');
        m.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = m;
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    function draw(now) {
      if (!t0) t0 = now;
      ctx.clearRect(0, 0, W, H);
      dibujar(now - t0);
      ctx.globalAlpha = 1;
      if (running) rafId = requestAnimationFrame(draw);
    }

    function start() { if (!rafId) { running = true; rafId = requestAnimationFrame(draw); } }
    function stop() { running = false; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

    size();
    init();
    start();

    // En móvil, ocultar la barra de direcciones dispara 'resize' al hacer scroll:
    // solo se reinicia si cambia el ancho.
    window.addEventListener('resize', function () {
      var anchoPrevio = W;
      size();
      if (W !== anchoPrevio) init();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
  }
})();
