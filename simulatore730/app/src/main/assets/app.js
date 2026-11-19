/* SPDX-License-Identifier: GPL-3.0-or-later */
/* ---- JS del calcolatore (_custom_js) ---- */
/**
 * Simulatore 730 Precompilato 2026
 * Self-contained IIFE
 */
(function () {
  'use strict';

  /* ---- Helpers ---- */
  function getVal(id) {
    var v = parseFloat(document.getElementById(id).value);
    return isNaN(v) || v < 0 ? 0 : v;
  }

  function fmt(n) {
    return n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---- IRPEF a scaglioni 2026 ---- */
  function calcolaIRPEF(reddito) {
    // Scaglioni IRPEF redditi 2025 (730/2026): 23% fino 28.000, 35% 28.001-50.000, 43% oltre 50.000
    if (reddito <= 0) return 0;
    var imposta = 0;
    if (reddito <= 28000) {
      imposta = reddito * 0.23;
    } else if (reddito <= 50000) {
      imposta = 28000 * 0.23 + (reddito - 28000) * 0.35;
    } else {
      imposta = 28000 * 0.23 + 22000 * 0.35 + (reddito - 50000) * 0.43;
    }
    return imposta;
  }

  /* ---- Detrazione lavoro dipendente (semplificata 2026) ---- */
  function detrazioneLavoroDip(reddito) {
    if (reddito <= 0) return 0;
    if (reddito <= 15000) {
      return 1955;
    } else if (reddito <= 28000) {
      return 1910 + 1190 * ((28000 - reddito) / 13000);
    } else if (reddito <= 50000) {
      return 1910 * ((50000 - reddito) / 22000);
    }
    return 0;
  }

  /* ---- Maggiorazione art. 13, comma 1.1, TUIR: +65 euro fra 25.000 e 35.000 ---- */
  function maggiorazione65(reddito) {
    return (reddito > 25000 && reddito <= 35000) ? 65 : 0;
  }

  /* ---- Ulteriore detrazione lavoro dipendente (art. 1, c. 6, L. 207/2024, redditi 2025) ----
     1.000 euro se il reddito complessivo supera 20.000 ma non 32.000 euro; poi
     1.000 x (40.000 - reddito) / 8.000 fino a 40.000. Non spetta ai pensionati. */
  function ulterioreDetrazione(reddito) {
    if (reddito <= 20000 || reddito > 40000) return 0;
    if (reddito <= 32000) return 1000;
    return 1000 * ((40000 - reddito) / 8000);
  }

  /* ---- Detrazione coniuge a carico ---- */
  function detrazioneConiuge(reddito) {
    if (reddito <= 15000) {
      var d = 800 - 110 * (reddito / 15000);
      return Math.max(d, 690);
    } else if (reddito <= 29000) {
      return 690;
    } else if (reddito <= 29200) {
      return 700;
    } else if (reddito <= 34700) {
      return 710;
    } else if (reddito <= 35000) {
      return 720;
    } else if (reddito <= 35100) {
      return 710;
    } else if (reddito <= 35200) {
      return 700;
    } else if (reddito <= 40000) {
      return 690;
    } else if (reddito <= 80000) {
      return 690 * ((80000 - reddito) / 40000);
    }
    return 0;
  }

  /* ---- Detrazione figli a carico (pre-assegno unico, per figli >21 anni) ---- */
  function detrazioneFigli(reddito, numFigli) {
    if (numFigli <= 0 || reddito <= 0) return 0;
    // 950 per ogni figlio a carico sopra 21 anni (semplificato)
    var base = 950 * numFigli;
    // La soglia sale di 15.000 euro per ogni figlio SUCCESSIVO al primo (art. 12 TUIR)
    var soglia = 95000 + 15000 * (numFigli - 1);
    var coeff = (soglia - reddito) / soglia;
    if (coeff <= 0) return 0;
    return base * coeff;
  }

  /* ---- Calcolo principale ---- */
  function calcola() {
    var redditoDip = getVal('f730-reddito-dip');
    var redditoAltri = getVal('f730-reddito-altri');
    var irpefTrattenuta = getVal('f730-irpef-trattenuta');
    var speseMediche = getVal('f730-spese-mediche');
    var interessiMutuo = Math.min(getVal('f730-interessi-mutuo'), 4000);
    var ristrutturazione = getVal('f730-ristrutturazione');
    var bonusMobili = getVal('f730-bonus-mobili');
    var assicurazione = Math.min(getVal('f730-assicurazione'), 530);
    var donazioni = getVal('f730-donazioni');
    var coniuge = document.getElementById('f730-coniuge').checked;
    var figli = parseInt(document.getElementById('f730-figli').value) || 0;

    var redditoTotale = redditoDip + redditoAltri;
    var irpefLorda = calcolaIRPEF(redditoTotale);

    /* ---- Detrazioni ---- */
    var detrazioni = {};

    // Detrazione lavoro dipendente
    if (redditoDip > 0) {
      detrazioni['Lavoro dipendente'] = Math.round((detrazioneLavoroDip(redditoTotale) + maggiorazione65(redditoTotale)) * 100) / 100;
      var ulteriore = ulterioreDetrazione(redditoTotale);
      if (ulteriore > 0) {
        detrazioni['Ulteriore detrazione (L. 207/2024)'] = Math.round(ulteriore * 100) / 100;
      }
    }

    // Spese mediche 19% (franchigia 129.11)
    if (speseMediche > 129.11) {
      detrazioni['Spese mediche (19%)'] = Math.round((speseMediche - 129.11) * 0.19 * 100) / 100;
    }

    // Interessi mutuo 19%
    if (interessiMutuo > 0) {
      detrazioni['Interessi mutuo (19%)'] = Math.round(interessiMutuo * 0.19 * 100) / 100;
    }

    // Ristrutturazione: spese 2025 al 36%, elevate al 50% per l'abitazione principale
    // (art. 16 D.L. 63/2013), su un massimo di 96.000 euro per unita' immobiliare
    if (ristrutturazione > 0) {
      var abitPrincipale = document.getElementById('f730-ristrutt-principale');
      var perc = (abitPrincipale && abitPrincipale.checked) ? 0.50 : 0.36;
      var spesaRistr = Math.min(ristrutturazione, 96000);
      var rataAnnua = (spesaRistr * perc) / 10;
      detrazioni['Ristrutturazione (' + Math.round(perc * 100) + '% in 10 rate)'] = Math.round(rataAnnua * 100) / 100;
    }

    // Bonus mobili 50% in 10 rate, su un massimo di 5.000 euro (art. 16 c. 2 D.L. 63/2013)
    if (bonusMobili > 0) {
      var rataMobili = (Math.min(bonusMobili, 5000) * 0.50) / 10;
      detrazioni['Bonus mobili (50% in 10 rate)'] = Math.round(rataMobili * 100) / 100;
    }

    // Assicurazione 19%
    if (assicurazione > 0) {
      detrazioni['Assicurazione vita (19%)'] = Math.round(assicurazione * 0.19 * 100) / 100;
    }

    // Donazioni 26%
    if (donazioni > 0) {
      // Tetto di 30.000 euro annui (art. 15, comma 1.1, TUIR)
      detrazioni['Erogazioni liberali (26%)'] = Math.round(Math.min(donazioni, 30000) * 0.26 * 100) / 100;
    }

    // Coniuge
    if (coniuge) {
      detrazioni['Coniuge a carico'] = Math.round(detrazioneConiuge(redditoTotale) * 100) / 100;
    }

    // Figli
    if (figli > 0) {
      detrazioni['Figli a carico'] = Math.round(detrazioneFigli(redditoTotale, figli) * 100) / 100;
    }

    var totDetrazioni = 0;
    for (var k in detrazioni) {
      if (detrazioni.hasOwnProperty(k)) {
        totDetrazioni += detrazioni[k];
      }
    }
    totDetrazioni = Math.round(totDetrazioni * 100) / 100;

    var irpefNetta = Math.max(irpefLorda - totDetrazioni, 0);
    var differenza = irpefTrattenuta - irpefNetta;

    /* ---- Render ---- */
    var resultsEl = document.getElementById('f730-results');
    resultsEl.style.display = '';

    document.getElementById('f730-r-reddito').textContent = '\u20AC ' + fmt(redditoTotale);
    document.getElementById('f730-r-irpef-lorda').textContent = '\u20AC ' + fmt(irpefLorda);
    document.getElementById('f730-r-detrazioni').textContent = '- \u20AC ' + fmt(totDetrazioni);
    document.getElementById('f730-r-irpef-netta').textContent = '\u20AC ' + fmt(irpefNetta);
    document.getElementById('f730-r-trattenuta').textContent = '\u20AC ' + fmt(irpefTrattenuta);

    var heroEl = document.getElementById('f730-result-hero');
    var labelEl = document.getElementById('f730-result-label');
    var valueEl = document.getElementById('f730-result-value');

    heroEl.className = 'f730-calc__result-hero';
    if (differenza >= 0) {
      heroEl.classList.add('f730-calc__result-hero--rimborso');
      labelEl.textContent = 'Rimborso stimato';
      valueEl.textContent = '+ \u20AC ' + fmt(differenza);
    } else {
      heroEl.classList.add('f730-calc__result-hero--debito');
      labelEl.textContent = 'Debito IRPEF';
      valueEl.textContent = '- \u20AC ' + fmt(Math.abs(differenza));
    }

    // Detail list
    var detailList = document.getElementById('f730-detail-list');
    detailList.innerHTML = '';
    for (var key in detrazioni) {
      if (detrazioni.hasOwnProperty(key) && detrazioni[key] > 0) {
        var row = document.createElement('div');
        row.className = 'f730-calc__detail-row';
        row.innerHTML =
          '<span class="f730-calc__detail-row-label">' + key + '</span>' +
          '<span class="f730-calc__detail-row-value">\u20AC ' + fmt(detrazioni[key]) + '</span>';
        detailList.appendChild(row);
      }
    }

    resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---- Init ---- */
  function init() {
    var btn = document.getElementById('f730-calcola');
    if (!btn) return;
    btn.addEventListener('click', calcola);

    // Enter key support
    var inputs = document.querySelectorAll('.f730-calc__input');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('keydown', function (e) {
        if (e.key === 'Enter') calcola();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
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
      Android.share("Stima 730 calcolata con Simulatore 730" + ':\n\n' + text);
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
