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