const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-W-gfT83E.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-DYm_uLpN.js","assets/dds.pure-BRKs35Q4.js","assets/ddsTextureLoader-CrToMagj.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-Ceuq7iEk.js","assets/exrTextureLoader-BDjX_-HN.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-BOyBtPQz.js","assets/helperFunctions-BgdVEfGq.js","assets/iesTextureLoader-DZLVb9d-.js","assets/index-Cx5Rksnb.css","assets/index-DY375Qff.js","assets/ktxTextureLoader-BAR6oeZj.js","assets/layer.fragment-Hz2mdC8a.js","assets/layer.fragment-ge20OLfR.js","assets/layer.vertex-DMv0Fpys.js","assets/layer.vertex-DwfVgTJc.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-8rfTxcAi.js","assets/postprocess.vertex-CWHmzOIs.js","assets/rgbdDecode.fragment-BpnycDaG.js","assets/rgbdDecode.fragment-CGC9ibeG.js","assets/tgaTextureLoader-DSDL78Fu.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='785df34f976a9b4c'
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
