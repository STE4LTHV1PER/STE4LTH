/** animation.js — compact readable version */
const glassCards = document.querySelectorAll('.glass-card');
const observerOptions = { threshold: 0.12 };

const toMs = v => {
  if (!v) return null;
  const s = String(v).trim();
  return s.endsWith('ms') ? s : `${s}ms`;
};

const toPx = v => {
  if (!v) return null;
  const s = String(v).trim();
  return isNaN(s) ? s : `${Number(s)}px`;
};

const once = v => v !== undefined && String(v).toLowerCase() === 'true';

const apply = el => {
  const ds = el.dataset;
  if (ds.animDuration) el.style.setProperty('--glass-anim-duration', toMs(ds.animDuration));
  if (ds.animOffset) el.style.setProperty('--glass-translate', toPx(ds.animOffset));
  if (ds.animEasing) el.style.setProperty('--glass-anim-easing', ds.animEasing);
};

const io = new IntersectionObserver((entries, obs) => {
  for (const entry of entries) {
    const el = entry.target;
    apply(el);

    if (entry.isIntersecting) {
      el.classList.add('in-view');
      if (once(el.dataset.animOnce)) obs.unobserve(el);
    } else {
      if (!once(el.dataset.animOnce)) el.classList.remove('in-view');
    }
  }
}, observerOptions);

function init() {
  glassCards.forEach(el => { apply(el); io.observe(el); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
