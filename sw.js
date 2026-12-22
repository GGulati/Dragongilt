const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/assistant-latin-700-normal-Bh4ZScKg.woff2","assets/assistant-latin-700-normal-CguIzUmX.woff","assets/basisTextureLoader-DflB5deJ.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/city-7UknKSD2.css","assets/city-BFD5LXEb.js","assets/cubemapToSphericalPolynomial-BNFOoMnL.js","assets/dds.pure-BcD2s1Or.js","assets/ddsTextureLoader-B20ZbG5H.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-Yvc5riOs.js","assets/exrTextureLoader-uMVkyIpN.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-DGV2nAxr.js","assets/helperFunctions-DYldytBl.js","assets/iesTextureLoader-DhxQmMCl.js","assets/index-CPmsg-JQ.js","assets/ktxTextureLoader-DhvwZ02C.js","assets/layer.fragment-C5XZNT0_.js","assets/layer.fragment-CBnQHlJi.js","assets/layer.vertex-COx5DS62.js","assets/layer.vertex-daeoLHVa.js","assets/main-C3j5dSTP.css","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/pinyon-script-latin-400-normal-3W0BoeAr.woff","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","assets/postprocess.vertex-BLFRd_7B.js","assets/postprocess.vertex-CfSQm7fI.js","assets/rgbdDecode.fragment-C-WatMkp.js","assets/rgbdDecode.fragment-C3iQI4Ch.js","assets/tgaTextureLoader-D4i_cv6k.js","bombay.webp","city.html","city/bank.webp","city/bombay-tall.webp","city/bombay.webp","city/colombo-tall.webp","city/colombo.webp","city/courier.webp","city/court.webp","city/goa-tall.webp","city/goa.webp","city/market.webp","city/roost.webp","city/warehouse.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods-extra.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","licenses/pinyon-script.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='dfcade18f8514df2'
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
