const files=["assets/assistant-latin-600-normal-CfJI0IBS.woff","assets/assistant-latin-600-normal-DQhO4fCi.woff2","assets/basisTextureLoader-94tYl0w6.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cubemapToSphericalPolynomial-CXp0MPoP.js","assets/dds.pure-Cyw4R0HI.js","assets/ddsTextureLoader-BHI0CB8S.js","assets/eb-garamond-latin-400-normal-BCNrxLz_.woff2","assets/eb-garamond-latin-400-normal-maQnHeKB.woff","assets/envTextureLoader-CTszcsd5.js","assets/exrTextureLoader-PxseY_4l.js","assets/hdrTextureLoader-Bcua-Vuv.js","assets/helperFunctions-B1Gr7Adi.js","assets/helperFunctions-vCbHw6la.js","assets/iesTextureLoader-BeyN1EkQ.js","assets/index-Cx5Rksnb.css","assets/index-YOKgKaww.js","assets/ktxTextureLoader-Bci8dS3F.js","assets/layer.fragment-D8QhNxE5.js","assets/layer.fragment-DrtgOOFB.js","assets/layer.vertex-BS9HWZ-T.js","assets/layer.vertex-BnDoywVK.js","assets/mesh.vertexData.functions-CD4JOR2q.js","assets/postprocess.vertex-68-JChaE.js","assets/postprocess.vertex-CDRyTUqA.js","assets/rgbdDecode.fragment-CGEVTEGE.js","assets/rgbdDecode.fragment-DeU-UOl4.js","assets/tgaTextureLoader-CGPbVwV_.js","bombay.webp","colombo.webp","credits.txt","crest.svg","game.webmanifest","goa.webp","icon.png","index.html","licenses/assistant.txt","licenses/babylon.txt","licenses/cinzel.txt","licenses/eb-garamond.txt","small.png"], version='3b196055dc20578b'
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
