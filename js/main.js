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
     Hero: fondo animado
     Efecto por defecto: luciérnagas. Para comparar alternativas (prototipo):
       ?efecto=luciernagas | haz | orden | constelacion | red | gradual | mar
     Con ?efecto=… aparece además un selector flotante abajo a la izquierda.
     ====================== */
  var canvas = document.querySelector('[data-hero-canvas]');
  if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var ctx = canvas.getContext('2d');
    var heroEl = document.querySelector('.hero');
    var W = 0, H = 0, rafId = null, running = true, t0 = 0;
    var BLANCO = '#FFFFFF', AZUL = '#1034A6', AZUL_CLARO = '#5B7BE0';
    var isMobile = function () { return window.matchMedia('(max-width: 767px)').matches; };
    var rand = function (a, b) { return a + Math.random() * (b - a); };
    var smooth = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

    var EFECTOS = {
      /* 0. Luciérnagas (actual) */
      luciernagas: {
        nombre: 'Luciérnagas (actual)',
        init: function () {
          var count = isMobile() ? 22 : 50, colors = [BLANCO, AZUL];
          this.p = [];
          for (var i = 0; i < count; i++) {
            this.p.push({
              x: Math.random() * W, y: Math.random() * H, r: rand(1.2, 3),
              vx: rand(-0.125, 0.125), vy: rand(-0.125, 0.125),
              base: rand(0.3, 0.8), blink: rand(0, Math.PI * 2), blinkSpeed: rand(0.01, 0.04),
              color: colors[Math.random() < 0.5 ? 0 : 1]
            });
          }
        },
        draw: function () {
          for (var i = 0; i < this.p.length; i++) {
            var p = this.p[i];
            p.x += p.vx; p.y += p.vy; p.blink += p.blinkSpeed;
            if (p.x < -5) p.x = W + 5; if (p.x > W + 5) p.x = -5;
            if (p.y < -5) p.y = H + 5; if (p.y > H + 5) p.y = -5;
            if (Math.random() < 0.002) p.color = Math.random() < 0.5 ? BLANCO : AZUL;
            ctx.globalAlpha = Math.max(0, Math.min(1, p.base + Math.sin(p.blink) * 0.35));
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          }
        }
      },

      /* 1. Haz del faro: dos haces opuestos que giran lentamente desde un faro
            lejano a la derecha, sobre un cielo con pocas estrellas. */
      haz: {
        nombre: 'Haz del faro',
        init: function () {
          this.stars = [];
          for (var i = 0; i < (isMobile() ? 25 : 60); i++) {
            this.stars.push({ x: Math.random() * W, y: Math.random() * H * 0.7, r: rand(0.5, 1.4), a: rand(0.2, 0.7), f: rand(0, 6) });
          }
        },
        draw: function (t) {
          var ox = W * (isMobile() ? 0.82 : 0.86), oy = H * 0.8;
          var len = Math.hypot(W, H) * 1.1;
          var giro = t * 0.00035;                 // una vuelta cada ~18 s
          var abertura = 0.16;                    // mitad del ángulo del haz (rad)

          for (var i = 0; i < this.stars.length; i++) {
            var s = this.stars[i];
            ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 0.002 + s.f));
            ctx.fillStyle = BLANCO;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
          }

          ctx.globalCompositeOperation = 'lighter';
          for (var k = 0; k < 2; k++) {
            var ang = giro + k * Math.PI;
            // Más intenso cuando el haz cruza de frente (vertical en pantalla).
            var brillo = 0.6 + 0.4 * Math.abs(Math.sin(ang));
            var g = ctx.createRadialGradient(ox, oy, 0, ox, oy, len);
            g.addColorStop(0, 'rgba(255,255,255,' + (0.8 * brillo) + ')');
            g.addColorStop(0.3, 'rgba(180,200,255,' + (0.35 * brillo) + ')');
            g.addColorStop(1, 'rgba(16,52,166,0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(ox + Math.cos(ang - abertura) * len, oy + Math.sin(ang - abertura) * len * 0.7);
            ctx.lineTo(ox + Math.cos(ang + abertura) * len, oy + Math.sin(ang + abertura) * len * 0.7);
            ctx.closePath();
            ctx.fill();
          }
          // Destello de la linterna.
          var halo = ctx.createRadialGradient(ox, oy, 0, ox, oy, 40);
          halo.addColorStop(0, 'rgba(255,255,255,0.9)');
          halo.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(ox, oy, 40, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          // Horizonte.
          ctx.globalAlpha = 0.18; ctx.strokeStyle = BLANCO; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, oy + 6); ctx.lineTo(W, oy + 6); ctx.stroke();
        }
      },

      /* 2. Del caos al orden: partículas desordenadas que se alinean en carriles
            y fluyen en una dirección; luego se dispersan y el ciclo se repite. */
      orden: {
        nombre: 'Del caos al orden',
        init: function () {
          var n = isMobile() ? 45 : 110;
          this.lanes = isMobile() ? 5 : 7;
          this.p = [];
          for (var i = 0; i < n; i++) {
            this.p.push({
              x: Math.random() * W, y: Math.random() * H,
              vx: rand(-0.6, 0.6), vy: rand(-0.6, 0.6),
              lane: i % this.lanes, speed: rand(1.1, 1.7),
              color: Math.random() < 0.6 ? BLANCO : AZUL_CLARO
            });
          }
        },
        draw: function (t) {
          // Ciclo de 20 s: caos (0-4) → ordenándose (4-9) → orden (9-15) → dispersión (15-20).
          var c = (t / 1000) % 20;
          var k = c < 4 ? 0 : c < 9 ? smooth((c - 4) / 5) : c < 15 ? 1 : 1 - smooth((c - 15) / 5);
          var top = H * 0.2, gap = (H * 0.65) / (this.lanes - 1);
          ctx.lineCap = 'round';
          for (var i = 0; i < this.p.length; i++) {
            var p = this.p[i], px = p.x, py = p.y;
            // Caos: deriva aleatoria. Orden: velocidad constante hacia la derecha y atracción al carril.
            p.vx += rand(-0.08, 0.08) * (1 - k);
            p.vy += rand(-0.08, 0.08) * (1 - k);
            var laneY = top + p.lane * gap;
            p.vx = p.vx * (1 - 0.05 * k) + p.speed * 0.05 * k;
            p.vy = p.vy * (1 - 0.06 * k) + (laneY - p.y) * 0.004 * k;
            var vmax = 1.8; p.vx = Math.max(-vmax, Math.min(vmax, p.vx)); p.vy = Math.max(-vmax, Math.min(vmax, p.vy));
            p.x += p.vx; p.y += p.vy;
            if (p.x > W + 10) { p.x = -10; px = p.x; } if (p.x < -10) { p.x = W + 10; px = p.x; }
            if (p.y > H + 10) { p.y = -10; py = p.y; } if (p.y < -10) { p.y = H + 10; py = p.y; }
            // Estela proporcional a la velocidad: en orden se ven como flujos.
            ctx.globalAlpha = 0.35 + 0.4 * k;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(p.x - (p.x - px) * (2 + 8 * k), p.y - (p.y - py) * (2 + 8 * k));
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }
      },

      /* 3. Constelación de bitácora: estrellas que se unen con líneas finas,
            como una carta de navegación, y luego se desvanecen. */
      constelacion: {
        nombre: 'Constelación',
        init: function () {
          this.stars = [];
          for (var i = 0; i < (isMobile() ? 40 : 90); i++) {
            this.stars.push({ x: Math.random() * W, y: Math.random() * H, r: rand(0.6, 1.8), a: rand(0.3, 0.9), f: rand(0, 6) });
          }
          this.cons = [];
          this.next = 0;
        },
        nueva: function (t) {
          // Camino por vecinos más cercanos desde una estrella al azar.
          var usadas = {}, idx = Math.floor(Math.random() * this.stars.length), path = [idx];
          usadas[idx] = true;
          var largo = 4 + Math.floor(Math.random() * 3);
          while (path.length < largo) {
            var a = this.stars[path[path.length - 1]], best = -1, bd = Infinity;
            for (var j = 0; j < this.stars.length; j++) {
              if (usadas[j]) continue;
              var b = this.stars[j], d = Math.hypot(a.x - b.x, a.y - b.y);
              if (d > 40 && d < bd) { bd = d; best = j; }
            }
            if (best < 0 || bd > Math.min(W, H) * 0.35) break;
            usadas[best] = true; path.push(best);
          }
          this.cons.push({ path: path, t0: t });
        },
        draw: function (t) {
          for (var i = 0; i < this.stars.length; i++) {
            var s = this.stars[i];
            ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(t * 0.0015 + s.f));
            ctx.fillStyle = BLANCO;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
          }
          if (t > this.next && this.cons.length < 3) { this.nueva(t); this.next = t + 2500; }
          ctx.lineWidth = 1.2;
          for (var c = this.cons.length - 1; c >= 0; c--) {
            var con = this.cons[c], e = (t - con.t0) / 1000;
            var trazo = e / 1.2;                                   // segmentos dibujados
            var alpha = e < 6 ? 1 : 1 - (e - 6) / 2;               // se mantiene y se apaga
            if (alpha <= 0) { this.cons.splice(c, 1); continue; }
            ctx.globalAlpha = 0.7 * alpha;
            ctx.strokeStyle = '#9DB2F2';
            ctx.beginPath();
            var p0 = this.stars[con.path[0]];
            ctx.moveTo(p0.x, p0.y);
            for (var s2 = 1; s2 < con.path.length; s2++) {
              var f = Math.max(0, Math.min(1, trazo - (s2 - 1)));
              if (f <= 0) break;
              var a2 = this.stars[con.path[s2 - 1]], b2 = this.stars[con.path[s2]];
              ctx.lineTo(a2.x + (b2.x - a2.x) * f, a2.y + (b2.y - a2.y) * f);
            }
            ctx.stroke();
            // Estrellas de la constelación resaltadas.
            ctx.fillStyle = BLANCO;
            for (var s3 = 0; s3 < con.path.length && s3 <= trazo; s3++) {
              var st = this.stars[con.path[s3]];
              ctx.globalAlpha = alpha;
              ctx.beginPath(); ctx.arc(st.x, st.y, st.r + 1, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      },

      /* 5. Red en orden (caos al orden + constelación): nodos que derivan
            unidos por una red desordenada; luego se acomodan en una grilla
            de flujos con pulsos que la recorren, y vuelven a dispersarse. */
      red: {
        nombre: 'Red en orden',
        init: function () {
          this.cols = isMobile() ? 4 : 8;
          this.rows = isMobile() ? 6 : 5;
          this.n = [];
          var x0 = W * 0.06, x1 = W * 0.94, y0 = H * 0.18, y1 = H * 0.9;
          for (var r = 0; r < this.rows; r++) {
            for (var c = 0; c < this.cols; c++) {
              this.n.push({
                x: Math.random() * W, y: Math.random() * H,       // posición libre (deriva)
                vx: rand(-0.35, 0.35), vy: rand(-0.35, 0.35),
                tx: x0 + (x1 - x0) * c / (this.cols - 1),         // posición en la grilla
                ty: y0 + (y1 - y0) * r / (this.rows - 1),
                r: rand(1.2, 2.2), row: r, col: c, f: rand(0, 6)
              });
            }
          }
          this.dmax = isMobile() ? 110 : 150;
        },
        pos: function (p, k) {
          return { x: p.x + (p.tx - p.x) * k, y: p.y + (p.ty - p.y) * k };
        },
        draw: function (t) {
          // Ciclo de 22 s: caos (0-5) → ordenándose (5-10) → orden (10-17) → dispersión (17-22).
          var c = (t / 1000) % 22;
          var k = c < 5 ? 0 : c < 10 ? smooth((c - 5) / 5) : c < 17 ? 1 : 1 - smooth((c - 17) / 5);
          var i, j, a, b, P = [];

          for (i = 0; i < this.n.length; i++) {
            var p = this.n[i];
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0 || p.x > W) p.vx *= -1;
            if (p.y < 0 || p.y > H) p.vy *= -1;
            P.push(this.pos(p, k));
          }

          ctx.lineWidth = 1;
          // Red desordenada (constelación): une vecinos cercanos; se apaga al ordenarse.
          if (k < 1) {
            ctx.strokeStyle = BLANCO;
            for (i = 0; i < P.length; i++) {
              for (j = i + 1; j < P.length; j++) {
                var d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y);
                if (d < this.dmax) {
                  ctx.globalAlpha = (1 - d / this.dmax) * 0.35 * (1 - k);
                  ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
                }
              }
            }
          }

          // Red ordenada: flujos horizontales y algunos enlaces entre filas.
          if (k > 0) {
            ctx.strokeStyle = '#9DB2F2';
            ctx.globalAlpha = 0.45 * k;
            ctx.beginPath();
            for (i = 0; i < this.n.length; i++) {
              a = this.n[i];
              if (a.col < this.cols - 1) { b = P[i + 1]; ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(b.x, b.y); }
              if (a.row < this.rows - 1 && (a.col + a.row) % 3 === 1) {
                b = P[i + this.cols]; ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(b.x, b.y);
              }
            }
            ctx.stroke();

            // Pulsos que recorren cada flujo de izquierda a derecha (la automatización).
            ctx.fillStyle = BLANCO;
            for (var r = 0; r < this.rows; r++) {
              var prog = ((t / 1000) * 0.12 + r * 0.37) % 1;
              var seg = prog * (this.cols - 1), s0 = Math.floor(seg), fr = seg - s0;
              a = P[r * this.cols + s0]; b = P[r * this.cols + Math.min(s0 + 1, this.cols - 1)];
              var px = a.x + (b.x - a.x) * fr, py = a.y + (b.y - a.y) * fr;
              var g = ctx.createRadialGradient(px, py, 0, px, py, 10);
              g.addColorStop(0, 'rgba(255,255,255,' + 0.9 * k + ')');
              g.addColorStop(1, 'rgba(255,255,255,0)');
              ctx.globalAlpha = 1;
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
            }
          }

          // Nodos.
          ctx.fillStyle = BLANCO;
          for (i = 0; i < P.length; i++) {
            ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 0.002 + this.n[i].f) * (1 - k) + 0.3 * k;
            ctx.beginPath(); ctx.arc(P[i].x, P[i].y, this.n[i].r + k * 0.6, 0, Math.PI * 2); ctx.fill();
          }
        }
      },

      /* 6. Constelación al orden (gradual): como «Red en orden», pero cada nodo
            se ordena a su tiempo, de izquierda a derecha. Un enlace ordenado
            solo aparece cuando sus dos nodos ya llegaron, y crece de uno al
            otro: no hay líneas largas cruzando la pantalla. */
      gradual: {
        nombre: 'Constelación al orden',
        init: function () {
          EFECTOS.red.init.call(this);
          for (var i = 0; i < this.n.length; i++) {
            var p = this.n[i];
            // Retardo según la columna (con algo de azar): el orden avanza como una ola.
            p.d = (p.col / (this.cols - 1)) * 0.7 + rand(0, 0.08);
          }
        },
        draw: function (t) {
          // Ciclo de 26 s: caos (0-4) → ordenándose (4-13) → orden (13-20) → dispersión (20-26).
          var c = (t / 1000) % 26, i, j, a, b, p;
          var K = [], P = [];
          for (i = 0; i < this.n.length; i++) {
            p = this.n[i];
            var k;
            if (c < 4) k = 0;
            else if (c < 13) k = smooth(((c - 4) / 9 - p.d) / 0.22);
            else if (c < 20) k = 1;
            else k = 1 - smooth(((c - 20) / 6 - (0.78 - p.d)) / 0.22);   // el último en llegar sale primero
            p.x += p.vx * (1 - k); p.y += p.vy * (1 - k);                   // ordenado, deja de derivar
            if (p.x < 0 || p.x > W) p.vx *= -1;
            if (p.y < 0 || p.y > H) p.vy *= -1;
            K.push(k);
            P.push({ x: p.x + (p.tx - p.x) * k, y: p.y + (p.ty - p.y) * k });
          }

          ctx.lineWidth = 1;
          // Constelación: solo entre nodos aún libres, y solo si están cerca.
          ctx.strokeStyle = BLANCO;
          for (i = 0; i < P.length; i++) {
            if (K[i] > 0.6) continue;
            for (j = i + 1; j < P.length; j++) {
              if (K[j] > 0.6) continue;
              var dist = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y);
              if (dist < this.dmax) {
                ctx.globalAlpha = (1 - dist / this.dmax) * 0.35 * (1 - Math.max(K[i], K[j]) / 0.6);
                ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
              }
            }
          }

          // Enlaces ordenados: crecen desde un nodo hacia el otro cuando ambos llegaron.
          ctx.strokeStyle = '#9DB2F2';
          var enlace = function (ia, ib) {
            var g = smooth((Math.min(K[ia], K[ib]) - 0.8) / 0.2);
            if (g <= 0) return;
            ctx.globalAlpha = 0.45 * g;
            ctx.beginPath();
            ctx.moveTo(P[ia].x, P[ia].y);
            ctx.lineTo(P[ia].x + (P[ib].x - P[ia].x) * g, P[ia].y + (P[ib].y - P[ia].y) * g);
            ctx.stroke();
          };
          for (i = 0; i < this.n.length; i++) {
            a = this.n[i];
            if (a.col < this.cols - 1) enlace(i, i + 1);
            if (a.row < this.rows - 1 && (a.col + a.row) % 3 === 1) enlace(i, i + this.cols);
          }

          // Pulsos: solo en las filas que ya están completamente ordenadas.
          for (var r = 0; r < this.rows; r++) {
            var filaK = 1;
            for (j = 0; j < this.cols; j++) filaK = Math.min(filaK, K[r * this.cols + j]);
            if (filaK < 0.99) continue;
            var prog = ((t / 1000) * 0.12 + r * 0.37) % 1;
            var seg = prog * (this.cols - 1), s0 = Math.floor(seg), fr = seg - s0;
            a = P[r * this.cols + s0]; b = P[r * this.cols + Math.min(s0 + 1, this.cols - 1)];
            var px = a.x + (b.x - a.x) * fr, py = a.y + (b.y - a.y) * fr;
            var gr = ctx.createRadialGradient(px, py, 0, px, py, 10);
            gr.addColorStop(0, 'rgba(255,255,255,0.9)');
            gr.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = gr;
            ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
          }

          // Nodos.
          ctx.fillStyle = BLANCO;
          for (i = 0; i < P.length; i++) {
            ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 0.002 + this.n[i].f) * (1 - K[i]) + 0.3 * K[i];
            ctx.beginPath(); ctx.arc(P[i].x, P[i].y, this.n[i].r + K[i] * 0.6, 0, Math.PI * 2); ctx.fill();
          }
        }
      },

      /* 4. Mar nocturno: líneas de olas sutiles en la parte baja del hero. */
      mar: {
        nombre: 'Mar nocturno',
        init: function () {
          this.olas = [];
          var n = isMobile() ? 5 : 7;
          for (var i = 0; i < n; i++) {
            var prof = i / (n - 1);                               // 0 = lejos, 1 = cerca
            this.olas.push({
              y: H * (0.62 + prof * 0.33),
              amp: 3 + prof * 10, len: 260 + prof * 260,
              vel: 0.0004 + prof * 0.0006, fase: rand(0, 6),
              a: 0.12 + prof * 0.25, color: i % 3 === 1 ? AZUL_CLARO : BLANCO
            });
          }
        },
        draw: function (t) {
          ctx.lineWidth = 1.4;
          for (var i = 0; i < this.olas.length; i++) {
            var o = this.olas[i];
            ctx.globalAlpha = o.a;
            ctx.strokeStyle = o.color;
            ctx.beginPath();
            for (var x = 0; x <= W; x += 8) {
              var y = o.y
                + Math.sin(x / o.len * Math.PI * 2 + t * o.vel + o.fase) * o.amp
                + Math.sin(x / (o.len * 0.45) * Math.PI * 2 - t * o.vel * 1.7) * o.amp * 0.35;
              if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
      }
    };

    var param = new URLSearchParams(window.location.search).get('efecto');
    var actual = EFECTOS[param] ? param : 'luciernagas';
    var efecto = EFECTOS[actual];

    function size() {
      if (!heroEl) return;
      W = heroEl.clientWidth;
      H = heroEl.clientHeight;
      var dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(now) {
      if (!t0) t0 = now;
      ctx.clearRect(0, 0, W, H);
      efecto.draw(now - t0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (running) rafId = requestAnimationFrame(draw);
    }

    function start() { if (!rafId) { running = true; rafId = requestAnimationFrame(draw); } }
    function stop() { running = false; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

    size();
    efecto.init();
    // Solo para pruebas: ?efecto=…&avance=N simula N cuadros antes de empezar.
    var avance = parseInt(new URLSearchParams(window.location.search).get('avance'), 10) || 0;
    for (var f = 0; f < Math.min(avance, 3000); f++) {
      ctx.clearRect(0, 0, W, H);
      efecto.draw(f * 16.7);
    }
    if (avance) t0 = -1 - avance * 16.7 + performance.now();
    start();

    // En móvil, ocultar la barra de direcciones dispara 'resize' al hacer scroll:
    // solo se reinicia el efecto si cambia el ancho.
    window.addEventListener('resize', function () {
      var anchoPrevio = W;
      size();
      if (W !== anchoPrevio) efecto.init();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    // Selector de prototipo: solo visible si la URL trae ?efecto=…
    if (param !== null) {
      var nav = document.createElement('nav');
      nav.className = 'efecto-selector';
      nav.setAttribute('aria-label', 'Selector de efecto (prototipo)');
      Object.keys(EFECTOS).forEach(function (clave) {
        var a = document.createElement('a');
        a.href = '?efecto=' + clave;
        a.textContent = EFECTOS[clave].nombre;
        if (clave === actual) a.setAttribute('aria-current', 'true');
        nav.appendChild(a);
      });
      document.body.appendChild(nav);
    }
  }
})();
