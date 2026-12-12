const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-CSvcqi3m.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-DcDOJ-h8.js","assets/dds.pure-DqyiY85d.js","assets/ddsTextureLoader-BbSaCrxA.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DXZBnbKm.js","assets/exrTextureLoader-D7DTonXc.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-C4VmaO9K.js","assets/helperFunctions-DtPakC8x.js","assets/iesTextureLoader-BBGJwVMM.js","assets/index-C22eXTFq.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-CCQyWi8L.js","assets/layer.fragment-Cd0bG0JA.js","assets/layer.fragment-Dvz9MN-0.js","assets/layer.vertex-DgazGoj7.js","assets/layer.vertex-DlE3XdbK.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-DkiWqi9V.js","assets/postprocess.vertex-K1ALZTJR.js","assets/rgbdDecode.fragment-DZOQReKg.js","assets/rgbdDecode.fragment-nhpPPWAB.js","assets/tgaTextureLoader-B9wSZ87H.js","bombay.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='69cdedc76aecbc50'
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
