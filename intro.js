(() => {
  const intro = document.getElementById('intro');
  history.replaceState(null, '', location.pathname + location.search + '#home');
  window.scrollTo(0,0);
  const began = performance.now();
  const resize = () => intro.style.setProperty('--intro-scale', Math.max(.6, Math.min(innerWidth / 1920, innerHeight / 1080)));
  resize();
  addEventListener('resize', resize);
  let done = false;
  let deadline;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(deadline);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const front = intro.querySelector('.avatar-view.v0');
    const turn = front.getAnimations().find(animation => animation.animationName === 'avatar-views');
    const phase = Number(turn?.currentTime ?? 0) % 2000;
    const remaining = reduced || phase < 40 ? 0 : 2000 - phase;
    // Finish the current turn before the farewell gesture starts.
    setTimeout(() => {
      intro.classList.add('avatar-settled');
      setTimeout(() => {
        intro.classList.add('closing');
        setTimeout(reveal, reduced ? 0 : 520);
      }, reduced ? 0 : 100);
    }, remaining);
    const reveal = () => {
      history.replaceState(null, '', location.pathname + location.search + '#home');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      window.scrollTo(0,0);
      document.body.classList.add('intro-revealing');
      intro.classList.add('leaving');
      setTimeout(() => {
        intro.remove();
        document.body.classList.remove('intro-pending', 'intro-revealing');
        document.dispatchEvent(new Event('intro:complete'));
        removeEventListener('resize', resize);
      }, reduced ? 0 : 520);
    };
  };
  // Never hold the usable page behind an unavailable asset or failed request.
  deadline = setTimeout(finish, 6500);
  addEventListener('DOMContentLoaded', async () => {
    const images = [...intro.querySelectorAll('img'), ...document.querySelectorAll('#home img')];
    const ready = Promise.allSettled(images.map(image => image.decode()));
    const minimum = new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, 2000 - (performance.now() - began))));
    await Promise.all([ready, minimum]);
    finish();
  }, {once:true});
})();
