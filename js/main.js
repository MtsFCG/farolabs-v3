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

    function fieldError(input, msg) {
      var group = input.closest('.form__group');
      var errEl = group ? group.querySelector('.form__error') : null;
      if (errEl) errEl.textContent = msg || '';
      input.classList.toggle('error', !!msg);
      input.classList.toggle('valid', !msg);
      return !msg;
    }

    function validar() {
      var ok = true;
      var nombre = form.querySelector('[name="nombre"]');
      var contacto = form.querySelector('[name="valor_contacto"]');
      var descripcion = form.querySelector('[name="descripcion"]');
      var urgencia = form.querySelector('[name="urgencia"]');

      // RN-01: Nombre obligatorio
      if (!nombre.value.trim()) { fieldError(nombre, 'Ingresa tu nombre.'); ok = false; }
      else fieldError(nombre, '');

      // RN-02 (simplificado): Contacto siempre email
      var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!contacto.value.trim()) { fieldError(contacto, 'Ingresa tu correo.'); ok = false; }
      else if (!emailRe.test(contacto.value.trim())) { fieldError(contacto, 'Correo no válido.'); ok = false; }
      else fieldError(contacto, '');

      // RN-03: Descripción mínimo 10 caracteres
      if (descripcion.value.trim().length < 10) { fieldError(descripcion, 'Mínimo 10 caracteres.'); ok = false; }
      else fieldError(descripcion, '');

      // RN-06: Consentimiento de política de privacidad obligatorio
      var consentimiento = form.querySelector('[name="consentimiento"]');
      if (consentimiento && !consentimiento.checked) {
        var cGroup = consentimiento.closest('.form__group');
        var cErr = cGroup ? cGroup.querySelector('.form__error') : null;
        if (cErr) cErr.textContent = 'Debes aceptar la política de privacidad.';
        ok = false;
      }

      // RN-04: Urgencia tiene default; RN-05 se maneja al enviar
      return { ok: ok, data: {
        nombre: nombre.value.trim(),
        contacto: contacto.value.trim(),
        descripcion: descripcion.value.trim(),
        urgencia: urgencia ? urgencia.value : 'media',
        consentimiento: consentimiento ? consentimiento.checked : false
      } };
    }

    // Validación en vivo
    form.querySelectorAll('.form__input').forEach(function (inp) {
      inp.addEventListener('blur', function () { validar(); });
      inp.addEventListener('input', function () { if (inp.classList.contains('error')) validar(); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var res = validar();
      if (!res.ok) {
        if (statusEl) { statusEl.textContent = 'Revisa los campos marcados.'; statusEl.className = 'form__status error'; }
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
