document.getElementById('year').textContent = new Date().getFullYear();

/* ---------------------------------------------------------
   THEME (light / dark)
   The initial theme is already set before paint by the small
   inline script in <head> (avoids a flash of the wrong theme).
   This just wires up the toggle button + persistence.
--------------------------------------------------------- */
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
if(themeToggle){
  themeToggle.addEventListener('click', ()=>{
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try{ localStorage.setItem('theme', next); }catch(e){ /* storage unavailable, theme just won't persist */ }
    themeToggle.setAttribute('aria-pressed', String(next === 'light'));
  });
}

/* ---------------------------------------------------------
   TOAST
--------------------------------------------------------- */
const toast = document.getElementById('toast');
let toastTimer;
function showToast(text){
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=> toast.classList.remove('show'), 3600);
}

/* ---------------------------------------------------------
   MOBILE NAV
--------------------------------------------------------- */
const siteHeader = document.getElementById('siteHeader');
const menuBtn = document.getElementById('menuBtn');
if(menuBtn && siteHeader){
  menuBtn.addEventListener('click', ()=>{
    const isOpen = siteHeader.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });
  document.querySelectorAll('.mobile-panel a').forEach(link=>{
    link.addEventListener('click', ()=>{
      siteHeader.classList.remove('menu-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ---------------------------------------------------------
   IN-PAGE NAVIGATION
--------------------------------------------------------- */
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.js-scroll').forEach(link=>{
  link.addEventListener('click', (e)=>{
    const id = link.getAttribute('href');
    const target = document.querySelector(id);
    if(target){
      e.preventDefault();
      target.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth', block:'start' });
      history.pushState(null, '', id);
    }
  });
});

/* ---------------------------------------------------------
   CONTACT FORM — sends directly, no email app opens.
   Uses Web3Forms (https://web3forms.com): a free API that
   relays the submission straight to an inbox. Get a free
   access key at web3forms.com and paste it into the hidden
   "access_key" input in index.html — that's the only setup
   needed, no server or account dashboard to configure.
--------------------------------------------------------- */
const contactForm = document.getElementById('contactForm');
if(contactForm){
  const submitBtn = contactForm.querySelector('button[type="submit"]');
  const statusEl = document.getElementById('formStatus');
  const submitLabel = submitBtn ? submitBtn.textContent : 'Send message';

  contactForm.addEventListener('submit', async (e)=>{
    e.preventDefault();

    // honeypot: if this hidden field got filled in, it's a bot — quietly stop
    const honeypot = contactForm.querySelector('input[name="botcheck"]');
    if(honeypot && honeypot.checked) return;

    const accessKey = contactForm.querySelector('input[name="access_key"]').value;
    if(!accessKey || accessKey.includes('YOUR_')){
      statusEl.textContent = 'Form isn\'t connected yet — add a Web3Forms access key in index.html.';
      statusEl.className = 'form-status error';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    statusEl.textContent = '';
    statusEl.className = 'form-status';

    try{
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(contactForm)))
      });
      const result = await res.json();

      if(result.success){
        statusEl.textContent = 'Message sent — I\'ll reply soon.';
        statusEl.className = 'form-status ok';
        showToast('Message sent — thanks for reaching out!');
        contactForm.reset();
      } else {
        throw new Error(result.message || 'Send failed');
      }
    } catch(err){
      statusEl.textContent = 'Couldn\'t send that — please try again or email raghulk220@gmail.com directly.';
      statusEl.className = 'form-status error';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
    }
  });
}

/* ---------------------------------------------------------
   CUSTOM DROPDOWN ("This is about") — a native <select>'s open
   list is drawn by the OS, not the page, so it can't follow the
   site's theme. This is a small themed listbox instead.
--------------------------------------------------------- */
const cselect = document.getElementById('reasonSelect');
if(cselect){
  const trigger = cselect.querySelector('.cselect-trigger');
  const valueEl = cselect.querySelector('.cselect-value');
  const list = cselect.querySelector('.cselect-list');
  const hiddenInput = cselect.querySelector('input[type="hidden"]');
  const options = Array.from(list.querySelectorAll('li'));
  let focusedIndex = options.findIndex(o => o.classList.contains('active'));

  function openList(){
    cselect.classList.add('open');
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    setFocused(Math.max(focusedIndex, 0));
  }
  function closeList(){
    cselect.classList.remove('open');
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  function setFocused(i){
    options.forEach(o=>o.classList.remove('focused'));
    focusedIndex = i;
    options[i].classList.add('focused');
    options[i].scrollIntoView({ block:'nearest' });
  }
  function selectOption(i){
    options.forEach(o=>{ o.classList.remove('active'); o.setAttribute('aria-selected','false'); });
    options[i].classList.add('active');
    options[i].setAttribute('aria-selected','true');
    valueEl.textContent = options[i].dataset.value;
    hiddenInput.value = options[i].dataset.value;
    focusedIndex = i;
    closeList();
    trigger.focus();
  }

  trigger.addEventListener('click', ()=> list.hidden ? openList() : closeList());
  options.forEach((opt, i)=>{
    opt.addEventListener('click', ()=> selectOption(i));
    opt.addEventListener('mouseenter', ()=> setFocused(i));
  });
  document.addEventListener('click', (e)=>{
    if(!cselect.contains(e.target)) closeList();
  });
  trigger.addEventListener('keydown', (e)=>{
    if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) e.preventDefault();
    if(list.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ')){
      openList(); return;
    }
    if(e.key === 'ArrowDown') setFocused(Math.min(focusedIndex + 1, options.length - 1));
    else if(e.key === 'ArrowUp') setFocused(Math.max(focusedIndex - 1, 0));
    else if(e.key === 'Enter' || e.key === ' ') selectOption(focusedIndex);
    else if(e.key === 'Escape'){ closeList(); trigger.focus(); }
  });
}

/* ---------------------------------------------------------
   SCROLL REVEAL
--------------------------------------------------------- */
const reveals = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries)=>{
  entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add('in-view'); io.unobserve(en.target); } });
}, { threshold:.15 });
reveals.forEach(el=>io.observe(el));

/* ---------------------------------------------------------
   LANGUAGE TOGGLE (teaching section)
--------------------------------------------------------- */
const toggle = document.getElementById('langToggle');
const texts = document.querySelectorAll('.teach-text p');
if(toggle){
  toggle.addEventListener('click', (e)=>{
    const btn = e.target.closest('button');
    if(!btn) return;
    const lang = btn.dataset.lang;
    toggle.classList.toggle('tamil', lang==='ta');
    toggle.querySelectorAll('button').forEach(b=>b.classList.toggle('active', b===btn));
    texts.forEach(p=>p.classList.toggle('active', p.dataset.lang===lang));
  });
}

/* ---------------------------------------------------------
   DEVICE-PHOTO TILT (mouse-only, respects reduced motion)
--------------------------------------------------------- */
const tiltWrap = document.getElementById('tiltWrap');
const tiltFrame = document.getElementById('tiltFrame');
if(tiltWrap && tiltFrame && !reducedMotionQuery.matches && window.matchMedia('(hover:hover)').matches){
  tiltWrap.addEventListener('mousemove', (e)=>{
    const rect = tiltWrap.getBoundingClientRect();
    const px = (e.clientX - rect.left)/rect.width - 0.5;
    const py = (e.clientY - rect.top)/rect.height - 0.5;
    tiltFrame.style.transform = `rotateY(${px*10}deg) rotateX(${-py*10}deg) translateZ(10px)`;
  });
  tiltWrap.addEventListener('mouseleave', ()=>{
    tiltFrame.style.transform = 'rotateY(0deg) rotateX(0deg)';
  });
}
