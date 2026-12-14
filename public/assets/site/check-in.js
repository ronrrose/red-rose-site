/*
  The private client check-in (/check-in, form[data-check-in]).

  system.js checks the fields and shows their errors; this sends a valid form to
  /api/check-in as JSON, then swaps the form for the thank-you, which is already
  in the page's HTML. Every client sees the same thank-you and the same Google
  review button, whatever the rating: the rating only decides whether the extra
  "Ron will reach out" line shows. Never make the Google button depend on it.
*/
const form = document.querySelector('form[data-check-in]');
const thanks = document.querySelector('[data-check-in-thanks]');

if (form && thanks) {
  const status = form.querySelector('[data-form-status]');
  const button = form.querySelector('[type="submit"]');
  const low = thanks.querySelector('[data-check-in-low]');
  const lowMax = Number(form.dataset.lowMax) || 3;
  const say = text => { if (status) status.textContent = text || ''; };
  const value = name => (form.elements.namedItem(name)?.value || '').trim();
  const radios = [...form.querySelectorAll('input[name="rating"]')];

  // system.js marks every radio invalid on a failed submit and clears only the one picked: clear the group.
  for (const r of radios) r.addEventListener('change', () => {
    for (const x of radios) x.removeAttribute('aria-invalid');
    const err = document.getElementById('ci-rating-err');
    if (err) err.hidden = true;
  });

  let sending = false;
  form.addEventListener('submit', async event => {
    // An invalid form is system.js's to report.
    if (!form.checkValidity()) return;
    event.preventDefault();
    if (sending) return;
    sending = true;
    if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
    const wait = setTimeout(() => say(form.dataset.sending || 'Sending'), 300);
    const rating = Number(value('rating'));

    try {
      const res = await fetch('/api/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          feedback: value('feedback'),
          name: value('name'),
          email: value('email'),
          website: form.elements.namedItem('website')?.value || '',
          pageUrl: location.origin + location.pathname,
        }),
      });
      const reply = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(reply.error || ''), { fromServer: true });
      clearTimeout(wait);
      say('');
      if (low) low.hidden = !(rating <= lowMax);
      form.hidden = true;
      thanks.hidden = false;
      thanks.querySelector('h2')?.focus();
    } catch (error) {
      clearTimeout(wait);
      say((error.fromServer && error.message) || 'Not sent: the connection failed. Your answers are still here; try again.');
    } finally {
      sending = false;
      if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
    }
  });
}
