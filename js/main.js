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
      helpToggle.textContent = open ? 'Cerrar ✕' : 'Necesito ayuda';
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

      var payload = Object.assign({ fecha: new Date().toISOString() }, res.data);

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
     Hero: fondo animado (luciérnagas blanco/azul)
     ====================== */
  var canvas = document.querySelector('[data-hero-canvas]');
  if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var ctx = canvas.getContext('2d');
    var heroEl = document.querySelector('.hero');
    var particles = [];
    var W = 0, H = 0, rafId = null, running = true;

    var COLORS = ['#FFFFFF', '#1034A6']; // blanco y azul egipcio

    function size() {
      if (!heroEl) return;
      W = heroEl.clientWidth;
      H = heroEl.clientHeight;
      var dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function makeParticles() {
      // Menos partículas en móvil para cuidar el rendimiento.
      var count = window.matchMedia('(max-width: 767px)').matches ? 22 : 50;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.2 + Math.random() * 1.8,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          base: 0.3 + Math.random() * 0.5,
          blink: Math.random() * Math.PI * 2,
          blinkSpeed: 0.01 + Math.random() * 0.03,
          color: COLORS[Math.random() < 0.5 ? 0 : 1]
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx; p.y += p.vy; p.blink += p.blinkSpeed;
        if (p.x < -5) p.x = W + 5; if (p.x > W + 5) p.x = -5;
        if (p.y < -5) p.y = H + 5; if (p.y > H + 5) p.y = -5;

        // Cambio aleatorio de color ocasional.
        if (Math.random() < 0.002) {
          p.color = COLORS[Math.random() < 0.5 ? 0 : 1];
        }

        var alpha = p.base + Math.sin(p.blink) * 0.35;
        if (alpha < 0) alpha = 0; if (alpha > 1) alpha = 1;
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (running) rafId = requestAnimationFrame(draw);
    }

    function start() { if (!rafId) { running = true; rafId = requestAnimationFrame(draw); } }
    function stop() { running = false; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

    size();
    makeParticles();
    start();

    window.addEventListener('resize', function () { size(); makeParticles(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
  }
})();
