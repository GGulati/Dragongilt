const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-BNwBLen7.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-DVmbhiaw.js","assets/dds.pure-Dm_KLe8O.js","assets/ddsTextureLoader-CyZ2laKp.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DBscelJ0.js","assets/exrTextureLoader-CUSiu7bc.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-DtoWAeoz.js","assets/helperFunctions-DyVVxYmi.js","assets/iesTextureLoader-B1SNInGZ.js","assets/index-BS9dQpXy.js","assets/index-DVPEbPEK.css","assets/ktxTextureLoader-Cmsl6mT2.js","assets/layer.fragment-BISHdCsd.js","assets/layer.fragment-CpNpM8Pj.js","assets/layer.vertex-CCrZI_fi.js","assets/layer.vertex-D2fPg7at.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-BtwwAH30.js","assets/postprocess.vertex-BxLjYZC2.js","assets/rgbdDecode.fragment-BovRr-SQ.js","assets/rgbdDecode.fragment-YSNuP0BG.js","assets/tgaTextureLoader-MkbtsWPX.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='e9d6092f0193f309'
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
