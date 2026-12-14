const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-DIsJ_Hb4.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-Blnk8Id5.js","assets/dds.pure-DIzxa3ZI.js","assets/ddsTextureLoader-DCJQ_iGl.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-BaCv2Dz8.js","assets/exrTextureLoader-NsswNeaO.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-B5jzzA7D.js","assets/helperFunctions-DO2SRgAW.js","assets/iesTextureLoader-G-PSzygQ.js","assets/index-Cx5Rksnb.css","assets/index-DtVf-q0U.js","assets/ktxTextureLoader-CnvMwWBr.js","assets/layer.fragment-AuchBAUq.js","assets/layer.fragment-DtyQ-EEC.js","assets/layer.vertex-BgWlgbrc.js","assets/layer.vertex-DFJXFfuh.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-DlMpJpXR.js","assets/postprocess.vertex-w9jqkFYK.js","assets/rgbdDecode.fragment-BYn_iaSj.js","assets/rgbdDecode.fragment-Jb3ZP5f6.js","assets/tgaTextureLoader-Cr-WHM69.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='156904ec3bfabf38'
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
