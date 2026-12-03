(function () {
  'use strict';

  // ===== Navbar scroll state =====
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  const links = navLinks ? navLinks.querySelectorAll('a') : [];

  const onScroll = () => {
    if (!navbar) return;
    if (window.scrollY > 30) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ===== Mobile menu (clavier + focus) =====
  if (navToggle && navLinks) {
    const setMenu = (open, returnFocus) => {
      navLinks.classList.toggle('is-open', open);
      navToggle.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      document.body.classList.toggle('menu-open', open);
      if (!open && returnFocus) navToggle.focus();
    };

    const menuFocusables = () => [].concat(
      Array.prototype.slice.call(navLinks.querySelectorAll('a')),
      [navToggle]
    );

    navToggle.addEventListener('click', () => {
      setMenu(!navLinks.classList.contains('is-open'));
    });

    links.forEach(link => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (e) => {
      const open = navLinks.classList.contains('is-open');
      if (!open) return;

      if (e.key === 'Escape') {
        setMenu(false, true);
        return;
      }

      if (e.key === 'Tab') {
        const items = menuFocusables();
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && navLinks.classList.contains('is-open')) setMenu(false);
    });
  }

  // ===== Active link highlighting via IntersectionObserver =====
  const sections = document.querySelectorAll('main section[id]');
  const linkMap = {};
  links.forEach(l => {
    const id = (l.getAttribute('href') || '').replace('#', '');
    if (id) linkMap[id] = l;
  });

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          const id = entry.target.id;
          if (linkMap[id]) linkMap[id].classList.add('active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(s => sectionObserver.observe(s));
  }

  // ===== Reveal on scroll =====
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = el.dataset.delay || (i * 80);
          setTimeout(() => el.classList.add('is-visible'), delay);
          obs.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(el => revealObserver.observe(el));
    window.__revealsReady = true;
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
    window.__revealsReady = true;
  }

  // ===== Contact form =====
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');

  if (form) {
    const validators = {
      firstname: v => v.trim().length >= 2 || 'Veuillez entrer votre prénom (2 caractères min).',
      lastname:  v => v.trim().length >= 2 || 'Veuillez entrer votre nom (2 caractères min).',
      email:     v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Adresse email invalide.',
      phone:     v => /^[+0-9 ().-]{7,}$/.test(v.trim()) || 'Numéro de téléphone invalide.',
      subject:   v => v !== '' || 'Veuillez choisir un service.',
      message:   v => v.trim().length >= 10 || 'Message trop court (10 caractères min).'
    };

    const errorEl = name => form.querySelector('[data-error-for="' + name + '"]');
    const fieldEl = name => form.elements[name];

    const setError = (name, msg) => {
      const el = errorEl(name);
      if (el) el.textContent = msg || '';
      const field = fieldEl(name);
      if (field) {
        if (msg) field.setAttribute('aria-invalid', 'true');
        else field.removeAttribute('aria-invalid');
      }
    };

    const showStatus = (kind, msg) => {
      if (!status) return;
      status.className = 'form-status is-visible' + (kind ? ' ' + kind : '');
      status.textContent = msg;
    };

    Object.keys(validators).forEach(name => {
      const field = fieldEl(name);
      if (!field) return;
      field.addEventListener('blur', () => {
        const result = validators[name](field.value);
        setError(name, result === true ? '' : result);
      });
      field.addEventListener('input', () => setError(name, ''));
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      let firstInvalid = null;
      Object.keys(validators).forEach(name => {
        const field = fieldEl(name);
        if (!field) return;
        const result = validators[name](field.value);
        if (result === true) {
          setError(name, '');
        } else {
          setError(name, result);
          if (!firstInvalid) firstInvalid = field;
        }
      });

      if (firstInvalid) {
        showStatus('error', 'Veuillez corriger les erreurs ci-dessus.');
        firstInvalid.focus();
        return;
      }

      const submitBtn = form.querySelector('.form-submit');
      const firstname = form.elements.firstname.value.trim();

      if (submitBtn) submitBtn.disabled = true;
      showStatus('', 'Envoi en cours…');

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' }
        });

        if (!response.ok) throw new Error('HTTP ' + response.status);

        form.reset();
        showStatus('success', 'Merci ' + firstname + ' ! Votre message a bien été envoyé. Nous vous répondrons rapidement.');
        if (status) status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch (err) {
        showStatus('error', "L'envoi a échoué. Réessayez dans un instant ou appelez-nous au 0455 18 96 94.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // ===== Services mobile carousel dots =====
  const servicesGrid = document.querySelector('.services-grid');
  const servicesDots = document.getElementById('services-dots');
  if (servicesGrid && servicesDots) {
    const cards = Array.from(servicesGrid.querySelectorAll('.service-card'));
    cards.forEach((card, i) => {
      const titleEl = card.querySelector('h3');
      const title = titleEl ? titleEl.textContent.trim() : 'service ' + (i + 1);

      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'services-dot';
      dot.setAttribute('aria-label', 'Voir le service : ' + title);
      dot.addEventListener('click', () => {
        card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
      servicesDots.appendChild(dot);
    });

    const dots = Array.from(servicesDots.children);
    const setActive = (idx) => {
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === idx);
        if (i === idx) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    };
    setActive(0);

    if ('IntersectionObserver' in window) {
      const cardObserver = new IntersectionObserver((entries) => {
        let best = null;
        entries.forEach(entry => {
          if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry;
        });
        if (best && best.isIntersecting) {
          setActive(cards.indexOf(best.target));
        }
      }, { root: servicesGrid, threshold: [0.5, 0.75, 1] });

      cards.forEach(c => cardObserver.observe(c));
    }
  }

  // ===== Réalisations : 3 photos sur mobile + « afficher plus » =====
  const realGrid = document.getElementById('realisations-grid');
  const moreWrap = document.querySelector('.realisations-more-wrap');
  const moreBtn = document.getElementById('realisations-more');

  if (realGrid && moreWrap && moreBtn) {
    const mq = window.matchMedia('(max-width: 768px)');

    const applyCollapse = () => {
      const shouldCollapse = mq.matches && !realGrid.dataset.expanded;
      realGrid.classList.toggle('is-collapsed', shouldCollapse);
      moreWrap.classList.toggle('is-shown', shouldCollapse);
      if (!shouldCollapse) moreBtn.setAttribute('aria-expanded', 'true');
    };

    applyCollapse();

    moreBtn.addEventListener('click', () => {
      realGrid.dataset.expanded = 'true';
      realGrid.classList.remove('is-collapsed');
      moreWrap.classList.remove('is-shown');
      moreBtn.setAttribute('aria-expanded', 'true');
      realGrid.querySelectorAll('.realisation-card').forEach(card => card.classList.add('is-visible'));
    });

    if (mq.addEventListener) mq.addEventListener('change', applyCollapse);
    else mq.addListener(applyCollapse);
  }

  // ===== Galeries par service (lightbox) =====
  const lightbox = document.getElementById('lightbox');

  if (lightbox) {
    const lbImg = document.getElementById('lightbox-img');
    const lbTitle = document.getElementById('lightbox-title');
    const lbCount = document.getElementById('lightbox-count');
    const lbClose = lightbox.querySelector('.lightbox-close');
    const lbPrev = lightbox.querySelector('.lightbox-prev');
    const lbNext = lightbox.querySelector('.lightbox-next');
    const lbFigure = lightbox.querySelector('.lightbox-figure');

    let slides = [];
    let slideIndex = 0;
    let lastFocus = null;

    const renderSlide = () => {
      const slide = slides[slideIndex];
      if (!slide) return;
      lbImg.src = slide.src;
      lbImg.alt = slide.alt;
      const multi = slides.length > 1;
      lbPrev.hidden = !multi;
      lbNext.hidden = !multi;
      lbCount.textContent = multi ? (slideIndex + 1) + ' / ' + slides.length : '';
    };

    const openGallery = (slug, trigger) => {
      const gallery = document.querySelector('.service-gallery[data-service="' + slug + '"]');
      if (!gallery) return;

      slides = Array.prototype.map.call(gallery.querySelectorAll('img'), img => ({
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt') || ''
      }));
      if (!slides.length) return;

      slideIndex = 0;
      lastFocus = trigger || null;
      lbTitle.textContent = gallery.dataset.title || '';
      renderSlide();
      lightbox.hidden = false;
      document.body.classList.add('lightbox-open');
      lbClose.focus();
    };

    const closeGallery = () => {
      lightbox.hidden = true;
      document.body.classList.remove('lightbox-open');
      lbImg.removeAttribute('src');
      if (lastFocus) lastFocus.focus();
    };

    const goToSlide = (dir) => {
      if (slides.length < 2) return;
      slideIndex = (slideIndex + dir + slides.length) % slides.length;
      renderSlide();
    };

    document.querySelectorAll('[data-gallery]').forEach(trigger => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        openGallery(trigger.getAttribute('data-gallery'), trigger);
      });
    });

    lbClose.addEventListener('click', closeGallery);
    lbPrev.addEventListener('click', () => goToSlide(-1));
    lbNext.addEventListener('click', () => goToSlide(1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeGallery();
    });

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;

      if (e.key === 'Escape') { closeGallery(); return; }
      if (e.key === 'ArrowLeft') { goToSlide(-1); return; }
      if (e.key === 'ArrowRight') { goToSlide(1); return; }

      if (e.key === 'Tab') {
        const items = [lbClose, lbPrev, lbNext].filter(b => !b.hidden);
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Balayage tactile
    let swipeStartX = null;
    lbFigure.addEventListener('pointerdown', (e) => { swipeStartX = e.clientX; });
    lbFigure.addEventListener('pointerup', (e) => {
      if (swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(dx) > 40) goToSlide(dx < 0 ? 1 : -1);
    });
    lbFigure.addEventListener('pointercancel', () => { swipeStartX = null; });
  }

  // ===== Compare slider (avant / après) ====
  document.querySelectorAll('.compare').forEach(initCompare);

  function initCompare(root) {
    const handle = root.querySelector('.compare-handle');
    if (!handle) return;

    let dragging = false;

    const setPos = (pct) => {
      const clamped = Math.max(0, Math.min(100, pct));
      root.style.setProperty('--compare-pos', clamped + '%');
      handle.setAttribute('aria-valuenow', String(Math.round(clamped)));
    };

    const posFromEvent = (e) => {
      const rect = root.getBoundingClientRect();
      const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
      return (x / rect.width) * 100;
    };

    const onDown = (e) => {
      dragging = true;
      root.classList.add('is-dragging');
      try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!dragging) return;
      setPos(posFromEvent(e));
      e.preventDefault();
    };

    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('is-dragging');
      try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    // Drag only when finger/mouse is on the handle — leaves the image free for page scroll on mobile.
    handle.addEventListener('pointerdown', onDown);
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);

    // Keyboard accessibility
    handle.addEventListener('keydown', (e) => {
      const current = parseFloat(getComputedStyle(root).getPropertyValue('--compare-pos')) || 50;
      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft')  { setPos(current - step); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setPos(current + step); e.preventDefault(); }
      if (e.key === 'Home')       { setPos(0);   e.preventDefault(); }
      if (e.key === 'End')        { setPos(100); e.preventDefault(); }
    });
  }
})();
