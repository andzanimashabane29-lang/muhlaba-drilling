(() => {
  const places = [
    ['Cape Town', -33.92, 18.42], ['Bellville', -33.90, 18.63], ['Parklands', -33.81, 18.51],
    ['Stellenbosch', -33.93, 18.86], ['Paarl', -33.73, 18.96], ['George', -33.96, 22.46],
    ['Johannesburg', -26.20, 28.04], ['Sandton', -26.11, 28.05], ['Soweto', -26.27, 27.86],
    ['Midrand', -26.00, 28.13], ['Pretoria', -25.75, 28.19], ['Centurion', -25.86, 28.19],
    ['Kempton Park', -26.10, 28.23], ['Benoni', -26.19, 28.31], ['Vereeniging', -26.67, 27.93],
    ['Polokwane', -23.90, 29.45], ['Lebowakgomo', -24.30, 29.50], ['Mokopane', -24.19, 29.01],
    ['Tzaneen', -23.83, 30.16], ['Giyani', -23.30, 30.72], ['Thohoyandou', -22.95, 30.48],
    ['Louis Trichardt', -23.04, 29.90], ['Malamulele', -23.00, 30.70], ['Musina', -22.35, 30.04],
    ['Phalaborwa', -23.94, 31.14], ['Burgersfort', -24.68, 30.33], ['Hoedspruit', -24.35, 30.95],
    ['Mbombela (Nelspruit)', -25.47, 30.97], ['White River', -25.33, 31.01], ['Hazyview', -25.04, 31.13],
    ['Bushbuckridge', -24.84, 31.07], ['eMalahleni (Witbank)', -25.87, 29.23], ['Middelburg', -25.77, 29.46],
    ['Ermelo', -26.53, 29.98], ['Secunda', -26.52, 29.17], ['Standerton', -26.95, 29.24],
    ['Rustenburg', -25.67, 27.24], ['Brits', -25.63, 27.78], ['Mahikeng', -25.86, 25.64],
    ['Potchefstroom', -26.71, 27.10], ['Bloemfontein', -29.12, 26.22], ['Welkom', -27.98, 26.74],
    ['Durban', -29.86, 31.02], ['Pietermaritzburg', -29.60, 30.38], ['Richards Bay', -28.78, 32.04],
    ['East London', -33.02, 27.91], ['Gqeberha (Port Elizabeth)', -33.96, 25.60],
    ['Mthatha', -31.59, 28.78], ['Kimberley', -28.74, 24.76], ['Upington', -28.46, 21.24]
  ];
  const input = document.querySelector('#site-location');
  const options = document.querySelector('#location-suggestions');
  const status = document.querySelector('#location-status');
  const detect = document.querySelector('#detect-location');
  const network = document.querySelector('#detect-network');
  const browse = document.querySelector('#browse-locations');
  const towns = places.map(([town]) => town).sort((a, b) => a.localeCompare(b, 'en-ZA'));
  let request = 0;
  let networkLookup;

  function showOptions(values) {
    options.replaceChildren();
    for (const value of values) {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = value;
      button.addEventListener('click', () => {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        status.textContent = 'Site location selected.';
        showOptions([]);
        input.focus();
      });
      row.append(button);
      options.append(row);
    }
    options.hidden = !values.length;
    browse.setAttribute('aria-expanded', String(values === towns));
  }

  function nearby(latitude, longitude) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    const scale = Math.cos(latitude * Math.PI / 180);
    return places.map(([town, lat, lon]) => [town, Math.hypot(lat - latitude, (lon - longitude) * scale)])
      .filter(([, distance]) => distance < 0.42)
      .sort((a, b) => a[1] - b[1]).slice(0, 4).map(([town]) => town);
  }

  function begin(text) {
    request++;
    detect.disabled = network.disabled = true;
    status.textContent = text;
    showOptions([]);
    return request;
  }

  function finish(id) {
    if (id !== request) return false;
    detect.disabled = network.disabled = false;
    return true;
  }

  input.addEventListener('input', () => {
    if (detect.disabled) {
      request++;
      networkLookup?.abort();
      detect.disabled = network.disabled = false;
      status.textContent = '';
    }
    const search = input.value.trim().toLowerCase();
    showOptions(search.length < 2 ? [] : towns.filter(town => town.toLowerCase().includes(search)).slice(0, 6));
  });

  browse.addEventListener('click', () => {
    if (detect.disabled) {
      request++;
      networkLookup?.abort();
      detect.disabled = network.disabled = false;
      status.textContent = '';
    }
    showOptions(browse.getAttribute('aria-expanded') === 'true' ? [] : towns);
  });

  detect.addEventListener('click', () => {
    if (!navigator.geolocation) {
      status.textContent = 'Device location is unavailable. Try an IP suggestion or enter the site address.';
      return;
    }
    const id = begin('Waiting for device location permission…');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (!finish(id)) return;
      const { latitude, longitude, accuracy } = coords;
      const pin = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      status.textContent = `Device location found (estimated accuracy ±${Math.ceil(accuracy)} m). Choose the pin or confirm a nearby place.`;
      showOptions([`Map pin: ${pin}`, ...nearby(latitude, longitude)]);
    }, error => {
      if (!finish(id)) return;
      status.textContent = error.code === 1
        ? 'Your browser blocked device location. To use a map pin, allow Location in this site’s browser permissions, then try again. You can also suggest an area, browse towns or type the site address.'
        : 'Device location is unavailable. Try an IP suggestion or type the site address.';
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
  });

  function networkOptions(result) {
    if (!result || result.error) return [];
    const area = [result.city, result.region, result.country_name || result.country]
      .find(value => typeof value === 'string' && value.trim().length > 2)?.trim();
    const country = result.country_code || result.country;
    const latitude = parseFloat(result.latitude);
    const longitude = parseFloat(result.longitude);
    return [...new Set([area, ...(country === 'ZA' ? nearby(latitude, longitude) : [])].filter(Boolean))];
  }

  async function lookupArea(endpoint, signal) {
    const response = await fetch(endpoint, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: signal
    });
    if (!response.ok) throw new Error('Location provider unavailable');
    const values = networkOptions(await response.json());
    if (!values.length) throw new Error('No area returned');
    return values;
  }

  network.addEventListener('click', async () => {
    const id = begin('Looking up the approximate area…');
    const controller = new AbortController();
    networkLookup = controller;
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const values = await Promise.any([
        lookupArea('https://get.geojs.io/v1/ip/geo.json', controller.signal),
        lookupArea('https://ipapi.co/json/', controller.signal)
      ]);
      if (!finish(id)) return;
      status.textContent = 'Approximate network area. Choose a suggestion only if it matches your drilling site.';
      showOptions(values);
    } catch {
      if (!finish(id)) return;
      status.textContent = 'Your network area couldn’t be estimated. Choose a town below or enter your site address.';
      showOptions(towns);
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  });
})();
