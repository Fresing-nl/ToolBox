'use strict';
// The pinning guide (task 0012): how to bring the Ft icon out from under ^ next to the clock, one step at a time.
// The pictures carry no words; what a reader must recognise on them is laid on top here, from the language file.
(function () {
  const fmt = window.ToolboxFormat;
  const pictures = window.GUIDE_PICTURES;
  const $ = (id) => document.getElementById(id);
  let t = (key) => key;
  let step = 0;

  function show() {
    const s = pictures.steps[step];
    $('count').textContent = t('guide.step-count', { n: step + 1, count: pictures.steps.length });
    $('image').src = s.picture;
    $('text').textContent = t(s.text);
    const box = $('picture');
    for (const old of box.querySelectorAll('.label')) old.remove();
    for (const l of s.labels) {
      const el = document.createElement('div');
      el.className = 'label ' + l.kind;
      el.style.left = l.x + 'px';
      el.style.top = l.y + 'px';
      el.style.width = l.w + 'px';
      el.style.height = l.h + 'px';
      const span = document.createElement('span');
      span.textContent = t(l.key);
      el.appendChild(span);
      el.dataset.key = l.key;
      box.appendChild(el);
    }
    $('back').disabled = step === 0;
    $('next').disabled = step === pictures.steps.length - 1;
  }

  function go(by) {
    const to = Math.min(pictures.steps.length - 1, Math.max(0, step + by));
    if (to !== step) {
      step = to;
      show();
    }
  }

  async function loadTexts() {
    const answer = await window.guide.texts();
    const texts = answer.texts;
    t = (key, vars) => fmt.fill(Object.prototype.hasOwnProperty.call(texts, key) ? texts[key] : key, vars);
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    document.title = t('guide.title');
    document.documentElement.lang = answer.locale;
    show();
  }

  $('back').addEventListener('click', () => go(-1));
  $('next').addEventListener('click', () => go(1));
  $('close').addEventListener('click', () => window.guide.close(false));
  $('dont-show').addEventListener('click', () => window.guide.close(true));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') window.guide.close(false);          // not shown: key names
    else if (event.key === 'ArrowRight') go(1);                     // not shown
    else if (event.key === 'ArrowLeft') go(-1);                     // not shown
  });
  async function loadKeepRunning() {
    $('keep-running').checked = (await window.guide.keepRunning()) === true;
  }
  $('keep-running').addEventListener('change', () => window.guide.setKeepRunning($('keep-running').checked));

  window.guide.onTextsChanged(loadTexts);
  window.guide.onSettingsChanged(loadKeepRunning);
  loadTexts();
  loadKeepRunning();
})();
