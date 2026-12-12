const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-DHXKWCk8.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-CI6gzMDZ.js","assets/dds.pure-BRxYn5Ho.js","assets/ddsTextureLoader-BUKlhr-E.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-nShiYDXV.js","assets/exrTextureLoader-CV5wqXWP.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-B8WbcXNt.js","assets/helperFunctions-Cl6MIcth.js","assets/iesTextureLoader-BfWjKCBC.js","assets/index-Cx5Rksnb.css","assets/index-DkbKE0L9.js","assets/ktxTextureLoader-DPrfICEx.js","assets/layer.fragment-Clthr_Zm.js","assets/layer.fragment-D5vJisy-.js","assets/layer.vertex-BGhNs-jp.js","assets/layer.vertex-FxxOcfXl.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-Cx2EEkfg.js","assets/postprocess.vertex-dDST1ioV.js","assets/rgbdDecode.fragment-D_Fp8nGH.js","assets/rgbdDecode.fragment-YpE39UOk.js","assets/tgaTextureLoader-DO2JlP1u.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='be0371cc09af82af'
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
