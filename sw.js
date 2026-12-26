const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/assistant-latin-700-normal-Bh4ZScKg.woff2","assets/assistant-latin-700-normal-CguIzUmX.woff","assets/basisTextureLoader-CpFtZlsf.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-BacmoyuX.js","assets/dds.pure-CJjSYXGo.js","assets/ddsTextureLoader-CqWvUJOz.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-wIhjh0M_.js","assets/exrTextureLoader-BouBHMxK.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-U-_I8YZg.js","assets/helperFunctions-_VgEmV8J.js","assets/iesTextureLoader-DmSD8FkY.js","assets/index-Cy2jE34d.css","assets/index-nUqZVrdu.js","assets/ktxTextureLoader-BxemqS-5.js","assets/layer.fragment-BYkFr30R.js","assets/layer.fragment-D4x2qA8_.js","assets/layer.vertex-BFPFoJ0c.js","assets/layer.vertex-CTkGPzdX.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/pinyon-script-latin-400-normal-3W0BoeAr.woff","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","assets/postprocess.vertex-ClVceIi0.js","assets/postprocess.vertex-de4oS8jf.js","assets/rgbdDecode.fragment-CFvxDl1a.js","assets/rgbdDecode.fragment-DCh-N_oD.js","assets/tgaTextureLoader-6ERz6hqD.js","atlas-square.webp","atlas-tall.webp","atlas-wide.webp","bombay.webp","city.html","city/bank.webp","city/bombay-tall.webp","city/bombay.webp","city/colombo-bank.webp","city/colombo-court.webp","city/colombo-market.webp","city/colombo-tall.webp","city/colombo-warehouse.webp","city/colombo.webp","city/court.webp","city/desk.webp","city/goa-bank.webp","city/goa-court.webp","city/goa-market.webp","city/goa-tall.webp","city/goa-warehouse.webp","city/goa.webp","city/hold.webp","city/market.webp","city/roost.webp","city/warehouse.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","delta.webp","game.webmanifest","gardens.webp","goa.webp","goods-extra.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","licenses/pinyon-script.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='71e6369d982049fa'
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
