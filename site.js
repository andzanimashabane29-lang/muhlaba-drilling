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

/* Presentation only: no changes to quotation submission or prices. */
if(!reduceMotion.matches){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('revealed');io.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.home-links>div,.industrial-method h2,.rates,.about-layout>img,.section-head').forEach(el=>{el.classList.add('reveal-ready');io.observe(el)});if(matchMedia('(pointer:fine) and (hover:hover)').matches){const cursor=document.createElement('div');cursor.className='industrial-cursor';cursor.setAttribute('aria-hidden','true');document.body.append(cursor);window.addEventListener('pointermove',e=>{cursor.style.opacity='1';cursor.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';cursor.classList.toggle('active',!!e.target.closest('a,button,input'))},{passive:true});document.addEventListener('pointerleave',()=>cursor.style.opacity='0')}}
const drillCanvas=document.querySelector('#drill-scene');if(drillCanvas){const ctx=drillCanvas.getContext('2d'),slider=document.querySelector('#drill-depth'),readout=document.querySelector('#depth-readout');let current=60;let visible=true;new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(drillCanvas);slider.addEventListener('input',()=>{readout.textContent=slider.value+' m';if(reduceMotion.matches)drawDrill()});function drawDrill(){if(!ctx)return;const w=drillCanvas.clientWidth,h=drillCanvas.clientHeight,d=Math.min(devicePixelRatio,2);if(drillCanvas.width!==Math.round(w*d)||drillCanvas.height!==Math.round(h*d)){drillCanvas.width=Math.round(w*d);drillCanvas.height=Math.round(h*d)}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);current=reduceMotion.matches?+slider.value:current+(+slider.value-current)*.07;const x=w*.48,y=h*.19,depth=(h-y-35)*current/100;const strata=['#4c4939','#373c32','#26362f','#203c3b'];for(let i=0;i<4;i++){ctx.fillStyle=strata[i];ctx.beginPath();ctx.moveTo(0,y+i*(h-y)/4);for(let j=0;j<=w;j+=8)ctx.lineTo(j,y+i*(h-y)/4+Math.sin(j*.018+i)*6);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill()}const metal=ctx.createLinearGradient(x-12,0,x+12,0);metal.addColorStop(0,'#48514d');metal.addColorStop(.45,'#e2e6e1');metal.addColorStop(1,'#4b5b54');ctx.fillStyle=metal;ctx.fillRect(x-11,10,22,y-10);ctx.fillRect(x-5,y,10,depth);ctx.strokeStyle='#c6d6cd';ctx.lineWidth=2;ctx.strokeRect(x-15,y,30,depth*.75);ctx.fillStyle='#b9e0d7';ctx.beginPath();ctx.moveTo(x-10,y+depth);ctx.lineTo(x+10,y+depth);ctx.lineTo(x,y+depth+13);ctx.fill();ctx.font='11px Arial';ctx.fillStyle='#eee';for(let m=20;m<=100;m+=20){const yy=y+(h-y-35)*m/100;ctx.fillText(m+' m',w-45,yy);ctx.fillRect(w-60,yy-3,8,1)}ctx.fillText('ILLUSTRATIVE SECTION',12,18)}function loop(){if(visible)drawDrill();if(!reduceMotion.matches)requestAnimationFrame(loop)}new ResizeObserver(drawDrill).observe(drillCanvas);loop()}
