const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-CenEQSp-.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-kvSIvGxS.js","assets/dds.pure-BwtbalcS.js","assets/ddsTextureLoader-D28mn0qS.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-B3PsdIT2.js","assets/exrTextureLoader-BTI2H4Rb.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-DIoY0EV9.js","assets/helperFunctions-mUayJwSU.js","assets/iesTextureLoader-D35wqh8C.js","assets/index-B5s8laAA.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-Mc-2YEv_.js","assets/layer.fragment-BevESpdw.js","assets/layer.fragment-DW5fnGAC.js","assets/layer.vertex-B7NUjkLV.js","assets/layer.vertex-D_ndYc75.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-CBUUvs8z.js","assets/postprocess.vertex-pfSwmrFa.js","assets/rgbdDecode.fragment-D6pieYrZ.js","assets/rgbdDecode.fragment-D9FCM9aT.js","assets/tgaTextureLoader-CSQZX-jg.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='0dd3f8ecc11c0ea5'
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
