const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-Cuxqa9hY.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-Cq3P91L3.js","assets/dds.pure-BNfn2n7u.js","assets/ddsTextureLoader-DKq7-Rym.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-rG-frTWU.js","assets/exrTextureLoader-1a9P9yWr.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-BZYatWlE.js","assets/helperFunctions-djWLcAN7.js","assets/iesTextureLoader-DAwrEsEe.js","assets/index-Cx5Rksnb.css","assets/index-WKIWS0oy.js","assets/ktxTextureLoader-DhKWOIoL.js","assets/layer.fragment-CwYhuLP6.js","assets/layer.fragment-tgzB_QHt.js","assets/layer.vertex-Ck4NffxW.js","assets/layer.vertex-CyOtOAuz.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-C7GIztyS.js","assets/postprocess.vertex-CyzpZMyK.js","assets/rgbdDecode.fragment-BGNNpYxf.js","assets/rgbdDecode.fragment-D8Ufz3y6.js","assets/tgaTextureLoader-DRgMDo5a.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","wing.webp"], version='e343c91ac56b3dc5'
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
