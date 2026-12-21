import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Vector2, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector";
import { Ray } from "@babylonjs/core/Culling/ray";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { Port } from "../world";
import { gulls } from "./gulls";
import { plan } from "./port";

import { Color4 } from "@babylonjs/core/Maths/math.color";
import { signPainter } from "./signs";
const light = `
vec2 sundial(vec3 p){return (p.xz+vec2(1.24,-.46)*p.y)/72.+.5;}
`;
const vertexSource = `
attribute vec3 position, normal;
attribute vec4 color;
attribute vec2 uv;
varying vec4 tone;
varying vec3 point,n;
varying vec2 st;
varying float depth,kind;
uniform vec4 angles,frame;
uniform float mirror;
void main(){
  point=position;
  n=normal;
  st=uv;
  kind=floor((color.a+12.)/32.);
  tone=vec4(color.rgb,color.a-32.*kind);
  float x=dot(position.xz,vec2(angles.x,-angles.y));
  float z=dot(position.xz,angles.yx);
  float h=mix(position.y,-1.-position.y,mirror);
  float y=z*angles.z-h*angles.w;
  depth=z*angles.w+h*angles.z;
  gl_Position=vec4((vec2(x,y)-frame.xy)*frame.zw,-depth/124.,1.-depth/62.);
}`;

const fragmentSource = `precision highp float;
varying vec4 tone;
varying vec3 point,n;
varying vec2 st;
varying float depth,kind;
uniform sampler2D shade,stone,signs;
uniform vec4 angles;
uniform float mirror,night,mist;
uniform vec3 lamps[10];
${light}
float shadow(vec2 offset){
  float h=texture2D(shade,sundial(point)+offset/2048.).r*14.-1.;
  return smoothstep(.055,.21,h-point.y);
}
vec3 swatch(vec2 cell,vec2 p){
  return texture2D(stone,.5*(cell+.012+.976*fract(p))).rgb;
}
void main(){
  if(mirror>.5&&point.y<-.46) discard;
  vec3 body=tone.rgb;
  vec3 chalk=swatch(vec2(1.,1.),st);
  float lantern=0.;
  vec3 eye=normalize(vec3(angles.y*angles.w,angles.z,angles.x*angles.w));
  vec3 normal=dot(n,eye)<0.?-n:n;
  vec3 sun=normalize(vec3(-1.24,1.,.46));
  float facing=max(0.,dot(normal,sun));
  float dark=.25*(shadow(vec2(-.91,-.91))+shadow(vec2(.91,-.91))+shadow(vec2(.91,.91))+shadow(vec2(-.91,.91)));
  float shine=pow(max(dot(normal,normalize(eye+sun)),0.),18.);
  float spec=.054;
  if(kind<.5){
    body*=.56+.52*chalk/vec3(.82,.69,.5);
  }else if(kind<1.5){
    vec3 tile=swatch(vec2(1.,0.),st);
    body*=.34+1.14*dot(tile,vec3(.57,.32,.11));
  }else if(kind<2.5){
    body*=.3+.97*swatch(vec2(.0,1.),st);
    body*=.67+.51*swatch(vec2(0.,1.),st*.19).g;
  }else if(kind<3.5){
    body*=chalk*vec3(1.23,1.39,1.65);
  }else if(kind<4.5){
    body*=texture2D(stone,st*.492+.004).rgb;
  }else if(kind<5.5){
    spec=.9;
    body*=.75+chalk.g*.44;
    body+=.13*pow(1.-max(dot(eye,normal),0.),3.);
  }else if(kind<6.5){
    lantern=1.;
  }else if(kind<7.5){
    body*=.29+texture2D(stone,vec2(.5,0.)+.5*fract(st*vec2(4.,.56))).r;
  }else if(kind<8.5){
    body*=.91+.13*chalk.r;
  }else if(kind<9.5){
    body*=.66+.43*chalk.g;
    facing=abs(dot(n,sun));
  }else{
    body=texture2D(signs,vec2(st.x,(st.y+kind-10.)/8.)).rgb;
    lantern=smoothstep(.56,.83,body.g)*(kind>16.5?.06:.64);
    if(kind>16.5) body*=.57+.5*chalk.r;
  }
  float sunlight=facing*(1.-dark);
  float up=max(normal.y,0.);
  vec3 ambient=mix(vec3(.54,.56,.67),vec3(.27,.4,.65),night)*(.77+.31*up);
  vec3 light=mix(vec3(.94,.78,.58),vec3(.39,.5,.69),night);
  vec3 rgb=body*(ambient+sunlight*light);
  rgb+=spec*shine*light*(1.-dark);
  if(point.y>.02)rgb*=mix(vec3(.61,.56,.58),vec3(1.),smoothstep(.02,.87,point.y));
  rgb+=vec3(.022,.028,.055)*dark;
  if(night>.5){
    float warm=0.;
    for(int i=0;i<10;i++){
      vec3 d=lamps[i]-point;
      warm+=max(.16,dot(normal,normalize(d)))/(1.+dot(d,d));
    }
    rgb+=warm*vec3(2.31,1.43,.65)*(body+.15);
  }
  rgb+=lantern*vec3(1.,.59,.16)*(.54+night);
  float haze=smoothstep(5.,34.,-depth);
  rgb=mix(rgb,mix(vec3(1.,.82,.62),vec3(.15,.26,.46),night),haze*.83+mist*.05);
  float id=tone.a< -1.5?0.:tone.a;
  gl_FragColor=vec4(rgb,(id+1.)/14.);
}`;

// Water samples a mirrored second view of the actual quay and rigging.
// Both views are cached while the eye is still.
const finish = `precision highp float;
varying vec2 uv;
uniform vec4 angles,frame;
uniform sampler2D city,reflection;
uniform float time,quay,hovered,night;
uniform vec2 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 water(float shadow){
  vec2 screen=(uv*2.-1.)/frame.zw;
  float r=(screen.y*(1.+.5*angles.z/62.)+frame.y-.5*angles.w)/(angles.z+screen.y*angles.w/62.);
  float x=screen.x*(1.-(angles.w*r-.5*angles.z)/62.)+frame.x;
  vec2 p=vec2(angles.x*x+angles.y*r,-angles.y*x+angles.x*r);
  float d=abs(p.y-quay);
  float a=noise(p*vec2(2.7,10.)+vec2(-.47,.99)*time);
  float b=noise(p*vec2(5.2,29.)+vec2(time,time*1.24)+a);
  float wave=a*.59+b*.41;
  vec2 distortion=vec2((a-.5)*.009,(wave-.5)*.063);
  vec4 reflected=texture2D(reflection,uv+distortion);
  vec3 c=mix(vec3(.13,.54,.54),vec3(.035,.23,.32),smoothstep(1.,9.,d+wave*1.5));
  c=mix(c,vec3(.03,.115,.215),night);
  c*=.61+.78*wave;
  c=mix(c,reflected.rgb,smoothstep(.02,.068,reflected.a)*.41);
  c*=clamp(shadow*2.45,.48,1.);
  float glow=exp(-pow(abs(uv.x-.27)*4.,2.));
  c+=mix(vec3(1.,.68,.3),vec3(.49,.8,1.),night)*(.15+.85*glow)*(smoothstep(.72,.92,wave)+wave*.33);
  c+=.29*smoothstep(.58,.8,wave)*exp(-d*1.22);
  return c;
}
void main(){
  vec4 base=texture2D(city,uv);
  vec3 rgb=base.a<.034 ? water(base.g) : base.rgb;
  float id=floor(base.a*14.+.5)-1.;
  if(id==hovered && id>.5)rgb=rgb*1.09+vec3(.054,.033,.008);
  float top=smoothstep(.68,1.,uv.y);
  float edge=length((uv-.5)*vec2(1.2,1.46));
  vec2 s=pixel*(1.+top*3.);
  vec3 bloom=(texture2D(city,uv+s).rgb+texture2D(city,uv-s).rgb+texture2D(city,uv+vec2(s.x,-s.y)).rgb+texture2D(city,uv+vec2(-s.x,s.y)).rgb)*.25;
  if(base.a>.045)rgb=mix(rgb,bloom,.085+.39*top);
  rgb+=max(bloom-.69,0.)*.22;
  vec3 air=mix(vec3(1.,.76,.51),vec3(.19,.28,.49),night);
  rgb=mix(rgb,air,top*.29);
  rgb+=air*vec3(.13,.094,.054)*exp(-3.4*length(uv-vec2(.08,.8)));
  rgb*=1.-.37*smoothstep(.43,.97,edge);
  rgb+=.021*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(rgb,1.);
}`;
export function renderer(scene: Scene) {
  const engine = scene.getEngine();
  const mesh = new Mesh("Harbour architecture", scene);
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.isPickable = false;
  const sun = new ShaderMaterial(
    "Morning sun",
    scene,
    {
      vertexSource: `attribute vec3 position;varying float h;${light}
    void main(){h=(position.y+1.)/14.;gl_Position=vec4(sundial(position)*2.-1.,-h,1.);}`,
      fragmentSource: `precision highp float;varying float h;void main(){gl_FragColor=vec4(h,h,h,1.);}`,
    },
    { attributes: ["position"] },
  );
  const shadow = new RenderTargetTexture("Sunlit heights", 2048, scene, {
    samplingMode: Texture.NEAREST_SAMPLINGMODE,
  });
  shadow.renderList = [mesh];
  shadow.setMaterialForRendering(mesh, sun);
  const material = new ShaderMaterial(
    "City",
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ["position", "color", "normal", "uv"],
      uniforms: ["angles", "frame", "night", "mirror", "mist", "lamps"],
      samplers: ["shade", "stone", "signs"],
    },
  );
  material.setTexture("shade", shadow);
  const painter = signPainter(scene);
  material.setTexture(
    "stone",
    new Texture("./stonework.webp", scene, false, false),
  );
  material.setTexture("signs", painter.sign);
  mesh.material = material;
  const target = new RenderTargetTexture(
    "Visible buildings",
    { ratio: 1 },
    scene,
    { samplingMode: Texture.NEAREST_SAMPLINGMODE },
  );
  target.renderList = [mesh];
  const reflected = new RenderTargetTexture(
    "Harbor reflections",
    { ratio: 0.5 },
    scene,
  );
  reflected.clearColor = new Color4(0, 0, 0, 0);
  reflected.renderList = [mesh];
  const composite = new ShaderMaterial(
    "Sea and atmosphere",
    scene,
    {
      vertexSource: `attribute vec3 position; varying vec2 uv;
    void main(){uv=.5+position.xy*.5;gl_Position=vec4(position,1.);}`,
      fragmentSource: finish,
    },
    {
      attributes: ["position"],
      uniforms: [
        "angles",
        "frame",
        "pixel",
        "hovered",
        "night",
        "time",
        "quay",
      ],
      samplers: ["city", "reflection"],
    },
  );
  composite.setTexture("city", target).setTexture("reflection", reflected);
  for (const m of [sun, material, composite]) m.backFaceCulling = false;
  const screen = new Mesh("Aerial view", scene);
  const data = new VertexData();
  data.positions = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
  data.indices = [0, 1, 2, 0, 2, 3];
  data.applyToMesh(screen);
  screen.material = composite;
  screen.alwaysSelectAsActiveMesh = true;
  const frame = new Vector4(),
    angles = new Vector4();
  const birds = gulls(scene, angles, frame);
  let daylight = true;
  let dirty = true,
    lightDirty = true;
  function build(port: Port, portrait: boolean) {
    const { m, quay, lamps } = plan(port, portrait);
    const data = new VertexData();
    data.positions = new Float32Array(m.positions);
    material.setArray3("lamps", lamps);
    data.normals = new Float32Array(m.normals);
    data.uvs = new Float32Array(m.uv);
    data.colors = new Float32Array(m.colors);
    data.indices = new Uint32Array(m.indices);
    data.applyToMesh(mesh);
    composite.setFloat("quay", quay);
    lightDirty = dirty = true;
    painter.paint(port);
    daylight = port !== "Colombo";
    for (const shader of [material, composite])
      shader.setFloat("night", port === "Colombo" ? 1 : 0);
    material.setFloat("mist", port === "Goa" ? 1 : 0);
  }
  function camera(
    width: number,
    height: number,
    x: number,
    y: number,
    yaw: number,
    pitch: number,
  ) {
    frame.set(x, y, 2 / width, -2 / height);
    angles.set(Math.cos(yaw), Math.sin(yaw), Math.sin(pitch), Math.cos(pitch));
    const w = engine.getRenderWidth(),
      h = engine.getRenderHeight();
    if (target.getSize().width !== w || target.getSize().height !== h)
      target.resize({ width: w, height: h });
    for (const shader of [material, composite])
      shader.setVector4("angles", angles).setVector4("frame", frame);
    dirty = true;
  }
  function pick(x: number, y: number) {
    const u = (x * 2 - 1) / frame.z + frame.x,
      v = (1 - y * 2) / frame.w + frame.y;
    const r = v * angles.z;
    const origin = new Vector3(
      u * angles.x + r * angles.y,
      -v * angles.w,
      r * angles.x - u * angles.y,
    );
    const dir = new Vector3(
      -angles.w * angles.y,
      -angles.z,
      -angles.w * angles.x,
    );
    // Invert the perspective divide used by the vertex shader.
    const camera = origin.subtract(dir.scale(62));
    const dx = u - frame.x,
      dy = v - frame.y;
    camera.subtractInPlace(
      new Vector3(
        dx * angles.x + dy * angles.y * angles.z,
        -dy * angles.w,
        -dx * angles.y + dy * angles.x * angles.z,
      ),
    );
    const hit = mesh.intersects(
      new Ray(camera, origin.subtract(camera).normalize()),
    );
    if (!hit.hit) return 0;
    const i = mesh.getIndices()![hit.faceId * 3];
    const tag = mesh.getVerticesData("color")![i * 4 + 3];
    const id = tag - 32 * Math.floor((tag + 12) / 32);
    return id < -1 ? -id - 1 : Math.max(0, id);
  }
  function draw(time: number, visible: boolean, hover: number) {
    screen.setEnabled(visible);
    birds(time, visible && daylight);
    mesh.setEnabled(visible && dirty);
    if (!visible) return;
    if (dirty) {
      if (lightDirty && sun.isReady(mesh)) {
        shadow.render();
        lightDirty = false;
      }
      if (!lightDirty && material.isReady(mesh)) {
        material.setFloat("mirror", 1);
        reflected.render();
        material.setFloat("mirror", 0);
        target.render();
        dirty = false;
      }
      mesh.setEnabled(false);
    }
    composite
      .setFloat("time", time)
      .setFloat("hovered", hover)
      .setVector2(
        "pixel",
        new Vector2(1 / engine.getRenderWidth(), 1 / engine.getRenderHeight()),
      );
  }
  return { draw, build, camera, pick };
}
