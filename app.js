(() => {
  'use strict';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('motion-toggle');
  let requestedMotion = true;
  function applyMotion() {
    const enabled = requestedMotion && !reduceMotion.matches;
    document.body.classList.toggle('motion-off', !enabled);
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.setAttribute('aria-label', enabled ? '关闭装饰动画' : '开启动画（遵循系统减少动态效果设置）');
    toggle.querySelector('.motion-label').textContent = enabled ? 'Motion on' : 'Motion off';
    window.academicParrot?.setMotion(enabled);
    toggle.title = reduceMotion.matches ? '系统已开启减少动态效果' : '';
  }
  toggle.addEventListener('click', () => { requestedMotion = !requestedMotion; applyMotion(); });
  reduceMotion.addEventListener('change', applyMotion);
  const dialog = document.getElementById('project-dialog');
  const dialogContent = dialog.querySelector('.dialog-content');
  const figureViewport = dialog.querySelector('.figure-viewport');
  const projects = window.academicResearch || {};
  let dialogTrigger = null;
  function showFigure(project,index) {
    const figure=project.figures[index],cover=document.getElementById('dialog-cover');
    if(!figure)return;
    cover.src=figure.src;cover.alt=figure.alt;cover.width=figure.width;cover.height=figure.height;
    document.getElementById('dialog-caption').textContent=figure.caption;
    document.getElementById('open-original').href=figure.src;
    const download=document.getElementById('download-cover');
    const extension=figure.src.match(/\.(png|jpe?g|webp)$/i)?.[1]||'webp';
    download.href=figure.src;download.download=`${project.id}-${index+1}.${extension}`;
    document.querySelectorAll('#dialog-figures button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    figureViewport.scrollLeft=0;
  }
  function openProject(key, poster, trigger) {
    const project = projects[key];
    const article = document.querySelector(`[data-project="${key}"]`);
    if (!project || !article) return;
    dialog.dataset.view = poster ? 'figures' : 'overview';
    figureViewport.setAttribute('aria-label', poster ? '研究图，可左右滑动查看，向上滑动继续阅读' : '研究图');
    document.getElementById('dialog-title').textContent = project.title;
    document.getElementById('dialog-publication-meta').textContent = `${project.status}${project.venue?' · '+project.venue:''}${project.authors.length?' / '+project.authors.join(', '):''}`;
    document.getElementById('dialog-description').textContent = project.description;
    document.getElementById('dialog-note').textContent=project.note;
    document.getElementById('dialog-kicker').textContent = `${project.name} · ${poster?'Research figures':'Research overview'}`;
    const figures=document.getElementById('dialog-figures');figures.replaceChildren();
    const hasFigures=project.figures.length>0;
    figures.hidden=!hasFigures;
    figureViewport.hidden=!hasFigures;
    const figureHint = dialog.querySelector('.figure-scroll-hint');
    figureHint.hidden=!hasFigures || !poster;
    figureHint.textContent='左右滑动查看研究图，上下滑动继续阅读';
    document.querySelector('.dialog-actions').hidden=!hasFigures;
    document.getElementById('dialog-caption').hidden=!hasFigures;
    project.figures.forEach((figure,index)=>{
      const button=document.createElement('button');button.type='button';button.textContent=figure.label;
      button.setAttribute('aria-pressed',String(index===0));button.addEventListener('click',()=>showFigure(project,index));figures.append(button);
    });
    const related=document.getElementById('dialog-related');related.replaceChildren();related.hidden=!project.related;
    if(project.related){
      for(const [text,tag] of [[project.related.label,'strong'],[project.related.title,'p'],[project.related.authors,'p']]){
        const element=document.createElement(tag);element.textContent=text;related.append(element);
      }
    }
    showFigure(project,0);
    dialogTrigger = trigger;
    dialog.showModal();
    figureViewport.scrollLeft = 0;
    dialogContent.scrollTop = 0;
    dialog.scrollTop = 0;
    document.body.classList.add('dialog-open');
  }
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => openProject(b.dataset.open, false, b)));
  document.querySelectorAll('[data-poster]').forEach(b => b.addEventListener('click', () => openProject(b.dataset.poster, true, b)));
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    dialogTrigger?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  });
  document.getElementById('year').textContent = new Date().getFullYear();
  applyMotion();
})();
