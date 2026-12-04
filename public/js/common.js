function getAuth() {
  return {
    token: sessionStorage.getItem('token'),
    role: sessionStorage.getItem('role'),
    name: sessionStorage.getItem('name')
  };
}

async function api(path, options = {}) {
  const { token } = getAuth();
  const res = await fetch('/api' + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    }
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  if (res.status === 401 && token) {
    sessionStorage.clear();
    location.href = '/';
  }
  if (!res.ok) throw new Error((data && data.error) || 'Request failed');
  return data;
}

function requireLogin(role) {
  const a = getAuth();
  if (!a.token || a.role !== role) { location.href = '/'; return false; }
  return true;
}

function showMsg(el, text, ok) {
  el.textContent = text;            // textContent, never innerHTML (XSS)
  el.className = 'msg ' + (ok ? 'ok' : 'error');
}

function setupHeader() {
  document.getElementById('who').textContent = getAuth().name || '';
  document.getElementById('logout').addEventListener('click', () => {
    sessionStorage.clear();
    location.href = '/';
  });
}