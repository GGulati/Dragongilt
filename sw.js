const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-Dxzt3edT.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-CKA2Gvik.js","assets/dds.pure-BxjMCxzw.js","assets/ddsTextureLoader-DRyDAnBj.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DObvjlXL.js","assets/exrTextureLoader-BMgN_KXd.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-Do5DjN-V.js","assets/helperFunctions-DrkrPgx5.js","assets/iesTextureLoader-CqBInFkP.js","assets/index-Cx5Rksnb.css","assets/index-_YQEopbw.js","assets/ktxTextureLoader-5rvL5Kz3.js","assets/layer.fragment-Cg5SL-SI.js","assets/layer.fragment-De_MLLJ7.js","assets/layer.vertex-Crdw5dWP.js","assets/layer.vertex-FiJ1MeYN.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-CeOlpzU0.js","assets/postprocess.vertex-O13Xs-Cc.js","assets/rgbdDecode.fragment-B1gVcXPt.js","assets/rgbdDecode.fragment-kDUEEjvt.js","assets/tgaTextureLoader-Cv2wurya.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='5ba4144b7cd5da78'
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
