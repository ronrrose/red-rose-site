/*
  The complimentary IT checkup form on the redesigned pages (form[data-checkup-form]).

  system.js checks the fields and shows their errors; this sends a valid form to
  /api/contact as JSON, the same request and spam checks as the contact page
  (app/[locale]/(classic)/contact/ContactContent.tsx): honeypot "website",
  pageUrl, UTM tags and, when the site key is set, a reCAPTCHA v3 token.
  Google's script loads on first focus of the form, never on page view.
*/
const WAIT_MS = 8000;

for (const form of document.querySelectorAll('form[data-checkup-form]')) {
  const key = (form.dataset.recaptchaKey || '').trim();
  const status = form.querySelector('[data-form-status]');
  const button = form.querySelector('[type="submit"]');
  const say = text => { if (status) status.textContent = text || ''; };
  const value = name => (form.elements.namedItem(name)?.value || '').trim();

  let recaptchaLoaded = null;
  const loadRecaptcha = () => {
    if (!key) return Promise.resolve();
    if (!recaptchaLoaded) {
      recaptchaLoaded = new Promise(resolve => {
        if (window.grecaptcha) return resolve();
        const script = document.createElement('script');
        script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(key)}`;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
      });
    }
    return recaptchaLoaded;
  };
  form.addEventListener('focusin', loadRecaptcha, { once: true });

  // A token, or "" if none arrives in time (the server then decides, as on the contact page).
  const recaptchaToken = () => {
    if (!key) return Promise.resolve('');
    const attempt = (async () => {
      await loadRecaptcha();
      const deadline = Date.now() + WAIT_MS;
      while (!window.grecaptcha?.ready) {
        if (Date.now() > deadline) return '';
        await new Promise(r => setTimeout(r, 100));
      }
      return new Promise(resolve => {
        window.grecaptcha.ready(() => {
          window.grecaptcha.execute(key, { action: 'contact' }).then(resolve, () => resolve(''));
        });
      });
    })();
    const timeout = new Promise(resolve => setTimeout(() => resolve(''), WAIT_MS));
    return Promise.race([attempt, timeout]).catch(() => '');
  };

  const utm = () => {
    const params = new URLSearchParams(location.search);
    const out = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid']) {
      const v = params.get(k);
      if (v) out[k] = v.slice(0, 200);
    }
    return Object.keys(out).length ? out : undefined;
  };

  let sending = false;
  form.addEventListener('submit', async event => {
    // An invalid form is system.js's to report; it also stops the browser submit.
    if (!form.checkValidity()) return;
    event.preventDefault();
    if (sending) return;
    sending = true;
    if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
    // after system.js has cleared the status line for this submit
    const wait = setTimeout(() => say(form.dataset.sending || 'Sending'), 300);

    const look = value('message');
    const body = {
      firstName: value('firstName'),
      lastName: value('lastName'),
      email: value('email'),
      phone: value('phone') || undefined,
      message: [`Practice: ${value('practice')}`, look && `What to look at first: ${look}`].filter(Boolean).join('\n'),
      website: form.elements.namedItem('website')?.value || '',
      pageUrl: location.href,
      utm: utm(),
    };

    try {
      body.recaptchaToken = await recaptchaToken();
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const reply = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(reply.error || ''), { fromServer: true });
      clearTimeout(wait);
      form.reset();
      say(form.dataset.sent || 'Sent.');
    } catch (error) {
      clearTimeout(wait);
      // the API's own reason ("Please enter a valid email address."), else the kit's connection message
      say((error.fromServer && error.message) || form.dataset.failed || 'Not sent: the connection failed. Your words are still here; try again.');
    } finally {
      sending = false;
      if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
    }
  });
}
