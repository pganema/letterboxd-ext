// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const MAX_PROFILES = 4;
const MAX_PAGES    = 20;
const CACHE_TTL    = 15 * 60 * 1000; // 15 minutes

const sleep     = ms => new Promise(r => setTimeout(r, ms));
const randDelay = () => 470 + Math.random() * 174; // 470–644 ms

// ---------------------------------------------------------------------------
// DOM refs
// ---------------------------------------------------------------------------
const inputsEl       = document.getElementById('inputs');
const btnAdd         = document.getElementById('btn-add');
const btnCmp         = document.getElementById('btn-compare');
const statusEl       = document.getElementById('status');
const resultsEl      = document.getElementById('results');
const followingPanel = document.getElementById('following-panel');
const followingFor   = document.getElementById('following-for');
const followingList  = document.getElementById('following-list');

// ---------------------------------------------------------------------------
// Input row management
// ---------------------------------------------------------------------------
function rowCount()     { return inputsEl.querySelectorAll('.input-row').length; }
function getFirstInput(){ return inputsEl.querySelector('input'); }

function updateControls() {
  const n = rowCount();
  btnAdd.disabled = n >= MAX_PROFILES;
  inputsEl.querySelectorAll('.input-row').forEach((row, i) => {
    row.querySelector('.btn-remove').style.visibility =
      (n > 2 && i > 0) ? 'visible' : 'hidden';
  });
  updateChipStates();
}

function addRow(placeholder) {
  const row = document.createElement('div');
  row.className = 'input-row';
  row.innerHTML = `
    <input type="text" autocomplete="off" spellcheck="false"
           placeholder="${placeholder}" required />
    <button type="button" class="btn-remove" title="Remove">&times;</button>`;
  row.querySelector('input').addEventListener('input', updateChipStates);
  row.querySelector('.btn-remove').addEventListener('click', () => {
    if (rowCount() > 2) { row.remove(); updateControls(); }
  });
  inputsEl.appendChild(row);
  updateControls();
}

addRow('Username 1');
addRow('Username 2');

btnAdd.addEventListener('click', () => {
  if (rowCount() < MAX_PROFILES) addRow(`Username ${rowCount() + 1}`);
});

// ---------------------------------------------------------------------------
// Following panel  (stub — Letterboxd returns 403 without auth)
// ---------------------------------------------------------------------------
let currentFollowingUser = '';

inputsEl.addEventListener('focusout', async e => {
  if (e.target !== getFirstInput()) return;
  const user = e.target.value.trim();
  if (!user) { followingPanel.style.display = 'none'; currentFollowingUser = ''; return; }
  if (user.toLowerCase() === currentFollowingUser.toLowerCase()) return;

  currentFollowingUser = user;
  followingFor.textContent = user;
  followingPanel.style.display = 'block';
  followingList.innerHTML = '<span class="following-note">Letterboxd requires login to view following lists.</span>';
});

function updateChipStates() {
  const values = new Set(
    [...inputsEl.querySelectorAll('input')].map(i => i.value.trim().toLowerCase())
  );
  followingList.querySelectorAll('.person-chip').forEach(chip => {
    chip.classList.toggle('selected', values.has(chip.dataset.username.toLowerCase()));
  });
}

// ---------------------------------------------------------------------------
// Input error helpers
// ---------------------------------------------------------------------------
function clearInputErrors() {
  inputsEl.querySelectorAll('input.invalid').forEach(i => i.classList.remove('invalid'));
  inputsEl.querySelectorAll('.input-error').forEach(el => el.remove());
}

function markInputError(username) {
  const input = [...inputsEl.querySelectorAll('input')]
    .find(i => i.value.trim().toLowerCase() === username.toLowerCase());
  if (!input) return;
  input.classList.add('invalid');
  const msg = document.createElement('div');
  msg.className   = 'input-error';
  msg.textContent = `User "${username}" not found on Letterboxd`;
  input.closest('.input-row').insertAdjacentElement('afterend', msg);
  input.addEventListener('input', () => {
    input.classList.remove('invalid');
    msg.remove();
  }, { once: true });
}

// ---------------------------------------------------------------------------
// localStorage cache
// ---------------------------------------------------------------------------
function cacheGet(user) {
  try {
    const raw = localStorage.getItem(`watchlist:${user.toLowerCase()}`);
    if (!raw) return null;
    const { films, ts } = JSON.parse(raw);
    if (Date.now() - ts < CACHE_TTL) return films;
    localStorage.removeItem(`watchlist:${user.toLowerCase()}`);
  } catch {}
  return null;
}

function cacheSet(user, films) {
  try {
    localStorage.setItem(
      `watchlist:${user.toLowerCase()}`,
      JSON.stringify({ films, ts: Date.now() })
    );
  } catch {}
}

// ---------------------------------------------------------------------------
// Scraping  — direct fetch works in extensions via host_permissions
// ---------------------------------------------------------------------------
function parsePage(html) {
  const doc   = new DOMParser().parseFromString(html, 'text/html');
  const films = {};
  doc.querySelectorAll('div.react-component[data-item-slug]').forEach(div => {
    const slug  = div.dataset.itemSlug;
    const title = div.dataset.itemName || slug.replace(/-/g, ' ');
    films[slug] = title;
  });
  let lastPage = 1;
  doc.querySelectorAll('.paginate-pages a').forEach(a => {
    const n = parseInt(a.textContent.trim(), 10);
    if (!isNaN(n)) lastPage = Math.max(lastPage, n);
  });
  return { films, lastPage };
}

async function fetchPage(user, page) {
  const url = page === 1
    ? `https://letterboxd.com/${user}/watchlist/`
    : `https://letterboxd.com/${user}/watchlist/page/${page}/`;
  // Direct fetch — no proxy needed; extensions bypass CORS via host_permissions
  const resp = await fetch(url);
  if (resp.status === 404) throw Object.assign(
    new Error(`User "${user}" not found on Letterboxd`), { user }
  );
  if (!resp.ok) throw new Error(`HTTP ${resp.status} fetching watchlist for "${user}"`);
  return resp.text();
}

async function getWatchlist(user) {
  const cached = cacheGet(user);
  if (cached) { statusEl.textContent = `${user}: loaded from cache`; return cached; }

  statusEl.textContent = `Fetching ${user}: page 1\u2026`;
  const html1              = await fetchPage(user, 1);
  const { films, lastPage } = parsePage(html1);
  const pages              = Math.min(lastPage, MAX_PAGES);

  for (let page = 2; page <= pages; page++) {
    await sleep(randDelay());
    statusEl.textContent = `Fetching ${user}: page ${page} of ${pages}\u2026`;
    const html = await fetchPage(user, page);
    Object.assign(films, parsePage(html).films);
  }

  cacheSet(user, films);
  return films;
}

// ---------------------------------------------------------------------------
// Compare form
// ---------------------------------------------------------------------------
document.getElementById('form').addEventListener('submit', async e => {
  e.preventDefault();
  clearInputErrors();

  const users = [...inputsEl.querySelectorAll('input')]
    .map(i => i.value.trim())
    .filter(Boolean);

  if (new Set(users.map(u => u.toLowerCase())).size < users.length) {
    statusEl.className   = 'error';
    statusEl.textContent = 'Please enter unique usernames.';
    return;
  }

  btnCmp.disabled     = true;
  resultsEl.innerHTML = '';
  statusEl.className  = '';

  try {
    const allFilms = [];
    for (const user of users) {
      allFilms.push(await getWatchlist(user));
      await sleep(randDelay());
    }

    statusEl.textContent = '';
    renderResults(allFilms, users);
  } catch (err) {
    statusEl.className   = 'error';
    statusEl.textContent = err.message;
    if (err.user) markInputError(err.user);
  } finally {
    btnCmp.disabled = false;
  }
});

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------
function filmLink(f) {
  return `<a href="https://letterboxd.com/film/${f.slug}/" target="_blank" rel="noopener">${f.title}</a>`;
}

function renderSection(label, films) {
  const body = films.length
    ? `<ul>${films.map(f => `<li>${filmLink(f)}</li>`).join('')}</ul>`
    : `<p class="empty">No films in common.</p>`;
  return `
    <div class="section">
      <div class="section-header">
        ${label}<span class="badge">${films.length}</span>
      </div>
      ${body}
    </div>`;
}

function renderResults(allFilms, users) {
  const merged = Object.assign({}, ...allFilms);
  const sortedFilms = slugs => [...slugs]
    .map(s => ({ slug: s, title: merged[s] }))
    .sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));

  // Full intersection
  let allSlugs = new Set(Object.keys(allFilms[0]));
  for (const films of allFilms.slice(1))
    allSlugs = new Set([...allSlugs].filter(s => s in films));

  const allLabel = users.length === 2 ? 'Both want to watch' : `All ${users.length} want to watch`;
  let html = renderSection(allLabel, sortedFilms(allSlugs));

  // Pairwise sections (only when more than 2 users)
  if (users.length > 2) {
    for (let i = 0; i < users.length; i++) {
      for (let j = i + 1; j < users.length; j++) {
        const pairSlugs = Object.keys(allFilms[i]).filter(s => s in allFilms[j]);
        html += renderSection(`${users[i]} &amp; ${users[j]}`, sortedFilms(pairSlugs));
      }
    }
  }

  resultsEl.innerHTML = html;
}
