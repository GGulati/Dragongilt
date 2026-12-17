const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-mDY3Hv9Q.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-CkbUCDzs.js","assets/dds.pure-90NXyvQZ.js","assets/ddsTextureLoader-BIlEb-nb.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-B-eTXHY-.js","assets/exrTextureLoader-Dtfke9PT.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-BUDZ6xdx.js","assets/helperFunctions-DJlC4_sO.js","assets/iesTextureLoader-DQ47PCpQ.js","assets/index-CZRoFe-F.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-B0W3KmAd.js","assets/layer.fragment-BspNgpbZ.js","assets/layer.fragment-D_MRUd1G.js","assets/layer.vertex-Bu5lML-l.js","assets/layer.vertex-DSIAHPwq.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-BObNPKov.js","assets/postprocess.vertex-CiGD6VCL.js","assets/rgbdDecode.fragment-COVCXYF3.js","assets/rgbdDecode.fragment-CknKZa72.js","assets/tgaTextureLoader-BC_wdf0O.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='7bbacfad214ecac7'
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
