const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-CG2wJZRP.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-CTSazEHU.js","assets/dds.pure-CeeuAOii.js","assets/ddsTextureLoader-DcOvXZQS.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-CAJP4dqY.js","assets/exrTextureLoader-BA-4hsyi.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-BMgoA2H_.js","assets/helperFunctions-C_7Pjxxd.js","assets/iesTextureLoader-VV7WGzpM.js","assets/index-DVPEbPEK.css","assets/index-fK1TWPlk.js","assets/ktxTextureLoader-DNMG0eUc.js","assets/layer.fragment-D61w0tX6.js","assets/layer.fragment-Roi0hd5y.js","assets/layer.vertex-BTqCVePZ.js","assets/layer.vertex-DMK0Qmxp.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-BvMTFc69.js","assets/postprocess.vertex-C1bxsXMA.js","assets/rgbdDecode.fragment-BkVyOh_1.js","assets/rgbdDecode.fragment-Cma8MZpz.js","assets/tgaTextureLoader-DSKze9bT.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='e98fc92f05014107'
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
