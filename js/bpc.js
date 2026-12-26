// ==========================================================================
// LAZER TECH — bpc.js (Outil interne bpc.html)
// Pré-remplissage par URL ou collage de lien, signatures tactiles/souris
// ==========================================================================

(() => {
    const getEl = (id) => document.getElementById(id);

    const setValue = (id, value) => {
        const el = getEl(id);
        if (!el || value === null || value === undefined || value === '') return;

        if (el.tagName === 'SELECT') {
            const exists = Array.from(el.options).some((opt) => opt.value === value);
            if (!exists) {
                const customOpt = document.createElement('option');
                customOpt.value = value;
                customOpt.textContent = value;
                el.appendChild(customOpt);
            }
        }
        el.value = value;
    };

    const setChecked = (id, isChecked) => {
        const el = getEl(id);
        if (!el) return;
        el.checked = Boolean(isChecked);
    };

    const setTodayDate = () => {
        const dateInput = getEl('dateDepot');
        if (dateInput && !dateInput.value) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.value = today;
        }
    };

    // 1. Pré-remplissage depuis un objet URLSearchParams (query string ou lien collé)
    const applyParams = (params, sourceLabel = 'Pré-rempli depuis le lien') => {
        if (!params || [...params.keys()].length === 0) return false;

        setValue('refStripe', params.get('ref'));
        setValue('clientNom', params.get('nom'));
        setValue('modeDepot', params.get('mode'));
        setValue('clientTel', params.get('tel'));
        setValue('clientEmail', params.get('mail'));
        setValue('clientAdresse', params.get('adresse'));
        setValue('typeMateriel', params.get('type'));
        setValue('marqueModele', params.get('modele'));
        setValue('numeroSerie', params.get('sn'));
        setValue('prestation', params.get('prestation'));
        setValue('symptomes', params.get('symptomes'));
        setValue('sauvegarde', params.get('sauvegarde'));
        setValue('verrouillage', params.get('verrouillage'));
        setValue('sigClientName', params.get('sig') || params.get('nom'));

        if (params.get('cgv') === 'Oui') setChecked('chkCgv', true);
        if (params.get('news') === 'Oui') setChecked('chkNewsletter', true);

        const mode = params.get('mode') || '';
        const poids = params.get('poids') || '';
        if (mode === 'Envoi postal') {
            setValue('validationMode', 'Validation à distance (envoi postal)');
            if (poids === '2kg') setChecked('chkPostal45', true);
            if (poids === '5kg') setChecked('chkPostal59', true);
        } else if (mode === 'Dépôt atelier (Oise)') {
            setValue('validationMode', 'Signature sur place (atelier)');
            setChecked('chkDiag29', true);
        }

        const statusBadge = getEl('prefillStatus');
        if (statusBadge) {
            statusBadge.textContent = sourceLabel;
            statusBadge.classList.remove('is-hidden');
        }
        return true;
    };

    const parsePastedLink = (raw) => {
        const trimmed = (raw || '').trim();
        if (!trimmed) return null;

        try {
            const parsedUrl = new URL(trimmed);
            return parsedUrl.searchParams;
        } catch (_) {
            const queryPart = trimmed.includes('?') ? trimmed.split('?')[1] : trimmed;
            const params = new URLSearchParams(queryPart);
            return [...params.keys()].length > 0 ? params : null;
        }
    };

    const applyUrlParams = () => {
        const params = new URLSearchParams(window.location.search);
        if (applyParams(params, 'Pré-rempli depuis le lien')) {
            const pasteInput = getEl('pasteLinkInput');
            if (pasteInput) pasteInput.value = window.location.href;
        }
    };

    // 2. Construire un lien à partir des champs actuels (bouton "Copier le lien")
    const buildCurrentLink = () => {
        const url = new URL(window.location.origin + window.location.pathname);
        const mapping = {
            ref: 'refStripe',
            nom: 'clientNom',
            mode: 'modeDepot',
            tel: 'clientTel',
            mail: 'clientEmail',
            adresse: 'clientAdresse',
            type: 'typeMateriel',
            modele: 'marqueModele',
            sn: 'numeroSerie',
            prestation: 'prestation',
            symptomes: 'symptomes',
            sauvegarde: 'sauvegarde',
            verrouillage: 'verrouillage',
            sig: 'sigClientName'
        };
        Object.entries(mapping).forEach(([param, id]) => {
            const val = (getEl(id)?.value || '').trim();
            if (val) url.searchParams.set(param, val);
        });
        if (getEl('chkCgv')?.checked) url.searchParams.set('cgv', 'Oui');
        if (getEl('chkNewsletter')?.checked) url.searchParams.set('news', 'Oui');
        return url.toString();
    };

    // 3. Signatures canvas (souris + tactile iPad)
    const initCanvas = (canvasId) => {
        const canvas = getEl(canvasId);
        if (!canvas) return null;
        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        let drawing = false;

        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
            const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
            const touch = e.touches && e.touches[0];
            const clientX = touch ? touch.clientX : e.clientX;
            const clientY = touch ? touch.clientY : e.clientY;
            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        };

        const start = (e) => {
            drawing = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            if (e.cancelable) e.preventDefault();
        };

        const move = (e) => {
            if (!drawing) return;
            const pos = getPos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            if (e.cancelable) e.preventDefault();
        };

        const stop = () => {
            if (!drawing) return;
            drawing = false;
            ctx.closePath();
        };

        canvas.addEventListener('mousedown', start);
        canvas.addEventListener('mousemove', move);
        window.addEventListener('mouseup', stop);

        canvas.addEventListener('touchstart', start, { passive: false });
        canvas.addEventListener('touchmove', move, { passive: false });
        window.addEventListener('touchend', stop);

        return () => ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const clearers = {
        sigClient: initCanvas('sigClient'),
        sigTech: initCanvas('sigTech')
    };

    document.querySelectorAll('[data-clear]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.clear;
            if (clearers[target]) clearers[target]();
        });
    });

    // 4. Actions barre d'outils & collage lien
    const triggerPasteApply = () => {
        const pasteInput = getEl('pasteLinkInput');
        const params = parsePastedLink(pasteInput?.value);
        if (!params) {
            alert('Colle un lien BPC valide (ex. https://lazertech60.fr/bpc.html?ref=LT-...)');
            return;
        }
        applyParams(params, 'Chargé depuis le lien collé');
    };

    getEl('btnApplyPaste')?.addEventListener('click', triggerPasteApply);
    getEl('pasteLinkInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            triggerPasteApply();
        }
    });

    getEl('btnClearPaste')?.addEventListener('click', () => {
        const pasteInput = getEl('pasteLinkInput');
        if (pasteInput) {
            pasteInput.value = '';
            pasteInput.focus();
        }
    });

    // 5. Synchronisation propre des <select> et signatures <canvas> à l'impression
    let printPrepActive = false;

    const syncPrintMirrors = (enable) => {
        if (enable && printPrepActive) return;
        if (!enable && !printPrepActive) return;

        document.querySelectorAll('.bpc-sheet select').forEach((sel) => {
            const next = sel.nextElementSibling;
            if (enable) {
                if (next && next.classList.contains('bpc-print-select-mirror')) return;
                const mirror = document.createElement('div');
                mirror.className = 'bpc-print-select-mirror';
                mirror.textContent = sel.options[sel.selectedIndex]?.textContent || '';
                sel.classList.add('bpc-print-hide-select');
                sel.insertAdjacentElement('afterend', mirror);
            } else if (next && next.classList.contains('bpc-print-select-mirror')) {
                next.remove();
                sel.classList.remove('bpc-print-hide-select');
            }
        });

        document.querySelectorAll('.bpc-sig-card canvas').forEach((canvas) => {
            const next = canvas.nextElementSibling;
            if (enable) {
                if (next && next.classList.contains('bpc-print-sig-img')) return;
                const img = document.createElement('img');
                img.className = 'bpc-print-sig-img';
                img.alt = 'Signature';
                try {
                    img.src = canvas.toDataURL('image/png');
                } catch (_) {
                    return;
                }
                canvas.classList.add('bpc-print-hide-canvas');
                canvas.insertAdjacentElement('afterend', img);
            } else if (next && next.classList.contains('bpc-print-sig-img')) {
                next.remove();
                canvas.classList.remove('bpc-print-hide-canvas');
            }
        });

        printPrepActive = enable;
    };

    getEl('btnPrint')?.addEventListener('click', () => {
        syncPrintMirrors(true);
        requestAnimationFrame(() => {
            window.print();
            setTimeout(() => syncPrintMirrors(false), 600);
        });
    });

    window.addEventListener('beforeprint', () => syncPrintMirrors(true));
    window.addEventListener('afterprint', () => syncPrintMirrors(false));

    const printMql = window.matchMedia?.('print');
    if (printMql) {
        const onPrintChange = (e) => syncPrintMirrors(Boolean(e.matches));
        if (typeof printMql.addEventListener === 'function') {
            printMql.addEventListener('change', onPrintChange);
        } else if (typeof printMql.addListener === 'function') {
            printMql.addListener(onPrintChange);
        }
    }

    getEl('btnCopyLink')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const original = btn.textContent;
        const link = buildCurrentLink();
        try {
            await navigator.clipboard.writeText(link);
            btn.textContent = 'Lien copié ✓';
            setTimeout(() => (btn.textContent = original), 2000);
        } catch (_) {
            prompt('Copie ce lien :', link);
        }
    });

    getEl('btnReset')?.addEventListener('click', () => {
        if (!confirm('Réinitialiser tous les champs et les signatures du BPC ?')) return;
        document.querySelectorAll('.bpc-sheet input[type="text"], .bpc-sheet input[type="tel"], .bpc-sheet input[type="email"], .bpc-sheet textarea').forEach((el) => {
            if (el.id === 'refDossier') el.value = 'BPC-2026-';
            else if (el.id === 'sigTechName') el.value = 'David Aiuti — Lazer Tech';
            else el.value = '';
        });
        const dateInput = getEl('dateDepot');
        if (dateInput) dateInput.value = '';
        const modeSel = getEl('modeDepot');
        if (modeSel) modeSel.value = 'Dépôt atelier (Oise)';
        const typeSel = getEl('typeMateriel');
        if (typeSel) typeSel.value = 'Console';
        const prestationSel = getEl('prestation');
        if (prestationSel) prestationSel.value = '';
        const valSel = getEl('validationMode');
        if (valSel) valSel.value = 'Signature sur place (atelier)';
        const pasteInput = getEl('pasteLinkInput');
        if (pasteInput) pasteInput.value = '';
        document.querySelectorAll('.bpc-sheet input[type="checkbox"]').forEach((cb) => {
            cb.checked = false;
        });
        if (clearers.sigClient) clearers.sigClient();
        if (clearers.sigTech) clearers.sigTech();
        getEl('prefillStatus')?.classList.add('is-hidden');
        setTodayDate();
    });

    // Initialisation
    setTodayDate();
    applyUrlParams();
})();