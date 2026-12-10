// Builds index.html from src/template.html and the files in data/.
// Edit the data files, then run:  node build.js
const fs = require('fs'), path = require('path');
const root = __dirname;
const load = n => JSON.parse(fs.readFileSync(path.join(root, 'data', n + '.json'), 'utf8'));
const D = Object.fromEntries(['site', 'education', 'work', 'journey', 'awards', 'projects', 'publications', 'skills'].map(n => [n, load(n)]));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = s => esc(s).replace(/"/g, '&quot;');
const img = (i, cls, extra = {}) => {
  const a = { alt: i.alt, class: cls, height: i.height, loading: extra.loading, src: i.src, style: i.style, width: i.width };
  return '<img' + Object.keys(a).filter(k => a[k] != null && a[k] !== '').map(k => ` ${k}="${attr(a[k])}"`).join('') + '/>';
};

const R = {};
R.nav = () => D.site.nav.map(n => `<a href="${attr(n.href)}">${esc(n.label)}</a>`).join('\n') + '\n';

R.hero = () => {
  const h = D.site.hero;
  return `<section class="hero" id="top">
<canvas aria-hidden="true" class="hero__canvas" id="ripples"></canvas>
<div class="hero__text">
<h1 aria-label="${attr(h.lines.join(' '))}" class="hero__name">
${h.lines.map(l => `<span class="line"><span class="line__in" data-split="">${esc(l)}</span></span>`).join('\n')}
</h1>
<p class="hero__tag">${esc(h.tagline)}</p>
<p class="hero__sub">${esc(h.sub)}</p>
</div>
<figure class="hero__photo">
<div class="hero__frame">
<img alt="${attr(h.photo.alt)}" fetchpriority="high" height="${h.photo.height}" src="${attr(h.photo.src)}" width="${h.photo.width}"/>
</div>
</figure>
</section>
`;
};

R.about = () => {
  const a = D.site.about;
  return `<section class="about" id="about">
<figure class="about__photo">
${img(a.photo)}
</figure>
<div class="about__body">
<h2 class="about__title">${esc(a.title)}</h2>
${a.paragraphs.map(p => `<p class="about__more">${esc(p)}</p>`).join('\n')}
</div>
</section>
`;
};

R.education = () => D.education.map(e => `<article class="edu-b edu-b--${attr(e.variant)}">
${img(e.logo, 'edu-b__logo', { loading: 'lazy' })}
<div class="edu-b__text">
<p class="tl__date">${esc(e.date)}</p>
<h3><span class="rise">${esc(e.title)}</span></h3>
<p class="tl__org">${esc(e.org)}</p>
</div>
</article>`).join('\n') + '\n';

R.work = () => D.work.map(w => `<article class="proj">
<div class="proj__text">
<h3>${esc(w.title)}</h3>
<p class="proj__what">${esc(w.what)}</p>
<p>${esc(w.text)}</p>
</div>
<figure class="proj__media${w.logoMedia ? ' proj__media--logo' : ''}">${img(w.img)}</figure>
</article>`).join('\n') + '\n';

R.journey = () => D.journey.map(j => `<li class="tl__item" data-month="${attr(j.month)}" data-year="${attr(j.year)}" id="${attr(j.id)}">
<span aria-hidden="true" class="tl__dot"></span>
<div class="tl__body">
<p class="tl__date">${esc(j.date)}</p>
<h3><span class="rise">${esc(j.title)}</span></h3>
<p class="tl__org">${esc(j.org)}</p>
<p>${esc(j.text)}</p>
</div>
</li>`).join('\n') + '\n';

R.awards = () => {
  const A = D.awards;
  const shot = s => {
    const cap = `${s.title}. ${s.place}`;
    return `<figure class="shot" style="--r:${s.ratio}"><button aria-label="Open photo: ${attr(s.title)}" class="shot__btn" data-cap="${attr(cap)}" data-full="${attr(s.src)}" type="button"><img alt="${attr(cap)}" height="${s.height}" src="${attr(s.src)}" width="${s.width}"/></button><figcaption><b>${esc(s.title)}</b><span>${esc(s.place)}</span></figcaption></figure>`;
  };
  const clip = c => {
    const where = `${c.outlet}, ${c.date}`;
    return `<figure class="clip"><button aria-label="Open clipping: ${attr(where)}" class="shot__btn" data-cap="${attr(where + '. ' + c.note)}" data-full="${attr(c.src)}" type="button"><img alt="${attr(where)}" src="${attr(c.src)}"/></button><figcaption><b>${esc(c.outlet)}</b><span>${esc(c.date)}</span><em>${esc(c.note)}</em></figcaption></figure>`;
  };
  return `<h2 class="awards__title">${esc(A.title)}</h2>
<p class="awards__lede">${esc(A.lede)}</p>
<div class="gallery">
${A.rows.map(r => `<div class="gal-row${r.end ? ' gal-row--end' : ''}">\n${r.shots.map(shot).join('\n')}\n</div>`).join('\n')}
</div>
<h3 class="press__title">${esc(A.pressTitle)}</h3>
<div class="press">
${A.press.map(clip).join('\n')}
</div>
`;
};

R.projects = () => D.projects.items.map(p => `<li class="mini" id="${attr(p.id)}">
<div class="mini__head"><h3>${esc(p.title)}</h3><p>${esc(p.meta)}</p></div>
<div class="mini__body"><p>${esc(p.text)}</p>${p.me ? `\n<p class="mini__me">${esc(p.me)}</p>` : ''}</div>
${img(p.img, 'mini__img')}
</li>`).join('\n') + '\n';

R.publications = () => D.publications.items.map(p => {
  const link = `href="${attr(p.url)}" rel="noopener" target="_blank"`;
  return `<article class="pub">
<h3><a ${link}>${esc(p.title)}</a></h3>
<p class="pub__meta">${esc(p.meta)}</p>
<p>${esc(p.text)}</p>
<p><a class="pub__link" ${link}>${esc(p.linkLabel)}</a></p>
</article>`;
}).join('\n') + '\n';

R.skills = () => D.skills.groups.map(g => `<article class="sg">
<h3>${esc(g.title)}</h3>
<ul>${g.items.map(i => `<li><span class="pill">${esc(i)}</span></li>`).join('')}</ul>
</article>`).join('\n') + '\n';

R.footer = () => {
  const f = D.site.footer;
  return `<footer class="foot" id="contact">
<canvas aria-hidden="true" class="foot__canvas" id="ripples2"></canvas>
<div class="foot__main">
<div class="foot__text">
<h2 class="foot__big">${esc(f.heading)}</h2>
<p class="foot__sub">${esc(f.sub)}</p>
<span class="foot__mailrow"><a class="foot__mail" href="mailto:${attr(f.email)}">${esc(f.email)}</a><button class="copy" id="copy" type="button" aria-label="Copy email address">Copy</button><span class="sr" id="copy-live" aria-live="polite"></span></span>
<div class="foot__cta">
<button class="btn" id="rs-open" type="button">Resume</button>
<a class="btn btn--text" href="${attr(f.linkedin)}" rel="noopener" target="_blank">LinkedIn</a>
</div>
</div>
</div>
<div class="foot__base">
<p>${esc(f.place)}</p>
<p>© ${esc(f.year)} <a class="foot__top" href="#top">Back to top</a></p>
<p class="foot__ai">${esc(f.note)}</p>
</div>
</footer>`;
};

let out = fs.readFileSync(path.join(root, 'src', 'template.html'), 'utf8');
out = out.replace(/<!--@(\w+)-->/g, (m, k) => { if (!R[k]) throw new Error('No renderer for ' + k); return R[k](); });
out = out.replace(/\{\{site\.(\w+)\}\}/g, (m, k) => { if (D.site[k] == null) throw new Error('Missing site.' + k); return attr(D.site[k]); });
const target = process.argv[2] || path.join(root, 'index.html');
fs.writeFileSync(target, out);
console.log('Built', path.relative(root, target), `(${out.length} bytes)`);
