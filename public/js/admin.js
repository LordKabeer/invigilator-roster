if (requireLogin('admin')) init();

function addRow(tbody, cells) {
  const tr = document.createElement('tr');
  cells.forEach(text => {
    const td = document.createElement('td');
    td.textContent = text;          // safe against XSS
    tr.appendChild(td);
  });
  tbody.appendChild(tr);
  return tr;
}

async function loadVenues() {
  const venues = await api('/venues');
  const rows = document.getElementById('venueRows');
  const select = document.getElementById('venue_id');
  rows.replaceChildren();
  select.replaceChildren();
  venues.forEach(v => {
    addRow(rows, [v.name, v.capacity, v.location || '']);
    const opt = document.createElement('option');
    opt.value = v.id;
    opt.textContent = v.name + ' (' + v.capacity + ')';
    select.appendChild(opt);
  });
}

async function loadExams() {
  const exams = await api('/exams');
  const rows = document.getElementById('examRows');
  rows.replaceChildren();
  exams.forEach(e => {
    const tr = addRow(rows, [e.course_code, e.exam_date, e.start_time + '-' + e.end_time,
      e.student_count, e.venue_name || '']);
    const td = document.createElement('td');
    const btn = document.createElement('button');
    btn.textContent = 'Auto-assign';
    btn.addEventListener('click', () => autoAssign(e.id));
    td.appendChild(btn);
    tr.appendChild(td);
  });
}

async function autoAssign(id) {
  const msg = document.getElementById('assignMsg');
  try {
    const r = await api('/exams/' + id + '/auto-assign', { method: 'POST' });
    const names = r.assigned.map(p => p.full_name).join(', ');
    showMsg(msg, r.message ||
      ('Assigned: ' + names + (r.shortfall ? ' (still short by ' + r.shortfall + ')' : '')), true);
    loadWorkload();
  } catch (err) { showMsg(msg, err.message, false); }
}

async function loadWorkload() {
  const list = await api('/reports/workload');
  const rows = document.getElementById('workloadRows');
  rows.replaceChildren();
  list.forEach(w => addRow(rows, [w.full_name, w.duties]));
}

function init() {
  setupHeader();
  loadVenues().then(loadExams).catch(() => {});
  loadWorkload().catch(() => {});

  document.getElementById('examForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('examMsg');
    try {
      await api('/exams', {
        method: 'POST',
        body: JSON.stringify({
          course_code: document.getElementById('course_code').value,
          exam_date: document.getElementById('exam_date').value,
          start_time: document.getElementById('start_time').value,
          end_time: document.getElementById('end_time').value,
          student_count: Number(document.getElementById('student_count').value),
          venue_id: Number(document.getElementById('venue_id').value)
        })
      });
      showMsg(msg, 'Exam saved', true);
      e.target.reset();
      loadExams();                  // refreshes the list without reloading the page
    } catch (err) { showMsg(msg, err.message, false); }
  });

  document.getElementById('venueForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('venueMsg');
    try {
      await api('/venues', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('v_name').value,
          capacity: Number(document.getElementById('v_capacity').value),
          location: document.getElementById('v_location').value
        })
      });
      showMsg(msg, 'Venue saved', true);
      e.target.reset();
      loadVenues();
    } catch (err) { showMsg(msg, err.message, false); }
  });
}