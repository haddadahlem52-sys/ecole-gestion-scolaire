'use strict';
(() => {
  const API = '../api/?route=';
  const $ = (id) => document.getElementById(id);
  let currentUser = null;
  let classes = [];

  async function request(route, options = {}) {
    const response = await fetch(API + encodeURIComponent(route).replaceAll('%2F', '/'), {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    let data;
    try { data = await response.json(); } catch { data = {}; }
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }

  function showMessage(target, message, type = 'error') {
    const el = $(target);
    el.className = message ? type : '';
    el.textContent = message || '';
  }

  function showLogin(message = '') {
    $('dashboardView').classList.add('hidden');
    $('loginView').classList.remove('hidden');
    $('headerActions').innerHTML = '';
    showMessage('loginMessage', message, 'error');
  }

  function showDashboard() {
    $('loginView').classList.add('hidden');
    $('dashboardView').classList.remove('hidden');
    $('welcome').textContent = `Welcome, ${currentUser.full_name || currentUser.username}`;
    $('schoolLabel').textContent = currentUser.role === 'admin' ? 'School Director' : currentUser.role;
    $('headerActions').innerHTML = '<button class="secondary" id="logoutButton">Log out</button>';
    $('logoutButton').addEventListener('click', logout);
  }

  async function loadDashboard() {
    const [summaryData, classData, studentData] = await Promise.all([
      request('/dashboard/summary'), request('/classes'), request('/students')
    ]);
    const summary = summaryData.summary || {};
    classes = classData.classes || [];
    const students = studentData.students || [];
    $('studentCount').textContent = summary.students ?? students.length;
    $('classCount').textContent = summary.classes ?? classes.length;
    $('revenue').textContent = `${Number(summary.revenue || 0).toLocaleString()} DT`;
    $('classesBody').innerHTML = classes.length ? classes.map(c => `<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.level || '—')}</td><td>${Number(c.capacity || 0)}</td></tr>`).join('') : '<tr><td colspan="3" class="empty">No classes yet.</td></tr>';
    $('studentsBody').innerHTML = students.length ? students.map(s => `<tr><td>${escapeHtml(s.student_number)}</td><td>${escapeHtml(s.full_name)}</td><td>${s.class_id ?? '—'}</td></tr>`).join('') : '<tr><td colspan="3" class="empty">No students yet.</td></tr>';
    $('studentClass').innerHTML = '<option value="">No class</option>' + classes.map(c => `<option value="${Number(c.id)}">${escapeHtml(c.name)}</option>`).join('');
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  async function login(event) {
    event.preventDefault();
    showMessage('loginMessage', 'Signing in…', 'success');
    const form = new FormData(event.currentTarget);
    try {
      const result = await request('/auth/login', { method: 'POST', body: JSON.stringify({ login: String(form.get('login')).trim(), password: form.get('password') }) });
      currentUser = result.user;
      if (!currentUser || currentUser.role !== 'admin') {
        await request('/auth/logout', { method: 'POST', body: '{}' });
        currentUser = null;
        throw new Error('This portal currently supports school director accounts. Use the Super Admin dashboard for global administration.');
      }
      showDashboard();
      await loadDashboard();
    } catch (error) {
      showLogin(error.message);
    }
  }

  async function logout() {
    try { await request('/auth/logout', { method: 'POST', body: '{}' }); }
    catch (error) { console.error(error); }
    currentUser = null;
    $('loginForm').reset();
    showLogin('You have been signed out.');
  }

  async function createClass(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    payload.capacity = Number(payload.capacity);
    try {
      await request('/classes', { method: 'POST', body: JSON.stringify(payload) });
      event.currentTarget.reset();
      event.currentTarget.elements.school_year.value = '2026-2027';
      event.currentTarget.elements.capacity.value = 25;
      showMessage('classMessage', 'Class created successfully.', 'success');
      await loadDashboard();
    } catch (error) { showMessage('classMessage', error.message); }
  }

  async function createStudent(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    if (!payload.class_id) delete payload.class_id; else payload.class_id = Number(payload.class_id);
    if (!payload.birth_date) delete payload.birth_date;
    try {
      await request('/students', { method: 'POST', body: JSON.stringify(payload) });
      event.currentTarget.reset();
      showMessage('studentMessage', 'Student created successfully.', 'success');
      await loadDashboard();
    } catch (error) { showMessage('studentMessage', error.message); }
  }

  async function restoreSession() {
    try {
      const result = await request('/auth/me');
      if (result.user && result.user.role === 'admin') {
        currentUser = result.user;
        showDashboard();
        await loadDashboard();
        return;
      }
    } catch { /* No active session; show login. */ }
    showLogin();
  }

  $('loginForm').addEventListener('submit', login);
  $('classForm').addEventListener('submit', createClass);
  $('studentForm').addEventListener('submit', createStudent);
  restoreSession();
})();
