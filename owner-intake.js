(async () => {
  const configUrl = new URL('owner-service.json', document.currentScript.src);
  const quoteForm = document.querySelector('#quote-form');
  const submit = quoteForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  let api;
  const lookup = new AbortController();
  const timeout = setTimeout(() => lookup.abort(), 5000);
  try {
    const response = await fetch(configUrl, {cache:'no-store', signal:lookup.signal});
    if (!response.ok) return;
    const {apiBase} = await response.json();
    if (!apiBase) return;
    api = new URL(apiBase);
    if (api.protocol !== 'https:' || api.username || api.password || api.pathname !== '/' || api.search || api.hash) return;
  } catch {
    return;
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
  }

  const consent = document.querySelector('#owner-consent');
  const outcome = document.querySelector('#owner-intake-status');
  const packagePicker = document.querySelector('#owner-depth');
  const formFields = quoteForm.elements;
  let lastPayload;
  let requestId;
  let submitted = false;

  consent.hidden = false;
  formFields.namedItem('ownerConsent').required = true;
  formFields.namedItem('email').required = true;
  document.querySelector('#quote-email-optional').hidden = true;
  submit.textContent = 'Send quote request';

  quoteForm.addEventListener('input', () => {
    if (submitted) {
      submitted = false;
      submit.disabled = false;
      outcome.textContent = '';
    }
  });

  window.muhlabaOwnerIntake = async () => {
    if (submit.disabled) return;
    const data = new FormData(quoteForm);
    const customerPin = data.get('sitePin');
    let latitude = null;
    let longitude = null;
    if (customerPin) {
      const pin = new URL(customerPin);
      const coordinates = pin.searchParams.get('query')?.split(',').map(Number);
      if (coordinates?.length === 2 && coordinates.every(Number.isFinite)) [latitude, longitude] = coordinates;
    }
    const depths = [...quoteDepths];
    if (data.get('ownerDepth')) depths.push(Number(data.get('ownerDepth')));
    const payload = {
      first_name: data.get('firstName').trim(), surname: data.get('surname').trim(),
      phone: data.get('phone').trim(), email: data.get('email').trim(), address: data.get('location').trim(),
      notes: data.get('notes').trim(), depths: [...new Set(depths)].sort((a, b) => a - b),
      consent: formFields.namedItem('ownerConsent').checked, latitude, longitude
    };
    if (!payload.depths.length) {
      outcome.textContent = 'Choose a package or go back to the packages page.';
      packagePicker.focus();
      return;
    }
    const serialized = JSON.stringify(payload);
    if (serialized !== lastPayload) {
      requestId = crypto.randomUUID();
      lastPayload = serialized;
    }
    submit.disabled = true;
    outcome.textContent = 'Sending your request…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(new URL('/requests', api), {
        method: 'POST', headers: {'Content-Type': 'application/json'}, credentials:'omit',
        referrerPolicy:'no-referrer', signal: controller.signal,
        body: JSON.stringify({...payload, request_key: requestId})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Your request could not be sent.');
      submitted = true;
      outcome.textContent = `Request received. Your reference is ${result.reference}. Muhlaba Drilling will review your request and contact you.`;
    } catch (error) {
      outcome.textContent = error.name === 'AbortError' || error instanceof TypeError
        ? 'Could not reach the quote service. Please try again.' : error.message;
    } finally {
      clearTimeout(timeout);
      submit.disabled = submitted;
    }
  };
})();
