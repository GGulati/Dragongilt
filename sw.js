const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-BANmKMLJ.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-75Tb1IrO.js","assets/dds.pure-C_jtoib6.js","assets/ddsTextureLoader-D9gcnfgQ.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DPcaGeKo.js","assets/exrTextureLoader-JTUf3J-4.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-BRESw87b.js","assets/helperFunctions-CD4KafvM.js","assets/iesTextureLoader-Dw3z9lCQ.js","assets/index-Cx5Rksnb.css","assets/index-D1m1YllV.js","assets/ktxTextureLoader-B_d98UeC.js","assets/layer.fragment-CHzxxyXB.js","assets/layer.fragment-QdgIPHl0.js","assets/layer.vertex-C5X0CNcn.js","assets/layer.vertex-gRXrCySC.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-CINKfdda.js","assets/postprocess.vertex-DsypLAJa.js","assets/rgbdDecode.fragment-BmESnA-2.js","assets/rgbdDecode.fragment-C0SKcLUo.js","assets/tgaTextureLoader-CMsI21Dt.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='75bc2ef5f10698fe'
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
