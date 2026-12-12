const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-Da6ORpUo.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-Cg77oD6l.js","assets/dds.pure-86yuqfIF.js","assets/ddsTextureLoader-BoF0xevM.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-D6BPuxrw.js","assets/exrTextureLoader-CYjczvkS.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-CXLrQwt_.js","assets/helperFunctions-RFxaAViI.js","assets/iesTextureLoader-BdwaZ8b7.js","assets/index-Cx5Rksnb.css","assets/index-DgEANtiH.js","assets/ktxTextureLoader-SXccspIG.js","assets/layer.fragment-D-5m_YQQ.js","assets/layer.fragment-DdEMY2y1.js","assets/layer.vertex-DAXONVjv.js","assets/layer.vertex-GnKxvAef.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-BwfS2AVi.js","assets/postprocess.vertex-Ch3OeRiP.js","assets/rgbdDecode.fragment-D9Ypj-zB.js","assets/rgbdDecode.fragment-DBvXzsPy.js","assets/tgaTextureLoader-V_9444Dc.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='e00a687d7fbc5cbe'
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
