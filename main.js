/* ---------- 1. Exploding burger: 80 frames drawn on a canvas ---------- */
const COUNT = 80;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Without animation, show the finished exploded frame
const seq = { f: calm || !window.gsap || !window.ScrollTrigger ? COUNT - 1 : 0 };
const ctx = document.getElementById('frames').getContext('2d');
const frames = Array.from({ length: COUNT }, (_, i) => {
  const img = new Image();
  img.onload = () => i === Math.round(seq.f) && draw();
  img.src = `assets/frames/${String(i + 1).padStart(3, '0')}.webp`;
  return img;
});
function draw() {
  const img = frames[Math.round(seq.f)];
  if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0);
}

/* ---------- 2. Videos and card photos ---------- */
document.querySelector('.hero-video').play().catch(() => {});
document.querySelectorAll('.card img').forEach(img => {
  const ready = () => img.classList.add('ready');
  if (img.complete && img.naturalWidth) ready();
  else { img.onload = ready; img.onerror = () => img.remove(); }
});

/* ---------- 3. Particles and CTA micro-interaction ---------- */
const embers = document.getElementById('embers');
for (let i = 0; i < (innerWidth < 900 ? 14 : 30); i++) {
  const e = document.createElement('span');
  e.className = 'ember';
  e.style.cssText = `left:${Math.random() * 100}%;animation-duration:${6 + Math.random() * 8}s;animation-delay:${-Math.random() * 10}s`;
  embers.appendChild(e);
}
const cta = document.getElementById('cta');
cta.addEventListener('click', () => {
  cta.textContent = 'Reserved ✓'; // demo only: connect a real ordering link here
  setTimeout(() => (cta.textContent = 'Order Now'), 2400);
});

/* ---------- 4. Scroll choreography (page stays readable if CDNs fail) ---------- */
if (window.gsap && window.ScrollTrigger) initScroll();

function initScroll() {
  gsap.registerPlugin(ScrollTrigger);

  // Inertial scrolling, driven by GSAP's ticker so both stay in sync
  if (window.Lenis && !calm) {
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const mm = gsap.matchMedia();

  // Desktop: pinned, scrubbed timelines. Created in page order.
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=120%', pin: true, scrub: 1 } })
      .fromTo('#hero .line', { opacity: 0, y: 60 }, { opacity: 1, y: 0, stagger: 0.5 })
      .to('#hero .stage', { scale: 1.12, duration: 1 }, 0);

    gsap.timeline({ scrollTrigger: { trigger: '#explode', start: 'top top', end: '+=220%', pin: true, scrub: 1 } })
      .to(seq, { f: COUNT - 1, duration: 2, ease: 'none', onUpdate: draw })
      .fromTo('.labels li', { opacity: 0, x: i => (i % 2 ? -30 : 30) }, { opacity: 1, x: 0, stagger: 0.3 }, 1)
      .to({}, { duration: 0.8 }); // hold the finished frame

    const track = document.querySelector('.track');
    const rail = track.parentElement;
    rail.style.overflow = 'hidden';
    const distance = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, { x: () => -distance(), ease: 'none', scrollTrigger: {
      trigger: '#taste', start: 'top top', end: () => '+=' + distance(), pin: true, scrub: 1, invalidateOnRefresh: true } });
    return () => (rail.style.overflow = '');
  });

  // Mobile: no pinning, just light scrubbed motion
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.from('#hero .line', { opacity: 0, y: 30, stagger: 0.25, duration: 1 });
    gsap.to(seq, { f: COUNT - 1, ease: 'none', onUpdate: draw,
      scrollTrigger: { trigger: '#frames', start: 'top 70%', end: 'top 5%', scrub: 0.5 } });
  });

  // Reduced motion: stop here (frame 80 is already shown)
  if (calm) return;

  // All screens: sizzle frame grows into view, CTA text rises
  gsap.fromTo('.frame', { scale: 0.82, opacity: 0 }, { scale: 1, opacity: 1,
    scrollTrigger: { trigger: '#sizzle', start: 'top 90%', end: 'top 15%', scrub: true } });
  gsap.from('.reveal', { y: 50, opacity: 0, stagger: 0.12, duration: 1,
    scrollTrigger: { trigger: '#order', start: 'top 60%' } });

  // Play the sizzle only while it is on screen
  const sizzle = document.querySelector('#sizzle video');
  ScrollTrigger.create({ trigger: '#sizzle', onToggle: s => (s.isActive ? sizzle.play().catch(() => {}) : sizzle.pause()) });
}
