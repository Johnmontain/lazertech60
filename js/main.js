// Menu mobile (hamburger)
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', isOpen);
        menuToggle.textContent = isOpen ? '✕' : '☰';
    });

    // Ferme le menu quand on clique sur un lien sur mobile
    navMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('is-open');
            menuToggle.setAttribute('aria-expanded', 'false');
            menuToggle.textContent = '☰';
        });
    });
}

// Mise à jour automatique de l'année dans le footer
const yearSpan = document.getElementById('currentYear');
if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
}

// Retour visuel & anti-double-clic sur les formulaires (après validation native)
document.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!form.checkValidity()) return;

        const submitBtn = form.querySelector('button[type="submit"]');
        if (!submitBtn) return;

        if (form.dataset.submitting === 'true') {
            event.preventDefault();
            return;
        }

        form.dataset.submitting = 'true';
        submitBtn.setAttribute('aria-busy', 'true');
        submitBtn.style.pointerEvents = 'none';
        submitBtn.style.opacity = '0.75';
        submitBtn.textContent = 'Envoi en cours...';
    });
});

// Flèches de défilement sur le carrousel d'avis
document.querySelectorAll('.reviews-carousel-wrap').forEach((wrap) => {
    const track = wrap.querySelector('.reviews-carousel');
    const prevBtn = wrap.querySelector('[data-carousel-prev]');
    const nextBtn = wrap.querySelector('[data-carousel-next]');
    if (!track || !prevBtn || !nextBtn) return;

    const getStep = () => {
        const card = track.querySelector('.review-item');
        if (!card) return 360;
        const gap = parseFloat(getComputedStyle(track).gap) || 16;
        return card.getBoundingClientRect().width + gap;
    };

    const updateButtons = () => {
        const maxScroll = track.scrollWidth - track.clientWidth - 2;
        prevBtn.disabled = track.scrollLeft <= 2;
        nextBtn.disabled = track.scrollLeft >= maxScroll;
        prevBtn.style.opacity = prevBtn.disabled ? '0.35' : '1';
        nextBtn.style.opacity = nextBtn.disabled ? '0.35' : '1';
    };

    prevBtn.addEventListener('click', () => {
        track.scrollBy({ left: -getStep(), behavior: 'smooth' });
    });

    nextBtn.addEventListener('click', () => {
        track.scrollBy({ left: getStep(), behavior: 'smooth' });
    });

    track.addEventListener('scroll', updateButtons, { passive: true });
    window.addEventListener('resize', updateButtons, { passive: true });
    updateButtons();
});

// Filtres & Tout développer/réduire sur la FAQ
const faqSection = document.getElementById('faq');
if (faqSection) {
    const filterButtons = faqSection.querySelectorAll('[data-faq-filter]');
    const faqItems = Array.from(faqSection.querySelectorAll('.faq-item'));
    const toggleAllBtn = faqSection.querySelector('[data-faq-toggle-all]');

    const syncToggleLabel = () => {
        if (!toggleAllBtn) return;
        const visibleItems = faqItems.filter((item) => !item.classList.contains('is-hidden'));
        const allOpen = visibleItems.length > 0 && visibleItems.every((item) => item.open);
        toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
        toggleAllBtn.textContent = allOpen ? 'Tout réduire' : 'Tout développer';
    };

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const category = btn.dataset.faqFilter;
            filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));

            faqItems.forEach((item) => {
                const matches = category === 'all' || item.dataset.faqCat === category;
                item.classList.toggle('is-hidden', !matches);
            });

            syncToggleLabel();
        });
    });

    if (toggleAllBtn) {
        toggleAllBtn.addEventListener('click', () => {
            const visibleItems = faqItems.filter((item) => !item.classList.contains('is-hidden'));
            const shouldOpen = !visibleItems.every((item) => item.open);
            visibleItems.forEach((item) => {
                item.open = shouldOpen;
            });
            syncToggleLabel();
        });
    }

    faqItems.forEach((item) => {
        item.addEventListener('toggle', syncToggleLabel);
    });
}