(() => {
  document.documentElement.classList.add('js');
  const progress = document.querySelector('[data-reading-progress]');
  const backTop = document.querySelector('[data-back-top]');
  const toast = document.querySelector('[data-toast]');
  const copyButton = document.querySelector('[data-copy-link]');
  const shareButton = document.querySelector('[data-share]');

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
    if (progress) progress.style.width = value + '%';
    if (backTop) backTop.classList.toggle('is-visible', window.scrollY > 640);
  };
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  backTop?.addEventListener('click', () => window.scrollTo({top:0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}));

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
  };

  copyButton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      showToast('链接已复制');
    } catch {
      showToast('请从地址栏复制链接');
    }
  });

  shareButton?.addEventListener('click', async () => {
    const payload = {title: document.title, text: document.querySelector('meta[name="description"]')?.content || '', url: location.href};
    if (navigator.share) {
      try { await navigator.share(payload); } catch {}
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(location.href);
      showToast('链接已复制');
    }
  });

  const headings = [...document.querySelectorAll('.article-body h2[id]')];
  const tocLinks = [...document.querySelectorAll('[data-toc-link]')];
  if ('IntersectionObserver' in window && headings.length) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter(e => e.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      tocLinks.forEach(link => link.classList.toggle('is-active', link.getAttribute('href') === '#' + visible.target.id));
    }, {rootMargin:'-15% 0px -72% 0px', threshold:[0,1]});
    headings.forEach(h => observer.observe(h));
  }

  const reveals = [...document.querySelectorAll('.reveal')];
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); revealObserver.unobserve(entry.target); } });
    }, {threshold:.08});
    reveals.forEach(el => revealObserver.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }
})();
