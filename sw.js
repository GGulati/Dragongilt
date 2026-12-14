const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-DuMPG7sW.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-BGXWENd5.js","assets/dds.pure-7Bui-kb_.js","assets/ddsTextureLoader-LLfQ8CJE.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-CEtQQ03s.js","assets/exrTextureLoader-n2MjvYSR.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-DLzBr6Sq.js","assets/helperFunctions-DoYtGdc5.js","assets/iesTextureLoader-DKrI_oja.js","assets/index-Cx5Rksnb.css","assets/index-DLJ8cdHb.js","assets/ktxTextureLoader-CDfe0JuN.js","assets/layer.fragment-2i7cIPoF.js","assets/layer.fragment-CM0Mb38S.js","assets/layer.vertex-B-PbHHMi.js","assets/layer.vertex-coUWwn_Y.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-BJR-DrMy.js","assets/postprocess.vertex-C62tXd0-.js","assets/rgbdDecode.fragment-BwaGJyrE.js","assets/rgbdDecode.fragment-NCn0nW5X.js","assets/tgaTextureLoader-f4_TWMCT.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","wash.webp","wing.webp"], version='12cb536d61f51428'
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
