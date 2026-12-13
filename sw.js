const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-BLFjkX17.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-BNfDwi2W.js","assets/dds.pure-CXt6Qmaz.js","assets/ddsTextureLoader-I7CgXdPk.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-Dsrggje3.js","assets/exrTextureLoader-ClOraYlW.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-C0V4IoO4.js","assets/helperFunctions-CaZi2meK.js","assets/iesTextureLoader-DGTVS1Gx.js","assets/index-Cx5Rksnb.css","assets/index-G3_mLLJH.js","assets/ktxTextureLoader-Bi41QDng.js","assets/layer.fragment-0I83bD7H.js","assets/layer.fragment-BTWHoWqA.js","assets/layer.vertex-B5fG2JrK.js","assets/layer.vertex-GdeBnvPE.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-BhdH51TV.js","assets/postprocess.vertex-Cmi9kS61.js","assets/rgbdDecode.fragment-C2AiZ-rA.js","assets/rgbdDecode.fragment-DPfVOCuQ.js","assets/tgaTextureLoader-C-ERUseH.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern.webp","wing.webp"], version='2dc88708c501b312'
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
