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

        // Les formulaires avec handler dédié gèrent eux-mêmes l'envoi et l'état du bouton
        if (form.hasAttribute('data-stripe-postal-url')) {
            return;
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

// Helpers anti-renvoi après retour Stripe (sessionStorage)
const buildDeclarationDedupKey = (form) => {
    const mode = (form.querySelector('select[name="Mode_Prise_En_Charge"]')?.value || '').trim().toLowerCase();
    const email = (form.querySelector('input[name="Email"]')?.value || '').trim().toLowerCase();
    const model = (form.querySelector('input[name="Marque_Modele"]')?.value || '').trim().toLowerCase();
    return `lt_decl_${mode}_${email}_${model}`;
};

const readSavedDeclaration = (key) => {
    try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (_) {
        return null;
    }
};

const clearDeclarationNotice = (form) => {
    form.querySelectorAll('[data-decl-dedup-notice]').forEach((el) => el.remove());
};

const renderDeclarationNotice = (form, saved, key) => {
    clearDeclarationNotice(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const anchor = submitBtn ? submitBtn.closest('.form-actions') || submitBtn : form.lastElementChild;

    const box = document.createElement('div');
    box.setAttribute('data-decl-dedup-notice', '1');
    box.className = 'form-notice';

    const refText = saved?.ref ? ` (${saved.ref})` : '';
    const msg = document.createElement('p');
    msg.style.margin = '0 0 0.65rem';
    msg.innerHTML = `<strong>Déclaration déjà transmise${refText}.</strong> Pour éviter un doublon, l'envoi automatique est bloqué.`;
    box.appendChild(msg);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.flexWrap = 'wrap';
    actions.style.gap = '0.6rem';
    actions.style.alignItems = 'center';

    if (saved?.stripeUrl) {
        const resumeLink = document.createElement('a');
        resumeLink.href = saved.stripeUrl;
        resumeLink.className = 'btn btn-primary btn-sm';
        resumeLink.textContent = 'Reprendre le paiement Stripe';
        actions.appendChild(resumeLink);
    }

    const forceBtn = document.createElement('button');
    forceBtn.type = 'button';
    forceBtn.className = 'btn btn-secondary btn-sm';
    forceBtn.textContent = 'Envoyer quand même (nouveau dossier)';
    forceBtn.addEventListener('click', () => {
        try {
            sessionStorage.removeItem(key);
        } catch (_) {}
        form.dataset.bypassDedupOnce = 'true';
        clearDeclarationNotice(form);
        form.requestSubmit();
    });
    actions.appendChild(forceBtn);

    box.appendChild(actions);

    if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(box, anchor);
    } else {
        form.appendChild(box);
    }
};

// Redirection conditionnelle Stripe / Web3Forms sur declaration.html + génération lien BPC (#bpc= avec signature)
document.querySelectorAll('form[data-stripe-postal-url]').forEach((form) => {
    ['input[name="Email"]', 'input[name="Marque_Modele"]', 'select[name="Mode_Prise_En_Charge"]'].forEach((selector) => {
        form.querySelector(selector)?.addEventListener('change', () => {
            form.dataset.bypassDedupOnce = 'false';
            clearDeclarationNotice(form);
        });
    });

    // --- Signature manuscrite obligatoire sur declaration.html ---
    const declCanvas = form.querySelector('#declSigCanvas');
    const declClearBtn = form.querySelector('#declSigClear');
    let declHasInk = false;
    let declDrawing = false;

    if (declCanvas) {
        const ctx = declCanvas.getContext('2d');
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const getPos = (e) => {
            const rect = declCanvas.getBoundingClientRect();
            const scaleX = rect.width > 0 ? declCanvas.width / rect.width : 1;
            const scaleY = rect.height > 0 ? declCanvas.height / rect.height : 1;
            const touch = e.touches && e.touches[0];
            const clientX = touch ? touch.clientX : e.clientX;
            const clientY = touch ? touch.clientY : e.clientY;
            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        };

        const start = (e) => {
            declDrawing = true;
            declHasInk = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            if (e.cancelable) e.preventDefault();
        };

        const move = (e) => {
            if (!declDrawing) return;
            const pos = getPos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            if (e.cancelable) e.preventDefault();
        };

        const stop = () => {
            if (!declDrawing) return;
            declDrawing = false;
            ctx.closePath();
        };

        declCanvas.addEventListener('mousedown', start);
        declCanvas.addEventListener('mousemove', move);
        window.addEventListener('mouseup', stop);

        declCanvas.addEventListener('touchstart', start, { passive: false });
        declCanvas.addEventListener('touchmove', move, { passive: false });
        window.addEventListener('touchend', stop);

        declClearBtn?.addEventListener('click', () => {
            ctx.clearRect(0, 0, declCanvas.width, declCanvas.height);
            declHasInk = false;
        });
    }

    form.addEventListener('submit', async (event) => {
        if (!form.checkValidity()) return;

        event.preventDefault();

        if (declCanvas && !declHasInk) {
            alert('Merci de signer dans la zone de signature avant d’envoyer votre déclaration.');
            declCanvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        if (form.dataset.submitting === 'true') return;

        const dedupKey = buildDeclarationDedupKey(form);
        const existingSaved = form.dataset.bypassDedupOnce === 'true' ? null : readSavedDeclaration(dedupKey);
        if (existingSaved) {
            renderDeclarationNotice(form, existingSaved, dedupKey);
            return;
        }

        form.dataset.bypassDedupOnce = 'false';
        clearDeclarationNotice(form);
        form.dataset.submitting = 'true';

        const modeSelect = form.querySelector('select[name="Mode_Prise_En_Charge"]');
        const redirectInput = form.querySelector('input[name="redirect"]');
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.textContent : 'Envoyer ma déclaration';

        const isPostal = modeSelect && modeSelect.value === 'Envoi postal';
        const modeTag = isPostal ? 'POSTAL' : 'ATELIER';
        const clientName = (form.querySelector('[name="Nom_Prenom_Societe"]')?.value || '').trim();
        const model = (form.querySelector('[name="Marque_Modele"]')?.value || '').trim();
        const need = (form.querySelector('[name="Prestation_Demandee"]')?.value || '').trim();
        const computedSubject = `[${modeTag}] BPC — ${clientName || 'Client'} (${model || 'Matériel'} · ${need})`;

        const refCode = 'LT-' + Math.floor(1000 + Math.random() * 9000);
        const bpcLinkInput = form.querySelector('input[name="Lien_BPC"]');
        const adresseRue = (form.querySelector('[name="Adresse_Rue"]')?.value || '').trim();
        const codePostal = (form.querySelector('[name="Code_Postal"]')?.value || '').trim();
        const villeCommune = (form.querySelector('[name="Ville_Commune"]')?.value || '').trim();
        const cpVille = [codePostal, villeCommune].filter(Boolean).join(' ');
        const adresseComplete = [adresseRue, cpVille].filter(Boolean).join(', ');

        const compressSignature = (sourceCanvas) => {
            const tmp = document.createElement('canvas');
            tmp.width = 280;
            tmp.height = 85;
            const tCtx = tmp.getContext('2d');
            tCtx.fillStyle = '#FFFFFF';
            tCtx.fillRect(0, 0, tmp.width, tmp.height);
            tCtx.drawImage(sourceCanvas, 0, 0, tmp.width, tmp.height);
            return tmp.toDataURL('image/jpeg', 0.45);
        };

        const sigDataUrl = declCanvas && declHasInk ? compressSignature(declCanvas) : '';        const sigInput = form.querySelector('#Signature_Client');
        const sigOkInput = form.querySelector('#Signature_Manuscrite_OK');
        if (sigInput) sigInput.value = clientName ? `${clientName} (signé numériquement)` : 'Signé numériquement';
        if (sigOkInput) sigOkInput.value = sigDataUrl ? 'Oui' : 'Non';

        const weightTierVal = isPostal ? (form.querySelector('[name="Colis_Poids_Max"]')?.value || '').trim() : '';
        const modeVal = (modeSelect?.value || '').trim();

        const bpcState = {
            v: 2,
            fields: {
                refStripe: refCode,
                clientNom: clientName,
                modeDepot: modeVal,
                clientTel: (form.querySelector('[name="Telephone"]')?.value || '').trim(),
                clientEmail: (form.querySelector('[name="Email"]')?.value || '').trim(),
                clientAdresse: adresseComplete,
                typeMateriel: (form.querySelector('[name="Type_Materiel"]')?.value || '').trim(),
                marqueModele: model,
                numeroSerie: (form.querySelector('[name="Numero_Serie"]')?.value || '').trim(),
                prestation: need,
                symptomes: (form.querySelector('[name="Symptomes"]')?.value || '').trim(),
                sauvegarde: (form.querySelector('[name="Sauvegarde_Donnees"]')?.value || '').trim(),
                verrouillage: (form.querySelector('[name="Verrouillage_Present"]')?.value || '').trim(),
                sigClientName: clientName,
                chkCgv: Boolean(form.querySelector('[name="Acceptation_CGV_BPC"]')?.checked),
                chkNewsletter: Boolean(form.querySelector('[name="Newsletter_Optin"]')?.checked),
                validationMode: isPostal ? 'Validation à distance (envoi postal)' : 'Signature sur place (atelier)',
                chkPostal45: isPostal && weightTierVal === '2kg',
                chkPostal59: isPostal && weightTierVal === '5kg',
                chkDiag29: !isPostal
            },
            sigs: {
                sigClient: sigDataUrl,
                sigTech: ''
            },
            locks: {
                sigClient: Boolean(sigDataUrl),
                sigTech: false
            }
        };

        const jsonStr = JSON.stringify(bpcState);
        const utf8Bytes = new TextEncoder().encode(jsonStr);
        let binStr = '';
        utf8Bytes.forEach((b) => (binStr += String.fromCharCode(b)));
        const encodedBpc = btoa(binStr).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

        const bpcUrl = new URL('https://lazertech60.fr/bpc.html');
        bpcUrl.hash = `bpc=${encodedBpc}`;
        if (bpcLinkInput) {
            bpcLinkInput.value = bpcUrl.toString();
        }

        const formData = new FormData(form);
        formData.set('Reference_Dossier', refCode);
        formData.set('Lien_BPC', bpcUrl.toString());

        let targetStripeUrl = '';
        let redirectTarget = 'https://lazertech60.fr/merci.html?type=atelier';

        if (!isPostal) {
            redirectTarget = 'https://lazertech60.fr/merci.html?type=atelier';
            formData.set('subject', computedSubject);
            formData.set('Statut_Paiement', 'Dépôt atelier (règlement selon forfait / diagnostic)');
        } else {
            const weightTier = form.querySelector('select[name="Colis_Poids_Max"]')?.value || '';
            const stripeLightUrl = form.dataset.stripePostalUrl;
            const stripeMidUrl = form.getAttribute('data-stripe-postal-2-5kg-url');

            let tierLabel = 'Sur devis (> 5 kg)';
            if (weightTier === '2kg' && stripeLightUrl && stripeLightUrl.startsWith('http')) {
                targetStripeUrl = stripeLightUrl;
                tierLabel = 'Forfait postal ≤ 2 kg (45 €)';
            } else if (weightTier === '5kg' && stripeMidUrl && stripeMidUrl.startsWith('http')) {
                targetStripeUrl = stripeMidUrl;
                tierLabel = 'Forfait postal 2–5 kg (59 €)';
            }

            formData.set('Tranche_Poids_Postal', tierLabel);

            if (targetStripeUrl) {
                formData.set('Statut_Paiement', `En attente de paiement Stripe (${tierLabel})`);
                formData.set('subject', `Nouvelle déclaration POSTALE [${refCode}] — ${tierLabel}`);
            } else {
                redirectTarget = 'https://lazertech60.fr/merci.html?type=devis-postal';
                formData.set('Statut_Paiement', 'Devis postal à transmettre');
                formData.set('subject', `[POSTAL - DEVIS] BPC — ${clientName || 'Client'} (${model || 'Matériel'} · ${tierLabel})`);
            }
        }

        if (redirectInput) {
            redirectInput.value = redirectTarget;
        }

        if (submitBtn) {
            submitBtn.setAttribute('aria-busy', 'true');
            submitBtn.style.pointerEvents = 'none';
            submitBtn.style.opacity = '0.75';
            submitBtn.textContent = targetStripeUrl ? 'Redirection vers le paiement...' : 'Envoi en cours...';
        }

        const emailInput = form.querySelector('input[name="Email"]');
        const clientEmail = emailInput ? emailInput.value.trim() : '';

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: formData,
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) throw new Error('Erreur Web3Forms');

            if (targetStripeUrl) {
                if (submitBtn) {
                    submitBtn.textContent = 'Redirection vers Stripe...';
                }

                const url = new URL(targetStripeUrl);
                url.searchParams.set('client_reference_id', refCode);
                if (clientEmail) {
                    url.searchParams.set('prefilled_email', clientEmail);
                }

                const finalStripeUrl = url.toString();
                try {
                    sessionStorage.setItem(dedupKey, JSON.stringify({ ref: refCode, stripeUrl: finalStripeUrl }));
                } catch (_) {}

                window.location.assign(finalStripeUrl);
                return;
            }

            try {
                sessionStorage.setItem(dedupKey, JSON.stringify({ ref: refCode, stripeUrl: '' }));
            } catch (_) {}

            window.location.assign(redirectTarget);
        } catch (err) {
            alert("L'envoi de la déclaration a échoué. Vérifiez votre connexion et réessayez.");
            form.dataset.submitting = 'false';
            if (submitBtn) {
                submitBtn.removeAttribute('aria-busy');
                submitBtn.style.pointerEvents = '';
                submitBtn.style.opacity = '';
                submitBtn.textContent = originalBtnText;
            }
        }
    });
});

// Réinitialisation propre de l'état bouton au retour arrière (bfcache) + rappel anti-doublon si déjà envoyé
window.addEventListener('pageshow', (event) => {
    const isBackNav = event.persisted || (performance.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward');
    if (!isBackNav) return;

    document.querySelectorAll('form[data-stripe-postal-url]').forEach((form) => {
        form.dataset.submitting = 'false';
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.removeAttribute('aria-busy');
            submitBtn.style.pointerEvents = '';
            submitBtn.style.opacity = '';
            submitBtn.textContent = 'Envoyer ma déclaration';
        }

        const dedupKey = buildDeclarationDedupKey(form);
        const saved = readSavedDeclaration(dedupKey);
        if (saved) {
            renderDeclarationNotice(form, saved, dedupKey);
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
            merciSubtitle.innerHTML = "Votre <strong>forfait d'envoi postal</strong> a bien été réglé et votre dossier est enregistré.";
        }
        if (merciCardTitle) merciCardTitle.textContent = 'Prochaine étape : votre étiquette Colissimo';
        if (merciCardText) {
            merciCardText.textContent = "Je prépare votre bon d'envoi Colissimo ainsi que les conseils d'emballage. Vous les recevrez par email sous 24h ouvrées à l'adresse indiquée dans votre déclaration.";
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