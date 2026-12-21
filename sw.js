const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/assistant-latin-700-normal-Bh4ZScKg.woff2","assets/assistant-latin-700-normal-CguIzUmX.woff","assets/basisTextureLoader-CqJrqbNp.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/city-Csbj_BlU.js","assets/city-DbLtjqGY.css","assets/cubemapToSphericalPolynomial-Bh2OkyXw.js","assets/dds.pure-CxvRHvVo.js","assets/ddsTextureLoader-BP3UQNYu.js","assets/dumpTools.pure-D6mrgU2W.js","assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","assets/eb-garamond-latin-400-italic-DSEbMgZu.woff2","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/effectRenderer.pure-BazZIL7n.js","assets/envTextureLoader-ml6qxDMN.js","assets/exrTextureLoader-AqPFW7Kl.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-CstU-jIF.js","assets/helperFunctions-D1koCkUb.js","assets/iesTextureLoader-Bunv7weJ.js","assets/index-CZ25IfOf.js","assets/ktxTextureLoader-UrS7S4I7.js","assets/layer.fragment-DJ0LXA5p.js","assets/layer.fragment-dTuTXM1x.js","assets/layer.vertex-BJxrLOYG.js","assets/layer.vertex-je9-w3-o.js","assets/main-C3j5dSTP.css","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/pass.fragment-DCkTnYe1.js","assets/pinyon-script-latin-400-normal-3W0BoeAr.woff","assets/pinyon-script-latin-400-normal-HCoaxbyT.woff2","assets/postprocess.vertex-BAxAf69H.js","assets/postprocess.vertex-CBxythlz.js","assets/rgbdDecode.fragment-BA-dYVNV.js","assets/rgbdDecode.fragment-CGp5eRKT.js","assets/tgaTextureLoader-IHIFZhBJ.js","bombay.webp","city.html","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods-extra.webp","goods.webp","icon.png","index.html","lantern.webp","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","licenses/pinyon-script.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","vara.webp","wash.webp","wing.webp"], version='7b70164047980ed0'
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
