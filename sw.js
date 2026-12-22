const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/assistant-latin-700-normal-Bh4ZScKg.woff2","assets/assistant-latin-700-normal-CguIzUmX.woff","assets/basisTextureLoader-L-Te_Fby.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/city-BRwIt49g.js","assets/city-DQSYWYFE.css","assets/cubemapToSphericalPolynomial-BmKhEgd3.js","assets/dds.pure-BeGSXZdy.js","assets/ddsTextureLoader-DexcrH8u.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DcTkGm09.js","assets/exrTextureLoader-D8cuKhYO.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-CGH65q9l.js","assets/helperFunctions-wtEvOZkr.js","assets/iesTextureLoader-B70U41XN.js","assets/index-CPQw-5PM.js","assets/ktxTextureLoader-CjkAhzSw.js","assets/layer.fragment-D0G1KKdq.js","assets/layer.fragment-eH82nM63.js","assets/layer.vertex-CUZOhCtO.js","assets/layer.vertex-CZ0ysqeh.js","assets/main-C3j5dSTP.css","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/pinyon-script-latin-400-normal-3W0BoeAr.woff","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","assets/postprocess.vertex-COTFB6Ep.js","assets/postprocess.vertex-CWgFkNgJ.js","assets/rgbdDecode.fragment-CeJD9TVm.js","assets/rgbdDecode.fragment-Du15lp7f.js","assets/tgaTextureLoader-L3d3e8is.js","bombay.webp","city.html","city/bank.webp","city/bombay-tall.webp","city/bombay.webp","city/colombo-tall.webp","city/colombo.webp","city/courier.webp","city/court.webp","city/goa-tall.webp","city/goa.webp","city/market.webp","city/roost.webp","city/warehouse.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods-extra.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","licenses/pinyon-script.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='97763758792eea5c'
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
