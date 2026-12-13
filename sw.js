const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-6Wi8ms3_.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-b-CXKTsB.js","assets/dds.pure-Cz49Kouz.js","assets/ddsTextureLoader-CCwpZQS2.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DdVxvPHW.js","assets/exrTextureLoader-CSoBpsAu.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-C3ioA0SM.js","assets/helperFunctions-CaVjnIpb.js","assets/iesTextureLoader-J9XpI08o.js","assets/index-06iQdqpg.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-y21wGV0x.js","assets/layer.fragment-BSjKUTrU.js","assets/layer.fragment-BTPu6gLQ.js","assets/layer.vertex-CgtOLC4e.js","assets/layer.vertex-DZH5_B6_.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-Ba1TLXWx.js","assets/postprocess.vertex-DZa2O6on.js","assets/rgbdDecode.fragment-CgXmux5c.js","assets/rgbdDecode.fragment-Cwsmk983.js","assets/tgaTextureLoader-1yFurw3B.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","wing.webp"], version='da699ede6d4f0853'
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
