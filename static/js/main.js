const TEMPLATES = [
  { id: 'aurora', label: 'Aurora Glass' },
  { id: 'neon', label: 'Neon Nights' },
  { id: 'sunset', label: 'Sunset Gradient' },
  { id: 'holo', label: 'Holographic' },
  { id: 'minimal', label: 'Minimal Modern' },
  { id: 'ink', label: 'Ink & Gold' },
];

let currentTemplate = TEMPLATES[0].id;
let lastCard = null; // last successfully issued card, so switching styles re-renders instantly

const form = document.getElementById('profile-form');
const nameInput = document.getElementById('name');
const bioInput = document.getElementById('bio');
const imageInput = document.getElementById('image_url');
const bioCount = document.getElementById('count-bio');
const submitBtn = document.getElementById('submit-btn');
const statusEl = document.getElementById('form-status');
const mount = document.getElementById('card-mount');
const picker = document.getElementById('template-picker');

// ---------- Template picker ----------
function buildPicker() {
  TEMPLATES.forEach((tpl) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tpl-swatch';
    btn.dataset.template = tpl.id;
    btn.setAttribute('aria-pressed', tpl.id === currentTemplate ? 'true' : 'false');
    btn.setAttribute('aria-label', tpl.label);
    btn.title = tpl.label;
    btn.addEventListener('click', () => selectTemplate(tpl.id));
    picker.appendChild(btn);
  });
}

function selectTemplate(id) {
  currentTemplate = id;
  [...picker.children].forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.template === id ? 'true' : 'false');
  });
  mount.dataset.template = id;
  if (lastCard) renderCard(lastCard);
}

buildPicker();
mount.dataset.template = currentTemplate;

bioInput.addEventListener('input', () => {
  bioCount.textContent = `${bioInput.value.length} / 220`;
});

function clearErrors() {
  ['name', 'bio', 'image_url'].forEach((field) => {
    document.getElementById(`err-${field}`).textContent = '';
    document.getElementById(field).classList.remove('invalid');
  });
  statusEl.textContent = '';
  statusEl.classList.remove('is-error');
}

function showErrors(errors) {
  Object.entries(errors).forEach(([field, message]) => {
    const errEl = document.getElementById(`err-${field}`);
    const inputEl = document.getElementById(field);
    if (errEl) errEl.textContent = message;
    if (inputEl) inputEl.classList.add('invalid');
  });
  statusEl.textContent = 'The office could not issue a card — check the fields above.';
  statusEl.classList.add('is-error');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Card rendering ----------
function renderCard(card) {
  lastCard = card;
  const safeName = escapeHtml(card.name);
  const safeBio = escapeHtml(card.bio);

  mount.innerHTML = `
    <div class="card" data-template="${currentTemplate}">
      <div class="card__avatar-wrap">
        <div class="card__initials">${card.initials}</div>
      </div>
      <h2 class="card__name">${safeName}</h2>
      <p class="card__handle">#${card.member_number}</p>
      <p class="card__bio">${safeBio}</p>
      <div class="card__footer">
        <span>Verified</span><span class="dot"></span><span>Issued ${card.issued}</span>
      </div>
    </div>
  `;

  // Swap in the real photo only after it has actually loaded, so a broken
  // or hotlink-blocked URL never leaves a blank box — it just keeps the
  // initials that are already showing.
  if (card.image_url) {
    const probe = new Image();
    probe.onload = () => {
      const wrap = mount.querySelector('.card__avatar-wrap');
      if (!wrap) return;
      wrap.innerHTML = `<img class="card__photo" src="${card.image_url}" alt="${safeName}'s photo">`;
    };
    probe.onerror = () => { /* keep initials, no error shown to the user */ };
    probe.src = card.image_url;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearErrors();
  submitBtn.disabled = true;
  submitBtn.querySelector('.btn-label').textContent = 'Stamping…';

  const payload = {
    name: nameInput.value.trim(),
    bio: bioInput.value.trim(),
    image_url: imageInput.value.trim(),
  };

  try {
    const response = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (!response.ok) {
      showErrors(data.errors || {});
      return;
    }

    renderCard(data);
    statusEl.textContent = 'Card issued.';
  } catch (err) {
    statusEl.textContent = 'Something went wrong reaching the office. Try again.';
    statusEl.classList.add('is-error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-label').textContent = 'Issue card';
  }
});
