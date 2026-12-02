const packages = new Map([
  [40, 24500], [50, 28500], [60, 32500], [70, 41000],
  [80, 44000], [90, 47000], [100, 54000]
]);
const siteRoot = new URL('./', document.currentScript.src);
const whatsapp = 'https://wa.me/27768687858';
const quoteLink = message => whatsapp + '?text=' + encodeURIComponent(message);
const packageOption = depth => `${depth} m package (listed price ${money(packages.get(depth))})`;
const email = 'Jabulani.brian4@gmail.com';
const storageKey = 'muhlaba-quote-depths';
const money = value => 'R' + new Intl.NumberFormat('en-GB').format(value).replaceAll(',', '\u00a0');
const list = document.querySelector('#package-list');
const items = document.querySelector('#cart-items');
const form = document.querySelector('#quote-form');
const copyPanel = document.querySelector('#quote-copy');
const copyButton = document.querySelector('#copy-quote');
const message = document.querySelector('#quote-message');
const announce = document.querySelector('#announce');

function restoreCart() {
  try {
    const depths = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(depths) ? depths.filter(depth => packages.has(depth)) : [];
  } catch {
    return [];
  }
}
const selected = new Set(restoreCart());
const packageButtons = new Map();
const requestedDepth = Number(new URLSearchParams(location.search).get('depth'));
const quoteDepths = new Set(form && packages.has(requestedDepth) ? [requestedDepth] : selected);

for (const [depth, price] of (list ? packages : [])) {
  const row = document.createElement('li');
  row.className = 'package-row';
  row.innerHTML = `
    <strong>${depth} <small>m</small></strong>
    <span class="package-price">${money(price)}</span>
    <div class="package-actions">
      <a class="button package-quote" aria-label="Request quote for the ${depth} metre package">Request quote</a>
      <button type="button" class="button outline"></button>
    </div>
  `;
  row.querySelector('a').href = new URL(`quote/?depth=${depth}`, siteRoot).href;
  const button = row.querySelector('button');
  button.addEventListener('click', () => {
    setSelected(depth, !selected.has(depth));
  });
  packageButtons.set(depth, button);
  list.append(row);
}

function setSelected(depth, added) {
  if (added) selected.add(depth);
  else selected.delete(depth);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...selected]));
  } catch {
    // The cart remains usable for this page when storage is unavailable.
  }
  renderCart();
  announce.textContent = `${depth} metre package ${added ? 'added to' : 'removed from'} quote cart.`;
}

function renderCart() {
  document.querySelector('#cart-count').textContent = selected.size;
  document.querySelectorAll('.cart-toggle').forEach(button => {
    button.setAttribute('aria-label', `Quote cart, ${selected.size} selected`);
  });
  for (const [depth, button] of packageButtons) {
    const added = selected.has(depth);
    button.setAttribute('aria-pressed', String(added));
    button.setAttribute('aria-label', `${added ? 'Remove' : 'Add'} ${depth} metre package ${added ? 'from' : 'to'} quote cart`);
    button.textContent = added ? '✓ Added' : 'Add to cart';
  }

  if (!form) return;
  items.replaceChildren();
  copyPanel.hidden = true;
  if (!quoteDepths.size) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'You can request a general quote or choose a package first.';
    items.append(empty);
    return;
  }
  for (const depth of [...quoteDepths].sort((a, b) => a - b)) {
    const row = document.createElement('div');
    row.className = 'cart-line';
    row.innerHTML = `
      <div><strong>${depth} m borehole package</strong><small>${money(packages.get(depth))} listed price</small></div>
      <button type="button" class="button outline remove" aria-label="Remove ${depth} metre package">Remove</button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      quoteDepths.delete(depth);
      if (packages.has(requestedDepth)) renderCart();
      else setSelected(depth, false);
      (items.querySelector('button') || document.querySelector('#site-location')).focus();
    });
    items.append(row);
  }
}

const menu = document.querySelector('#menu-toggle');
const navigation = document.querySelector('#main-navigation');
const header = document.querySelector('.header');
function setMenuOpen(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
}
menu.addEventListener('click', () => {
  setMenuOpen(menu.getAttribute('aria-expanded') === 'false');
});
header.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => setMenuOpen(false));
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
  setMenuOpen(false);
  menu.focus();
});
matchMedia('(max-width: 850px)').addEventListener('change', () => setMenuOpen(false));

const contactNumber = form?.elements.namedItem('phone');

form?.addEventListener('input', event => {
  copyPanel.hidden = true;
  if (event.target === contactNumber) contactNumber.setCustomValidity('');
});
form?.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(form);
  const phone = fields.get('phone').trim();
  const digits = phone.replace(/\D/g, '');
  if (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
    contactNumber.setCustomValidity('Enter a valid contact number, such as 082 123 4567 or +27 82 123 4567.');
    contactNumber.reportValidity();
    return;
  }
  const fullName = [fields.get('firstName').trim(), fields.get('surname').trim()].join(' ');
  const contactEmail = fields.get('email').trim();
  const siteAddress = fields.get('location').trim();
  const sitePin = fields.get('sitePin');
  if (!siteAddress && !sitePin) {
    const input = document.querySelector('#site-location');
    input.value = '';
    input.reportValidity();
    return;
  }
  if (window.muhlabaOwnerIntake) {
    void window.muhlabaOwnerIntake();
    return;
  }
  const lines = [...quoteDepths].sort((a, b) => a - b).map(depth => `- ${packageOption(depth)}`);
  message.value = [
    'Hello Muhlaba Drilling,',
    '',
    lines.length ? 'Please quote for the following borehole package options:' : 'Please quote for borehole drilling at this site.',
    ...lines,
    '',
    `Full name: ${fullName}`,
    `Contact number: ${phone}`,
    ...(contactEmail ? [`Email: ${contactEmail}`] : []),
    ...(siteAddress ? [`Site location: ${siteAddress}`] : []),
    ...(sitePin ? [`Drilling site map pin: ${sitePin}`] : []),
    ...(fields.get('notes').trim() ? [`Notes: ${fields.get('notes').trim()}`] : [])
  ].join('\n');
  copyButton.textContent = 'Copy request';
  copyPanel.hidden = false;
  document.querySelector('#whatsapp-quote').href = quoteLink(message.value);
  const subject = encodeURIComponent('Borehole drilling quote request');
  document.querySelector('#email-quote').href = `mailto:${email}?subject=${subject}&body=${encodeURIComponent(message.value)}`;
  message.focus();
});

copyButton?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    copyButton.textContent = 'Copied';
  } catch {
    message.focus();
    message.select();
    copyButton.textContent = 'Copy the selected text';
  }
});

const stage = document.querySelector('.stage');
const story = document.querySelector('.story');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let queued = false;
const stageStart = () => story.getBoundingClientRect().top + window.scrollY;
function updateStage() {
  queued = false;
  const travel = story.offsetHeight - stage.offsetHeight;
  const progress = travel > 0
    ? Math.min(1, Math.max(0, (window.scrollY - stageStart() + parseFloat(getComputedStyle(stage).top)) / travel))
    : 0;
  stage.style.setProperty('--progress', progress.toFixed(3));
}
function scheduleStage() {
  if (queued || reduceMotion.matches) return;
  queued = true;
  requestAnimationFrame(updateStage);
}
if (stage) {
  window.addEventListener('scroll', scheduleStage, { passive: true });
  window.addEventListener('resize', scheduleStage);
  scheduleStage();
}
renderCart();

