// ==========================================================================
// LAZER TECH — bpc.js (Outil interne bpc.html)
// Pré-remplissage URL/collage, sauvegarde complète #bpc= (avec signatures),
// verrouillage signatures, numérotation Google Sheets et nom PDF auto
// ==========================================================================

(() => {
    // Colle ici l'URL de déploiement de ton Apps Script Google Sheets
    const SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyLdW3CjvndhA_IhpbYarLTHSFjuh1kjH5yT1Apj0N4dfCNiS7Xhijkc_xSpnyaVv7m8g/exec';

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
            return parsedUrl;
        } catch (_) {
            const queryPart = trimmed.includes('?') ? trimmed.split('?')[1] : trimmed;
            const params = new URLSearchParams(queryPart);
            if ([...params.keys()].length > 0) {
                const dummy = new URL(window.location.origin + window.location.pathname);
                dummy.search = params.toString();
                return dummy;
            }
            return null;
        }
    };

    // 2. Signatures canvas (souris + tactile iPad) + verrouillage + export/import
    const sigControllers = {};

    const initCanvas = (canvasId) => {
        const canvas = getEl(canvasId);
        if (!canvas) return null;
        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        let drawing = false;
        let locked = false;
        let hasInk = false;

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
            if (locked) return;
            drawing = true;
            hasInk = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            if (e.cancelable) e.preventDefault();
        };

        const move = (e) => {
            if (!drawing || locked) return;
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

        const setLocked = (state) => {
            locked = Boolean(state);
            canvas.classList.toggle('is-locked', locked);
            const lockBtn = document.querySelector(`[data-lock="${canvasId}"]`);
            if (lockBtn) {
                lockBtn.setAttribute('aria-pressed', String(locked));
                lockBtn.classList.toggle('is-locked', locked);
                lockBtn.textContent = locked ? '🔓 Déverrouiller' : '🔒 Verrouiller';
            }
            const clearBtn = document.querySelector(`[data-clear="${canvasId}"]`);
            if (clearBtn) clearBtn.disabled = locked;
        };

        const clear = () => {
            if (locked) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hasInk = false;
        };

        const toDataUrl = () => {
            if (!hasInk) return '';
            try {
                // PNG léger (transparent) pour garder le lien court
                return canvas.toDataURL('image/png');
            } catch (_) {
                return '';
            }
        };

        const loadDataUrl = (dataUrl) => {
            if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return;
            const img = new Image();
            img.onload = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                hasInk = true;
            };
            img.onerror = () => {
                hasInk = false;
            };
            img.src = dataUrl;
        };

        return { clear, setLocked, isLocked: () => locked, toDataUrl, loadDataUrl };
    };

    sigControllers.sigClient = initCanvas('sigClient');
    sigControllers.sigTech = initCanvas('sigTech');

    document.querySelectorAll('[data-clear]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.clear;
            sigControllers[target]?.clear();
        });
    });

    document.querySelectorAll('[data-lock]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.lock;
            const ctrl = sigControllers[target];
            if (!ctrl) return;
            ctrl.setLocked(!ctrl.isLocked());
        });
    });

    // 3. Sauvegarde / restauration COMPLÈTE dans le hash (#bpc=...)
    const encodeStateToBase64 = (obj) => {
        const json = JSON.stringify(obj);
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        bytes.forEach((b) => (bin += String.fromCharCode(b)));
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };

    const decodeStateFromHash = (hashStr) => {
        const match = (hashStr || '').match(/#bpc=([A-Za-z0-9\-_]+)/);
        if (!match) return null;
        try {
            let b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4) b64 += '=';
            const bin = atob(b64);
            const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
            return JSON.parse(new TextDecoder().decode(bytes));
        } catch (_) {
            return null;
        }
    };

    const collectFullState = () => {
        const fields = {};
        document.querySelectorAll('.bpc-sheet input, .bpc-sheet textarea, .bpc-sheet select').forEach((el) => {
            if (el.type === 'button' || el.type === 'submit') return;
            if (el.id) {
                fields[el.id] = el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value;
            }
        });

        const etatChecks = Array.from(document.querySelectorAll('.bpc-etat-chk'))
            .filter((cb) => cb.checked)
            .map((cb) => cb.value);

        return {
            v: 2,
            fields,
            etatChecks,
            sigs: {
                sigClient: sigControllers.sigClient?.toDataUrl() || '',
                sigTech: sigControllers.sigTech?.toDataUrl() || ''
            },
            locks: {
                sigClient: sigControllers.sigClient?.isLocked() || false,
                sigTech: sigControllers.sigTech?.isLocked() || false
            }
        };
    };

    const applyFullState = (state, sourceLabel = 'BPC complet rechargé') => {
        if (!state || typeof state !== 'object') return false;

        if (state.fields) {
            Object.entries(state.fields).forEach(([id, val]) => {
                const el = getEl(id);
                if (!el) return;
                if (el.type === 'checkbox' || el.type === 'radio') {
                    el.checked = Boolean(val);
                } else {
                    setValue(id, val);
                }
            });
        }

        if (Array.isArray(state.etatChecks)) {
            document.querySelectorAll('.bpc-etat-chk').forEach((cb) => {
                cb.checked = state.etatChecks.includes(cb.value);
            });
        }

        if (state.sigs) {
            sigControllers.sigClient?.loadDataUrl(state.sigs.sigClient);
            sigControllers.sigTech?.loadDataUrl(state.sigs.sigTech);
        }

        if (state.locks) {
            sigControllers.sigClient?.setLocked(state.locks.sigClient);
            sigControllers.sigTech?.setLocked(state.locks.sigTech);
        }

        const statusBadge = getEl('prefillStatus');
        if (statusBadge) {
            statusBadge.textContent = sourceLabel;
            statusBadge.classList.remove('is-hidden');
        }
        return true;
    };

    const buildCurrentLink = () => {
        const state = collectFullState();
        const encoded = encodeStateToBase64(state);
        const url = `${window.location.origin}${window.location.pathname}#bpc=${encoded}`;
        history.replaceState(null, '', `#bpc=${encoded}`);
        return url;
    };

    const applyUrlParams = () => {
        // Priorité au lien complet #bpc=... (contient aussi les signatures)
        const savedState = decodeStateFromHash(window.location.hash);
        if (savedState && applyFullState(savedState, 'BPC complet rechargé')) {
            const pasteInput = getEl('pasteLinkInput');
            if (pasteInput) pasteInput.value = window.location.href;
            return;
        }

        // Sinon pré-remplissage classique depuis declaration.html (?ref=...&nom=...)
        const params = new URLSearchParams(window.location.search);
        if (applyParams(params, 'Pré-rempli depuis le lien')) {
            const pasteInput = getEl('pasteLinkInput');
            if (pasteInput) pasteInput.value = window.location.href;
        }
    };

    // 4. Actions barre d'outils & collage lien
    const triggerPasteApply = () => {
        const pasteInput = getEl('pasteLinkInput');
        const parsed = parsePastedLink(pasteInput?.value);
        if (!parsed) {
            alert('Colle un lien BPC valide (ex. https://lazertech60.fr/bpc.html#bpc=... ou ?ref=LT-...)');
            return;
        }

        const savedState = decodeStateFromHash(parsed.hash);
        if (savedState && applyFullState(savedState, 'BPC complet chargé depuis le lien')) {
            return;
        }

        if (!applyParams(parsed.searchParams, 'Chargé depuis le lien collé')) {
            alert('Aucune donnée trouvée dans ce lien.');
        }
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

    // Numérotation auto + archivage Google Sheets (protégé par code + lien BPC mis à jour)
    getEl('btnGenNumber')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        if (!SHEET_WEBAPP_URL) {
            alert('Renseigne d’abord SHEET_WEBAPP_URL en haut de bpc.js avec l’URL de ton déploiement Google Apps Script.');
            return;
        }

        const code = prompt('Entre ton code secret pour générer un N° de BPC :');
        if (!code || !code.trim()) return;
        const secretToken = code.trim();

        const original = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Attribution...';

        try {
            const currentLink = buildCurrentLink();
            const res = await fetch(SHEET_WEBAPP_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({
                    token: secretToken,
                    client: (getEl('clientNom')?.value || '').trim(),
                    appareil: (getEl('marqueModele')?.value || '').trim(),
                    lien: currentLink
                })
            });
            const data = await res.json();
            if (data?.ok && data?.numero) {
                setValue('refDossier', data.numero);
                const finalLink = buildCurrentLink();

                // Met à jour la colonne E (Lien) dans Archives avec le lien contenant le vrai N° BPC
                fetch(SHEET_WEBAPP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        token: secretToken,
                        action: 'updateLink',
                        numero: data.numero,
                        lien: finalLink
                    })
                }).catch(() => {});

                btn.textContent = `${data.numero} ✓`;
                setTimeout(() => (btn.textContent = original), 2500);
            } else if (data?.error === 'Code incorrect') {
                alert('Code secret incorrect. Aucune ligne créée.');
                btn.textContent = original;
            } else {
                throw new Error('Réponse invalide');
            }
        } catch (_) {
            alert("Impossible d'obtenir le numéro automatique (vérifie la connexion ou l'URL Apps Script).");
            btn.textContent = original;
        } finally {
            btn.disabled = false;
        }
    });

    // 5. Synchronisation propre des <select> et signatures <canvas> à l'impression + nom du PDF
    let printPrepActive = false;
    const defaultTitle = document.title;

    const syncPrintTitle = (enable) => {
        if (!enable) {
            document.title = defaultTitle;
            return;
        }
        const num = (getEl('refDossier')?.value || '').trim();
        if (num && num !== 'BPC-2026-') {
            document.title = num;
        }
    };

    const syncPrintMirrors = (enable) => {
        if (enable && printPrepActive) return;
        if (!enable && !printPrepActive) return;

        syncPrintTitle(enable);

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
        sigControllers.sigClient?.setLocked(false);
        sigControllers.sigTech?.setLocked(false);
        sigControllers.sigClient?.clear();
        sigControllers.sigTech?.clear();
        history.replaceState(null, '', window.location.pathname);
        getEl('prefillStatus')?.classList.add('is-hidden');
        setTodayDate();
    });

    // Initialisation
    setTodayDate();
    applyUrlParams();
})();