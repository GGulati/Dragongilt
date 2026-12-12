const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-CPA0nHfe.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-C_PrOH0k.js","assets/dds.pure-KaGmzfDn.js","assets/ddsTextureLoader-BjQZb138.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-DqxdXV-H.js","assets/exrTextureLoader-DWwfs7v-.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-D7g5QhRA.js","assets/helperFunctions-ZDtJyt2f.js","assets/iesTextureLoader-DQ5bZPw4.js","assets/index-Cx5Rksnb.css","assets/index-Gxf5MaIP.js","assets/ktxTextureLoader-Cjv8fIKP.js","assets/layer.fragment-D2Wrn_0X.js","assets/layer.fragment-fYJKSvGV.js","assets/layer.vertex-4pDeMnvZ.js","assets/layer.vertex-C55Gtf3T.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-DMZq5uC9.js","assets/postprocess.vertex-Dlb6FmxC.js","assets/rgbdDecode.fragment-CKBHKGBO.js","assets/rgbdDecode.fragment-HUNc0h7I.js","assets/tgaTextureLoader-DKUszMx_.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","goods.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='c3ce704c92ab8ca3'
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
