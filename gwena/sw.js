/* GWENA : rappels du défi du jour (notifications) et fonctionnement hors connexion */
var V = "gwena-v1", APP = V + "-app", WIKI = V + "-wiki";
var CORE = ["./", "index.html", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon-noir.png", "favicon-blanc.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(APP).then(function (c) {
    return Promise.all(CORE.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("gwena-") === 0 && k.indexOf(V + "-") !== 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* garde au plus « max » éléments (les plus anciens partent d'abord) */
function trim(name, max) {
  caches.open(name).then(function (c) { c.keys().then(function (ks) { ks.slice(0, Math.max(0, ks.length - max)).forEach(function (k) { c.delete(k); }); }); });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.hostname.indexOf("supabase.co") > -1) return; // comptes et progression : toujours en direct
  if (/\.mp4$/i.test(url.pathname)) return; // vidéo de présentation : en direct (lue par morceaux, pas gardée)

  // La page de l'appli : le réseau d'abord (pour recevoir les mises à jour), la copie gardée sinon.
  if (req.mode === "navigate" && url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(function (r) {
      if (r.ok && /\/gwena\/(index\.html)?$/.test(url.pathname)) { var cp = r.clone(); caches.open(APP).then(function (c) { c.put("index.html", cp); }); }
      return r;
    }).catch(function () {
      return caches.open(APP).then(function (c) { return c.match("index.html").then(function (m) { return m || c.match("./"); }); });
    }));
    return;
  }

  // Icônes et fichiers de l'appli : la copie gardée tout de suite, mise à jour en arrière-plan.
  if (url.origin === self.location.origin) {
    e.respondWith(caches.open(APP).then(function (c) {
      return c.match(req).then(function (m) {
        var net = fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; });
        if (m) { net.catch(function () {}); return m; }
        return net;
      });
    }));
    return;
  }

  // Images et extraits de Wikipédia / Wiktionnaire déjà vus : gardés pour être revus hors connexion.
  if (/(^|\.)(wikipedia|wikimedia|wiktionary)\.org$/.test(url.hostname)) {
    var img = req.destination === "image";
    e.respondWith(caches.open(WIKI).then(function (c) {
      return c.match(req.url).then(function (m) {
        if (img && m) return m;
        var get = img ? fetch(new Request(req.url, { mode: "cors", credentials: "omit" })).catch(function () { return fetch(req); }) : fetch(req);
        return get.then(function (r) {
          if (r.ok || r.type === "opaque") { c.put(req.url, r.clone()); trim(WIKI, 150); }
          return r;
        }).catch(function () { return m || Response.error(); });
      });
    }));
  }
});

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "GWENA", {
    body: d.body || "Ton défi du jour t’attend.",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: d.tag || "rappel",
    renotify: true,
    data: { url: d.url || "./#defi" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || "./#defi", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.indexOf(self.registration.scope) === 0 && "focus" in c) { if ("navigate" in c) c.navigate(url); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
