const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/assistant-latin-700-normal-Bh4ZScKg.woff2","assets/assistant-latin-700-normal-CguIzUmX.woff","assets/basisTextureLoader-BQ8sfurR.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/city-D6Cfwsd5.js","assets/cubemapToSphericalPolynomial-DkjGCcmY.js","assets/dds.pure-DGRkqDC9.js","assets/ddsTextureLoader-R3NH_cYR.js","assets/dumpTools.pure-BjBKQvnQ.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/effectRenderer.pure-CbNlR5Zm.js","assets/envTextureLoader-Ca2LofG4.js","assets/exrTextureLoader-IpJbq6XE.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-Cka405O9.js","assets/helperFunctions-DCbYI19J.js","assets/iesTextureLoader-CCrriusT.js","assets/index-Dv-pvFay.js","assets/ktxTextureLoader-7K9QvEXm.js","assets/layer.fragment-Bsuz864j.js","assets/layer.fragment-Dq5mvTKW.js","assets/layer.vertex-Bru1C3-s.js","assets/layer.vertex-CHpcG1Lx.js","assets/main-C3j5dSTP.css","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/pass.fragment-CKLLF5bn.js","assets/pinyon-script-latin-400-normal-3W0BoeAr.woff","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","assets/postprocess.vertex-CnCDPSSf.js","assets/postprocess.vertex-DCyejV2c.js","assets/rgbdDecode.fragment-C1n2ED09.js","assets/rgbdDecode.fragment-CWWpNiNA.js","assets/tgaTextureLoader-Co2SmF5c.js","bombay.webp","city.html","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods-extra.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","licenses/pinyon-script.txt","monsoon.webp","small.png","stonework.webp","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='8f8c0107b96c5859'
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
