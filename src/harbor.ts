import { Scene } from "@babylonjs/core/scene";
import { Engine } from "@babylonjs/core/Engines/engine";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector2, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { sky } from "./sky";
import { ports, type Port, type Game } from "./game";

// Coordinates in the 1672 x 941 master paintings. Orthographic projection
// keeps the dragon's relief aligned with the distant skyline at any aspect.
const project = `
uniform vec4 frame;
uniform float time;
attribute vec3 position;
vec4 project(vec3 p){
 return vec4((p.xy-frame.xy)*frame.zw,p.z*.0001,1.);
}`;
const vertexSource =
  project +
  `
varying vec2 pixel;
void main(){
 pixel=position.xy;
 gl_Position=project(position);
}`;
const fragmentSource = `
precision highp float;
varying vec2 pixel;
uniform sampler2D image;
uniform float time;
uniform float port;
#ifdef RELIEF
uniform vec2 resolution;
uniform vec4 frame;
#endif
float box(vec2 p, vec2 center, vec2 size){
 vec2 d=abs(p-center)-size;
 return 1.-smoothstep(-9.,0.,max(d.x,d.y));
}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
void main(){
 vec2 p=pixel;
 float t=time;
 float water;
 if(port<.5){
 water=max(box(p,vec2(590.,578.),vec2(140.,94.)),box(p,vec2(786.,527.),vec2(184.,46.)));
 water*=1.-box(p,vec2(649.,551.),vec2(57.,76.));
 water*=1.-box(p,vec2(463.,519.),vec2(65.,50.));
 }else if(port<1.5){
 water=max(box(p,vec2(631.,667.),vec2(94.,98.)),box(p,vec2(825.,552.),vec2(243.,38.)));
 }else{
 water=box(p,vec2(361.,711.),vec2(188.,138.));
 }
 float r=sin(p.y*1.5+t*2.+sin(p.x*.033+p.y*.17+t))*.68+sin(p.x*.08-p.y*2.3+t)*.32;
 p.y+=water*r*1.65;
 vec3 col=texture2D(image,p/vec2(1672.,941.)).rgb;
 col+=water*pow(max(r,0.),9.)*vec3(.36,.29,.16)*(.4+col.r);
 // A dragon's third eyelid sweeps along the diagonal of the eye.
 vec2 e=p-vec2(962.,226.);
 float eye=length(vec2(e.x*.054,(e.y+e.x*.38)*.12));
 float lid=abs(mod(t+3.,6.8)-3.4);
 col=mix(col,vec3(.115,.067,.07), (1.-smoothstep(.7,1.1,eye))*(1.-smoothstep(.05,.17,lid+e.y*.006)));
 col+=vec3(.37,.116,.02)*exp(-eye*1.8)*(.55+.45*sin(t*1.5))*smoothstep(.1,.2,lid);
 // Airborne pollen and ash in the sun.
 vec2 m=p/106.+vec2(.026*t,.055*t);
 vec2 cell=floor(m);
 vec2 f=fract(m)-.5;
 float seed=hash(cell);
 f+=.31*vec2(sin(seed*89.+t*.42),cos(seed*134.));
 col+=vec3(.57,.41,.16)*(1.-smoothstep(.003,.022,length(f)))*max(0.,sin(seed*43.+t))*step(.4,seed);
 #ifdef RELIEF
 vec2 back=(gl_FragCoord.xy*2./resolution-1.)/frame.zw+frame.xy;
 float edge=smoothstep(0.,28.,min(min(pixel.x-756.,1460.-pixel.x),min(pixel.y-12.,622.-pixel.y)));
 col=mix(texture2D(image,back/vec2(1672.,941.)).rgb,col,edge);
 #else
 // Smoke above the chimneys, carried inland by the sea breeze.
 if(port<.5 && pixel.x<450. && pixel.y>390.){
   vec2 plume=vec2(pixel.x-251.,709.-pixel.y);
   float age=plume.y/117.;
   float wind=age*(24.+10.*sin(t*.6-age*4.));
   float density=exp(-pow(abs(plume.x-wind)/(4.+max(age,0.)*19.),2.));
   float vapor=.5+.25*sin(age*11.-t*1.4)+.2*sin(age*18.-t*1.7);
   col=mix(col,vec3(1.,.85,.72),density*vapor*smoothstep(0.,.15,age)*(1.-smoothstep(.18,1.,age))*.55);
 }
 #endif
 gl_FragColor=vec4(col,1.);
}`;

function geometry(
  scene: Scene,
  material: ShaderMaterial,
  positions: number[],
  indices: number[],
) {
  const mesh = new Mesh(material.name, scene);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.applyToMesh(mesh);
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.material = material;
  material.backFaceCulling = false;
  return mesh;
}

// A shallow, articulated relief. The skull turns about the neck attachment,
// with progressively less rotation towards the saddle. The silhouette overlaps
// the backing plate to cover the small displacements at the edge.
function dragon(scene: Scene) {
  const material = new ShaderMaterial(
    "Asha",
    scene,
    {
      vertexSource:
        project +
        `
 varying vec2 pixel;
 void main(){
 pixel=position.xy;
 vec3 p=position;
 float inhale=sin(time*1.21)*.5+.5;
 float head=(1.-smoothstep(1070.,1270.,p.x))*(1.-smoothstep(260.,425.,p.y));
 float tilt=(.011*inhale+.005*sin(time*.61))*head;
 vec3 q=p-vec3(1170.,230.,0.);
 q.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q.xy;
 float turn=.045*head*sin(time*.72);
 q.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q.xz;
 p=q+vec3(1170.,230.,0.);
 p.x-=inhale*3.8*smoothstep(285.,420.,p.y)*(1.-smoothstep(420.,609.,p.y));
 gl_Position=project(p);
 }`,
      fragmentSource,
    },
    {
      defines: ["#define RELIEF"],
      attributes: ["position"],
      uniforms: ["frame", "time", "port", "resolution"],
      samplers: ["image"],
    },
  );
  const vertices: number[] = [],
    indices: number[] = [];
  for (let y = 0; y <= 62; y++)
    for (let x = 0; x <= 71; x++) {
      const u = 756 + x * 10,
        v = 12 + y * 10;
      const skull =
        ((u - 995) / 247) ** 2 + ((v - 223 + (u - 995) * 0.48) / 85) ** 2;
      const neck = ((u - 1260) / 163) ** 2 + ((v - 370) / 260) ** 2;
      vertices.push(
        u,
        v,
        -22 - 90 * Math.sqrt(Math.max(0, 1 - Math.min(skull, neck))),
      );
      const i = y * 72 + x;
      if (x && y) indices.push(i - 73, i - 1, i, i, i - 72, i - 73);
    }
  geometry(scene, material, vertices, indices);
  return material;
}

function traffic(scene: Scene) {
  const material = new ShaderMaterial(
    "Harbor traffic",
    scene,
    {
      vertexSource:
        project +
        `
 varying vec3 tint;
 uniform float port;
 void main(){
 vec3 p=position;
 float id=p.z;
 if(id<10.){
 float phase=time*(3.1+id*.12)+id*2.9;
 float angle=.5*sin(phase)+.22;
 float tip=abs(p.x);
 p.y-=tip*sin(angle);
 p.x*=cos(angle);
 p.y*=1.45;
 p.xy*=1.-smoothstep(780.,925.,mod(time*24.+id*42.+150.,1100.)-180.);
 p.xy+=vec2(mod(time*24.+id*42.+150.,1100.)-180.,205.+id*12.+32.*sin(id*12.3+time*.38));
 tint=vec3(.215,.159,.17);
 }else{
 float night=step(1.5,port);
 float bob=sin(time*2.);
 p.y+=.75*bob+p.x*bob*.055;
 p.xy+=vec2(mix(574.,290.,night)+sin(time*.053)*mix(38.,51.,night),mix(580.,622.,night)-21.*step(.5,port)+19.*night);
 tint=id>10.?mix(vec3(.97,.78,.55),vec3(.54,.42,.3),night):vec3(.24,.135,.095);
 }
 p.z=-160.;
 gl_Position=project(p);
 }`,
      fragmentSource: `precision mediump float; varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}`,
    },
    { attributes: ["position"], uniforms: ["time", "frame", "port"] },
  );
  const pos: number[] = [],
    idx: number[] = [];
  function triangle(
    id: number,
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ) {
    const i = pos.length / 3;
    pos.push(a, b, id, c, d, id, e, f, id);
    idx.push(i, i + 1, i + 2);
  }
  for (let i = 1; i <= 5; i++)
    for (const dir of [-1, 1]) {
      triangle(i, 0, 2, dir * 5, -1, 0, -0.7);
      triangle(i, dir * 4, -1, dir * 5, 0.5, dir * 11, 1);
    }
  triangle(10, -16, -4, 15, -3, -9, 1);
  triangle(10, 15, -3, -9, 1, 9, 1);
  triangle(10, 0, -32, 1, -3, -0.7, -3);
  triangle(11, -1, -30, -12, -6, -1, -5);
  triangle(11, 2, -24, 2, -6, 11, -6);
  geometry(scene, material, pos, idx);
  return material;
}

export function harbor(engine: Engine) {
  const scene = new Scene(engine);
  scene.activeCamera = new FreeCamera("Terrace", new Vector3(0, 0, -10), scene);
  const shore = new ShaderMaterial(
    "Shore",
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ["position"],
      uniforms: ["frame", "time", "port"],
      samplers: ["image"],
    },
  );
  geometry(
    scene,
    shore,
    [0, 0, 0, 1672, 0, 0, 1672, 941, 0, 0, 941, 0],
    [0, 1, 2, 2, 3, 0],
  );
  const asha = dragon(scene),
    ships = traffic(scene);
  let current: Port | undefined;
  let texture: Texture | undefined;
  function location(port: Port) {
    if (port === current) return;
    current = port;
    const next = new Texture(
      "./" + port.toLowerCase() + ".webp",
      scene,
      false,
      false,
    );
    for (const m of [shore, asha]) m.setTexture("image", next);
    for (const m of [shore, asha, ships])
      m.setFloat("port", ports.indexOf(port));
    texture?.dispose();
    texture = next;
  }
  const frame = new Vector4(),
    resolution = new Vector2();
  const harborMeshes = scene.meshes.slice();
  let flight: ReturnType<typeof sky> | undefined;
  function prepareFlight() {
    flight ??= sky(scene);
  }
  function draw(
    time: number,
    game: Game,
    elapsed: number | null,
    aerial = false,
  ) {
    if (elapsed !== null) prepareFlight();
    flight?.(game, elapsed);
    for (const mesh of harborMeshes)
      mesh.setEnabled(elapsed === null && !aerial);
    if (elapsed !== null || aerial) {
      scene.render();
      return;
    }
    const w = engine.getRenderWidth(),
      h = engine.getRenderHeight();
    const scale = Math.max(w / 1672, h / 941);
    const cx = Math.min(955, 1672 - w / scale / 2),
      cy = Math.min(471, 941 - h / scale / 2);
    for (const m of [shore, asha, ships])
      m.setVector4(
        "frame",
        frame.set(cx, cy, (2 * scale) / w, (-2 * scale) / h),
      ).setFloat("time", time);
    asha.setVector2("resolution", resolution.set(w, h));
    scene.render();
  }
  return { scene, location, draw, prepareFlight };
}
