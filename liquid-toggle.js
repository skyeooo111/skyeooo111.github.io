/* LiquidToggle: spring and velocity-stretch adapted from the supplied
 * MIT-licensed Bencho Liquid toggle. https://bencho.dev/licence
 * One body, no trail: stretch along travel and preserve area across it.
 * Keep hover swelling in the same transform so translation never drifts.
 */
class LiquidToggle {
  constructor(button) {
    this.button = button;
    this.x = 0;
    this.velocity = 0;
    this.stretchVelocity = 0;
    this.target = 0;
    this.swell = 1;
    this.hot = false;
    this.frame = 0;
    this.thumbs = [...button.querySelectorAll('.thumb')];
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      this.hot = true;
      this.start();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.animateIcon(button.dataset.theme === 'dark' ? 'night' : 'day');
      }
    });
    button.addEventListener('pointerleave', () => { this.hot = false; this.start(); });
    this.paint();
  }
  setTheme(theme, reduced) {
    this.iconAnimations?.forEach(animation => animation.cancel());
    this.pendingIcon = !reduced && (theme === 'dark' ? 'night' : 'day');
    this.target = theme === 'dark' ? 47 : 0;
    this.button.dataset.theme = theme;
    if (reduced) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.x = this.target;
      this.velocity = this.stretchVelocity = 0;
      this.paint();
    } else this.start();
  }
  animateIcon(mode) {
    this.iconAnimations?.forEach(animation => animation.cancel());
    const icon = this.button.querySelector(`.${mode} .theme-icon`);
    if (mode === 'day') {
      // SunDim's cumulative sequence: top, clockwise, one ray every 70ms.
      const rays = [...icon.querySelectorAll('[data-ray]')];
      const order = [0, 4, 2, 6, 1, 5, 3, 7];
      this.iconAnimations = order.map((index, step) => rays[index].animate([
        {opacity: .2}, {opacity: 1}
      ], {duration: 150, delay: step * 70, fill: 'backwards', easing: 'ease-out'}));
      return;
    }
    const frames = mode === 'night' ? Array.from({length: 33}, (_, i) => {
      const t = i / 32;
      // Kubai Moon: a 12-degree wiggle at 2.2 Hz, about the icon center.
      return {transform: `rotate(${Math.sin(t * Math.PI * 2) * 12}deg)`, offset: t};
    }) : [
      {transform: 'rotate(0deg) scale(1)'},
      {transform: 'rotate(12deg) scale(1.06)', offset: .45},
      {transform: 'rotate(0deg) scale(1)'}
    ];
    this.iconAnimations = [icon.animate(frames, {
      duration: mode === 'night' ? 1000 / 2.2 : 480,
      easing: mode === 'night' ? 'linear' : 'ease-in-out'
    })];
  }

  paint() {
    // Speed controls the body's own stretch; there is no second droplet.
    const length = 1 + Math.min(.4, Math.abs(this.stretchVelocity) / 600) * .36;
    for (const thumb of this.thumbs) {
      const origin = thumb.closest('svg').classList.contains('night') ? 47 : 0;
      thumb.style.transform = `translateX(${this.x - origin}px) scale(${length * this.swell},${this.swell / length})`;
    }
  }
  start() {
    if (this.frame) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = performance.now();
    const tick = now => {
      const elapsed = Math.min((now - last) / 1000, .032);
      last = now;
      // Small integration steps keep the same spring stable at low frame rates.
      const steps = Math.max(1, Math.ceil(elapsed / .004));
      const dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        // Bencho's settling spring: stiffness 170, damping 21.5, mass .9.
        this.velocity += ((this.target - this.x) * 170 - this.velocity * 21.5) / .9 * dt;
        this.x += this.velocity * dt;
      }
      this.stretchVelocity += (this.velocity - this.stretchVelocity) * (1 - Math.exp(-elapsed * 24));
      this.swell += ((this.hot ? 1.035 : 1) - this.swell) * (1 - Math.exp(-elapsed * 24));
      this.paint();
      if (this.pendingIcon && Math.abs(this.target - this.x) < .15 && Math.abs(this.velocity) < 2) {
        this.animateIcon(this.pendingIcon);
        this.pendingIcon = false;
      }
      if (Math.abs(this.target - this.x) < .015 && Math.abs(this.velocity) < .1 && Math.abs(this.stretchVelocity) < .1 && Math.abs((this.hot ? 1.035 : 1) - this.swell) < .0001) {
        this.x = this.target;
        this.velocity = this.stretchVelocity = 0;
        this.paint();
        this.frame = 0;
      } else this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
