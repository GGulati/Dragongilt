const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-CCw9yB-m.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-cPsn8Wzm.js","assets/dds.pure-BhMyGWOe.js","assets/ddsTextureLoader-CfwJdR1D.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DLXdI2wx.js","assets/exrTextureLoader-zwB-ZfY9.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-utKyY6KC.js","assets/helperFunctions-xMuf60hG.js","assets/iesTextureLoader-Bn5qEcIf.js","assets/index-Cx5Rksnb.css","assets/index-XERATb-E.js","assets/ktxTextureLoader-BUz9naEr.js","assets/layer.fragment-1lLuJK_t.js","assets/layer.fragment-CeJZTaDb.js","assets/layer.vertex-BBfb_gPH.js","assets/layer.vertex-CjSKLOeR.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-CUI94nNE.js","assets/postprocess.vertex-D9crLt3N.js","assets/rgbdDecode.fragment-BAfnl_T0.js","assets/rgbdDecode.fragment-BqIMAhGh.js","assets/tgaTextureLoader-Co1uqKsP.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","wing.webp"], version='fe361f4b9073c037'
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
