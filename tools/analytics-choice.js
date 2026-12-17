(() => {
  'use strict';
  // Release switch. Only set a fixed UTC start after a separate launch decision.
  const start = 1797496380000;
  const end = start + 30 * 86400000;
  const host = 'aksmagnets.com';
  const website = '46ff9ce7-c25c-4131-ab93-5a5cedc43512'; // Public Umami website identifier, never an API key.
  const tools = new Map([
    ['/tools/air-fryer-time-finder/', 'aft'],
    ['/tools/instant-pot-time-finder/', 'ipt'],
    ['/tools/laundry-symbol-decoder/', 'lsd'],
    ['/tools/cups-to-grams-converter/', 'ctg']
  ]);
  const path = location.pathname;
  const tool = tools.get(path);
  const current = () => Number.isSafeInteger(start) && start > 0 &&
    Date.now() >= start && Date.now() < end && location.origin === 'https://' + host &&
    location.pathname === path;
  if (!tool || location.origin !== 'https://' + host || document.getElementById('aks-choice')) return;

  const key = 'aks.tools.analytics.v1';
  const record = choice => JSON.stringify({version:1, choice, expires:end});
  if (!current()) {
    if (Number.isSafeInteger(start) && Date.now() >= end) {
      try { if ([record('allow'),record('decline')].includes(localStorage.getItem(key))) localStorage.removeItem(key); } catch {}
    }
    return;
  }
  let refused = false, viewed = false, editing = false;
  const pending = new Set();
  function restricted() {
    return navigator.globalPrivacyControl === true ||
      [navigator.doNotTrack, window.doNotTrack].some(v => v === '1' || v === 'yes') ||
      localStorage.getItem('aks.analytics.exclude') === '1';
  }
  function state() {
    try {
      if (!current()) return 'expired';
      if (restricted()) return 'blocked';
      if (refused) return 'unavailable';
      const saved = localStorage.getItem(key);
      if (saved === record('allow')) return 'allow';
      if (saved === record('decline')) return 'decline';
      return 'unset';
    } catch { return 'unavailable'; }
  }
  function stop() {
    pending.forEach(c => c.abort());
    pending.clear();
  }
  function choose(value) {
    refused = true;
    stop();
    try {
      localStorage.removeItem(key);
      if (current() && !restricted()) {
        localStorage.setItem(key,record(value));
        refused = localStorage.getItem(key) !== record(value);
      }
    } catch { /* Stay off if browser storage is inaccessible. */ }
    editing = false;
    sync();
    $('state').focus();
  }
  function channel() {
    if (!document.referrer) return 'unknown';
    try {
      const u = new URL(document.referrer);
      if (u.protocol !== 'https:' || u.port || u.username || u.password) return 'unknown';
      const h = u.hostname.replace(/^www\./,'');
      if (h === host) return 'internal';
      if (/(^|\.)pinterest\.(com|ca)$/.test(h) || h === 'pin.it') return 'pinterest';
      if (['google.com','google.ca','bing.com','duckduckgo.com'].includes(h)) return 'search';
      return new Map([['chatgpt.com','chatgpt'],['chat.openai.com','chatgpt'],
        ['claude.ai','claude'],['gemini.google.com','gemini'],['perplexity.ai','perplexity'],
        ['copilot.microsoft.com','copilot']]).get(h) || 'other';
    } catch { return 'unknown'; }
  }
  // Direct, minimized HTTP event format. No remote JS or automatic URL collection.
  function send(name,data) {
    if (state() !== 'allow') return;
    try {
      const payload = {website, hostname:host, url:path, salt:new Date().toISOString().slice(0,10)};
      if (name) payload.name = name;
      if (data) payload.data = data;
      const controller = new AbortController();
      pending.add(controller);
      const timeout = setTimeout(() => controller.abort(), 5000);
      const finish = () => { clearTimeout(timeout); pending.delete(controller); };
      try {
        fetch('https://gateway.umami.is/api/send', {
          method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
          cache:'no-store', keepalive:true, signal:controller.signal,
          headers:{'Content-Type':'application/json'}, body:JSON.stringify({type:'event',payload})
        }).then(finish,finish);
      } catch { finish(); }
    } catch { /* Never delay navigation or retry failed events. */ }
  }
  const panel = document.querySelector('.aft-start-state') || document.querySelector('.aft-search-panel');
  const footer = document.querySelector('.footer-bottom');
  if (!panel || !footer) return;
  // Constant markup only. No user input is interpolated.
  panel.insertAdjacentHTML('afterend', `<section id="aks-choice" aria-label="Optional analytics">
<div id="aks-form">
<h2 tabindex="-1" id="aks-question">Help us improve our free tools?</h2>
<p>With your permission, we use Umami to count tool visits, broad result categories, unsuccessful searches and Amazon link clicks. We leave out search words and amounts. Umami uses your IP address and browser details to estimate location and group visits by day. We store analytics in the US for up to six months.</p>
<p class="aks-hint">You can use every tool either way. Change your choice in the footer.</p>
<div id="aks-controls"><button id="aks-yes">Allow analytics</button><button id="aks-no">No thanks</button><button class="aks-link" aria-expanded="false" aria-controls="aks-notice" id="aks-more">Privacy details</button></div>
<div id="aks-notice" hidden>
<h3>What we count</h3>
<p>On the Air Fryer and Instant Pot time finders, Cups-to-Grams Converter and Laundry Symbol Decoder, we count visits, broad referral sources, result categories, confirmed searches with no matches, and which magnet links people click and where. We use these counts to improve our tools.</p>
<p>We exclude exact items, typed searches, amounts, shared link details and Amazon tracking codes from analytics. Amazon applies its own privacy practices when you follow a product link. We use Amazon Attribution separately to measure referrals.</p>
<h3>How Umami handles information</h3>
<p>Umami processes your IP address and browser details to deliver the service, estimate your location and group activity for a day. Standard analytics records omit your IP address. Separate security and operational logs may contain it.</p>
<p>Analytics are stored in the US for up to six months. Backups may take longer to clear. Processing may occur in other countries, where local laws can allow government access.</p>
<h3>Your choice</h3>
<p>Analytics stay off unless you allow them. We respect Global Privacy Control and Do Not Track. During the 30-day pilot, this browser remembers your choice until the pilot ends. Use “Analytics choices” in the footer to change it. Turning analytics off stops future collection. It does not delete earlier records.</p>
<p>For privacy questions, access or corrections, email AKS Magnets at aksmagnets@gmail.com.</p>
<button class="aks-link" id="aks-back">Back to choices</button>
</div></div>
<div id="aks-summary" hidden><span tabindex="-1" role="status" id="aks-state"></span><button id="aks-change" class="aks-link">Change choice</button></div>
</section>`);
  footer.insertAdjacentHTML('beforeend','<button type="button" id="aks-preferences">Analytics choices</button>');
  const $ = id => document.getElementById('aks-' + id);
  function details(open) {
    $('notice').hidden = !open;
    $('more').setAttribute('aria-expanded',String(open));
    $('more').textContent = open ? 'Hide details' : 'Privacy details';
  }
  function sync() {
    const value = state();
    const on = value === 'allow';
    if (!on) stop();
    $('choice').hidden = $('preferences').hidden = value === 'expired';
    if (value === 'expired') {
      try { if ([record('allow'),record('decline')].includes(localStorage.getItem(key))) localStorage.removeItem(key); } catch {}
      return;
    }
    const compact = !editing && value !== 'unset';
    $('form').hidden = compact;
    $('summary').hidden = !compact;
    $('state').textContent = value === 'blocked' ? 'Analytics are off under your privacy settings.' :
      value === 'unavailable' ? 'Analytics are off. Your choice could not be saved in this browser.' :
      on ? 'Optional analytics are on.' : 'Optional analytics are off.';
    $('yes').disabled = value === 'blocked' || value === 'unavailable';
    $('yes').textContent = on ? 'Keep analytics on' : 'Allow analytics';
    $('no').textContent = on ? 'Turn off analytics' : 'No thanks';
    $('change').textContent = $('yes').disabled ? 'Privacy details' : 'Change choice';
    if (on && !viewed) { viewed = true; send(null,{source:channel()}); }
  }
  function openChoice() {
    editing = true; sync(); details($('yes').disabled); $('question').focus();
  }
  $('preferences').onclick = $('change').onclick = openChoice;
  $('more').onclick = () => details($('notice').hidden);
  $('back').onclick = () => { details(false); $('more').focus(); };
  $('choice').onkeydown = e => { if (e.key === 'Escape' && !$('notice').hidden) $('back').click(); };
  $('yes').onclick = e => { if (e.isTrusted) choose('allow'); };
  $('no').onclick = e => { if (e.isTrusted) choose('decline'); };
  window.addEventListener('storage', e => {
    if (e.key === null || e.key === key || e.key === 'aks.analytics.exclude') { editing=false; sync(); }
  });
  window.addEventListener('pageshow',sync);
  document.addEventListener('visibilitychange',sync);
  function schedule() {
    sync();
    if (current()) setTimeout(schedule, Math.min(86400000,Math.max(10,end-Date.now())));
  }
  schedule();

  const products = {
    aft: {B091FB7KKS:'AFRY', B09TQC3CJR:'GAFRY'},
    ipt: {B096MW1JMS:'IPOT'},
    lsd: {B08Y6BKRSN:'LS'},
    ctg: {B08TRRTNWQ:'KCM', B0CJLXDHH4:'KCMG'}
  }[tool];
  const categories = {
    aft:'beef breads-baking breakfast frozen-foods pork-lamb poultry reheating seafood sweets vegetables',
    ipt:'beans-legumes beef eggs fruit other-meats pork-lamb poultry rice-grains seafood stocks-broths vegetables',
    ctg:'dairy-and-fats grains-and-cereals vegetables flours fruit liquids-and-oils nuts-and-seeds baking-and-pantry sugars-and-sweeteners beans-and-legumes',
    lsd:'washing wash-temperature tumble-dry natural-dry bleaching dry-cleaning ironing'
  }[tool].split(' ');
  function action(name,label) {
    const category = label?.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-');
    if (category === 'chicken' && tool === 'aft') return send(name,{category:'poultry'});
    if (categories.includes(category)) send(name,{category});
  }
  function conversion() {
    const index = document.getElementById('ctg-ingredient').value;
    if (index && !document.getElementById('ctg-copy').disabled)
      action('conversion', window.AKS_CUP_WEIGHTS?.[index]?.category);
  }
  function activation(e) {
    if (!e.isTrusted || e.defaultPrevented || state() !== 'allow') return;
    if (e.type === 'auxclick' ? e.button !== 1 : e.button !== 0) return;
    const link = e.target.closest('a[href]');
    if (link) {
      const u = new URL(link.href);
      const asin = /^\/dp\/([A-Z0-9]{10})$/.exec(u.pathname)?.[1];
      if (u.origin !== 'https://www.amazon.com' || u.username || u.password || !Object.hasOwn(products,asin)) return;
      const placement = link.matches('.af-amazon-image') ? 'image' :
        link.matches('.af-amazon-title') ? 'title' :
        link.matches('.product-amazon-button') ? 'button' :
        link.closest('.af-variant') ? 'variant' : null;
      if (placement) send('amazon_click',{magnet:products[asin],placement});
      return;
    }
    if (e.type !== 'click') return;
    const button = e.target.closest('button');
    if (!button) return;
    if (tool === 'lsd' && button.matches('.lsd-symbol[aria-pressed="true"]'))
      action('symbol_select',button.closest('.lsd-group')?.dataset.category);
    if ((tool === 'aft' || tool === 'ipt') && button.matches('.'+tool+'-copy'))
      action('copy_attempt',button.closest('.aft-result-card')?.querySelector('.aft-result-category')?.textContent);
    if (tool === 'ctg' && button.matches('#ctg-fractions [data-amount]')) conversion();
  }
  document.addEventListener('click',activation);
  document.addEventListener('auxclick',activation);
  document.addEventListener('change', e => {
    if (tool === 'ctg' && e.isTrusted && state() === 'allow' &&
      ['ctg-ingredient','ctg-amount'].includes(e.target.id)) conversion();
  });
  const search = document.getElementById(tool+'-search');
  const count = document.getElementById(tool+'-count');
  let submitted = false;
  search?.addEventListener('input', () => { submitted=false; });
  search?.addEventListener('keydown', e => {
    if (!e.isTrusted || e.isComposing || e.key !== 'Enter' || e.repeat || submitted ||
        state() !== 'allow' || !search.value.trim() || !/^0\s/.test(count?.textContent || '')) return;
    submitted = true;
    send('no_match');
  });
})();
