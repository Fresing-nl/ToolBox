// The window's bar, the same on every screen: <body data-tab="home|house|calc|render|jobs|settings" data-tabs="…" data-jobs="…">
(function () {
  const b = document.body, here = b.dataset.tab, open = (b.dataset.tabs || 'house').split(' ').filter(Boolean);
  const T = {
    house: ['<img src="img/house-planner-icon.png" alt="">', 'House Planner'],
    calc: ['<span class="ic ph" style="border-radius:4px;font-size:9px;background:#3A4550">Bj</span>', 'Bolted-joint calculator'],
    render: ['<img src="img/fresing-render-icon.svg" alt="">', 'Fresing Render'],
    jobs: ['<svg class="ic" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 5h12M3 9h12M3 13h8"/></svg>', 'Jobs'],
  };
  const tab = id => `<div class="tab${id === here ? ' here' : ''}">${T[id][0]}<span>${T[id][1]}</span><b class="x">×</b></div>`;
  const jobs = b.dataset.jobs === 'none' ? '' : `<div class="pill${here === 'jobs' ? ' on' : ''}" title="Jobs"><span class="dot"></span><span class="label">Fresing Render · baking</span><span class="meter"><i style="width:42%"></i></span>42 %</div>`;
  const bar = document.createElement('header');
  bar.className = 'bar';
  bar.innerHTML = `
    <div class="brand"><img src="img/ft-icon.svg" alt=""><b>Fresing ToolBox</b></div>
    <nav class="tabs">
      <div class="tab home${here === 'home' ? ' here' : ''}"><svg class="ic" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8.5 9 3.5l6 5V15H3z"/></svg><span>Tools</span></div>
      ${open.map(tab).join('')}
      <div class="tab add" title="Open a tool">+</div>
    </nav>
    <div class="right">
      ${jobs}
      <div class="iconbtn${here === 'settings' ? ' on' : ''}" title="Settings"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3.9a7.6 7.6 0 0 0-2.6-1.5L14 2.6h-4l-.5 2.4a7.6 7.6 0 0 0-2.6 1.5l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-.9a7.6 7.6 0 0 0 2.6 1.5l.5 2.4h4l.5-2.4a7.6 7.6 0 0 0 2.6-1.5l2.3.9 2-3.4z"/></svg></div>
      <div class="caption"><i><svg viewBox="0 0 10 10"><path d="M0 5h10" stroke="currentColor"/></svg></i><i><svg viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/></svg></i><i><svg viewBox="0 0 10 10"><path d="M0 0l10 10M10 0 0 10" stroke="currentColor"/></svg></i></div>
    </div>`;
  b.prepend(bar);
})();
