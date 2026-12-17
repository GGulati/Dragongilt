const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-BV3KrQBs.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-CMHfnao2.js","assets/dds.pure-DAQKh0v8.js","assets/ddsTextureLoader-C__Xh24S.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-Cua1nU1D.js","assets/exrTextureLoader-D8EMgBkW.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-CgeQ-8hE.js","assets/helperFunctions-DVFk5SSO.js","assets/iesTextureLoader-Bm1lRG1R.js","assets/index-CLDn5IoY.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-BJFGcHG9.js","assets/layer.fragment-C5w70ccr.js","assets/layer.fragment-CJpNaGgP.js","assets/layer.vertex-B7g0Di76.js","assets/layer.vertex-pgca2Rml.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-Bg8iVkGj.js","assets/postprocess.vertex-CADAtfGD.js","assets/rgbdDecode.fragment-BWmbPz67.js","assets/rgbdDecode.fragment-N81ODPMc.js","assets/tgaTextureLoader-DJtUQi9T.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='03d0557310e8b66e'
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
