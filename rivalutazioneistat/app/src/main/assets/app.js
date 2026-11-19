/* SPDX-License-Identifier: GPL-3.0-or-later */
/* ---- JS del calcolatore (_custom_js) ---- */
document.addEventListener('DOMContentLoaded', function() {
    // Indici ISTAT FOI senza tabacchi - Variazioni percentuali annue (tendenziali)
    // Fonte: ISTAT, esploradati.istat.it (SDMX) - ultimo dato: settembre 2026 (pubblicato 16/10/2026)
    // Aggiornamento: 01/11/2026. Prossimo dato ISTAT (ottobre 2026): meta' novembre 2026
    const indiciFOI = {
        2024: {
            1: 0.8,   // Gennaio 2024
            2: 0.7,   // Febbraio 2024
            3: 1.2,   // Marzo 2024
            4: 0.8,   // Aprile 2024
            5: 0.8,   // Maggio 2024
            6: 0.8,   // Giugno 2024
            7: 1.1,   // Luglio 2024
            8: 0.8,   // Agosto 2024
            9: 0.6,   // Settembre 2024
            10: 0.8,  // Ottobre 2024
            11: 1.2,  // Novembre 2024
            12: 1.1   // Dicembre 2024
        },
        2025: {
            1: 1.3,   // Gennaio 2025
            2: 1.5,   // Febbraio 2025
            3: 1.7,   // Marzo 2025
            4: 1.7,   // Aprile 2025
            5: 1.4,   // Maggio 2025
            6: 1.5,   // Giugno 2025
            7: 1.5,   // Luglio 2025
            8: 1.4,   // Agosto 2025
            9: 1.4,   // Settembre 2025
            10: 1.1,  // Ottobre 2025
            11: 1.0,  // Novembre 2025
            12: 1.1   // Dicembre 2025
        },
        2026: {
            1: 0.8,   // Gennaio 2026
            2: 1.1,   // Febbraio 2026
            3: 1.5,   // Marzo 2026
            4: 2.6,   // Aprile 2026
            5: 3.0,   // Maggio 2026
            6: 2.9,   // Giugno 2026
            7: 2.8,   // Luglio 2026
            8: 3.4,   // Agosto 2026
            9: 4.0,   // Settembre 2026
            10: 5.4   // Ottobre 2026
        }
    };

    const mesiNomi = [
        '', 'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
        'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
    ];

    const form = document.getElementById('formIstatAffitto');
    const toggleAdvanced = document.getElementById('toggleAdvanced');
    const advancedContent = document.getElementById('advancedContent');
    const risultatoDiv = document.getElementById('risultatoIstat');
    const erroreDiv = document.getElementById('erroreIstat');
    const resetBtn = document.getElementById('resetForm');

    // Toggle opzioni avanzate
    if (toggleAdvanced && advancedContent) {
        toggleAdvanced.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const isVisible = advancedContent.style.display !== 'none';
            advancedContent.style.display = isVisible ? 'none' : 'block';
            this.classList.toggle('active', !isVisible);
        });
    }

    // Form submit
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        nascondiErrore();

        const canoneAttuale = parseFloat(document.getElementById('canoneAttuale').value);
        const tipoContratto = parseInt(document.getElementById('tipoContratto').value);
        const meseRiferimento = parseInt(document.getElementById('meseRiferimento').value);
        const annoRiferimento = parseInt(document.getElementById('annoRiferimento').value);
        const indiceManuale = document.getElementById('indiceManuale').value;

        // Validazione
        if (isNaN(canoneAttuale) || canoneAttuale <= 0) {
            mostraErrore('Inserisci un canone di locazione valido.');
            return;
        }

        // Determina l'indice FOI da usare
        let indiceFOI;

        if (indiceManuale && !isNaN(parseFloat(indiceManuale))) {
            indiceFOI = parseFloat(indiceManuale);
        } else {
            // Usa l'indice del mese precedente a quello selezionato (come da prassi)
            let mesePrecedente = meseRiferimento - 1;
            let annoPrecedente = annoRiferimento;

            if (mesePrecedente === 0) {
                mesePrecedente = 12;
                annoPrecedente = annoRiferimento - 1;
            }

            if (indiciFOI[annoPrecedente] && indiciFOI[annoPrecedente][mesePrecedente] !== undefined) {
                indiceFOI = indiciFOI[annoPrecedente][mesePrecedente];
            } else {
                mostraErrore("Dati ISTAT non disponibili per il periodo selezionato. Inserisci l'indice manualmente nelle opzioni avanzate.");
                return;
            }
        }

        // Calcola la variazione effettiva (75% o 100%)
        const variazioneEffettiva = indiceFOI * (tipoContratto / 100);

        // Calcola il nuovo canone
        const aumentoMensile = canoneAttuale * (variazioneEffettiva / 100);
        const nuovoCanone = canoneAttuale + aumentoMensile;
        const aumentoAnnuo = aumentoMensile * 12;

        // Mostra risultati
        document.getElementById('nuovoCanone').textContent = formatCurrency(nuovoCanone);
        document.getElementById('aumentoMensile').textContent = '+' + formatCurrency(aumentoMensile);
        document.getElementById('aumentoAnnuo').textContent = '+' + formatCurrency(aumentoAnnuo);

        // Dettagli
        document.getElementById('dettaglioCanonePrecedente').textContent = formatCurrency(canoneAttuale);
        document.getElementById('dettaglioIndiceFoi').textContent = indiceFOI.toFixed(2) + '%';
        document.getElementById('dettaglioPercentuale').textContent = tipoContratto + '%';
        document.getElementById('dettaglioVariazione').textContent = variazioneEffettiva.toFixed(2) + '%';
        document.getElementById('dettaglioPeriodo').textContent = mesiNomi[meseRiferimento] + ' ' + annoRiferimento;

        risultatoDiv.style.display = 'block';
        risultatoDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Reset
    resetBtn.addEventListener('click', function() {
        risultatoDiv.style.display = 'none';
        nascondiErrore();
        advancedContent.style.display = 'none';
        toggleAdvanced.classList.remove('active');
    });

    function formatCurrency(value) {
        return '€ ' + value.toLocaleString('it-IT', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function mostraErrore(messaggio) {
        document.getElementById('erroreMessaggio').textContent = messaggio;
        erroreDiv.style.display = 'flex';
        risultatoDiv.style.display = 'none';
    }

    function nascondiErrore() {
        erroreDiv.style.display = 'none';
    }

    // Default = mese piu' recente calcolabile: il calcolo usa l'indice del mese
    // precedente a quello selezionato, quindi il mese corrente fallisce finche'
    // ISTAT non pubblica (meta' mese successivo). Derivato da indiciFOI.
    let defMese = new Date().getMonth() + 1;
    let defAnno = new Date().getFullYear();
    const anniFOI = Object.keys(indiciFOI).map(Number).sort(function(a, b) { return b - a; });
    if (anniFOI.length > 0) {
        const ultimoAnno = anniFOI[0];
        const ultimoMese = Math.max.apply(null, Object.keys(indiciFOI[ultimoAnno]).map(Number));
        defMese = ultimoMese + 1;
        defAnno = ultimoAnno;
        if (defMese > 12) { defMese = 1; defAnno = ultimoAnno + 1; }
    }
    document.getElementById('meseRiferimento').value = defMese;
    const annoSelect = document.getElementById('annoRiferimento');
    for (let oi = 0; oi < annoSelect.options.length; oi++) {
        if (parseInt(annoSelect.options[oi].value) === defAnno) { annoSelect.value = defAnno; break; }
    }
});
/* ---- ponte nativo ---- */

/* Ponte verso il nativo. Android e' iniettato da MainActivity (@JavascriptInterface). */
(function () {
  'use strict';
  var hasNative = typeof Android !== 'undefined';

  // Ogni link verso l'esterno esce nel browser di sistema: l'app non naviga il web.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/^https?:/i.test(href)) {
      e.preventDefault();
      if (hasNative) Android.openExternal(href);
    }
  });

  // Il risultato del calcolatore e' condivisibile con la share sheet di Android.
  var btn = document.getElementById('cg-share');
  if (btn) {
    if (!hasNative) btn.hidden = true;
    btn.addEventListener('click', function () {
      var text = collectResult();
      if (!text) {
        btn.textContent = 'Prima esegui un calcolo';
        setTimeout(function () { btn.textContent = 'Condividi risultato'; }, 1800);
        return;
      }
      Android.share("Rivalutazione calcolata con Rivalutazione ISTAT Affitto" + ':\n\n' + text);
    });
  }

  // I calcolatori non espongono un'API comune: si legge il testo dei blocchi di risultato
  // che il tema marca con una di queste classi. Metri Quadri non ha classi: il suo
  // risultato e' <div id="result">, per questo si guarda anche l'id.
  function collectResult() {
    var sel = '.calc3-result, .calc-result, [class*="result"]:not(script):not(style), [id*="result"]:not(script):not(style)';
    var nodes = document.querySelectorAll(sel);
    var parts = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].offsetParent === null) continue;      // non visibile
      var t = (nodes[i].innerText || '').trim();
      if (t && parts.indexOf(t) === -1) parts.push(t);
    }
    return parts.join('\n').slice(0, 1200);
  }
})();
