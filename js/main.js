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

// Contrôle du nombre maximum de fichiers (ex. 1 à 3 photos sur declaration.html)
document.querySelectorAll('input[type="file"][data-max-files]').forEach((input) => {
    const maxFiles = parseInt(input.dataset.maxFiles, 10) || 3;
    input.addEventListener('change', () => {
        if (input.files.length > maxFiles) {
            alert(`Vous pouvez joindre au maximum ${maxFiles} photos.`);
            input.value = '';
        }
    });
});

// Retour visuel & anti-double-clic sur les formulaires (après validation native)
document.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!form.checkValidity()) return;

        // Pour les formulaires envoi postal avec Stripe, le handler dédié gère l'état
        if (form.hasAttribute('data-stripe-postal-url')) {
            const modeSelect = form.querySelector('select[name="Mode_Prise_En_Charge"]');
            const weightSelect = form.querySelector('select[name="Colis_Poids_Max"]');
            const weightTier = weightSelect ? weightSelect.value : '';
            if (modeSelect && modeSelect.value === 'Envoi postal' && (weightTier === '2kg' || weightTier === '5kg')) {
                return;
            }
        }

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

// Redirection conditionnelle Stripe sur declaration.html (tranches de poids)
document.querySelectorAll('form[data-stripe-postal-url]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
        const modeSelect = form.querySelector('select[name="Mode_Prise_En_Charge"]');
        const subjectInput = form.querySelector('input[name="subject"]');

        if (!form.checkValidity()) return;

        const isPostal = modeSelect && modeSelect.value === 'Envoi postal';
        const modeTag = isPostal ? 'POSTAL' : 'ATELIER';
        const clientName = (form.querySelector('[name="Nom_Prenom_Societe"]')?.value || '').trim();
        const model = (form.querySelector('[name="Marque_Modele"]')?.value || '').trim();
        const need = (form.querySelector('[name="Prestation_Demandee"]')?.value || '').trim();
        const computedSubject = `[${modeTag}] BPC — ${clientName || 'Client'} (${model || 'Matériel'} · ${need})`;

        if (subjectInput) {
            subjectInput.value = computedSubject;
        }

        const redirectInput = form.querySelector('input[name="redirect"]');

        if (!isPostal) {
            if (redirectInput) {
                redirectInput.value = 'https://lazertech60.fr/merci.html?type=atelier';
            }
            return; // Dépôt atelier : envoi classique vers merci.html?type=atelier
        }

        const weightTier = form.querySelector('select[name="Colis_Poids_Max"]')?.value || '';
        const stripeLightUrl = form.dataset.stripePostalUrl;
        const stripeMidUrl =
            form.getAttribute('data-stripe-postal-2-5kg-url') ||
            form.dataset.stripePostal25KgUrl ||
            form.dataset.stripePostal25kgUrl;

        let targetStripeUrl = '';
        let tierLabel = 'Sur devis (> 5 kg)';

        if (weightTier === '2kg' && stripeLightUrl && stripeLightUrl.startsWith('http')) {
            targetStripeUrl = stripeLightUrl;
            tierLabel = 'Forfait postal ≤ 2 kg (45 €)';
        } else if (weightTier === '5kg' && stripeMidUrl && stripeMidUrl.startsWith('http')) {
            targetStripeUrl = stripeMidUrl;
            tierLabel = 'Forfait postal 2–5 kg (59 €)';
        }

        // Si > 5 kg ou lien Stripe non configuré : redirection vers devis-postal
        if (!targetStripeUrl) {
            if (redirectInput) {
                redirectInput.value = 'https://lazertech60.fr/merci.html?type=devis-postal';
            }
            if (subjectInput) {
                subjectInput.value = `[POSTAL - DEVIS] BPC — ${clientName || 'Client'} (${model || 'Matériel'} · ${tierLabel})`;
            }
            return;
        }

        event.preventDefault();

        if (form.dataset.submitting === 'true') return;
        form.dataset.submitting = 'true';

        const submitBtn = form.querySelector('button[type="submit"]');
        const emailInput = form.querySelector('input[name="Email"]');
        const clientEmail = emailInput ? emailInput.value.trim() : '';
        const refCode = 'LT-' + Math.floor(1000 + Math.random() * 9000);

        const formData = new FormData(form);
        formData.set('Reference_Dossier', refCode);
        formData.set('Tranche_Poids_Postal', tierLabel);
        formData.set('Statut_Paiement', `En attente de paiement Stripe (${tierLabel})`);
        formData.set('subject', `Nouvelle déclaration POSTALE [${refCode}] — ${tierLabel}`);

        if (submitBtn) {
            submitBtn.setAttribute('aria-busy', 'true');
            submitBtn.style.pointerEvents = 'none';
            submitBtn.style.opacity = '0.75';
            submitBtn.textContent = 'Redirection vers le paiement...';
        }

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: formData,
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) throw new Error('Erreur Web3Forms');

            const url = new URL(targetStripeUrl);
            url.searchParams.set('client_reference_id', refCode);
            if (clientEmail) {
                url.searchParams.set('prefilled_email', clientEmail);
            }

            window.location.href = url.toString();
        } catch (err) {
            alert("L'envoi de la déclaration a échoué. Vérifiez votre connexion et réessayez.");
            form.dataset.submitting = 'false';
            if (submitBtn) {
                submitBtn.removeAttribute('aria-busy');
                submitBtn.style.pointerEvents = '';
                submitBtn.style.opacity = '';
                submitBtn.textContent = 'Envoyer ma déclaration';
            }
        }
    });
});

// Adaptation dynamique de merci.html selon l'origine (?type=atelier / ?type=postal / ?type=devis-postal)
const merciTitle = document.getElementById('merciTitle');
if (merciTitle) {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    const merciTag = document.getElementById('merciTag');
    const merciSubtitle = document.getElementById('merciSubtitle');
    const merciCardTitle = document.getElementById('merciCardTitle');
    const merciCardText = document.getElementById('merciCardText');

    if (type === 'postal') {
        if (merciTag) merciTag.textContent = 'Paiement confirmé · Envoi postal';
        merciTitle.textContent = 'Paiement bien reçu et déclaration transmise';
        if (merciSubtitle) {
            merciSubtitle.innerHTML = 'Votre <strong>forfait d\'envoi postal</strong> a bien été réglé et votre dossier est enregistré.';
        }
        if (merciCardTitle) merciCardTitle.textContent = 'Prochaine étape : votre étiquette Colissimo';
        if (merciCardText) {
            merciCardText.textContent = 'Je prépare votre bon d\'envoi Colissimo ainsi que les conseils d\'emballage. Vous les recevrez par email sous 24h ouvrées à l\'adresse indiquée dans votre déclaration.';
        }
    } else if (type === 'devis-postal') {
        if (merciTag) merciTag.textContent = 'Demande enregistrée · Colis > 5 kg';
        merciTitle.textContent = 'Votre demande de devis postal est bien transmise';
        if (merciSubtitle) {
            merciSubtitle.innerHTML = 'Votre déclaration pour un <strong>colis de plus de 5 kg</strong> a bien été enregistrée sur contact@lazertech60.fr.';
        }
        if (merciCardTitle) merciCardTitle.textContent = 'Prochaine étape : votre devis transport';
        if (merciCardText) {
            merciCardText.textContent = 'Je vérifie les dimensions et le poids indiqués pour vous envoyer sous 24h ouvrées un devis précis de transport aller-retour ainsi que le lien de règlement.';
        }
    } else if (type === 'atelier') {
        if (merciTag) merciTag.textContent = 'Dépôt atelier';
        merciTitle.textContent = 'Votre déclaration a bien été transmise';
        if (merciSubtitle) {
            merciSubtitle.innerHTML = 'Votre fiche de prise en charge pour un <strong>dépôt en atelier à Noyon</strong> est bien enregistrée sur contact@lazertech60.fr.';
        }
        if (merciCardTitle) merciCardTitle.textContent = 'Et maintenant ?';
        if (merciCardText) {
            merciCardText.textContent = 'Si vous avez déjà un rendez-vous, présentez-vous simplement avec votre appareil au créneau prévu. Sinon, je vous recontacte sous 24h ouvrées pour convenir du dépôt.';
        }
    }
}

// 1. Pré-sélection de l'objet sur contact.html via ?objet=
const contactObjetSelect = document.querySelector('form[action*="web3forms"] select[name="Objet"]');
if (contactObjetSelect) {
    const requestedObjet = new URLSearchParams(window.location.search).get('objet');
    if (requestedObjet) {
        const normalized = requestedObjet.trim().toLowerCase();
        const match = Array.from(contactObjetSelect.options).find((opt) =>
            opt.value.toLowerCase() === normalized || opt.value.toLowerCase().includes(normalized)
        );
        if (match) contactObjetSelect.value = match.value;
    }
}

// 2. Boutons Copier (email / téléphone)
document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
        const text = btn.dataset.copy;
        if (!text) return;
        const original = btn.textContent;
        try {
            await navigator.clipboard.writeText(text);
            btn.textContent = 'Copié ✓';
            btn.classList.add('is-copied');
            setTimeout(() => {
                btn.textContent = original;
                btn.classList.remove('is-copied');
            }, 2000);
        } catch (_) {
            btn.textContent = text;
        }
    });
});

// 3. Déclaration unique : colis + checklist emballage + rappel tour PC + rappel verrouillage
document.querySelectorAll('form[data-stripe-postal-url]').forEach((form) => {
    const modeSelect = form.querySelector('select[name="Mode_Prise_En_Charge"]');
    const colisBox = form.querySelector('#postalColisFields');
    const prepBox = form.querySelector('#postalPrepBox');
    const lockSelect = form.querySelector('select[name="Verrouillage_Present"]');
    const lockReminder = form.querySelector('#lockReminder');
    const typeSelect = form.querySelector('select[name="Type_Materiel"]');
    const towerBox = form.querySelector('#postalTowerBox');

    const syncPostalBlock = () => {
        if (!modeSelect) return;
        const isPostal = modeSelect.value === 'Envoi postal';

        if (colisBox) {
            colisBox.classList.toggle('is-hidden', !isPostal);
            colisBox.querySelectorAll('[data-postal-required]').forEach((input) => {
                input.required = isPostal;
                if (!isPostal) input.value = '';
            });
        }

        if (prepBox) {
            prepBox.classList.toggle('is-hidden', !isPostal);
            prepBox.querySelectorAll('[data-postal-check]').forEach((cb) => {
                cb.required = isPostal;
                if (!isPostal) cb.checked = false;
            });
        }

        const showTowerNotice = isPostal && typeSelect && typeSelect.value === 'PC Bureau';
        if (towerBox) {
            towerBox.classList.toggle('is-hidden', !showTowerNotice);
            towerBox.querySelectorAll('[data-postal-tower-check]').forEach((cb) => {
                cb.required = showTowerNotice;
                if (!showTowerNotice) cb.checked = false;
            });
        }
    };

    const syncLockReminder = () => {
        if (!lockSelect || !lockReminder) return;
        lockReminder.classList.toggle('is-hidden', !lockSelect.value.startsWith('Oui'));
    };

    modeSelect?.addEventListener('change', syncPostalBlock);
    typeSelect?.addEventListener('change', syncPostalBlock);
    lockSelect?.addEventListener('change', syncLockReminder);
    syncPostalBlock();
    syncLockReminder();
});

// Objet dynamique sur le formulaire de contact
document.querySelectorAll('form[action*="web3forms"]:not([data-stripe-postal-url])').forEach((form) => {
    const subjectInput = form.querySelector('input[name="subject"]');
    const objetSelect = form.querySelector('select[name="Objet"]');
    const nameInput = form.querySelector('input[name="Nom_Prenom"]');
    if (!subjectInput || !objetSelect) return;

    form.addEventListener('submit', () => {
        if (!form.checkValidity()) return;
        const who = (nameInput?.value || 'Client').trim();
        subjectInput.value = `[CONTACT] ${objetSelect.value} — ${who}`;
    });
});

// 4. Autocomplétion d'adresse française (API Adresse data.gouv.fr)
const adresseRueInput = document.getElementById('adresseRue');
const codePostalInput = document.getElementById('codePostal');
const villeCommuneInput = document.getElementById('villeCommune');
const addressSuggestions = document.getElementById('addressSuggestions');

if (adresseRueInput && codePostalInput && villeCommuneInput && addressSuggestions) {
    let addressTimer = null;

    const hideSuggestions = () => {
        addressSuggestions.classList.add('is-hidden');
        addressSuggestions.innerHTML = '';
    };

    adresseRueInput.addEventListener('input', () => {
        const query = adresseRueInput.value.trim();
        clearTimeout(addressTimer);

        if (query.length < 4) {
            hideSuggestions();
            return;
        }

        addressTimer = setTimeout(async () => {
            try {
                const url = `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(query)}&limit=5`;
                const res = await fetch(url);
                if (!res.ok) return;
                const data = await res.json();

                addressSuggestions.innerHTML = '';
                if (!data.features || data.features.length === 0) {
                    hideSuggestions();
                    return;
                }

                data.features.forEach((feature) => {
                    const props = feature.properties;
                    const li = document.createElement('li');
                    li.setAttribute('role', 'option');
                    li.setAttribute('tabindex', '0');
                    li.textContent = props.label;

                    const selectAddress = () => {
                        adresseRueInput.value = props.name || props.label;
                        codePostalInput.value = props.postcode || '';
                        villeCommuneInput.value = props.city || '';
                        hideSuggestions();
                    };

                    li.addEventListener('click', selectAddress);
                    li.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            selectAddress();
                        }
                    });

                    addressSuggestions.appendChild(li);
                });

                addressSuggestions.classList.remove('is-hidden');
            } catch (_) {
                hideSuggestions();
            }
        }, 250);
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.address-autocomplete')) {
            hideSuggestions();
        }
    });
}