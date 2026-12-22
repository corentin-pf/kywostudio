/* KYWO Studio, site v2 */
(function () {
  'use strict';

  var STAGE_W = 1920, STAGE_H = 1080;
  var K = 44 / 28;                       // les formes de la maquette sont dessinées à 28 px
  var FONT = '400 44px "Helvetica Neue", Helvetica, Arial, sans-serif';
  var NS = 'http://www.w3.org/2000/svg';
  var XL = 'http://www.w3.org/1999/xlink';

  var params = new URLSearchParams(location.search);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stage = document.getElementById('stage');
  var svg = document.getElementById('words');
  var contact = document.getElementById('contact');
  var hub = document.getElementById('hub');
  var menu = document.getElementById('menu');
  var lists = document.getElementById('lists');
  var visuel = document.getElementById('visuel');
  var visuelImg = document.getElementById('visuel-img');
  var projet = document.getElementById('projet');

  /* ---------------------------------------------------------------
     Mise à l'échelle de la scène 1920 x 1080
  --------------------------------------------------------------- */
  var galerie = document.getElementById('galerie');
  var mobileQuery = window.matchMedia('(max-width: 820px)');
  function isMob() { return mobileQuery.matches; }
  function fit() {
    document.documentElement.classList.toggle('mobile', isMob());
    if (isMob()) {                                   // téléphone : mise en page fluide, pas de scène 1920 x 1080
      stage.style.width = ''; stage.style.transform = ''; galerie.style.top = '';
      document.documentElement.style.setProperty('--u', '1px');
      return;
    }
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / STAGE_W, vh / STAGE_H);
    var oy = Math.max(0, (vh - STAGE_H * s) / 2);
    // Plus large que 16/9 : la scène s'élargit, le texte reste à gauche et le visuel à droite
    stage.style.width = Math.max(STAGE_W, vw / s) + 'px';
    stage.style.transform = 'translate(0px,' + oy + 'px) scale(' + s + ')';
    galerie.style.top = (oy + STAGE_H * s) + 'px';
    document.documentElement.style.setProperty('--u', s + 'px');
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------------------------------------------------------------
     Grain vidéo (bruit généré une fois, déplacé par CSS)
  --------------------------------------------------------------- */
  (function grain() {
    function tex(amount) {
      var c = document.createElement('canvas');
      c.width = c.height = 256;
      var g = c.getContext('2d');
      var img = g.createImageData(256, 256);
      var d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = Math.random();
        var l = v > 0.5 ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = l;
        d[i + 3] = Math.abs(v - 0.5) * 2 * amount;
      }
      g.putImageData(img, 0, 0);
      return 'url(' + c.toDataURL() + ')';
    }
    var el = document.getElementById('grain');
    if (params.has('nograin')) { el.remove(); document.documentElement.classList.add('nograin'); return; }
    el.style.backgroundImage = tex(15);
    // Sur les photos : grain a 5 seulement
    document.documentElement.style.setProperty('--grain-photo', tex(5));
  })();

  /* ---------------------------------------------------------------
     Les mots de la phrase.
     sx / sb : position éparpillée (V1)   fx / fb : position finale (V2)
     x = bord gauche de l'encre, b = ligne de base (en px de la scène)
  --------------------------------------------------------------- */
  var L1 = 169.4, L2 = 273.8, L3 = 325.9;

  function T(t, sx, sb, fx, fb, extra) { return { k: 'text', t: t, sx: sx, sb: sb, fx: fx, fb: fb, extra: extra }; }
  function S(sx, sy, fx, fb) { return { k: 'star', sx: sx, sy: sy, fx: fx, fy: fb - 19.99 * K }; }
  function A(sx, sy, fx, fb) { return { k: 'arrow', sx: sx, sy: sy, fx: fx, fy: fb - 17.3 * K + 0.63 }; }

  var WORDS = [
    T('THE',      91.9, 189.6, 123.4, L1),
    T('2027',    233.8, 133.0, 219.4, L1),
    S(           310.1 - 16.5, 249.8 - 15.7, 344.7, L1),
    A(           620.8, 74.8, 700.2, L1),
    T('KYWO',    504.7, 250.2, 757.2, L1),
    T('STUDIO',  616.6, 363.2, 895.7, L1),
    T('IS',      854.2, 287.4, 1067.3, L1),
    T('OPEN',    958.1, 432.3, 1114.8, L1),

    T('INTERIOR', 99.4, 500.5, 127.0, L2),
    T('DESIGN',  318.0, 599.8, 339.8, L2),
    S(           227.8, 568.4, 515.1, L2),
    T('GRAPHIC', 684.7, 730.6, 562.8, L2),
    T('DESIGN',  862.3, 654.3, 772.6, L2),
    A(           683.0, 608.5, 947.5, L2),
    T('AND',     146.4, 791.8, 999.6, L2),
    T('MORE',    303.4, 856.4, 1108.6, L2),

    T('SINCE',   765.6, 924.6, 125.0, L3),
    T('2023',    940.8, 979.8, 264.7, L3),

    /* étoile et flèche en trop : elles rejoignent les autres puis disparaissent */
    Object.assign(S(615.0, 914.0, 515.1, L2), { extra: true }),
    Object.assign(A(62.9, 689.4, 947.5, L2), { extra: true })
  ];

  /* mots qui n'existent pas dans V1 : ils apparaissent une fois le texte reformé */
  var NEW_WORDS = [
    T('AND',  0, 0, 371.8, L3),
    T('FOR',  0, 0, 477.4, L3),
    T('HOW',  0, 0, 577.0, L3),
    T('MUCH', 0, 0, 693.4, L3),
    T('LONG', 0, 0, 836.9, L3),
    T('?',    0, 0, 969.1, L3)
  ];

  var measure = document.createElement('canvas').getContext('2d');
  measure.font = FONT;

  function build(w) {
    var el;
    if (w.k === 'text') {
      measure.font = FONT;
      var abl = measure.measureText(w.t).actualBoundingBoxLeft || 0;
      el = document.createElementNS(NS, 'text');
      el.setAttribute('x', (w.fx + abl).toFixed(2));
      el.setAttribute('y', w.fb);
      el.textContent = w.t;
      w.dx = w.sx - w.fx;
      w.dy = w.sb - w.fb;
    } else {
      var star = w.k === 'star';
      el = document.createElementNS(NS, 'use');
      el.setAttributeNS(XL, 'href', star ? '#i-star' : '#i-arrow');
      el.setAttribute('href', star ? '#i-star' : '#i-arrow');
      el.setAttribute('x', w.fx);
      el.setAttribute('y', w.fy);
      el.setAttribute('width', ((star ? 21.02 : 22.18) * K).toFixed(2));
      el.setAttribute('height', ((star ? 19.99 : 17.3) * K).toFixed(2));
      el.style.fill = '#fff';
      w.dx = w.sx - w.fx;
      w.dy = w.sy - w.fy;
    }
    el.setAttribute('class', 'w');
    svg.appendChild(el);
    w.el = el;
    return w;
  }

  WORDS.forEach(build);
  NEW_WORDS.forEach(build);

  function placeScattered() {
    WORDS.forEach(function (w) { w.el.style.transform = 'translate(' + w.dx + 'px,' + w.dy + 'px)'; });
  }
  function placeFinal() {
    WORDS.forEach(function (w) { w.el.style.transform = ''; });
  }

  /* ---------------------------------------------------------------
     Projets (textes provisoires)
  --------------------------------------------------------------- */
  var LOREM = 'LOREM IPSUM DOLOR SIT AMET, CONSECTETUER ADIPISCING ELIT, SED DIAM NONUMMY NIBH EUISMOD TINCIDUNT UT LAOREET DOLORE MAGNA ALIQUAM ERAT VOLUTPAT. UT WISI ENIM AD MINIM VENIAM, QUIS NOSTRUD EXERCI TATION ULLAMCORPER SUSCIPIT LOBORTIS NISL UT ALIQUIP EX EA COMMODO CONSEQUAT. DUIS AUTEM VEL EUM IRIURE DOLOR IN HENDRERIT IN VULPUTATE VELIT ESSE MOLESTIE';
  var CATS = {
    interior: { label: 'INTERIOR DESIGN', projects: [] },
    graphic:  { label: 'GRAPHIC DESIGN',  projects: [] }
  };
  var DATA = window.PROJECTS || { interior: [], graphic: [] };
  // Adresses lisibles : #interior-design/crossing-blue, #graphic-design/casino-royale
  function slugify(t) {
    return t.toLowerCase().replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function adresse(cat, i) { return '#' + cat + '-design/' + CATS[cat].projects[i].slug; }
  function lireAdresse() {                       // l'adresse affichee -> { cat, i } ou null
    if (location.hash === '#about') return { cat: 'about', i: 0 };
    var m = /^#(interior|graphic)-design\/([a-z0-9-]+)$/.exec(location.hash);
    if (!m) return null;
    for (var i = 0; i < CATS[m[1]].projects.length; i++) {
      if (CATS[m[1]].projects[i].slug === m[2]) return { cat: m[1], i: i };
    }
    return null;
  }
  Object.keys(CATS).forEach(function (cat) {
    DATA[cat].forEach(function (p) {
      CATS[cat].projects.push({
        title: p.title.toUpperCase(), slug: slugify(p.title), alt: p.alt,
        text: p.text, date: p.date, link: p.link, image: p.cover, images: p.images
      });
    });
  });

  var ABOUT = {
    title: 'ABOUT ME', label: 'ABOUT ME',
    text: [
      "I'm Corentin Pelloux Fagot, a fourth-year interior architecture student at CREAD Lyon, France. I build a universe where interior architecture meets graphic design, image and visual creation: expressive, playful and distinctive spaces, inspired by graphic codes and a pop, colourful aesthetic.",
      "Interior architecture is my main field, but graphic design matters just as much to the way I work. I care about the identity of a project, its composition, colours and storytelling as much as its space, from the room itself to the image that represents it. As a freelance designer, I also create branding and digital products with minimal aesthetics, strong typography and structured layouts.",
      "I'm a true jack of all trades of design: 3D, rendering, video editing, retouching, UI/UX and art direction. My goal is simple: projects with a strong identity, a unique visual language and a story to tell."
    ],
    meta: [], image: 'assets/about/1.jpg', alt: 'Portrait of Corentin Pelloux Fagot in a black suit and bow tie, with the words That\'s me', images: []
  };
  var listEls = {};
  Object.keys(CATS).forEach(function (cat) {
    var ul = document.createElement('ul');
    ul.className = 'plist';
    ul.dataset.cat = cat;
    CATS[cat].projects.forEach(function (p, i) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = adresse(cat, i);
      a.textContent = p.title;
      a.dataset.i = i;
      li.appendChild(a);
      ul.appendChild(li);
    });
    lists.appendChild(ul);
    listEls[cat] = ul;
  });

  /* ---------------------------------------------------------------
     Coordonnees avec Instagram et LinkedIn (About Me : au survol, sur la photo, et sur telephone)
  --------------------------------------------------------------- */
  function blocContact(cls) {
    var co = contact.cloneNode(true);
    co.removeAttribute('id'); co.className = cls;
    [['INSTA', '@KYWOSTUDIO', 'https://www.instagram.com/kywostudio'],
     ['LNKD', 'CORENTIN PELLOUX FAGOT', 'https://www.linkedin.com/in/corentin-pelloux-fagot-2a6111330/']].forEach(function (r, n) {
      var a = document.createElement('a');
      a.className = 'c-ligne' + (n ? '' : ' c-saut');
      a.href = r[2]; a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = '<span>' + r[0] + '</span><span class="c-val"><svg class="ico ico-arrow"><use href="#i-arrow"/></svg>' + r[1] + '</span>';
      co.appendChild(a);
    });
    return co;
  }
  var acSurvol = blocContact('ac-desk'), acPhoto = blocContact('ac-desk');
  acSurvol.id = 'ac-survol'; acPhoto.id = 'ac-photo';
  var acVoile = document.createElement('div');        // ombre en bas de la photo : le texte reste lisible sur la carte blanche
  acVoile.id = 'ac-voile';
  stage.appendChild(acVoile); stage.appendChild(acSurvol); stage.appendChild(acPhoto);

  /* ---------------------------------------------------------------
     Rollover du menu
  --------------------------------------------------------------- */
  var items = Array.prototype.slice.call(menu.querySelectorAll('.m-item'));
  var curCat = null, curProj = null, leaveTimer = null;

  function setCat(cat) {
    curCat = cat;
    items.forEach(function (b) {
      b.classList.toggle('dim', !!cat && b.dataset.cat !== cat);
      b.setAttribute('aria-expanded', b.dataset.cat === cat && !!CATS[cat] ? 'true' : 'false');
    });
    Object.keys(listEls).forEach(function (c) { listEls[c].classList.toggle('on', c === cat); });
    if (cat === 'about') { setProj(null); if (!isMob()) showVisuel(ABOUT.image, ABOUT.alt); }
    else setProj(null);
  }

  function setProj(i) {
    curProj = i;
    Object.keys(listEls).forEach(function (c) {
      Array.prototype.forEach.call(listEls[c].querySelectorAll('a'), function (a, n) {
        a.classList.toggle('dim', i !== null && n !== i);
      });
    });
    var survol = i !== null && !!curCat && !!CATS[curCat] && !isMob();
    if (survol) showVisuel(CATS[curCat].projects[i].image, CATS[curCat].projects[i].alt);
    else if (curCat !== 'about' || isMob()) hideVisuel();
  }

  /* Couvertures : chargees a l'avance pour s'afficher des le survol */
  var couvertures = {}, voulu = '';
  function charger(src) {
    var im = couvertures[src];
    if (!im) {
      im = couvertures[src] = new Image();
      im.addEventListener('error', function () { delete couvertures[src]; });   // nouvel essai au prochain survol
      im.src = src;
    }
    return im;
  }
  function poser(img) {
    visuelImg.style.backgroundImage = img ? 'url(' + img + ')' : 'none';
    visuel.classList.toggle('photo', !!img);
  }
  // Ordinateur : une fois la page affichee, on les telecharge trois par trois (pas sur telephone : pas de survol)
  function prechargerCouvertures() {
    if (isMob() || (navigator.connection && navigator.connection.saveData)) return;
    var file = [];
    Object.keys(CATS).forEach(function (c) { CATS[c].projects.forEach(function (p) { file.push(p.image); }); });
    file.push(ABOUT.image);
    function suivante() {
      var src = file.shift();
      if (!src) return;
      var im = charger(src);
      if (im.complete) { suivante(); return; }
      im.addEventListener('load', suivante, { once: true });
      im.addEventListener('error', suivante, { once: true });
    }
    suivante(); suivante(); suivante();
  }
  if (document.readyState === 'complete') setTimeout(prechargerCouvertures, 0);
  else window.addEventListener('load', prechargerCouvertures);

  /* Le grand visuel (rectangle blanc) accompagne le survol, puis reste sur la page ouverte */
  function showVisuel(img, alt) {
    visuel.removeAttribute('aria-hidden');
    visuel.setAttribute('role', 'img');
    visuel.setAttribute('aria-label', alt || '');
    // Au simple survol d'About Me, la phrase d'accueil reste visible (seules les coordonnees s'effacent)
    stage.classList.toggle('is-about-survol', img === ABOUT.image && !stage.classList.contains('is-projet'));
    voulu = img;
    var im = img && charger(img);
    if (!im || (im.complete && im.naturalWidth)) poser(img);
    else {                                       // pas encore la : le logo patiente, l'image arrive des qu'elle est prete
      poser('');
      im.addEventListener('load', function () { if (voulu === img) poser(img); }, { once: true });
    }
    visuel.classList.add('on');
    stage.classList.add('is-survol');
  }
  function hideVisuel() {
    stage.classList.remove('is-survol');
    stage.classList.remove('is-about-survol');
    if (!stage.classList.contains('is-projet')) visuel.classList.remove('on');
  }

  items.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.cat === 'about') { location.hash = 'about'; return; }
      if (isMob()) setCat(curCat === b.dataset.cat ? null : b.dataset.cat);   // téléphone : on touche pour ouvrir / fermer la liste
    });
    b.addEventListener('mouseenter', function () { if (!isMob()) setCat(b.dataset.cat); });
    b.addEventListener('focus', function () { if (!isMob()) setCat(b.dataset.cat); });
  });
  function reste() { clearTimeout(leaveTimer); }
  function part() {
    if (isMob() || stage.classList.contains('is-projet')) return;
    clearTimeout(leaveTimer);
    // About Me : on laisse le temps d'aller cliquer sur les coordonnees
    leaveTimer = setTimeout(function () { setCat(null); }, curCat === 'about' ? 700 : 120);
  }
  [hub, acSurvol].forEach(function (el) {
    el.addEventListener('mouseenter', reste);
    el.addEventListener('mouseleave', part);
  });
  mobileQuery.addEventListener ? mobileQuery.addEventListener('change', fit) : mobileQuery.addListener(fit);
  lists.addEventListener('mouseover', function (e) {
    var a = e.target.closest('a');
    if (a) setProj(+a.dataset.i);
  });
  lists.addEventListener('mouseleave', function () { setProj(null); });
  lists.addEventListener('focusin', function (e) {
    var a = e.target.closest('a');
    if (a) setProj(+a.dataset.i);
  });

  /* ---------------------------------------------------------------
     Page projet
  --------------------------------------------------------------- */
  var pTitre = document.getElementById('p-titre');
  var pCorps = document.getElementById('p-corps');
  var pFull = document.getElementById('p-full');
  var pBas = document.getElementById('p-bas');
  var arrowIco = '<svg class="ico ico-arrow"><use href="#i-arrow"/></svg>';
  var starIco = '<svg class="ico ico-star"><use href="#i-star"/></svg>';

  var gGrille = document.getElementById('g-grille');
  var gNext = document.getElementById('g-next');

  /* Mentions légales (ouvertes depuis About Me sur téléphone) */
  var legal = document.getElementById('legal');
  function openLegal() { legal.hidden = false; legal.scrollTop = 0; document.documentElement.classList.add('legal-on'); }
  function closeLegal() { legal.hidden = true; document.documentElement.classList.remove('legal-on'); }
  document.getElementById('legal-back').addEventListener('click', closeLegal);
  document.getElementById('legal-open').addEventListener('click', openLegal);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLegal(); });

  /* Fenêtre vidéo (About Me, ordinateur) : 80 % de l'écran, lecture avec le son */
  var vpop = null, vvid = null;
  function openVideo() {
    var bp = window.PROJECTS.graphic.filter(function (q) { return q.slug === 'branding'; })[0];
    var bv = bp && bp.images.filter(function (q) { return q.sound; })[0];
    if (!bv) return;
    if (!vpop) {
      vpop = document.createElement('div');
      vpop.id = 'vpop';
      vpop.innerHTML = '<div class="vbox"></div>';
      document.body.appendChild(vpop);
      vpop.addEventListener('click', function (e) { if (e.target === vpop) closeVideo(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeVideo(); });
    }
    if (vpop.classList.contains('on')) return;
    var box = vpop.querySelector('.vbox');
    vvid = document.createElement('video');
    vvid.src = bv.src; vvid.poster = bv.poster; vvid.loop = false; vvid.playsInline = true;
    vvid.addEventListener('ended', closeVideo);        // fin de la vidéo : la fenêtre se ferme
    box.style.aspectRatio = bv.w + ' / ' + bv.h;
    box.insertBefore(vvid, box.firstChild);
    addSoundButton(box, vvid);
    vpop.classList.add('on');
    userSound = true;
    playSound(vvid);
  }
  function closeVideo() {
    if (!vpop || !vpop.classList.contains('on')) return;
    vpop.classList.remove('on');
    vvid.pause(); vvid.removeAttribute('src'); vvid.load();
    var box = vpop.querySelector('.vbox');
    vvid.remove();
    var b = box.querySelector('.g-son'); if (b) b.remove();
    vvid = null;
  }
  /* Fenetre « About me + CV » : deux pages A4, en francais a l'ouverture, bouton FR / ENG, telechargement */
  var cvpop = null, cvLang = 'fr';
  var CV_PAGES = [
    { f: 'about', fr: 'About Me (FR)', en: 'About Me (EN)', alt: { fr: 'Page de présentation de Corentin Pelloux Fagot', en: 'About me page of Corentin Pelloux Fagot' } },
    { f: 'cv', fr: 'CV (FR)', en: 'Resume (EN)', alt: { fr: 'CV de Corentin Pelloux Fagot', en: 'Resume of Corentin Pelloux Fagot' } }
  ];
  function cvLangue(l) {
    cvLang = l;
    [].forEach.call(cvpop.querySelectorAll('figure'), function (fig, n) {
      var d = CV_PAGES[n], base = 'assets/cv/' + d.f + '-' + l;
      var img = fig.querySelector('img'), a = fig.querySelector('a');
      img.src = base + '.webp'; img.alt = d.alt[l];
      a.href = base + '.pdf'; a.download = 'Corentin Pelloux Fagot - ' + d[l] + '.pdf';
      a.setAttribute('aria-label', 'Download ' + d[l]);
    });
    [].forEach.call(cvpop.querySelectorAll('.cv-lang span[data-l]'), function (s) { s.classList.toggle('on', s.dataset.l === l); });
  }
  function openCV() {
    if (!cvpop) {
      cvpop = document.createElement('div');
      cvpop.id = 'cvpop';
      cvpop.setAttribute('role', 'dialog'); cvpop.setAttribute('aria-label', 'About me and resume');
      var fig = '<figure><img width="1600" height="2263" alt=""><a class="cv-dl" download><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg></a></figure>';
      cvpop.innerHTML = '<button type="button" class="cv-lang" aria-label="Switch language, French or English"><span data-l="fr">FR</span> / <span data-l="en">ENG</span></button>'
        + '<button type="button" class="cv-back"><svg class="ico ico-arrow legal-arrow" aria-hidden="true"><use href="#i-arrow"/></svg>BACK</button>'
        + '<div class="cv-pages">' + fig + fig + '</div>';
      document.body.appendChild(cvpop);
      cvpop.querySelector('.cv-lang').addEventListener('click', function () { cvLangue(cvLang === 'fr' ? 'en' : 'fr'); });
      cvpop.querySelector('.cv-back').addEventListener('click', closeCV);
      cvpop.addEventListener('click', function (e) { if (e.target === cvpop || e.target.className === 'cv-pages') closeCV(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCV(); });
    }
    cvLangue('fr');
    cvpop.classList.add('on');
    cvpop.scrollTop = 0;
    document.documentElement.classList.add('cv-on');
  }
  function closeCV() {
    if (cvpop) cvpop.classList.remove('on');
    document.documentElement.classList.remove('cv-on');
  }
  pBas.addEventListener('click', function () { if (stage.classList.contains('is-about')) openCV(); });
  pBas.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && stage.classList.contains('is-about')) { e.preventDefault(); openCV(); }
  });

  var HERO_MAX = 900;          // caractères de texte gardés dans l'écran d'ouverture

  function paragraphs(el, list) {
    el.textContent = '';
    list.forEach(function (t) {
      var p = document.createElement('p');
      p.textContent = t.toUpperCase();
      el.appendChild(p);
    });
  }

  // Video avec son : joue seulement quand elle est bien visible, coupee des qu'on s'en eloigne
  var userSound = true;                         // le visiteur a-t-il laisse le son actif ?
  function playSound(v) {
    v.muted = !userSound;
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {    // le navigateur refuse le son sans geste : on joue muet
      v.muted = true; v.play().catch(function () {});
    });
  }
  var soundObserver = ('IntersectionObserver' in window) ? new IntersectionObserver(function (ents) {
    ents.forEach(function (e) {
      if (e.isIntersecting) playSound(e.target); else e.target.pause();
    });
  }, { threshold: 0.35 }) : null;
  function stopVideos() {
    [].forEach.call(gGrille.querySelectorAll('video'), function (v) {
      if (soundObserver) soundObserver.unobserve(v);
      v.pause(); v.removeAttribute('src'); v.load();
    });
  }
  function addSoundButton(cell, v) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'g-son';
    function paint() {
      b.setAttribute('aria-label', v.muted ? 'Sound on' : 'Sound off');
      b.innerHTML = v.muted
        ? '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zM16 9l5 6M21 9l-5 6"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
    }
    b.addEventListener('click', function () {
      userSound = v.muted;                       // inverse
      v.muted = !userSound;
      if (userSound && v.paused) v.play().catch(function () {});
      paint();
    });
    v.addEventListener('volumechange', paint);
    paint();
    cell.appendChild(b);
  }

  var imgObserver = ('IntersectionObserver' in window) ? new IntersectionObserver(function (ents) {
    ents.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('on'); imgObserver.unobserve(e.target);
        if (e.target.tagName === 'VIDEO') {
          if (e.target.dataset.sound) soundObserver.observe(e.target);
          else { var pr = e.target.play(); if (pr && pr.catch) pr.catch(function () {}); }
        }
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;

  function showProject(cat, i) {
    var c = cat === 'about' ? ABOUT : CATS[cat], p = cat === 'about' ? ABOUT : c.projects[i];
    // Écran d'ouverture : titre + début du texte. Le reste passe sous le rectangle.
    var hero = [], rest = [], n = 0;
    p.text.forEach(function (t) {
      if (!hero.length || (!rest.length && n + t.length <= HERO_MAX)) { hero.push(t); n += t.length; }
      else rest.push(t);
    });
    pTitre.innerHTML = '';
    pTitre.appendChild(document.createTextNode(p.title));
    if (p.date) {
      var span = document.createElement('span');
      span.innerHTML = ' ' + arrowIco + p.date;
      pTitre.appendChild(span);
    }
    paragraphs(pCorps, hero);
    // About Me sur ordinateur : bouton « ABOUT ME / VIDEO » en 4e paragraphe, il ouvre la vidéo dans une fenêtre
    if (cat === 'about' && !isMob()) {
      var ab = document.createElement('button');
      ab.type = 'button'; ab.className = 'about-btn';
      ab.setAttribute('aria-label', 'About me video');
      ab.innerHTML = '<span class="ab-1">ABOUT ME</span><span class="ab-2"><svg viewBox="0 0 83 82" aria-hidden="true"><path d="M4 82V4H83M4 4 80 80"/></svg><span>VIDEO</span></span>';
      ab.addEventListener('click', openVideo);          // au clic seulement (le clic autorise aussi le son)
      pCorps.appendChild(ab);
    }
    // About Me sur téléphone : coordonnées en bas à droite, puis « Legal notice » tout en bas
    if (cat === 'about' && isMob()) {
      var co = blocContact('about-contact');
      var lg = document.createElement('button');
      lg.type = 'button'; lg.className = 'about-legal lg-btn'; lg.setAttribute('aria-label', 'Legal notice');
      lg.innerHTML = document.getElementById('legal-open').innerHTML;
      lg.addEventListener('click', openLegal);
      pCorps.appendChild(co); pCorps.appendChild(lg);
    }
    // About Me sur téléphone : la vidéo de présentation (celle de Personal Branding) entre le 1er paragraphe et les suivants
    if (cat === 'about' && isMob()) {
      var bp = window.PROJECTS.graphic.filter(function (q) { return q.slug === 'branding'; })[0];
      var bv = bp && bp.images.filter(function (q) { return q.sound; })[0];
      var first = pCorps.querySelector('p');
      if (bv && first) {
        var cellV = document.createElement('div');
        cellV.className = 'g-cell about-video';
        var vid = document.createElement('video');
        vid.className = 'g-img on';
        vid.src = bv.src; vid.poster = bv.poster; vid.width = bv.w; vid.height = bv.h;
        vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'metadata';
        vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
        vid.dataset.sound = '1';
        cellV.appendChild(vid);
        addSoundButton(cellV, vid);
        first.parentNode.insertBefore(cellV, first.nextSibling);
        if (soundObserver) soundObserver.observe(vid);
      }
    }
    stopVideos();
    gGrille.textContent = '';
    // Photos en rangées : deux « moitié » côte à côte, ou une « pleine largeur » seule
    var row = null;
    (p.images || []).forEach(function (im) {
      var el;
      if (im.type === 'video') {
        el = document.createElement('video');
        el.className = 'g-img';
        el.src = im.src; el.poster = im.poster; el.width = im.w; el.height = im.h;
        el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'metadata';
        el.setAttribute('aria-label', im.alt || '');
        el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
        if (im.sound) el.dataset.sound = '1';
      } else {
        el = document.createElement('img');
        el.className = 'g-img';
        el.src = im.src; el.width = im.w; el.height = im.h; el.alt = im.alt || '';
        el.loading = 'lazy'; el.decoding = 'async';
      }
      var cell = document.createElement('div');
      cell.className = 'g-cell';
      cell.appendChild(el);
      var full = im.fmt === 'full', third = im.fmt === 'third', max = third ? 3 : 2;
      if (full || !row || row.children.length === max || row.classList.contains('third') !== third) {
        row = document.createElement('div');
        row.className = 'g-row' + (full ? ' full' : third ? ' third' : '');
        gGrille.appendChild(row);
      }
      row.appendChild(cell);
      if (im.type === 'video' && im.sound) addSoundButton(cell, el);
      if (full) row = null;
      if (imgObserver) imgObserver.observe(el); else { el.classList.add('on'); if (el.tagName === 'VIDEO') el.play(); }
    });
    pFull.classList.toggle('on', !!p.link);
    if (p.link) pFull.href = p.link;
    function cred(l, ico, r) { return '<span class="cr"><span>' + l + '</span><span class="cr-mid">' + ico + '</span><span>' + r + '</span></span>'; }
    pBas.innerHTML = cred(c.label, arrowIco, 'KYWOSTUDIO') + cred('BY', starIco, 'CORENTIN PELLOUX FAGOT');
    showVisuel(p.image, p.alt);
    // « Next project » : le suivant de la meme categorie, puis retour au premier
    var suivant = cat !== 'about';
    gNext.hidden = !suivant;
    if (suivant) gNext.href = adresse(cat, (i + 1) % c.projects.length);
    // About Me : le bloc de credits ouvre la fenetre « About me + CV »
    if (cat === 'about') { pBas.setAttribute('role', 'button'); pBas.setAttribute('tabindex', '0'); pBas.setAttribute('aria-label', 'Open my about page and resume'); }
    else { pBas.removeAttribute('role'); pBas.removeAttribute('tabindex'); pBas.removeAttribute('aria-label'); }
    stage.classList.toggle('is-about', cat === 'about');
    document.documentElement.classList.toggle('page-about', cat === 'about');
    document.documentElement.classList.add('ouvert');
    window.scrollTo(0, 0);
    stage.classList.add('is-projet');
    projet.classList.add('on');
    document.title = p.title + ' | KYWO Studio';
  }

  function hideProject() {
    closeLegal();
    closeVideo();
    closeCV();
    stopVideos();
    pCorps.textContent = '';                         // retire la vidéo d'About Me (téléphone)
    stage.classList.remove('is-about');
    document.documentElement.classList.remove('page-about');
    document.documentElement.classList.remove('ouvert');
    window.scrollTo(0, 0);
    stage.classList.remove('is-projet');
    projet.classList.remove('on');
    curCat = null;
    setProj(null);
    setCat(null);
    document.title = 'KYWO Studio';
  }

  function route() {
    var r = lireAdresse();
    closeCV();
    if (r) showProject(r.cat, r.i); else hideProject();
  }
  window.addEventListener('hashchange', route);

  var cameDirect = !!lireAdresse();   // page ouverte directement par son adresse
  function retour(e) {
    e.preventDefault();
    if (location.hash && cameDirect) {               // pas d'historique du site : on revient au menu sans quitter le site
      cameDirect = false;
      history.replaceState(null, '', location.pathname + location.search);
      hideProject();
    } else if (location.hash) history.back();
    else hideProject();
  }
  document.getElementById('p-home').addEventListener('click', retour);
  // Projet suivant sans ajouter d'etape dans l'historique : le logo ramene toujours au menu
  gNext.addEventListener('click', function (e) { e.preventDefault(); location.replace(gNext.getAttribute('href')); });

  /* ---------------------------------------------------------------
     Séquence d'intro
  --------------------------------------------------------------- */
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var skipped = false, skipResolve;
  var skipPromise = new Promise(function (r) { skipResolve = r; });
  function wait(ms) { return Promise.race([sleep(ms), skipPromise]); }

  var introActive = false;
  var MW = [];                 // mots de la phrase d'accueil sur téléphone (voir mobileWords)
  window.addEventListener('pointerdown', function () {
    if (!introActive || skipped) return;
    skipped = true;
    contact.classList.add('on');
    WORDS.forEach(function (w) { w.el.classList.add('on'); });
    MW.forEach(function (w) { if (!w.extra) w.el.classList.add('on'); });
    skipResolve();
  });
  // Le rassemblement des mots garde toujours la même vitesse (clic ou non)
  function speed() { return 1; }

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function converge(duration) {
    return new Promise(function (resolve) {
      var last = performance.now(), prog = 0;
      var newShown = false, extrasGone = false;
      function frame(now) {
        prog += (now - last) / duration * speed();
        last = now;
        var t = Math.min(1, prog);
        var e = ease(t);
        WORDS.forEach(function (w) {
          w.el.style.transform = 'translate(' + (w.dx * (1 - e)) + 'px,' + (w.dy * (1 - e)) + 'px)';
        });
        if (!extrasGone && t > .72) {
          extrasGone = true;
          WORDS.forEach(function (w) { if (w.extra) w.el.classList.add('gone'); });
        }
        if (!newShown && t > .68) {
          newShown = true;
          NEW_WORDS.forEach(function (w, i) {
            setTimeout(function () { w.el.classList.add('on'); }, i * 80);
          });
        }
        if (t < 1) requestAnimationFrame(frame);
        else { placeFinal(); resolve(); }
      }
      requestAnimationFrame(frame);
    });
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function revealHub(animated) {
    items.forEach(function (b, i) { b.style.transitionDelay = animated ? (i * 180) + 'ms' : '0ms'; });
    hub.classList.add('pret');
    if (animated) {
      setTimeout(function () { items.forEach(function (b) { b.style.transitionDelay = ''; }); }, 1200);
    }
  }

  function finalState() {
    placeFinal();
    contact.classList.add('on');
    WORDS.forEach(function (w) { w.el.classList.add(w.extra ? 'gone' : 'on'); });
    NEW_WORDS.forEach(function (w) { w.el.classList.add('on'); });
    revealHub(false);
  }

  async function intro() {
    introActive = true;
    placeScattered();

    await wait(1000);
    contact.classList.add('on');                      // le bloc de coordonnées apparaît d'un coup

    await wait(1000);
    if (!skipped) {
      shuffle(WORDS.slice()).forEach(function (w, i) {
        setTimeout(function () { if (!skipped) w.el.classList.add('on'); }, i * 110);
      });
    }
    await wait(WORDS.length * 110 + 600 + 2000);      // tous visibles, puis 2 s (ou un clic)

    await converge(1600);                             // les mots se rejoignent
    await wait(1000);                                 // 1 s plus tard le menu (immédiat après un clic)
    introActive = false;
    revealHub(true);
  }

  /* ---------------------------------------------------------------
     Démarrage
  --------------------------------------------------------------- */
  var etat = params.get('e');
  var hasRoute = !!lireAdresse();

  /* Téléphone : chaque mot / étoile / flèche de la phrase (#m-head) devient un élément mobile.
     Ils sont d'abord éparpillés au hasard sur la page, puis se regroupent à leur vraie place :
     même animation que sur ordinateur, avec le vrai texte (aucun changement à la fin). */
  var mhead = document.getElementById('m-head');
  function mobileWords() {
    if (MW.length) return;
    function add(el, isNew) { el.classList.add('mw'); MW.push({ el: el, isNew: !!isNew, extra: false }); }
    function walk(node, p) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (s) {
            if (!s) return;
            if (/^\s+$/.test(s)) { frag.appendChild(document.createTextNode(s)); return; }
            var sp = document.createElement('span'); sp.textContent = s; frag.appendChild(sp);
            p.count = (p.count || 0) + 1;
            add(sp, p.isC && p.count > 2);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName.toLowerCase() === 'svg') {
          add(n, false);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n, p);
      });
    }
    Array.prototype.forEach.call(mhead.children, function (para) {
      walk(para, { isC: para.classList.contains('mh-c') });
    });
    // une étoile et une flèche en trop : elles rejoignent les autres puis disparaissent
    ['star', 'arrow'].forEach(function (k) {
      var src = mhead.querySelector('svg use[href="#i-' + k + '"]').parentNode;
      var c = src.cloneNode(true);
      c.classList.add('mw-extra');
      src.parentNode.insertBefore(c, src.nextSibling);
      c.classList.add('mw');
      MW.push({ el: c, isNew: false, extra: true });
    });
  }
  /* Départ éparpillé : les mots sont posés ligne par ligne dans leur ordre de lecture (on peut déjà lire la phrase),
     avec des espaces au hasard, sans jamais se chevaucher ni passer sur le bloc des coordonnées. */
  function mwScatter() {
    var seed = 20270101;                                                          // graine fixe : le départ est toujours le même
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    MW.forEach(function (w) { w.el.style.transform = ''; w.dx = 0; w.dy = 0; });
    var W = window.innerWidth, m = 16, minGap = 14;
    var limit = contact.getBoundingClientRect().top + window.scrollY - 24;       // au-dessus des coordonnées
    var base = MW.filter(function (w) { return !w.isNew && !w.extra; });
    MW.filter(function (w) { return w.extra; }).forEach(function (e) {           // étoile / flèche en trop : au milieu des autres
      base.splice(1 + Math.floor(rnd() * (base.length - 1)), 0, e);
    });
    var items = base.map(function (w) { var r = w.el.getBoundingClientRect(); return { w: w, left: r.left, top: r.top + window.scrollY, width: r.width, height: r.height }; });
    var rows = [], cur = [], curW = 0;
    items.forEach(function (it) {
      if (cur.length && (cur.length >= 3 || curW + minGap + it.width > W - 2 * m)) { rows.push(cur); cur = []; curW = 0; }
      curW += (cur.length ? minGap : 0) + it.width; cur.push(it);
    });
    if (cur.length) rows.push(cur);
    var y0 = 14, pitch = (limit - y0 - 20) / rows.length;
    rows.forEach(function (row, i) {
      var sum = row.reduce(function (s, it) { return s + it.width; }, 0);
      var slack = (W - 2 * m) - sum - (row.length - 1) * minGap;
      var wts = row.map(function () { return rnd(); }), wsum = wts.reduce(function (a, b) { return a + b; }, 0) + rnd();
      var x = m, rowTop = y0 + i * pitch;
      row.forEach(function (it, j) {
        x += slack * wts[j] / wsum;                                              // espace aléatoire avant le mot
        var y = rowTop + (pitch - it.height) / 2 + (rnd() - .5) * Math.min(56, pitch - it.height - 4);   // légère variation de hauteur, la ligne reste lisible
        it.w.dx = x - it.left; it.w.dy = y - it.top;
        x += it.width + minGap;
      });
    });
  }
  function mwPlace(t) {
    MW.forEach(function (w) { w.el.style.transform = t >= 1 ? '' : 'translate(' + (w.dx * (1 - t)) + 'px,' + (w.dy * (1 - t)) + 'px)'; });
  }
  function mwConverge(duration) {
    return new Promise(function (resolve) {
      var last = performance.now(), prog = 0, newShown = false, extrasGone = false;
      function frame(now) {
        prog += (now - last) / duration; last = now;
        var t = Math.min(1, prog), e = ease(t);
        mwPlace(e);
        if (!extrasGone && t > .72) { extrasGone = true; MW.forEach(function (w) { if (w.extra) w.el.classList.add('gone'); }); }
        if (!newShown && t > .68) {
          newShown = true;
          MW.filter(function (w) { return w.isNew; }).forEach(function (w, i) {
            setTimeout(function () { w.el.classList.add('on'); }, i * 80);
          });
        }
        if (t < 1) requestAnimationFrame(frame); else { mwPlace(1); resolve(); }
      }
      requestAnimationFrame(frame);
    });
  }
  async function introMobile() {
    introActive = true;
    mobileWords();
    mhead.classList.add('on');
    mwScatter(); mwPlace(0);
    await wait(1000);
    contact.classList.add('on');                      // le bloc de coordonnées apparaît d'un coup
    await wait(1000);
    var old = MW.filter(function (w) { return !w.isNew; });
    if (!skipped) {
      shuffle(old.slice()).forEach(function (w, i) {
        setTimeout(function () { if (!skipped) w.el.classList.add(w.extra ? 'on' : 'on'); }, i * 110);
      });
    }
    await wait(old.length * 110 + 600 + 2000);
    await mwConverge(1600);
    await wait(1000);
    introActive = false;
    revealHub(true);
  }
  function finalStateMobile() {
    mobileWords();
    mhead.classList.add('on');
    MW.forEach(function (w) { w.el.classList.add(w.extra ? 'gone' : 'on'); });
    contact.classList.add('on');
    revealHub(false);
  }

  if (isMob() && !etat) {
    if (hasRoute || params.has('skip') || reduce) { finalStateMobile(); if (hasRoute) route(); }
    else introMobile();
  } else if (etat === 'scattered') {
    placeScattered();
    contact.classList.add('on');
    WORDS.forEach(function (w) { w.el.classList.add('on'); });
  } else if (hasRoute || etat || params.has('skip') || reduce) {
    finalState();
    if (hasRoute) route();
    if (etat === 'list') { setCat('interior'); setProj(3); }
  } else {
    intro();
  }

  /* ---------------------------------------------------------------
     Accueil : la souris (ou le doigt sur téléphone) pousse les mots de la phrase, comme des billes.
     Ils rebondissent entre eux, sur les bords de l'écran et sur des barrières autour du menu
     et des coordonnées. 2 s sans en toucher un : ils reviennent à leur place (même courbe que l'intro).
     Unités : px de la scène 1920 x 1080 sur ordinateur, px de la page sur téléphone.
  --------------------------------------------------------------- */
  (function marbles() {
    if (reduce) return;
    var FINGER = 34,          // rayon du « doigt » autour de la souris
        PAD = 3,              // air gardé autour de chaque mot
        BOUNCE = .72,         // rebond
        DRAG = 2.4,           // freinage
        VMAX = 1600, IDLE = 2000, BACK = 1600,
        MAX_ICONS = 10;       // étoiles (et flèches) à l'écran, au plus

    var bodies = null, raf = 0, last = 0, lastTouch = 0, back = null, mouse = null, walls = null, blocks = [];

    /* Petit son très discret, façon notification (synthétisé, aucun fichier). Les navigateurs ne
       l'autorisent qu'après un premier clic ou une touche sur la page. */
    var ac = null, lastPing = 0, NOTES = [294, 330, 392, 440, 523];          // ré4 à do5 : doux, pas aigu
    function unlock() {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!ac) ac = new Ctx();
      if (ac.state !== 'running') ac.resume();
    }
    window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') unlock(); });
    window.addEventListener('keydown', unlock);
    function tone(freq, at, vol) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + .012);
      g.gain.exponentialRampToValueAtTime(.0001, at + .16);
      o.connect(g); g.connect(ac.destination);
      o.start(at); o.stop(at + .18);
    }
    function ping(force, double) {
      var now = performance.now();
      if (!ac || ac.state !== 'running' || (!double && now - lastPing < 60)) return;
      lastPing = now;
      var n = Math.floor(Math.random() * (NOTES.length - 1)), vol = .018 + .022 * Math.min(1, force / 900);
      tone(NOTES[n], ac.currentTime, vol);
      if (double) tone(NOTES[n + 1], ac.currentTime + .08, vol);
    }
    /* Contact : léger tremblement du mot */
    function shake(o) { o.shake = performance.now(); }
    function buzz() { if (mob && navigator.vibrate) navigator.vibrate(5); }   // Android ; l'iPhone ne le permet pas aux sites

    var mob = false, lastW = window.innerWidth;
    function available() {
      return !game && !introActive && hub.classList.contains('pret') &&
        !stage.classList.contains('is-projet') && !stage.classList.contains('is-survol');
    }
    function toStage(x, y) {
      if (mob) return { x: x + window.scrollX, y: y + window.scrollY };
      var m = svg.getScreenCTM().inverse();
      return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
    }
    function rectOf(el, pad) {
      var r = el.getBoundingClientRect(), a = toStage(r.left, r.top), b = toStage(r.right, r.bottom);
      return { l: a.x - pad, t: a.y - pad, r: b.x + pad, b: b.y + pad };
    }
    function init() {
      mob = isMob();
      FINGER = mob ? 24 : 34; PAD = mob ? 1.5 : 3;
      if (mob) {                                          // téléphone : les mots sont les éléments .mw de #m-head
        bodies = MW.filter(function (w) { return !w.extra; }).map(function (w) {
          w.el.style.transform = '';
          var r = w.el.getBoundingClientRect(), use = w.el.querySelector && w.el.querySelector('use');
          var k = use ? (use.getAttribute('href') === '#i-star' ? 'star' : 'arrow') : 'text';
          var cut = k === 'text' ? r.height * .12 : 0;    // boîte de l'encre, pas de l'interligne
          if (w.el.textContent === '?') k = 'quest';       // le point d'interrogation se dédouble aussi
          return { el: w.el, k: k, cut: cut, hit: 0, x: r.left + window.scrollX, y: r.top + window.scrollY + cut, w: r.width, h: r.height - 2 * cut, ox: 0, oy: 0, vx: 0, vy: 0 };
        });
        return;
      }
      bodies = WORDS.filter(function (w) { return !w.extra; }).concat(NEW_WORDS).map(function (w) {
        var bb = w.el.getBBox(), text = w.k === 'text';   // texte : boîte de l'encre (capitales), pas de l'interligne
        return { el: w.el, k: w.t === '?' ? 'quest' : w.k, hit: 0, x: bb.x, y: text ? w.fb - 32 : bb.y, w: bb.width, h: text ? 33 : bb.height, ox: 0, oy: 0, vx: 0, vy: 0 };
      });
    }
    function measureWorld() {
      var a = toStage(0, 0), b = toStage(window.innerWidth, window.innerHeight);
      var edge = mob ? 8 : 14, air = mob ? 10 : 30;
      walls = { l: a.x + edge, t: a.y + edge, r: b.x - edge, b: b.y - edge };
      var m = rectOf(menu, 0);                             // menu + listes de projets : une seule barrière
      [].forEach.call(lists.querySelectorAll('.plist.on'), function (ul) {
        var r = rectOf(ul, 0);
        if (r.r > r.l) { m.l = Math.min(m.l, r.l); m.t = Math.min(m.t, r.t); m.r = Math.max(m.r, r.r); m.b = Math.max(m.b, r.b); }
      });
      var c = rectOf(contact, 0);
      blocks = [m, c].map(function (r) { return { l: r.l - air, t: r.t - air, r: r.r + air, b: r.b + air }; });
    }
    function draw() {
      bodies.forEach(function (o) {
        var age = performance.now() - (o.shake || -1e9), j = age < 180 && !back ? Math.sin(age / 11) * 2.2 * (1 - age / 180) : 0;
        o.el.style.transform = (o.ox || o.oy || j) ? 'translate(' + (o.ox + j).toFixed(2) + 'px,' + o.oy.toFixed(2) + 'px)' : '';
      });
    }
    function reset() {
      if (!bodies) return;
      cancelAnimationFrame(raf); raf = 0; back = null;
      bodies = bodies.filter(function (o) { if (o.clone) o.el.remove(); return !o.clone; });   // les copies disparaissent
      bodies.forEach(function (o) { o.ox = o.oy = o.vx = o.vy = o.shake = 0; });
      draw();
    }

    /* Le doigt pousse les mots qu'il touche, avec l'élan de la souris */
    function push(px, py, mvx, mvy) {
      var hit = false;
      bodies.forEach(function (o) {
        var l = o.x + o.ox, t = o.y + o.oy;
        var cx = Math.max(l, Math.min(px, l + o.w)), cy = Math.max(t, Math.min(py, t + o.h));
        var dx = cx - px, dy = cy - py, d = Math.sqrt(dx * dx + dy * dy);
        if (d >= FINGER) return;
        hit = true;
        if (d < .001) { dx = l + o.w / 2 - px; dy = t + o.h / 2 - py; var n = Math.sqrt(dx * dx + dy * dy) || 1; dx /= n; dy /= n; d = 0; }
        else { dx /= d; dy /= d; }
        o.ox += dx * (FINGER - d); o.oy += dy * (FINGER - d);
        var along = Math.max(0, mvx * dx + mvy * dy);
        var speed = Math.min(VMAX, 140 + along * .9);
        if (o.vx * dx + o.vy * dy < speed) { o.vx = dx * speed + mvx * .15; o.vy = dy * speed + mvy * .15; }
        var now = performance.now();
        if (now - o.hit > 300) {                              // nouveau contact : son + tremblement
          shake(o); buzz();
          if (o.k !== 'text' && split(o, now)) ping(speed, true); else ping(speed);
        }
        o.hit = now;
      });
      return hit;
    }

    function split(o, now) {
      if (bodies.filter(function (b) { return b.k === o.k; }).length >= MAX_ICONS) return false;   // étoile / flèche / « ? » : se dédouble
      var el = o.el.cloneNode(true);
      if (mob) {
        var box = mhead.getBoundingClientRect();
        el.setAttribute('class', (o.k === 'quest' ? '' : 'ico ico-' + o.k + ' ') + 'mw on mw-extra');
        el.style.left = (o.x - box.left - window.scrollX) + 'px'; el.style.top = (o.y - (o.cut || 0) - box.top - window.scrollY) + 'px';
        el.style.width = o.w + 'px'; el.style.height = (o.h + 2 * (o.cut || 0)) + 'px'; el.style.margin = '0';
        mhead.appendChild(el);
      } else {
        el.setAttribute('class', 'w on');
        svg.appendChild(el);
      }
      var c = { el: el, k: o.k, cut: o.cut, clone: true, hit: now, x: o.x, y: o.y, w: o.w, h: o.h, ox: o.ox, oy: o.oy, vx: 0, vy: 0 };
      var cos = Math.cos(.8), sin = Math.sin(.8), vx = o.vx, vy = o.vy;   // les deux partent en V
      o.vx = vx * cos - vy * sin; o.vy = vx * sin + vy * cos;
      c.vx = vx * cos + vy * sin; c.vy = -vx * sin + vy * cos;
      var n = Math.hypot(vx, vy) || 1;
      c.ox += vy / n * o.w * .6; c.oy -= vx / n * o.w * .6;
      o.ox -= vy / n * o.w * .6; o.oy += vx / n * o.w * .6;
      bodies.push(c);
      return true;
    }

    function collideWords() {
      for (var i = 0; i < bodies.length; i++) {
        for (var j = i + 1; j < bodies.length; j++) {
          var a = bodies[i], b = bodies[j];
          if (!(a.ox || a.oy || b.ox || b.oy)) continue;
          var dx = (b.x + b.ox + b.w / 2) - (a.x + a.ox + a.w / 2), dy = (b.y + b.oy + b.h / 2) - (a.y + a.oy + a.h / 2);
          var px = (a.w + b.w) / 2 + 2 * PAD - Math.abs(dx), py = (a.h + b.h) / 2 + 2 * PAD - Math.abs(dy);
          if (px <= 0 || py <= 0) continue;
          var k = px < py ? 'x' : 'y', s = (k === 'x' ? dx : dy) < 0 ? -1 : 1, half = (k === 'x' ? px : py) / 2;
          var o = 'o' + k, v = 'v' + k;
          a[o] -= s * half; b[o] += s * half;
          var rel = (b[v] - a[v]) * s;
          if (rel < 0) {
            var imp = -(1 + BOUNCE) * rel / 2; a[v] -= s * imp; b[v] += s * imp;
            if (imp > 90) { shake(a); shake(b); ping(imp); }
          }
        }
      }
    }
    function collideWorld() {
      bodies.forEach(function (o) {
        if (!(o.ox || o.oy)) return;
        function bang(speed) { if (speed > 90) { shake(o); ping(speed); } }
        var vx0 = o.vx, vy0 = o.vy;
        function wall() {
          var l = o.x + o.ox, t = o.y + o.oy;
          if (l < walls.l) { o.ox += walls.l - l; o.vx = Math.abs(o.vx) * BOUNCE; }
          else if (l + o.w > walls.r) { o.ox -= l + o.w - walls.r; o.vx = -Math.abs(o.vx) * BOUNCE; }
          if (t < walls.t) { o.oy += walls.t - t; o.vy = Math.abs(o.vy) * BOUNCE; }
          else if (t + o.h > walls.b) { o.oy -= t + o.h - walls.b; o.vy = -Math.abs(o.vy) * BOUNCE; }
        }
        wall();
        if (o.vx !== vx0) bang(Math.abs(vx0));
        if (o.vy !== vy0) bang(Math.abs(vy0));
        blocks.forEach(function (r) {
          var l = o.x + o.ox, t = o.y + o.oy;
          if (l >= r.r || l + o.w <= r.l || t >= r.b || t + o.h <= r.t) return;
          var out = [                                       // sortie la plus courte qui reste dans l'écran
            { k: 'x', d: r.l - (l + o.w), ok: r.l - o.w >= walls.l },
            { k: 'x', d: r.r - l, ok: r.r + o.w <= walls.r },
            { k: 'y', d: r.t - (t + o.h), ok: r.t - o.h >= walls.t },
            { k: 'y', d: r.b - t, ok: r.b + o.h <= walls.b }
          ].filter(function (e) { return e.ok; }).sort(function (a, b) { return Math.abs(a.d) - Math.abs(b.d); })[0];
          if (!out) return;
          o['o' + out.k] += out.d;
          if (o['v' + out.k] * out.d < 0) bang(Math.abs(o['v' + out.k]));
          o['v' + out.k] = (out.d < 0 ? -1 : 1) * Math.abs(o['v' + out.k]) * BOUNCE;
        });
      });
    }

    function frame(now) {
      var dt = Math.min(.032, Math.max(0, (now - last) / 1000)); last = now;
      if (isMob() !== mob || stage.classList.contains('is-projet')) { reset(); bodies = null; return; }
      if (mob) measureWorld();                             // la liste ouverte au toucher agrandit la barrière

      if (back) {                                           // retour : même courbe que l'intro
        back.p = Math.min(1, back.p + dt * 1000 / BACK);
        var e = ease(back.p);
        bodies.forEach(function (o, i) {
          o.ox = back.from[i][0] * (1 - e); o.oy = back.from[i][1] * (1 - e);
          blocks.forEach(function (r) {                     // les places sont au-dessus des barrières : on passe par-dessus
            var l = o.x + o.ox, t = o.y + o.oy;
            if (l < r.r && l + o.w > r.l && t < r.b && t + o.h > r.t) o.oy = r.t - o.h - o.y;
          });
        });
        draw();
        if (back.p >= 1) { reset(); return; }
      } else {
        var steps = 3, h = dt / steps, damp = Math.exp(-DRAG * h);
        for (var s = 0; s < steps; s++) {
          bodies.forEach(function (o) {
            o.ox += o.vx * h; o.oy += o.vy * h; o.vx *= damp; o.vy *= damp;
          });
          for (var it = 0; it < 4; it++) { collideWords(); collideWorld(); }
        }
        draw();
        if (now - lastTouch > IDLE) {
          back = { p: 0, from: bodies.map(function (o) { return [o.ox, o.oy]; }) };
          bodies.forEach(function (o) { if (o.clone) o.el.classList.add('gone'); });   // les copies s'effacent en rentrant
        }
      }
      raf = requestAnimationFrame(frame);
    }

    /* ---------------------------------------------------------------
       Easter egg : le premier jeu de tennis. L'étoile est la balle, « INTERIOR DESIGN » (en bas) suit la souris
       ou le doigt, « GRAPHIC DESIGN » (en haut) est le robot. Balle manquée en bas : retour à l'accueil.
    --------------------------------------------------------------- */
    var GAME_AFTER = 6000, playStart = 0, game = null;

    /* Musique du jeu, composée pour le site et jouée par le navigateur (aucun fichier, aucun droit à demander) :
       boucle de 4 mesures en la mineur, façon Game Boy (voix carrée, basse triangle, percussion en bruit).
       Elle accélère avec le score. */
    function chiptune(getScore) {
      unlock();
      if (!ac) return { bip: function () {}, perdu: function () {}, stop: function () {} };
      var sortie = ac.createGain(); sortie.gain.value = .5; sortie.connect(ac.destination);   // .5 : volume du jeu (musique et bips)
      var re = new Float32Array(32), im = new Float32Array(32);              // onde carrée à 25 %
      for (var n = 1; n < 32; n++) im[n] = 2 / (n * Math.PI) * Math.sin(n * Math.PI * .25);
      var pulse = ac.createPeriodicWave(re, im);
      var bruit = ac.createBuffer(1, ac.sampleRate * .1, ac.sampleRate), d = bruit.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() < .5 ? -1 : 1;

      function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }           // numéro de note MIDI
      function note(freq, at, dur, vol, type, fin) {
        var o = ac.createOscillator(), g = ac.createGain();
        if (type === 'pulse') o.setPeriodicWave(pulse); else o.type = type;
        o.frequency.setValueAtTime(freq, at);
        if (fin) o.frequency.exponentialRampToValueAtTime(fin, at + dur);
        g.gain.setValueAtTime(vol, at);
        g.gain.setValueAtTime(vol, at + dur * .7);
        g.gain.linearRampToValueAtTime(0, at + dur);
        o.connect(g); g.connect(sortie); o.start(at); o.stop(at + dur + .02);
      }
      function tic(at, vol, dur) {
        var src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
        src.buffer = bruit; f.type = 'highpass'; f.frequency.value = 5000;
        g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur);
        src.connect(f); f.connect(g); g.connect(sortie); src.start(at); src.stop(at + dur + .02);
      }
      var BASSE = [45, 45, 41, 40];                                          // la, la, fa, mi : une par mesure
      var AIR = [                                                            // 16 doubles croches par mesure, 0 = silence
        [69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 72, 0, 75, 0, 76, 0],
        [69, 0, 72, 0, 76, 0, 72, 0, 77, 76, 75, 76, 72, 0, 71, 0],
        [65, 0, 69, 0, 72, 0, 69, 0, 77, 0, 72, 0, 69, 0, 72, 0],
        [64, 68, 71, 74, 68, 71, 74, 76, 71, 74, 76, 80, 83, 0, 80, 0]
      ];
      var pas = 0, suivant = 0;
      var timer = setInterval(function () {
        if (ac.state !== 'running' || document.hidden) { suivant = 0; return; }
        if (suivant < ac.currentTime) suivant = ac.currentTime + .05;
        var dur = 60 / Math.min(196, 140 + getScore() * 1.4) / 4;
        while (suivant < ac.currentTime + .12) {
          var mes = Math.floor(pas / 16) % 4, t = pas % 16;
          if (AIR[mes][t]) note(hz(AIR[mes][t]), suivant, dur * .9, .028, 'pulse');
          if (t % 2 === 0) note(hz(BASSE[mes] + (t % 4 ? 12 : 0)), suivant, dur * 1.5, .085, 'triangle');
          if (t % 8 === 0) note(130, suivant, .09, .12, 'triangle', 40);      // grosse caisse
          if (t % 4 === 2) tic(suivant, .03, .05); else if (t % 2) tic(suivant, .012, .025);
          suivant += dur; pas++;
        }
      }, 25);
      function couper() { clearInterval(timer); }
      return {
        bip: function (f) { if (ac.state === 'running') note(f, ac.currentTime, .06, .045, 'square'); },
        perdu: function () {                                                  // petite chute : partie perdue
          couper();
          if (ac.state !== 'running') return;
          [76, 72, 69, 64, 57].forEach(function (m, k) { note(hz(m), ac.currentTime + .05 + k * .13, k === 4 ? .5 : .12, .05, 'pulse'); });
        },
        stop: function () {
          couper();
          sortie.gain.setTargetAtTime(0, ac.currentTime, .08);
          setTimeout(function () { sortie.disconnect(); }, 500);
        }
      };
    }

    /* Tableau des scores commun à tous les visiteurs : projet Supabase « kywostudio » (rien à voir avec GWENA).
       Clé publique : elle permet seulement de lire les scores et d'en ajouter un. Aucun nom, aucune adresse. */
    var SCORES = 'https://xjuwziypygcclsiaidup.supabase.co/rest/v1/pong_scores';
    var CLE = 'sb_publishable_iumbLkr2uVAz5gh7i0AmRA_wOxTUiP5';
    var podium = [];                                          // les trois meilleurs, du plus haut au plus bas
    try { podium = (JSON.parse(localStorage.getItem('kywo:pong-top')) || []).filter(Number).slice(0, 3); } catch (e) {}
    function troisMeilleurs(liste) { return liste.sort(function (a, b) { return b - a; }).slice(0, 3); }
    function garder(liste) { podium = liste; try { localStorage.setItem('kywo:pong-top', JSON.stringify(liste)); } catch (e) {} }
    function lireScores() {
      return fetch(SCORES + '?select=score&order=score.desc&limit=3', { headers: { apikey: CLE }, cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (l) { garder(l.map(function (x) { return x.score; })); });
    }
    function envoyerScore(n) {
      if (!n) return;
      garder(troisMeilleurs(podium.concat(n)));
      fetch(SCORES, { method: 'POST', keepalive: true, headers: { apikey: CLE, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ score: n }) }).catch(function () {});   // hors connexion : le score reste sur l'appareil
    }

    function startGame() {
      reset(); bodies = null; mouse = null; onWords = false; playStart = 0;
      var phone = isMob(), W = window.innerWidth, H = window.innerHeight;
      var el = document.createElement('div');
      el.id = 'pong';
      el.setAttribute('role', 'application');
      el.setAttribute('aria-label', 'Mini game: tennis with a star. Press Escape to leave.');
      el.innerHTML = '<div class="pg-line"></div><p class="pg-score">SCORE <span class="pg-n">0</span></p><p class="pg-best">BEST <span>0</span><span></span><span></span></p><p class="pg-son"></p>'
        + '<p class="pg-pad pg-bot">GRAPHIC DESIGN</p><p class="pg-pad pg-me">INTERIOR DESIGN</p>'
        + '<svg class="pg-ball" viewBox="0 0 21.02 19.99" aria-hidden="true"><use href="#i-star"/></svg>';
      document.body.appendChild(el);
      var bot = el.querySelector('.pg-bot'), me = el.querySelector('.pg-me'), ball = el.querySelector('.pg-ball');
      var scoreEl = el.querySelector('.pg-n'), rangs = el.querySelectorAll('.pg-best span');
      var fs = parseFloat(getComputedStyle(me).fontSize), cap = fs * .72;
      var size = fs * .9, r = size / 2;
      ball.style.width = size + 'px'; ball.style.height = size * .95 + 'px';
      var margin = phone ? Math.max(46, H * .09) : H * .09;
      var meY = H - margin - cap, botY = margin + cap;       // face de la raquette : haut des lettres en bas, pied des lettres en haut
      var meW = me.offsetWidth, botW = bot.offsetWidth;
      var g = { el: el, raf: 0, over: false, envoye: false };
      var meX = W / 2, botX = W / 2, score = 0;
      var avant = podium.slice();                             // le podium des autres parties : la partie en cours s'y glisse
      function tableau() {
        var l = troisMeilleurs(score ? avant.concat(score) : avant.slice());
        for (var i = 0; i < 3; i++) rangs[i].textContent = l[i] || (i ? '' : 0);
      }
      tableau();
      lireScores().then(function () { if (!g.over) { avant = podium.slice(); tableau(); } }).catch(function () {});
      g.fin = function () { if (!g.envoye) { g.envoye = true; envoyerScore(score); } };
      var x, y, vx, vy, speed, wait, err, spin = 0, t0 = performance.now();
      var son = el.querySelector('.pg-son');
      var musique = chiptune(function () { return score; });
      son.textContent = phone ? 'TAP TO START' : 'CLICK TO START';
      son.hidden = true;
      var age = 0;
      // iPhone : la musique du jeu s'entend même avec le bouton silencieux, comme une vidéo
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

      // Chaque point rend la balle un peu plus rapide
      function vitesse() { return H * Math.min(3, .55 + .0375 * score); }
      function point() {
        scoreEl.textContent = ++score;
        tableau();
      }
      function serve() {                                      // toujours vers le joueur
        x = W / 2; y = H / 2; wait = 1;
        speed = vitesse();
        var a = (Math.random() * .7 - .35);
        vx = speed * Math.sin(a); vy = speed * Math.cos(a);
        err = 0;
      }
      function arrivee() {                                    // abscisse de la balle à la hauteur du robot, rebonds compris
        var long = W - 2 * r, u = x + vx * ((y - (botY + r)) / -vy) - r;
        u = ((u % (2 * long)) + 2 * long) % (2 * long);
        return r + (u > long ? 2 * long - u : u);
      }
      function dans(cx, w) { return Math.max(w / 2, Math.min(W - w / 2, cx)); }
      function hit(px, w, dir) {                              // renvoi : l'angle dépend de l'endroit touché
        var off = Math.max(-1, Math.min(1, (x - px) / (w / 2)));
        speed = vitesse();
        var a = off * .95;
        vx = speed * Math.sin(a); vy = dir * speed * Math.cos(a);
        musique.bip(dir < 0 ? 880 : 660);
      }
      function place(node, cx, w, top) { node.style.transform = 'translate(' + (cx - w / 2).toFixed(1) + 'px,' + top.toFixed(1) + 'px)'; }
      function paint() {
        var lh = me.offsetHeight, pad = (lh - cap) / 2;       // les capitales sont centrées dans la ligne
        place(me, meX, meW, meY - pad);
        place(bot, botX, botW, botY - cap - pad);
        ball.style.transform = 'translate(' + (x - r).toFixed(1) + 'px,' + (y - r).toFixed(1) + 'px) rotate(' + spin.toFixed(0) + 'deg)';
      }
      function loop(now) {
        var dt = Math.min(.032, Math.max(0, (now - t0) / 1000)); t0 = now;
        // robot imbattable : il calcule où la balle va arriver et y est toujours à temps
        if (vy < 0 && y > botY + r) {
          var reste = (y - (botY + r)) / -vy, goal = dans(arrivee() + err, botW);
          botX += (goal - botX) * Math.min(1, dt / Math.max(dt, reste * .6));
        } else botX += (W / 2 - botX) * Math.min(1, dt * 2);
        // La partie ne part qu'avec sa musique : si le navigateur attend encore un geste, la balle patiente
        var pret = !ac || ac.state === 'running' || g.lance;
        age += dt;
        son.hidden = pret || age < .3;
        if (wait > 0 || !pret) { if (pret) wait -= dt; }
        else {
          var py = y;
          x += vx * dt; y += vy * dt; spin += vx * dt * .6;
          if (x < r) { x = r; vx = Math.abs(vx); musique.bip(330); }
          if (x > W - r) { x = W - r; vx = -Math.abs(vx); musique.bip(330); }
          if (vy > 0 && py + r <= meY && y + r >= meY && Math.abs(x - meX) <= meW / 2 + r) {
            y = meY - r; point(); hit(meX, meW, -1);
            err = (Math.random() - .5) * botW * .7;          // il ne touche pas toujours au même endroit : les angles varient
          }
          if (vy < 0 && y - r <= botY) {
            if (Math.abs(x - botX) > botW / 2) botX = dans(x, botW);   // jamais manquée
            y = botY + r; hit(botX, botW, 1);
          }
          if (y > H + size) { lose(); }
        }
        paint();
        if (!g.over) g.raf = requestAnimationFrame(loop);
      }
      function lose() {
        g.over = true;
        g.fin();
        musique.perdu();
        g.timer = setTimeout(endGame, 1400);                 // le temps de lire son score
      }
      function move(cx) { if (!g.over) { meX = Math.max(meW / 2, Math.min(W - meW / 2, cx)); paint(); } }
      g.onMouse = function (e) { if (e.pointerType !== 'touch') move(e.clientX); };
      g.onTouch = function (e) { if (e.cancelable) e.preventDefault(); move(e.touches[0].clientX); };
      g.onKey = function (e) { if (e.key === 'Escape') endGame(); else { unlock(); g.lance = true; } };
      g.onClick = function () { unlock(); g.lance = true; };
      g.onResize = function () { if (window.innerWidth !== W) endGame(); };
      g.musique = musique;
      window.addEventListener('pointermove', g.onMouse);
      window.addEventListener('click', g.onClick);
      window.addEventListener('touchmove', g.onTouch, { passive: false });
      window.addEventListener('keydown', g.onKey);
      window.addEventListener('resize', g.onResize);
      game = g;
      serve(); paint();
      void el.offsetWidth;                                    // fondu d'entrée
      el.classList.add('on');
      g.raf = requestAnimationFrame(loop);
    }

    function endGame() {
      if (!game) return;
      var g = game; game = null;
      g.fin();                                                // partie quittée en cours : le score compte aussi
      g.over = true; cancelAnimationFrame(g.raf); clearTimeout(g.timer);
      g.musique.stop();
      window.removeEventListener('pointermove', g.onMouse);
      window.removeEventListener('click', g.onClick);
      try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {}
      window.removeEventListener('touchmove', g.onTouch);
      window.removeEventListener('keydown', g.onKey);
      window.removeEventListener('resize', g.onResize);
      g.el.classList.remove('on');
      setTimeout(function () { g.el.remove(); }, 500);
      mouse = null; playStart = 0;
    }
    window.addEventListener('hashchange', endGame);

    function contactAt(clientX, clientY) {
      if (!available()) { mouse = null; return; }
      if (bodies && mob !== isMob()) { reset(); bodies = null; }
      if (!bodies) init();
      measureWorld();
      var p = toStage(clientX, clientY), now = performance.now();
      var from = mouse && now - mouse.at < 100 ? mouse : { x: p.x, y: p.y, at: now - 16 };
      var dt = Math.max(.008, (now - from.at) / 1000);
      var mvx = (p.x - from.x) / dt, mvy = (p.y - from.y) / dt;
      var n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (FINGER / 2))), hit = false;
      for (var i = 1; i <= n; i++) {                        // tout le trajet : un geste rapide ne saute aucun mot
        if (push(from.x + (p.x - from.x) * i / n, from.y + (p.y - from.y) * i / n, mvx, mvy)) {
          hit = true; collideWords(); collideWorld();
        }
      }
      mouse = { x: p.x, y: p.y, at: now };
      if (!hit) return;
      // Plus de 6 s à pousser les mots (pauses de moins de 1,5 s) : le mini-jeu s'ouvre
      if (!playStart || now - lastTouch > 1500) playStart = now;
      back = null; lastTouch = now;
      if (now - playStart > GAME_AFTER) { startGame(); return; }
      bodies.forEach(function (o) { if (o.clone) o.el.classList.remove('gone'); });
      draw();
      if (!raf) { last = now; raf = requestAnimationFrame(frame); }
    }
    window.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'touch' && !isMob()) contactAt(ev.clientX, ev.clientY);
    });

    /* Téléphone : on glisse le doigt parmi les mots (le menu et les coordonnées restent de simples boutons) */
    var onWords = false;
    function fixed() { return document.documentElement.scrollHeight <= window.innerHeight + 2; }
    window.addEventListener('touchstart', function (ev) {
      onWords = isMob() && available() && !ev.target.closest('#hub, #contact, #p-home, #legal');
      mouse = null;
      if (onWords) contactAt(ev.touches[0].clientX, ev.touches[0].clientY);
    }, { passive: true });
    window.addEventListener('touchmove', function (ev) {
      if (!onWords) return;
      if (ev.cancelable && fixed()) ev.preventDefault();    // l'accueil ne défile pas sous le doigt
      contactAt(ev.touches[0].clientX, ev.touches[0].clientY);
    }, { passive: false });
    window.addEventListener('touchend', function () { onWords = false; mouse = null; unlock(); });
    window.addEventListener('click', unlock);
    document.documentElement.addEventListener('mouseleave', function () { mouse = null; });
    window.addEventListener('resize', function () {
      // téléphone : la barre d'adresse qui se replie change la hauteur, sans déplacer les mots
      if (mob && window.innerWidth === lastW) return;
      lastW = window.innerWidth; reset(); bodies = null;
    });
    window.addEventListener('hashchange', reset);
  })();
})();
