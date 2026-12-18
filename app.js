// Groma Build · interacción de la web (sin dependencias)
    (function () {
      'use strict';

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      /* ----------------------------------------------------------------------
         1. FÍSICA DE PÉNDULO PARA LAS PLOMADAS DE LA GROMA DE PORTADA
         ---------------------------------------------------------------------- */
      const pendulumRig = document.getElementById('pendulumRig');
      const plomos = pendulumRig ? Array.from(pendulumRig.querySelectorAll('.plomo')) : [];
      const FASE = [1, 0.86, 1.12, 0.94];   // cada plomada se mece un poco distinto

      if (pendulumRig && plomos.length && !prefersReducedMotion) {
        // Estado físico en radianes: entra oscilando como péndulo real
        let angle = 0.36;          // ~20.6 grados iniciales
        let angularVelocity = 0;
        const stiffness = 0.045;   // Constante recuperadora gravitacional
        const damping = 0.962;     // Amortiguación suave hasta quedar a plomo (0 deg)
        let lastPointerX = null;

        function kickPendulum(impulse) {
          angularVelocity += impulse;
        }

        // Impulso al mover el mouse cerca o sobre la plomada
        window.addEventListener('mousemove', function (e) {
          const rect = pendulumRig.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          const dx = e.clientX - centerX;
          const dy = e.clientY - centerY;
          const dist = Math.hypot(dx, dy);

          if (dist < 260 && lastPointerX !== null) {
            const vx = e.clientX - lastPointerX;
            const influence = (1 - dist / 260) * 0.0022;
            angularVelocity += Math.max(-0.04, Math.min(0.04, vx * influence));
          }
          lastPointerX = e.clientX;
        }, { passive: true });

        // Soporte táctil o clic directo en la plomada
        pendulumRig.addEventListener('click', function () {
          kickPendulum(angle >= 0 ? -0.09 : 0.09);
        });

        function stepPendulum() {
          const angularAcceleration = -stiffness * Math.sin(angle);
          angularVelocity = (angularVelocity + angularAcceleration) * damping;
          angle += angularVelocity;

          // Detener micro-vibraciones imperceptibles cuando ya asentó a plomo
          if (Math.abs(angle) < 0.0004 && Math.abs(angularVelocity) < 0.0004) {
            angle = 0;
            angularVelocity = 0;
          }

          const deg = (angle * 180) / Math.PI;
          plomos.forEach(function (g, i) {
            g.setAttribute('transform', 'rotate(' + (deg * FASE[i % 4]).toFixed(3) + ' ' + g.dataset.x + ' ' + g.dataset.y + ')');
          });
          requestAnimationFrame(stepPendulum);
        }

        requestAnimationFrame(stepPendulum);
      }

      /* ----------------------------------------------------------------------
         2. MENÚ HAMBURGUESA MÓVIL
         ---------------------------------------------------------------------- */
      const burgerBtn = document.getElementById('burgerBtn');
      const mobileDrawer = document.getElementById('mobileDrawer');

      if (burgerBtn && mobileDrawer) {
        burgerBtn.addEventListener('click', function () {
          const isOpen = mobileDrawer.classList.toggle('is-open');
          burgerBtn.setAttribute('aria-expanded', String(isOpen));
        });

        mobileDrawer.querySelectorAll('a').forEach(function (link) {
          link.addEventListener('click', function () {
            mobileDrawer.classList.remove('is-open');
            burgerBtn.setAttribute('aria-expanded', 'false');
          });
        });
      }

      /* ----------------------------------------------------------------------
         3. HILO DE PLOMADA LATERAL, MEDIDOR DE COTA Y LUZ EN LÍNEA DE TIEMPO
         ---------------------------------------------------------------------- */
      const sections = Array.from(document.querySelectorAll('section[data-level]'));
      const plumbRailCord = document.getElementById('plumbRailCord');
      const plumbRailBob = document.getElementById('plumbRailBob');
      const plumbGroundPlate = document.getElementById('plumbGroundPlate');
      const elevatorReadout = document.getElementById('elevatorReadout');
      const elevatorStops = Array.from(document.querySelectorAll('.elevator-stop'));
      const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));

      const timelineWrapper = document.getElementById('timelineWrapper');
      const timelineRail = document.getElementById('timelineRail');
      const timelineLightDot = document.getElementById('timelineLightDot');
      const timelineSteps = Array.from(document.querySelectorAll('.timeline-step'));

      let wasGrounded = false;
      const NOMBRES_NIVEL = { 'nivel-0': 'Inicio', 'nivel-3': 'Cómo funciona', 'nivel-6': 'Para quién', 'nivel-9': 'Planos', 'nivel-12': 'Cotización' };

      // Abrir y cerrar el índice flotante
      const obraIndexEl = document.getElementById('obraIndex');
      const obraIndexBtn = document.getElementById('obraIndexBtn');
      if (obraIndexEl && obraIndexBtn) {
        const cerrarIndice = function () {
          obraIndexEl.classList.remove('is-open');
          obraIndexBtn.setAttribute('aria-expanded', 'false');
        };
        obraIndexBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          const abierto = obraIndexEl.classList.toggle('is-open');
          obraIndexBtn.setAttribute('aria-expanded', String(abierto));
        });
        obraIndexEl.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', cerrarIndice); });
        document.addEventListener('click', function (e) { if (!obraIndexEl.contains(e.target)) cerrarIndice(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarIndice(); });
        let yAlAbrir = 0;
        obraIndexBtn.addEventListener('click', function () { yAlAbrir = window.scrollY; });
        window.addEventListener('scroll', function () {
          if (obraIndexEl.classList.contains('is-open') && Math.abs(window.scrollY - yAlAbrir) > 80) cerrarIndice();
        }, { passive: true });
      }

      function updateScrollMechanics() {
        const scrollTop = window.scrollY || window.pageYOffset;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? Math.max(0, Math.min(1, scrollTop / docHeight)) : 0;

        // A. Actualizar hilo lateral y pesa de plomada
        if (plumbRailCord && plumbRailBob) {
          const railHeight = plumbGroundPlate && plumbGroundPlate.offsetTop > 0
            ? Math.max(120, plumbGroundPlate.offsetTop - plumbRailBob.offsetHeight * 0.6)
            : Math.max(120, window.innerHeight - 132);
          const bobY = progress * railHeight;
          plumbRailCord.style.height = bobY.toFixed(1) + 'px';
          plumbRailBob.style.setProperty('--bob-y', bobY.toFixed(1) + 'px');
          plumbRailBob.style.transform = 'translateY(' + bobY.toFixed(1) + 'px)';

          // Efecto cuando la pesa toca suelo en N+12.00 · AZOTEA
          const isGrounded = progress >= 0.95;
          if (isGrounded && !wasGrounded) {
            plumbRailBob.classList.add('is-grounded');
            if (plumbGroundPlate) plumbGroundPlate.classList.add('is-active');
          } else if (!isGrounded && wasGrounded) {
            plumbRailBob.classList.remove('is-grounded');
            if (plumbGroundPlate) plumbGroundPlate.classList.remove('is-active');
          }
          wasGrounded = isGrounded;
        }

        // B. Detectar nivel constructivo activo y encender etiquetas ▽
        let currentSection = sections[0];
        const triggerLine = window.innerHeight * 0.42;

        sections.forEach(function (sec) {
          const rect = sec.getBoundingClientRect();
          const tag = sec.querySelector('[data-level-tag]');
          if (rect.top <= triggerLine) {
            currentSection = sec;
            if (tag) tag.classList.add('is-lit');
          } else {
            if (tag && sec.id !== 'nivel-0') tag.classList.remove('is-lit');
          }
        });

        if (currentSection) {
          const activeId = currentSection.id;
          const levelCode = currentSection.getAttribute('data-level') || 'N+0.00';

          // Interpolación continua de cota en el medidor derecho (N+0.00 -> N+12.00)
          const numericLevel = (progress * 12).toFixed(2);
          if (elevatorReadout) {
            elevatorReadout.textContent = progress > 0.96 ? 'N+12.00' : 'N+' + numericLevel;
          }

          elevatorStops.forEach(function (stop) {
            stop.classList.toggle('is-current', stop.getAttribute('data-target') === activeId);
          });

          // Nombre de la sección actual en el medidor y en el índice flotante
          const sectionName = NOMBRES_NIVEL[activeId] || 'Inicio';
          const elevatorSection = document.getElementById('elevatorSection');
          if (elevatorSection) elevatorSection.textContent = sectionName;
          const oiLevel = document.getElementById('oiLevel');
          const oiName = document.getElementById('oiName');
          const oiBar = document.getElementById('oiBar');
          const obraIndex = document.getElementById('obraIndex');
          if (oiLevel) oiLevel.textContent = progress > 0.96 ? 'N+12.00' : 'N+' + numericLevel;
          if (oiName) oiName.textContent = sectionName;
          if (oiBar) oiBar.style.transform = 'scaleX(' + progress.toFixed(3) + ')';
          if (obraIndex) {
            obraIndex.classList.toggle('is-visible', scrollTop > 160);
            obraIndex.querySelectorAll('a[data-target]').forEach(function (a) {
              a.classList.toggle('is-current', a.getAttribute('data-target') === activeId);
            });
          }

          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('data-nav') === activeId);
          });
        }

        // C. Punto de luz que recorre la línea de tiempo "Un día en obra"
        if (timelineWrapper && timelineRail && timelineLightDot) {
          const rect = timelineWrapper.getBoundingClientRect();
          const start = window.innerHeight * 0.78;
          const end = window.innerHeight * 0.22;
          const rawRatio = (start - rect.top) / (start - end + rect.height * 0.35);
          const ratio = Math.max(0, Math.min(1, rawRatio));

          const isDesktop = window.innerWidth >= 960;
          if (isDesktop) {
            const maxX = Math.max(0, timelineRail.offsetWidth - 16);
            timelineLightDot.style.transform = 'translateX(' + (ratio * maxX).toFixed(1) + 'px)';
          } else {
            const maxY = Math.max(0, timelineRail.offsetHeight - 24);
            timelineLightDot.style.transform = 'translateY(' + (ratio * maxY).toFixed(1) + 'px)';
          }

          timelineSteps.forEach(function (step, idx) {
            const threshold = idx / (timelineSteps.length - 1 || 1);
            step.classList.toggle('is-reached', ratio >= threshold - 0.06);
          });
        }
      }

      window.addEventListener('scroll', updateScrollMechanics, { passive: true });
      window.addEventListener('resize', updateScrollMechanics, { passive: true });
      updateScrollMechanics();

      /* ----------------------------------------------------------------------
         4. ANIMACIÓN DE CONTEO NUMÉRICO, CHECKMARKS Y TRAZADO DE PLANO SVG
         ---------------------------------------------------------------------- */
      function animateCounter(el) {
        if (el.dataset.counted === 'true') return;
        el.dataset.counted = 'true';

        const target = parseInt(el.getAttribute('data-target'), 10);
        if (isNaN(target) || prefersReducedMotion) {
          el.textContent = String(target);
          return;
        }

        const duration = 1100;
        const startTime = performance.now();

        function tick(now) {
          const elapsed = now - startTime;
          const t = Math.min(1, elapsed / duration);
          // Ease out cubic
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(eased * target));
          if (t < 1) {
            requestAnimationFrame(tick);
          } else {
            el.textContent = String(target);
          }
        }

        requestAnimationFrame(tick);
      }

      // Secuencia de "tic" en las casillas de asistencia del mockup de portada
      const seqChecks = Array.from(document.querySelectorAll('[data-seq-check]'));
      if (seqChecks.length > 0 && !prefersReducedMotion) {
        seqChecks.forEach(function (badge, index) {
          setTimeout(function () {
            badge.classList.add('is-pop');
          }, 450 + index * 320);
        });
      }

      // Observer para contadores y plano blueprint
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;

            if (entry.target.classList.contains('count-up')) {
              animateCounter(entry.target);
            }

            if (entry.target.id === 'blueprintFrame') {
              entry.target.classList.add('is-drawn');
            }
          });
        }, { threshold: 0.25 });

        document.querySelectorAll('.count-up').forEach(function (el) {
          observer.observe(el);
        });

        const bpFrame = document.getElementById('blueprintFrame');
        if (bpFrame) observer.observe(bpFrame);
      } else {
        // Fallback sin IntersectionObserver
        const bpFrame = document.getElementById('blueprintFrame');
        if (bpFrame) bpFrame.classList.add('is-drawn');
      }

      /* ----------------------------------------------------------------------
         5. PESTAÑAS DE ROLES ("PARA QUIÉN")
         ---------------------------------------------------------------------- */
      const tabButtons = Array.from(document.querySelectorAll('.role-tab-btn'));
      const tabPanels = Array.from(document.querySelectorAll('.role-panel'));

      tabButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const targetPanelId = btn.getAttribute('aria-controls');
          const cambiar = function () {
            tabButtons.forEach(function (b) {
              b.setAttribute('aria-selected', String(b === btn));
            });
            tabPanels.forEach(function (panel) {
              const active = panel.id === targetPanelId;
              panel.classList.toggle('is-active', active);
              if (active) {
                panel.querySelectorAll('.count-up').forEach(animateCounter);
              }
            });
          };
          // View Transitions API: fundido nativo entre pestañas donde el navegador lo soporte
          if (document.startViewTransition && !prefersReducedMotion) {
            document.startViewTransition(cambiar);
          } else {
            cambiar();
          }
        });
      });

      /* ----------------------------------------------------------------------
         6. INTERACCIÓN EN VISOR DE PLANOS (MARCA #01)
         ---------------------------------------------------------------------- */
      const bpPinBtn = document.getElementById('bpPinBtn');
      const bpIssuePopover = document.getElementById('bpIssuePopover');
      const bpToggleNoteBtn = document.getElementById('bpToggleNoteBtn');

      function toggleBlueprintNote() {
        if (!bpIssuePopover || !bpPinBtn) return;
        const willCollapse = !bpIssuePopover.classList.contains('is-collapsed');
        bpIssuePopover.classList.toggle('is-collapsed', willCollapse);
        bpPinBtn.setAttribute('aria-expanded', String(!willCollapse));
      }

      if (bpPinBtn) bpPinBtn.addEventListener('click', toggleBlueprintNote);
      if (bpToggleNoteBtn) bpToggleNoteBtn.addEventListener('click', toggleBlueprintNote);

      /* ----------------------------------------------------------------------
         7. INTERACCIÓN EN BOTÓN DEMO DEL CELULAR Y FORMULARIO DE COTIZACIÓN
         ---------------------------------------------------------------------- */
      const demoCloseDayBtn = document.getElementById('demoCloseDayBtn');
      if (demoCloseDayBtn) {
        demoCloseDayBtn.addEventListener('click', function () {
          const originalText = 'Enviar avance';
          if (demoCloseDayBtn.dataset.closed === 'true') {
            demoCloseDayBtn.textContent = originalText;
            demoCloseDayBtn.style.backgroundColor = '';
            demoCloseDayBtn.dataset.closed = 'false';
          } else {
            demoCloseDayBtn.textContent = 'Avance enviado · cubicación al día';
            demoCloseDayBtn.style.backgroundColor = '#2F6B3F';
            demoCloseDayBtn.dataset.closed = 'true';
          }
        });
      }

      const demoQuoteForm = document.getElementById('demoQuoteForm');
      const formFeedback = document.getElementById('formFeedback');

      if (demoQuoteForm && formFeedback) {
        demoQuoteForm.addEventListener('submit', function (e) {
          e.preventDefault();

          const name = document.getElementById('leadName').value.trim();
          const company = document.getElementById('leadCompany').value.trim();
          const email = document.getElementById('leadEmail').value.trim();
          const phone = document.getElementById('leadPhone').value.trim();
          const worksInput = demoQuoteForm.querySelector('input[name="worksCount"]:checked');
          const works = worksInput ? worksInput.value : '1 o 2';

          if (!name || !company || !email || !phone) {
            formFeedback.className = 'form-feedback is-error';
            formFeedback.textContent = 'Por favor completa tu nombre, tu empresa, tu correo y tu teléfono o WhatsApp.';
            return;
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            formFeedback.className = 'form-feedback is-error';
            formFeedback.textContent = 'Revisa tu correo electrónico: parece que le falta algo (ej. nombre@empresa.com).';
            return;
          }

          // Aviso por correo a demo@gromabuild.com. WhatsApp se abre al instante, sin esperar
          // al correo; cuando el servidor confirma, el mensaje de abajo lo dice.
          const trampa = document.getElementById('hpGroma');
          let envio = null;
          try {
            envio = fetch('/api/solicitud-demo', {
              method: 'POST',
              keepalive: true,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                nombre: name,
                empresa: company,
                correo: email,
                telefono: phone,
                obras: works,
                pagina: window.location.href,
                trampa: trampa ? trampa.value : ''
              })
            });
          } catch (err) { /* navegador sin fetch: queda WhatsApp */ }

          // Arma el mensaje y abre WhatsApp
          const mensaje =
            'Hola, soy ' + name + ' de ' + company + '. Quiero ver una demo de Groma Build. ' +
            'Manejamos ' + works + ' obras a la vez. Mi teléfono: ' + phone + '. Mi correo: ' + email + '.';
          const url = 'https://wa.me/18097294930?text=' + encodeURIComponent(mensaje);
          try { window.open(url, '_blank', 'noopener'); } catch (err) { /* sin ventana nueva: queda el enlace */ }

          // Mensaje de confirmación, con enlace por si el navegador bloqueó la ventana
          formFeedback.className = 'form-feedback is-success';
          formFeedback.textContent = 'Listo, ' + name + '. ';
          const estadoCorreo = document.createElement('span');
          estadoCorreo.textContent = envio ? 'Enviando tu solicitud… ' : '';
          formFeedback.appendChild(estadoCorreo);
          formFeedback.appendChild(document.createTextNode('También te abrimos WhatsApp con tu mensaje listo: solo dale a Enviar. Si no se abrió, '));
          const enlace = document.createElement('a');
          enlace.href = url; enlace.target = '_blank'; enlace.rel = 'noopener';
          enlace.textContent = 'toca aquí';
          enlace.style.textDecoration = 'underline';
          formFeedback.appendChild(enlace);
          formFeedback.appendChild(document.createTextNode('.'));
          if (envio) {
            envio.then(function (r) {
              estadoCorreo.textContent = r.ok
                ? 'Recibimos tu solicitud: te escribiremos a ' + email + '. '
                : 'No pudimos registrar tu solicitud por correo; escríbenos por WhatsApp. ';
            }).catch(function () {
              estadoCorreo.textContent = 'No pudimos registrar tu solicitud por correo; escríbenos por WhatsApp. ';
            });
          }
          demoQuoteForm.reset();
        });
      }

      /* ----------------------------------------------------------------------
         8. TENDENCIAS: CELULAR 3D, BOTONES MAGNÉTICOS, FOCO EN TARJETAS,
            CINTA QUE ACELERA CON LA VELOCIDAD DEL SCROLL
         ---------------------------------------------------------------------- */
      const punteroFino = window.matchMedia('(pointer: fine)').matches;

      // Celular que se inclina hacia el cursor, con brillo de pantalla
      const phone = document.getElementById('phoneChassis');
      const glare = document.getElementById('phoneGlare');
      const stage = document.querySelector('.hero-stage');
      if (phone && stage && punteroFino && !prefersReducedMotion) {
        stage.addEventListener('pointermove', function (e) {
          const r = stage.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          phone.style.transform = 'rotateY(' + (px * 14).toFixed(2) + 'deg) rotateX(' + (-py * 10).toFixed(2) + 'deg)';
          if (glare) glare.style.setProperty('--glare', (50 + px * 100).toFixed(1) + '%');
        });
        stage.addEventListener('pointerleave', function () {
          phone.style.transform = '';
          if (glare) glare.style.setProperty('--glare', '100%');
        });
      }

      // Botones magnéticos
      if (punteroFino && !prefersReducedMotion) {
        document.querySelectorAll('.magnetic').forEach(function (el) {
          el.addEventListener('pointermove', function (e) {
            const r = el.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            el.style.transform = 'translate(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.3).toFixed(1) + 'px)';
          });
          el.addEventListener('pointerleave', function () { el.style.transform = ''; });
        });
      }

      // Foco de luz que sigue al cursor dentro de las tarjetas
      document.querySelectorAll('.spot').forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
          const r = el.getBoundingClientRect();
          el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          el.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });

      // La cinta de módulos acelera e inclina según la velocidad del scroll
      const ticker = document.querySelector('.ticker-track');
      if (ticker && ticker.getAnimations && !prefersReducedMotion) {
        let ultimoY = window.scrollY, velocidad = 0;
        window.addEventListener('scroll', function () {
          const y = window.scrollY;
          velocidad = Math.min(60, Math.abs(y - ultimoY));
          ultimoY = y;
        }, { passive: true });
        const grupos = ticker.querySelectorAll('.ticker-item');
        let ultimoSkew = 0;
        (function marcha() {
          velocidad *= 0.9;
          const anim = ticker.getAnimations()[0];
          if (anim) anim.playbackRate = 1 + velocidad / 6;
          const skew = Math.round(-Math.min(10, velocidad / 3) * 10) / 10;
          if (skew !== ultimoSkew) {
            grupos.forEach(function (g) { g.style.transform = 'skewX(' + skew + 'deg)'; });
            ultimoSkew = skew;
          }
          requestAnimationFrame(marcha);
        })();
      }
    })();
  
      /* ----------------------------------------------------------------------
         VIDEO: botón grande de reproducir
         ---------------------------------------------------------------------- */
      const videoGroma = document.getElementById('videoGroma');
      const videoPlay = document.getElementById('videoPlay');
      if (videoGroma && videoPlay) {
        const marco = videoGroma.closest('.video-frame');
        videoPlay.addEventListener('click', function () { videoGroma.play(); });
        videoGroma.addEventListener('play', function () { marco.classList.add('en-curso'); });
      }