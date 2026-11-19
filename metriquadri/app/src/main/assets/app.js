/* SPDX-License-Identifier: GPL-3.0-or-later */
/* ---- JS del calcolatore (_custom_js) ---- */
function addRoom() {
    const roomList = document.getElementById('room-list');
    const div = document.createElement('div');
    div.className = 'room';
    div.style.marginBottom = '15px';
    div.innerHTML = `
      <input type="text" placeholder="Nome area (es. Camera)" class="room-name" style="width: 100%; padding: 10px; margin-bottom: 5px; border: 1px solid #ccc; border-radius: 5px;">
      <div style="display: flex; gap: 10px;">
        <input type="number" placeholder="Lunghezza (m)" class="length" style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 5px;">
        <input type="number" placeholder="Larghezza (m)" class="width" style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 5px;">
      </div>
    `;
    roomList.appendChild(div);
  }

  function calculateTotal() {
    const rooms = document.querySelectorAll('.room');
    let total = 0;
    let details = '';
    rooms.forEach(room => {
      const name = room.querySelector('.room-name').value || 'Area';
      const length = parseFloat(room.querySelector('.length').value);
      const width = parseFloat(room.querySelector('.width').value);
      if (!isNaN(length) && !isNaN(width) && length > 0 && width > 0) {
        const area = length * width;
        total += area;
        details += `${name}: ${area.toFixed(2)} m²<br>`;
      }
    });
    document.getElementById('result').innerHTML = `<strong>Totale: ${total.toFixed(2)} m²</strong><br>${details}`;
  }

  function resetCalculator() {
    document.getElementById('room-list').innerHTML = '';
    addRoom();
    document.getElementById('result').innerHTML = '';
  }

  function exportCSV() {
    const rows = [['Nome Area', 'Lunghezza (m)', 'Larghezza (m)', 'Superficie (m²)']];
    const rooms = document.querySelectorAll('.room');
    rooms.forEach(room => {
      const name = room.querySelector('.room-name').value || 'Area';
      const length = parseFloat(room.querySelector('.length').value);
      const width = parseFloat(room.querySelector('.width').value);
      if (!isNaN(length) && !isNaN(width) && length > 0 && width > 0) {
        const area = length * width;
        rows.push([name, length, width, area.toFixed(2)]);
      }
    });

    let csvContent = rows.map(e => e.join(",")).join("\n");
    let blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    let link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", "calcolo_mq.csv");
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Carica una stanza iniziale al primo avvio
  document.addEventListener("DOMContentLoaded", () => {
    if (!document.querySelector("#room-list .room")) addRoom();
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
      Android.share("Superficie calcolata con Calcolatore Metri Quadri" + ':\n\n' + text);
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
