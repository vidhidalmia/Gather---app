const API_BASE = '/api';
let events = [];
let bookings = [];
let categories = [];
let users = [];
let currentUser = null;
let currentPortalMode = 'user';
let isLoginMode = true;
let targetedEventId = null;

function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = nextTheme;
  try { localStorage.setItem('gather-theme', nextTheme); } catch {}
  renderNavbarSystem();
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const encodeHandlerArg = value => encodeURIComponent(String(value)).replace(/'/g, '%27');
const idOf = item => String(item?.id || item?._id || '');
const dateLabel = value => {
  const d = new Date(`${String(value || '').slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? 'Date to be announced' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(d);
};
const timeLabel = value => value ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(`2000-01-01T${value}:00`)) : '';
const moneyLabel = value => value == null || value === '' ? null : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value));
function eventPriceLabel(event) {
  const price = moneyLabel(event.price);
  const fee = moneyLabel(event.bookingFee);
  if (!price && !fee) return 'Price to be announced';
  if (!price) return `Ticket price TBA · booking fee ${fee}`;
  if (!fee) return `Ticket ${price}`;
  return `Ticket ${price} · fee ${fee} · total ${moneyLabel(Number(event.price) + Number(event.bookingFee))}`;
}
function eventLocationLabel(event) {
  return [event.venue, event.city].filter(Boolean).join(' · ') || 'Venue to be announced';
}

async function api(path, options = {}) {
  const method = options.method || 'GET';
  const headers = { ...(options.headers || {}) };
  if (method !== 'GET' && method !== 'HEAD') headers['X-Requested-With'] = 'GatherApp';
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
  } catch {
    throw new Error('Gather cannot reach its server. In the project folder, run npm install and npm run demo, then open http://localhost:5000. Do not open index.html directly.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}

function navigateTo(targetScreen, paramId = null) {
  const guarded = ['bookings', 'profile', 'admin'];
  if (guarded.includes(targetScreen) && !currentUser) targetScreen = 'auth';
  if (targetScreen === 'admin' && currentUser?.role !== 'admin') targetScreen = 'catalog';
  document.querySelectorAll('.app-screen').forEach(screen => screen.classList.remove('active'));
  const screen = document.getElementById(`screen-${targetScreen}`);
  if (!screen) return;
  screen.classList.add('active');
  targetedEventId = targetScreen === 'details' ? paramId : targetedEventId;
  const ready = async () => {
    if (targetScreen === 'catalog' || targetScreen === 'details') await loadPublicData();
    if (targetScreen === 'details' && currentUser?.role === 'user') await refreshBookings();
    if (targetScreen === 'catalog') renderCatalogPage();
    if (targetScreen === 'details') renderDetailsPageView();
    if (targetScreen === 'bookings') await renderUserBookingsSection();
    if (targetScreen === 'profile') renderProfileFormFields();
    if (targetScreen === 'contact') {
      document.getElementById('contact-name').value = currentUser?.name || '';
      document.getElementById('contact-email').value = currentUser?.email || '';
    }
    if (targetScreen === 'admin') await renderAdminDashboardSuite();
    renderNavbarSystem();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  ready().catch(showError);
  renderNavbarSystem();
}

function renderNavbarSystem() {
  const navbar = document.getElementById('app-navbar');
  if (!navbar) return;
  const activeScreen = document.querySelector('.app-screen.active')?.id || '';
  const link = (screen, label) => `<span class="nav-item ${activeScreen === `screen-${screen}` ? 'active' : ''}" role="button" tabindex="0" onclick="navigateTo('${screen}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();navigateTo('${screen}')} ">${label}</span>`;
  const darkMode = document.documentElement.dataset.theme === 'dark';
  const themeToggle = `<button class="theme-toggle" id="theme-toggle" type="button" onclick="toggleTheme()" aria-label="Switch to ${darkMode ? 'light' : 'dark'} mode" aria-pressed="${darkMode}">${darkMode ? 'Light mode' : 'Dark mode'}</button>`;
  let navContent;
  if (!currentUser) {
    navContent = `${link('home', 'Home')}${link('catalog', 'Events')}${link('contact', 'Contact')}<span class="nav-item accent-link" role="button" tabindex="0" onclick="forceToAuthMode(true)">Sign in</span>`;
  } else if (currentUser.role === 'admin') {
    navContent = `${link('admin', 'Dashboard')}${link('catalog', 'Events')}${link('contact', 'Contact')}<span class="user-badge">${escapeHtml(currentUser.name)} · Admin</span><button class="logout-btn" onclick="logout()">Sign out</button>`;
  } else {
    navContent = `${link('catalog', 'Discover')}${link('bookings', 'My bookings')}${link('profile', 'Profile')}${link('contact', 'Contact')}<span class="user-badge">${escapeHtml(currentUser.name)}</span><button class="logout-btn" onclick="logout()">Sign out</button>`;
  }
  navbar.innerHTML = `${navContent}${themeToggle}`;
}

function handleLogoClick() {
  if (!currentUser) navigateTo('home');
  else navigateTo(currentUser.role === 'admin' ? 'admin' : 'catalog');
}
function forceToAuthMode(loginFlag) {
  navigateTo('auth');
  swapPortalForm('user');
  if (!loginFlag) toggleAuthMode();
}
function swapPortalForm(portalMode) {
  currentPortalMode = portalMode;
  document.getElementById('choice-user').classList.toggle('active', portalMode === 'user');
  document.getElementById('choice-admin').classList.toggle('active', portalMode === 'admin');
  document.getElementById('auth-form').reset();
  isLoginMode = true;
  const nameInput = document.getElementById('auth-name');
  document.getElementById('name-group').style.display = 'none';
  nameInput.required = false;
  document.getElementById('auth-title').innerText = portalMode === 'admin' ? 'Administrator sign in' : 'Welcome to Gather';
  document.getElementById('auth-submit-btn').innerText = portalMode === 'admin' ? 'Sign in as admin' : 'Sign in';
  document.getElementById('auth-toggle-mode').style.display = portalMode === 'admin' ? 'none' : 'block';
  document.getElementById('auth-toggle-mode').innerText = 'New to Gather? Create an account';
}
function toggleAuthMode() {
  if (currentPortalMode === 'admin') return;
  isLoginMode = !isLoginMode;
  document.getElementById('auth-title').innerText = isLoginMode ? 'Welcome to Gather' : 'Create your Gather account';
  document.getElementById('auth-submit-btn').innerText = isLoginMode ? 'Sign in' : 'Create account';
  document.getElementById('name-group').style.display = isLoginMode ? 'none' : 'block';
  document.getElementById('auth-name').required = !isLoginMode;
  document.getElementById('auth-toggle-mode').innerText = isLoginMode ? 'New to Gather? Create an account' : 'Already have an account? Sign in';
}
async function handleAuthSubmit(event) {
  event.preventDefault();
  if (window.location.protocol === 'file:') {
    showError(new Error('Account actions need the Gather server. Run npm run dev, then open http://localhost:5000.'));
    return;
  }
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const payload = { email, password };
  if (!isLoginMode && currentPortalMode === 'user') payload.name = document.getElementById('auth-name').value.trim();
  const endpoint = isLoginMode || currentPortalMode === 'admin' ? '/login' : '/register';
  const button = document.getElementById('auth-submit-btn');
  button.disabled = true;
  try {
    const result = await api(endpoint, { method: 'POST', body: payload });
    if (currentPortalMode === 'admin' && result.user.role !== 'admin') {
      await api('/logout', { method: 'POST' });
      throw new Error('This account does not have administrator access.');
    }
    currentUser = result.user;
    document.getElementById('auth-form').reset();
    await loadPublicData();
    navigateTo(currentUser.role === 'admin' ? 'admin' : 'catalog');
  } catch (error) { showError(error); }
  finally { button.disabled = false; }
}
async function logout() {
  try { await api('/logout', { method: 'POST' }); }
  catch (error) { console.warn(error.message); }
  currentUser = null;
  bookings = [];
  users = [];
  navigateTo('home');
}

async function loadPublicData() {
  const [eventList, categoryList] = await Promise.all([api('/events'), api('/categories')]);
  events = eventList;
  categories = categoryList;
  populateCategoriesDropdowns();
}
function populateCategoriesDropdowns() {
  const filterSelect = document.getElementById('category-filter');
  const formSelect = document.getElementById('form-category-select');
  if (filterSelect) {
    const selected = filterSelect.value || 'All';
    filterSelect.innerHTML = `<option value="All">All categories</option>${categories.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('')}`;
    if ([...filterSelect.options].some(option => option.value === selected)) filterSelect.value = selected;
  }
  if (formSelect) {
    const selected = formSelect.value;
    formSelect.innerHTML = categories.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');
    if ([...formSelect.options].some(option => option.value === selected)) formSelect.value = selected;
  }
  const citySelect = document.getElementById('city-filter');
  if (citySelect) {
    const selected = citySelect.value || 'All';
    const cities = [...new Set(events.map(event => String(event.city || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    citySelect.innerHTML = `<option value="All">All cities</option>${cities.map(city => `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`).join('')}`;
    if ([...citySelect.options].some(option => option.value === selected)) citySelect.value = selected;
  }
}
function renderCatalogPage() {
  const container = document.getElementById('catalog-page-grid');
  if (!container) return;
  const query = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
  const categorySelect = document.getElementById('category-filter')?.value || 'All';
  const citySelect = document.getElementById('city-filter')?.value || 'All';
  const results = events.filter(event => `${event.title} ${event.description} ${event.category} ${event.venue || ''} ${event.city || ''} ${event.address || ''}`.toLowerCase().includes(query) && (categorySelect === 'All' || event.category === categorySelect) && (citySelect === 'All' || event.city === citySelect));
  if (!results.length) {
    container.innerHTML = '<div class="card empty-state"><h3>No events found</h3><p>Try another search or category, or check back soon.</p></div>';
    return;
  }
  container.innerHTML = results.map(event => {
    const remaining = Math.max(0, Number(event.capacity) - Number(event.booked));
    const time = timeLabel(event.startTime);
    return `<article class="card event-card"><div><span class="tag">${escapeHtml(event.category)}</span><h3>${escapeHtml(event.title)}</h3><p class="event-meta">${escapeHtml(dateLabel(event.date))}${time ? ` · ${escapeHtml(time)}` : ''}</p><p class="event-meta">${escapeHtml(eventLocationLabel(event))}</p><p class="event-description">${escapeHtml(event.description)}</p><p class="event-meta price-meta">${escapeHtml(eventPriceLabel(event))}</p><p class="event-meta">${remaining ? `${remaining} places left` : 'Fully booked'}</p></div><button class="btn btn-secondary" onclick="navigateTo('details','${escapeHtml(idOf(event))}')">Explore event <span aria-hidden="true">→</span></button></article>`;
  }).join('');
}
function renderDetailsPageView() {
  const event = events.find(item => idOf(item) === String(targetedEventId));
  if (!event) {
    document.getElementById('details-view-title').innerText = 'Event not found';
    document.getElementById('details-view-description').innerText = 'This event may have been removed. Browse the latest events instead.';
    document.getElementById('details-view-action-container').innerHTML = '';
    return;
  }
  const remaining = Math.max(0, Number(event.capacity) - Number(event.booked));
  document.getElementById('details-view-category').innerText = event.category;
  document.getElementById('details-view-title').innerText = event.title;
  const time = timeLabel(event.startTime);
  document.getElementById('details-view-date').innerText = `Date: ${dateLabel(event.date)}${time ? ` · ${time}` : ''}`;
  document.getElementById('details-view-location').innerText = `Venue: ${eventLocationLabel(event)}`;
  document.getElementById('details-view-address').innerText = event.address || '';
  document.getElementById('details-view-price').innerText = eventPriceLabel(event);
  document.getElementById('details-view-capacity').innerText = `${event.booked} booked · ${remaining} places available`;
  document.getElementById('details-view-description').innerText = event.description;
  const action = document.getElementById('details-view-action-container');
  if (!currentUser) { action.innerHTML = '<button class="btn" onclick="forceToAuthMode(true)">Sign in to book</button>'; return; }
  if (currentUser.role === 'admin') { action.innerHTML = '<button class="btn btn-secondary" disabled>Admin view</button>'; return; }
  const booking = bookings.find(item => item.eventId === idOf(event) && item.userEmail === currentUser.email);
  if (booking) {
    const badge = booking.status === 'Approved' ? 'status-approved' : booking.status === 'Rejected' ? 'status-rejected' : 'status-pending';
    action.innerHTML = `<p class="event-meta">Your request: <span class="status-badge ${badge}">${escapeHtml(booking.status)}</span></p><button class="btn btn-danger" onclick="cancelBookingFromDetails('${escapeHtml(idOf(booking))}')">Cancel booking</button>`;
  } else if (!remaining) action.innerHTML = '<button class="btn btn-secondary" disabled>Fully booked</button>';
  else action.innerHTML = `<button class="btn" onclick="bookEventFromDetails('${escapeHtml(idOf(event))}')">Book your place</button>`;
}
async function refreshBookings() {
  if (!currentUser) { bookings = []; return; }
  bookings = await api('/bookings');
}
async function bookEventFromDetails(eventId) {
  try {
    await api('/bookings', { method: 'POST', body: { eventId } });
    await Promise.all([loadPublicData(), refreshBookings()]);
    renderDetailsPageView();
  } catch (error) { showError(error); }
}
async function cancelBookingFromDetails(bookingId) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await api(`/bookings/${encodeURIComponent(bookingId)}`, { method: 'DELETE' });
    await Promise.all([loadPublicData(), refreshBookings()]);
    renderDetailsPageView();
  } catch (error) { showError(error); }
}
async function renderUserBookingsSection() {
  const container = document.getElementById('user-bookings-grid');
  await refreshBookings();
  if (!bookings.length) {
    container.innerHTML = '<div class="card empty-state"><h3>Your next great plan starts here</h3><p>You have no bookings yet. Explore events and save your place.</p><button class="btn" onclick="navigateTo(\'catalog\')">Explore events</button></div>';
    return;
  }
  container.innerHTML = bookings.map(booking => {
    const badge = booking.status === 'Approved' ? 'status-approved' : booking.status === 'Rejected' ? 'status-rejected' : 'status-pending';
    return `<article class="card booking-card"><h3>${escapeHtml(booking.eventTitle)}</h3><p class="event-meta">Booking status: <span class="status-badge ${badge}">${escapeHtml(booking.status)}</span></p><div class="booking-actions"><button class="btn btn-secondary" onclick="navigateTo('details','${escapeHtml(booking.eventId)}')">Event details</button><button class="btn btn-danger" onclick="cancelBookingFromDashboard('${escapeHtml(idOf(booking))}')">Cancel</button></div></article>`;
  }).join('');
}
async function cancelBookingFromDashboard(bookingId) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await api(`/bookings/${encodeURIComponent(bookingId)}`, { method: 'DELETE' });
    await Promise.all([loadPublicData(), refreshBookings()]);
    await renderUserBookingsSection();
  } catch (error) { showError(error); }
}
function renderProfileFormFields() {
  if (!currentUser) return;
  document.getElementById('profile-name').value = currentUser.name;
  document.getElementById('profile-email').value = currentUser.email;
}
async function updateUserProfile(event) {
  event.preventDefault();
  try {
    const result = await api('/profile', { method: 'PUT', body: { name: document.getElementById('profile-name').value.trim() } });
    currentUser = result.user;
    renderNavbarSystem();
    alert('Your profile has been updated.');
  } catch (error) { showError(error); }
}

async function renderAdminDashboardSuite() {
  const data = await api('/admin/data');
  events = data.events;
  bookings = data.bookings;
  users = data.users;
  categories = data.categories;
  const messages = data.messages || [];
  populateCategoriesDropdowns();
  document.getElementById('stat-events').innerText = data.stats.events;
  document.getElementById('stat-users').innerText = data.stats.users;
  document.getElementById('stat-bookings').innerText = data.stats.bookings;
  const charts = document.getElementById('admin-charts-grid');
  charts.innerHTML = events.length ? events.map(event => {
    const percent = event.capacity ? Math.min(Math.round(event.booked / event.capacity * 100), 100) : 0;
    return `<div class="card"><span class="tag">${escapeHtml(event.category)}</span><h4>${escapeHtml(event.title)}</h4><div class="dashboard-bar-wrapper"><div class="bar-labels"><span>Places booked</span><strong>${percent}%</strong></div><div class="bar-container"><div class="bar-fill" style="width:${percent}%"></div></div><div class="bar-labels"><span>${event.booked} booked</span><span>Capacity ${event.capacity}</span></div></div></div>`;
  }).join('') : '<div class="card empty-state">No events yet. Add your first event below.</div>';
  const eventBody = document.getElementById('admin-events-table');
  eventBody.innerHTML = events.length ? events.map(event => `<tr><td><strong>${escapeHtml(event.title)}</strong></td><td><span class="tag">${escapeHtml(event.category)}</span></td><td>${escapeHtml(dateLabel(event.date))}</td><td>${escapeHtml(event.venue || 'Venue TBA')}<br><span class="event-meta">${escapeHtml(event.city || 'City TBA')}</span></td><td>${escapeHtml(eventPriceLabel(event))}</td><td>${event.booked} / ${event.capacity}</td><td><button class="btn btn-secondary table-btn" onclick="editEventProperties('${escapeHtml(idOf(event))}')">Edit</button> <button class="btn btn-danger table-btn" onclick="deleteEventRecord('${escapeHtml(idOf(event))}')">Delete</button></td></tr>`).join('') : '<tr><td colspan="7">No events to show.</td></tr>';
  const bookingBody = document.getElementById('admin-bookings-table');
  bookingBody.innerHTML = bookings.length ? bookings.map(booking => {
    const badge = booking.status === 'Approved' ? 'status-approved' : booking.status === 'Rejected' ? 'status-rejected' : 'status-pending';
    return `<tr><td>${escapeHtml(booking.userName)}</td><td>${escapeHtml(booking.userEmail)}</td><td>${escapeHtml(booking.eventTitle)}</td><td><span class="status-badge ${badge}">${escapeHtml(booking.status)}</span></td><td><button class="btn table-btn" onclick="setBookingStatusFlag('${escapeHtml(idOf(booking))}','Approved')">Approve</button> <button class="btn btn-danger table-btn" onclick="setBookingStatusFlag('${escapeHtml(idOf(booking))}','Rejected')">Reject</button></td></tr>`;
  }).join('') : '<tr><td colspan="5">No booking requests yet.</td></tr>';
  document.getElementById('admin-categories-table').innerHTML = categories.length ? categories.map(category => `<tr><td><strong>${escapeHtml(category)}</strong></td><td><button class="btn btn-danger table-btn" onclick="deleteCategoryRecord(decodeURIComponent('${encodeHandlerArg(category)}'))">Remove</button></td></tr>`).join('') : '<tr><td colspan="2">No categories.</td></tr>';
  document.getElementById('admin-users-table').innerHTML = users.map(user => {
    const action = idOf(user) === idOf(currentUser) ? '<span class="tag">You</span>' : `<button class="btn btn-danger table-btn" onclick="deleteUserRecord('${escapeHtml(idOf(user))}')">Remove</button>`;
    return `<tr><td><strong>${escapeHtml(user.name)}</strong></td><td>${escapeHtml(user.email)}</td><td><span class="tag">${escapeHtml(user.role)}</span></td><td>${action}</td></tr>`;
  }).join('');
  document.getElementById('admin-messages-table').innerHTML = messages.length ? messages.map(message => `<tr><td><strong>${escapeHtml(message.name)}</strong><br>${escapeHtml(message.email)}</td><td><strong>${escapeHtml(message.subject)}</strong><p class="message-preview">${escapeHtml(message.message)}</p></td><td>${escapeHtml(dateLabel(message.createdAt))}</td><td><span class="status-badge ${message.read ? 'status-approved' : 'status-pending'}">${message.read ? 'Read' : 'New'}</span></td><td>${message.read ? '—' : `<button class="btn btn-secondary table-btn" onclick="markContactRead('${escapeHtml(idOf(message))}')">Mark read</button>`}</td></tr>`).join('') : '<tr><td colspan="5">No messages yet.</td></tr>';
}
async function handleEventFormSubmit(event) {
  event.preventDefault();
  const id = document.getElementById('form-edit-id').value;
  const body = {
    title: document.getElementById('form-title').value.trim(),
    category: document.getElementById('form-category-select').value,
    description: document.getElementById('form-description').value.trim(),
    date: document.getElementById('form-date').value,
    startTime: document.getElementById('form-start-time').value,
    venue: document.getElementById('form-venue').value.trim(),
    city: document.getElementById('form-city').value.trim(),
    address: document.getElementById('form-address').value.trim(),
    price: document.getElementById('form-price').value,
    bookingFee: document.getElementById('form-booking-fee').value,
    capacity: Number(document.getElementById('form-capacity').value)
  };
  try {
    await api(id ? `/events/${encodeURIComponent(id)}` : '/events', { method: id ? 'PATCH' : 'POST', body });
    resetAdminFormFields();
    await renderAdminDashboardSuite();
    alert(id ? 'Event updated.' : 'Event published.');
  } catch (error) { showError(error); }
}
function editEventProperties(eventId) {
  const event = events.find(item => idOf(item) === String(eventId));
  if (!event) return;
  document.getElementById('form-edit-id').value = idOf(event);
  document.getElementById('form-title').value = event.title;
  document.getElementById('form-category-select').value = event.category;
  document.getElementById('form-description').value = event.description;
  document.getElementById('form-date').value = String(event.date).slice(0, 10);
  document.getElementById('form-start-time').value = event.startTime || '';
  document.getElementById('form-venue').value = event.venue || '';
  document.getElementById('form-city').value = event.city || '';
  document.getElementById('form-address').value = event.address || '';
  document.getElementById('form-price').value = event.price ?? '';
  document.getElementById('form-booking-fee').value = event.bookingFee ?? '';
  document.getElementById('form-capacity').value = event.capacity;
  document.getElementById('form-action-title').innerText = 'Edit event';
  document.getElementById('form-submit-btn').innerText = 'Save changes';
  document.getElementById('form-cancel-edit').style.display = 'inline-block';
  document.getElementById('form-action-title').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function resetAdminFormFields() {
  document.getElementById('add-event-form').reset();
  document.getElementById('form-edit-id').value = '';
  document.getElementById('form-action-title').innerText = 'Add an event';
  document.getElementById('form-submit-btn').innerText = 'Publish event';
  document.getElementById('form-cancel-edit').style.display = 'none';
}
async function deleteEventRecord(eventId) {
  if (!confirm('Delete this event and its bookings? This cannot be undone.')) return;
  try { await api(`/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' }); await renderAdminDashboardSuite(); }
  catch (error) { showError(error); }
}
async function setBookingStatusFlag(bookingId, status) {
  try { await api(`/bookings/${encodeURIComponent(bookingId)}/status`, { method: 'PATCH', body: { status } }); await renderAdminDashboardSuite(); }
  catch (error) { showError(error); }
}
async function addNewCategory(event) {
  event.preventDefault();
  const input = document.getElementById('new-category-input');
  try { await api('/categories', { method: 'POST', body: { name: input.value.trim() } }); input.value = ''; await renderAdminDashboardSuite(); }
  catch (error) { showError(error); }
}
async function deleteCategoryRecord(name) {
  if (!confirm(`Remove the “${name}” category?`)) return;
  try { await api(`/categories/${encodeURIComponent(name)}`, { method: 'DELETE' }); await renderAdminDashboardSuite(); }
  catch (error) { showError(error); }
}
async function deleteUserRecord(userId) {
  if (!confirm('Remove this member and their bookings? This cannot be undone.')) return;
  try { await api(`/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' }); await renderAdminDashboardSuite(); }
  catch (error) { showError(error); }
}
async function submitContact(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const result = await api('/contact', { method: 'POST', body: {
      name: document.getElementById('contact-name').value.trim(),
      email: document.getElementById('contact-email').value.trim(),
      subject: document.getElementById('contact-subject').value.trim(),
      message: document.getElementById('contact-message').value.trim()
    } });
    form.reset();
    if (currentUser) {
      document.getElementById('contact-name').value = currentUser.name;
      document.getElementById('contact-email').value = currentUser.email;
    }
    alert(result.message || 'Thanks—your message has been sent.');
  } catch (error) { showError(error); }
  finally { button.disabled = false; }
}
async function markContactRead(messageId) {
  try { await api(`/admin/messages/${encodeURIComponent(messageId)}/read`, { method: 'PATCH' }); await renderAdminDashboardSuite(); }
  catch (error) { showError(error); }
}
function showError(error) { alert(error?.message || 'Something went wrong. Please try again.'); }

window.addEventListener('DOMContentLoaded', async () => {
  if (window.location.protocol === 'file:') {
    currentUser = null;
    const note = document.getElementById('server-required-note');
    if (note) note.hidden = false;
    navigateTo('home');
    return;
  }
  try {
    const session = await api('/me');
    currentUser = session.user;
    await loadPublicData();
    navigateTo(currentUser.role === 'admin' ? 'admin' : 'catalog');
  } catch {
    currentUser = null;
    navigateTo('home');
  }
});
