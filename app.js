'use strict';
const menu = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
  menu.textContent = open ? 'Close' : 'Menu';
});
const navLinks = [...document.querySelectorAll('.nav-link')];
navLinks.forEach(link => link.addEventListener('click', () => {
  navigation.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.textContent = 'Menu';
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    navigation.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = 'Menu'; menu.focus();
  }
});
const sections = navLinks.map(link => document.querySelector(link.getAttribute('href')));
let scrollScheduled = false;
function updateSection() {
  const cutoff = window.innerWidth <= 680 ? 150 : 180;
  let current = sections[0];
  for (const section of sections) if (section.getBoundingClientRect().top <= cutoff) current = section;
  navLinks.forEach(link => {
    const active = link.hash === '#' + current.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    if (active) document.getElementById('current-section').textContent = link.textContent.trim();
  });
  scrollScheduled = false;
}
window.addEventListener('scroll', () => { if (!scrollScheduled) { scrollScheduled = true; requestAnimationFrame(updateSection); } }, { passive: true });
updateSection();
const projectCards = [...document.querySelectorAll('[data-category]')];
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
  const category = button.dataset.filter;
  document.querySelector('.project-grid').classList.toggle('filter-all', category === 'all');
  document.querySelectorAll('.filter').forEach(filter => {
    filter.classList.toggle('active', filter === button);
    filter.setAttribute('aria-pressed', String(filter === button));
  });
  let count = 0;
  projectCards.forEach(card => { card.hidden = category !== 'all' && card.dataset.category !== category; if (!card.hidden) count++; });
  document.getElementById('filter-status').textContent = `${count} projects shown`;
}));
const dialog = document.getElementById('project-dialog');
const dialogContent = document.getElementById('dialog-content');
let lastProjectButton;
let projectData;
function addText(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  dialogContent.append(element);
  return element;
}
document.querySelectorAll('.project-open').forEach(button => button.addEventListener('click', async () => {
  lastProjectButton = button;
  dialogContent.replaceChildren();
  const heading = addText('h2', 'Loading project…'); heading.id = 'dialog-title';
  dialog.showModal(); document.body.classList.add('modal-open');
  try {
    if (!projectData) { const response = await fetch('projects.json'); if (!response.ok) throw new Error('Could not load project'); projectData = await response.json(); }
    const project = projectData.find(item => item.id === button.dataset.project);
    if (!project) throw new Error('Project not found');
    dialogContent.replaceChildren();
    if (project.image) { const image = document.createElement('img'); image.src = `assets/${project.image}.webp`; image.alt = `${project.name} project photograph`; image.className = 'dialog-image'; dialogContent.append(image); }
    addText('span', project.label, 'eyebrow');
    addText('h2', project.name).id = 'dialog-title';
    addText('p', project.summary);
    for (const [title, key] of [['The challenge', 'problem'], ['Contribution & implementation', 'contribution'], ['Outcome & current status', 'result']]) { addText('h3', title); addText('p', project[key]); }
    if (project.link) { const link = addText('a', project.linkLabel, 'button primary'); link.href = project.link; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    else { const link = addText('a', 'Read more in my résumé', 'button primary'); link.href = 'assets/Vinay-Singh-Resume.pdf'; link.target = '_blank'; link.rel = 'noopener'; }
  } catch (error) {
    dialogContent.replaceChildren(); addText('h2', 'Project details unavailable').id = 'dialog-title';
    addText('p', 'Please try again, or read the project summary in my résumé.');
    const link = addText('a', 'View résumé', 'button primary'); link.href = 'assets/Vinay-Singh-Resume.pdf';
  }
}));
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
dialog.addEventListener('close', () => { document.body.classList.remove('modal-open'); if (lastProjectButton) lastProjectButton.focus(); });
document.getElementById('copy-email').addEventListener('click', async () => {
  const status = document.getElementById('copy-status');
  try { await navigator.clipboard.writeText('vinay.ug24che0133@bitsindri.ac.in'); status.textContent = 'Email address copied.'; }
  catch { status.textContent = 'Please select the email address above to copy it.'; }
});
document.getElementById('year').textContent = new Date().getFullYear();
