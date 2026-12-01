(() => {
  const address = document.querySelector('#site-location');
  const addressLabel = document.querySelector('#site-location-label');
  const status = document.querySelector('#location-status');
  const detect = document.querySelector('#detect-location');
  const pinCard = document.querySelector('#detected-location');
  const pinField = document.querySelector('#site-pin');
  const viewPin = document.querySelector('#view-site-pin');
  const quoteDraft = document.querySelector('#quote-copy');
  const removePin = document.querySelector('#remove-site-pin');
  let addressLookup;
  let detectedArea = '';

  function dispatchUpdate() {
    pinField.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function setPin(link) {
    pinField.value = link;
    viewPin.href = link;
    pinCard.hidden = !link;
    address.required = !link;
    addressLabel.textContent = link ? 'Site address or access details (optional)' : 'Site address, suburb or town';
    dispatchUpdate();
  }

  async function fillArea(latitude, longitude) {
    const controller = new AbortController();
    addressLookup = controller;
    const timeout = setTimeout(() => controller.abort(), 4500);
    const endpoint = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
    endpoint.search = new URLSearchParams({
      latitude: String(latitude), longitude: String(longitude), localityLanguage: 'en'
    });
    try {
      const response = await fetch(endpoint, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal
      });
      if (!response.ok) return;
      const { locality, city, principalSubdivision } = await response.json();
      if (controller.signal.aborted || address.value.trim() || !quoteDraft.hidden) return;
      if (!locality && !city) return;
      detectedArea = [...new Set([locality, city, principalSubdivision].filter(Boolean))].join(', ');
      address.value = detectedArea;
      dispatchUpdate();
    } catch {
      // The pin is enough to prepare the quote if the area name is unavailable.
    } finally {
      clearTimeout(timeout);
    }
  }

  address.addEventListener('input', () => addressLookup?.abort());
  removePin.addEventListener('click', () => {
    addressLookup?.abort();
    if (address.value === detectedArea) address.value = '';
    detectedArea = '';
    setPin('');
    status.textContent = 'Map pin removed. Enter the drilling site address below.';
    address.focus();
  });

  detect.addEventListener('click', () => {
    if (!window.isSecureContext || !navigator.geolocation) {
      status.textContent = 'Device location is unavailable here. Open the website directly in Chrome or Safari, or enter the site address.';
      return;
    }
    addressLookup?.abort();
    detect.disabled = true;
    status.textContent = 'Finding your current location…';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      detect.disabled = false;
      const { latitude, longitude, accuracy } = coords;
      const map = new URL('https://www.google.com/maps/search/');
      map.search = new URLSearchParams({ api: '1', query: `${latitude.toFixed(6)},${longitude.toFixed(6)}` });
      if (address.value === detectedArea) address.value = '';
      detectedArea = '';
      setPin(map.href);
      const distance = Math.ceil(accuracy);
      status.textContent = distance > 100
        ? `Location detected within about ${distance} m. Check the pin and add the site address or access details if needed.`
        : `Location detected within about ${distance} m. Check the pin before sending your quote.`;
      void fillArea(latitude, longitude);
    }, error => {
      detect.disabled = false;
      status.textContent = error.code === 1
        ? 'Location is blocked. Allow Location for this website in your browser, then tap Detect my location again. You can also enter the site address.'
        : 'Your device couldn’t get a location fix. Turn on Location Services and try again, or enter the site address.';
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 18000 });
  });
})();
