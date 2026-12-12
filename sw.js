const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-DzlvnVA1.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-BybPgQME.js","assets/dds.pure-BwohFES3.js","assets/ddsTextureLoader-BtvQtfCU.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DviFxBi6.js","assets/exrTextureLoader-FLzwIdFS.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-BV-kbHPX.js","assets/helperFunctions-Bl2QFmaw.js","assets/iesTextureLoader-wITTrxdT.js","assets/index-Cx5Rksnb.css","assets/index-Czf7lz8A.js","assets/ktxTextureLoader-Yg2Nzpyo.js","assets/layer.fragment-BupyJ3YE.js","assets/layer.fragment-Dh4FZrBP.js","assets/layer.vertex-4eqOIvyA.js","assets/layer.vertex-DW8Na0Tq.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-B5hm3bGK.js","assets/postprocess.vertex-DBZ6psjQ.js","assets/rgbdDecode.fragment-B3mNNEP1.js","assets/rgbdDecode.fragment-BACe9-ph.js","assets/tgaTextureLoader-B5CrLtuw.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='6fc52f16be19c426'
const prefix = "dragongilt:" + self.registration.scope + "#";
const id = prefix + version;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(id)
      .then((cache) =>
        cache.addAll(
          files.map(
            (path) =>
              new Request(new URL(path, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== id)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  if (!url.href.startsWith(self.registration.scope)) return;
  const path = url.href.slice(self.registration.scope.length) || "index.html";
  if (!files.includes(path)) return;
  event.respondWith(
    caches
      .open(id)
      .then(async (cache) => (await cache.match(path)) || fetch(request)),
  );
});
