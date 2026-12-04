if (requireLogin('invigilator')) init();

function textCell(tr, text) {
  const td = document.createElement('td');
  td.textContent = text;            // textContent, never innerHTML (XSS)
  tr.appendChild(td);
}

async function setStatus(id, status) {
  const msg = document.getElementById('dutyMsg');
  try {
    await api('/assignments/' + id, { method: 'PATCH', body: JSON.stringify({ status }) });
    showMsg(msg, 'Duty ' + status, true);
    loadDuties();                   // refreshes the table without reloading the page
  } catch (err) { showMsg(msg, err.message, false); }
}

async function loadDuties() {
  const duties = await api('/assignments/mine');
  const rows = document.getElementById('dutyRows');
  rows.replaceChildren();
  duties.forEach(d => {
    const tr = document.createElement('tr');
    textCell(tr, d.course_code);
    textCell(tr, d.exam_date);
    textCell(tr, d.start_time + '-' + d.end_time);
    textCell(tr, d.venue_name || '');

    const st = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'badge ' + d.status;
    badge.textContent = d.status;
    st.appendChild(badge);
    tr.appendChild(st);
    
    const td = document.createElement('td');
    if (d.status === 'pending') {
      const ok = document.createElement('button');
      ok.textContent = 'Confirm';
      ok.addEventListener('click', () => setStatus(d.id, 'confirmed'));
      const no = document.createElement('button');
      no.textContent = 'Decline';
      no.className = 'danger';
      no.addEventListener('click', () => setStatus(d.id, 'declined'));
      td.append(ok, no);
    }
    tr.appendChild(td);
    rows.appendChild(tr);
  });
}

async function loadAvailability() {
  const list = await api('/availability');
  const rows = document.getElementById('availRows');
  rows.replaceChildren();
  list.forEach(a => {
    const tr = document.createElement('tr');
    textCell(tr, a.unavailable_date);
    textCell(tr, a.reason || '');
    rows.appendChild(tr);
  });
}

function init() {
  setupHeader();
  loadDuties().catch(() => {});
  loadAvailability().catch(() => {});

  document.getElementById('availForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('availMsg');
    try {
      await api('/availability', {
        method: 'POST',
        body: JSON.stringify({
          unavailable_date: document.getElementById('a_date').value,
          reason: document.getElementById('a_reason').value
        })
      });
      showMsg(msg, 'Date saved', true);
      e.target.reset();
      loadAvailability();
    } catch (err) { showMsg(msg, err.message, false); }
  });
}