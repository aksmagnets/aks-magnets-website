(() => {
  const button = document.querySelector('.menu-button');
  const nav = document.querySelector('.nav-links');

  if (button && nav) {
    function setOpen(open) {
      nav.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    }

    button.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setOpen(false));
    });

    function dismiss(event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        setOpen(false);
        button.focus();
      }
    }
    button.addEventListener('keydown', dismiss);
    nav.addEventListener('keydown', dismiss);
    setOpen(false);
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
