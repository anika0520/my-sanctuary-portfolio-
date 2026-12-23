// Small interface helpers shared by every module.
export const $ = (s) => document.querySelector(s);
export const el = (t, a = {}, ...kids) => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : k === 'class' ? e.className = a[k] : k === 'value' ? e.value = a[k] : a[k] !== false && a[k] != null && e.setAttribute(k, a[k]); e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
export const btn = (t, fn, c = '') => el('button', { class: 'go ' + c, onclick: fn }, t);
export const linkOr = (v) => { const u = String(v || ''); return /^https:\/\//.test(u) ? el('a', { href: u, target: '_blank', rel: 'noopener' }, u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')) : /^[^\s@[\]]+@[^\s@]+\.\w+$/.test(u) ? el('a', { href: 'mailto:' + u }, u) : u; };
export const dl = (rows) => el('dl', {}, rows.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, typeof b === 'string' ? linkOr(b) : b))));
export const shot = (p) => p.pic && el('img', { class: 'shot', src: new URL(`../photos/${p.pic}.webp`, import.meta.url).href, alt: p.art ? `An illustration for ${p.name}` : `${p.name}, a picture of the app`, loading: 'lazy' });
export const certPic = (a) => a[2] && el('a', { href: new URL(`../photos/${a[2]}.webp`, import.meta.url).href, target: '_blank', rel: 'noopener', class: 'cert', title: 'Open it larger' }, el('img', { src: new URL(`../photos/${a[2]}.webp`, import.meta.url).href, alt: `The certificate: ${a[0]}, ${a[1]}`, loading: 'lazy' }));
export const list = (rows) => el('ul', { class: 'list' }, rows.map(([a, b, fn]) => el('li', {}, el('button', { onclick: fn }, el('b', {}, a), b && el('small', {}, b)))));
export const store = { get(k) { try { return localStorage.getItem('mer-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mer-' + k, v); return true; } catch { return false; } } };
let tt; export const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3600); };
export const count = (t) => { const e = $('#count'); e.textContent = t; e.classList.toggle('word', t.length > 2); };
export const wait = (s) => new Promise(r => setTimeout(r, s * 1000));
