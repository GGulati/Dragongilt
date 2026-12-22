const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/assistant-latin-700-normal-Bh4ZScKg.woff2","assets/assistant-latin-700-normal-CguIzUmX.woff","assets/basisTextureLoader-DqnzxduB.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/city-B3yRr2C6.css","assets/city-Bwebywrs.js","assets/cubemapToSphericalPolynomial-DfKG-7Sd.js","assets/dds.pure-Dat42p80.js","assets/ddsTextureLoader-hamZb4Vs.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-Cy2OEsmo.js","assets/exrTextureLoader-3XIXyRkw.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-D3VPeeXF.js","assets/helperFunctions-DhrP_2pA.js","assets/iesTextureLoader-DynYflQA.js","assets/index-xgnCPFPu.js","assets/ktxTextureLoader-36c4mBmf.js","assets/layer.fragment-CEUBeeG6.js","assets/layer.fragment-D4lEn5NQ.js","assets/layer.vertex-BHF7r3wl.js","assets/layer.vertex-CCUm-WZ6.js","assets/main-C3j5dSTP.css","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/pinyon-script-latin-400-normal-3W0BoeAr.woff","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","assets/postprocess.vertex-BuCLZJca.js","assets/postprocess.vertex-CkGwtLi1.js","assets/rgbdDecode.fragment-DVJ4xg3I.js","assets/rgbdDecode.fragment-DaHTZ2fh.js","assets/tgaTextureLoader-C3aayPX0.js","bombay.webp","city.html","city/bank.webp","city/bombay-tall.webp","city/bombay.webp","city/colombo-tall.webp","city/colombo.webp","city/courier.webp","city/court.webp","city/goa-tall.webp","city/goa.webp","city/market.webp","city/roost.webp","city/warehouse.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods-extra.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","licenses/pinyon-script.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='ff728892d45aae1f'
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
