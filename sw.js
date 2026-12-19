/* F45 삼산 스트랭스 — 오프라인에서도 열리도록 화면 파일을 기기에 담아 둡니다.
   - 열 때는 먼저 인터넷에서 새 화면을 받아 옵니다(고친 화면이 바로 보이도록).
   - 인터넷이 없으면 담아 둔 화면으로 엽니다.
   - 기록(localStorage)은 이 파일과 상관없이 기기에 그대로 남습니다. */
var CACHE = "f45-samsan-strength-v304";
var ASSETS = [
  "./index.html",
  "./manifest.webmanifest",
  "./BebasNeue.ttf",
  "./BlackHanSans.ttf",
  "./flogo-paper.png",
  "./flogo-ink.png",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(ASSETS.map(function(u){
        return c.add(u).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("message", function(e){
  if(e.data && e.data.type === "skip") self.skipWaiting();
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.origin !== self.location.origin) return;

  /* 화면 열기: 인터넷 우선, 없으면 담아 둔 화면 */
  if(req.mode === "navigate"){
    e.respondWith(
      fetch(req, {cache:"reload"}).then(function(r){
        var copy = r.clone();
        caches.open(CACHE).then(function(c){ c.put("./index.html", copy); });
        return r;
      }).catch(function(){
        return caches.match("./index.html").then(function(r){
          return r || caches.match(req);
        });
      })
    );
    return;
  }

  /* 공지사항: 항상 인터넷에서 최신 것을 먼저 받아 옵니다 */
  if(url.pathname.indexOf("notices.json") >= 0){
    e.respondWith(
      fetch(req, {cache:"no-store"}).then(function(r){
        var copy = r.clone();
        caches.open(CACHE).then(function(c){ c.put("./notices.json", copy); });
        return r;
      }).catch(function(){
        return caches.match("./notices.json").then(function(r){ return r || new Response("{}", {headers:{"Content-Type":"application/json"}}); });
      })
    );
    return;
  }

  /* 나머지 파일: 담아 둔 것 먼저, 없으면 받아서 담기 */
  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(r){
        var copy = r.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return r;
      });
    })
  );
});
