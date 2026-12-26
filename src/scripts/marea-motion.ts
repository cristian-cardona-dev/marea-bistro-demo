// Capa de movimiento de Marea.
// - Parallax del hero por capas ([data-parallax]): la foto, el olivo y el
//   texto se desplazan a distinta velocidad al hacer scroll y, leve, con
//   el ratón. Suave (lerp), sin marear y desactivado con
//   prefers-reduced-motion; amplitud reducida en móvil.
// - Apariciones: solo desplazamiento, nunca opacidad inicial 0, para que
//   ninguna sección quede lavada al llegar por ancla (#carta, etc.).
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduced) {
  const layers = Array.from(document.querySelectorAll<HTMLElement>('#hero [data-parallax]'));
  const hero = document.getElementById('hero');
  let mouseX = 0;
  let mouseY = 0;
  let current = layers.map(() => ({ x: 0, y: 0 }));
  let raf = 0;

  const tick = () => {
    raf = 0;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
    const mobile = window.innerWidth < 1024;
    let moving = false;
    layers.forEach((el, i) => {
      const speed = parseFloat(el.dataset.parallax || '0');
      const amp = mobile ? 0.45 : 1;
      const targetY = progress * rect.height * speed * amp;
      const targetX = mouseX * 18 * speed * 4 * amp;
      const c = current[i];
      c.x += (targetX - c.x) * 0.08;
      c.y += (targetY - c.y) * 0.08;
      if (Math.abs(targetX - c.x) > 0.05 || Math.abs(targetY - c.y) > 0.05) moving = true;
      const scale = el.id === 'hero-img' ? ' scale(1.08)' : '';
      el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0)${scale}`;
    });
    if (moving) schedule();
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(tick); };

  if (layers.length && hero) {
    // Escala inicial para que el parallax no deje huecos en los bordes.
    const img = document.getElementById('hero-img');
    if (img) img.style.transform = 'scale(1.08)';
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule, { passive: true });
    hero.addEventListener('pointermove', (e) => {
      mouseX = e.clientX / window.innerWidth - 0.5;
      mouseY = e.clientY / window.innerHeight - 0.5;
      schedule();
    }, { passive: true });
    schedule();
  }

  // Apariciones suaves sin tocar la opacidad: el contenido siempre se lee.
  const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-motion="section"], [data-reveal]'));
  revealEls.forEach((el) => { el.style.transform = 'translateY(18px)'; el.style.transition = 'transform .7s cubic-bezier(.2,.7,.2,1)'; });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        (entry.target as HTMLElement).style.transform = 'none';
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
  revealEls.forEach((el) => io.observe(el));
  // Al llegar por ancla, todo lo visible queda asentado al instante.
  const settle = () => revealEls.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) { el.style.transform = 'none'; io.unobserve(el); }
  });
  addEventListener('hashchange', () => requestAnimationFrame(settle));
  requestAnimationFrame(settle);
}
