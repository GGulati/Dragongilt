const files=["asha.webp","assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-XW_oeyBC.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-eYXMfTfn.js","assets/dds.pure-sggL7vfO.js","assets/ddsTextureLoader-Dc4HiW8j.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-C6yZKQye.js","assets/exrTextureLoader-MPEXjAry.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-DMjKlKXy.js","assets/helperFunctions-vt4FdQrR.js","assets/iesTextureLoader-Bk74ygzM.js","assets/index-Bn3BBUST.js","assets/index-Cx5Rksnb.css","assets/ktxTextureLoader-Cc2zlFpM.js","assets/layer.fragment-BKGJ8AOU.js","assets/layer.fragment-DG6jGr6j.js","assets/layer.vertex-Bs55pYmJ.js","assets/layer.vertex-GVG2icJA.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-C4dJ2hG7.js","assets/postprocess.vertex-C5GNRPD4.js","assets/rgbdDecode.fragment-BFM40Hac.js","assets/rgbdDecode.fragment-Dt1fDx2s.js","assets/tgaTextureLoader-C5lLKI5o.js","bombay.webp","cloud.webp","coast.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","monsoon.webp","small.png","tavern-bombay.webp","tavern-colombo.webp","tavern-goa.webp","wing.webp"], version='fe96c6279e386812'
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
