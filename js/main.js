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