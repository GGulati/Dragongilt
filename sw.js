const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-mCQKGQ9F.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-JZiQfsFj.js","assets/dds.pure-B2rW-muJ.js","assets/ddsTextureLoader-Cb3gH-Y_.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-C2SxlmZ_.js","assets/exrTextureLoader-CfcP5FPb.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-DS74vu1v.js","assets/helperFunctions-Dz77vYIA.js","assets/iesTextureLoader-0c1dzviZ.js","assets/index-BJP7pAYG.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-Bo1cTVRm.js","assets/layer.fragment-Bvu0ZKvS.js","assets/layer.fragment-dQNcNBVm.js","assets/layer.vertex-DhQQr1sD.js","assets/layer.vertex-puWkGHK6.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-Bdo6rAi9.js","assets/postprocess.vertex-xabls9Zh.js","assets/rgbdDecode.fragment-C6at3Xae.js","assets/rgbdDecode.fragment-CNegMoKb.js","assets/tgaTextureLoader-De-p0TMe.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","wing.webp"], version='55c35a65dddf76e4'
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
