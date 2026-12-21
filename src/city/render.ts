import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Vector2, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector";
import { Ray } from "@babylonjs/core/Culling/ray";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { Port } from "../world";
import { plan } from "./port";

const light = `
vec2 sundial(vec3 p){return (p.xz+vec2(1.,-.5)*p.y)/68.+.5;}
`;
const vertexSource = `
attribute vec3 position;
attribute vec4 color;
varying vec4 tone;
varying vec3 point;
uniform vec4 angles, frame;
void main(){
  point=position;
  tone=color;
  float x=dot(position.xz,vec2(angles.x,-angles.y));
  float z=dot(position.xz,angles.yx);
  float y=z*angles.z-position.y*angles.w;
  gl_Position=vec4((vec2(x,y)-frame.xy)*frame.zw,-(z*angles.w+position.y*angles.z)/96.,1.);
}`;
const fragmentSource = `precision highp float;
varying vec4 tone;
varying vec3 point;
uniform sampler2D shade;
${light}
float shadow(vec2 offset){
  float h=texture2D(shade,sundial(point)+offset/2048.).r*10.-1.;
  return smoothstep(.055,.17,h-point.y);
}
void main(){
  float dark=.25*(shadow(vec2(-.63,-.63))+shadow(vec2(.63,-.63))+shadow(vec2(.63,.63))+shadow(vec2(-.63,.63)));
  vec3 color=tone.rgb*mix(vec3(1.06,1.,.94),vec3(.54,.59,.73),dark);
  color+=dark*vec3(.029,.022,.065);
  // Cool the lower walls and add joints to the raised sandstone paving.
  if(point.y>.019)color*=mix(vec3(.76,.72,.79),vec3(1.),smoothstep(.02,.83,point.y));
  if(tone.a< -1.5){
    vec2 tile=point.xz*vec2(1.65,2.5);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 seam=smoothstep(vec2(.42),vec2(.5),abs(fract(tile)-.5));
    color*=1.-.082*max(seam.x,seam.y);
  }
  if(tone.a==0.&&point.y>.05)color=mix(color,vec3(.68,.39,.26),.085);
  if(point.y>1. && tone.r>tone.g*1.54 && tone.g>tone.b*1.13){
    color*=.955+.045*smoothstep(.05,.29,fract(point.y*6.));
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  color+=(grain-.5)*.029;
  // Paving shares the hit target of the venue without a rectangular outline.
  float id=tone.a< -1.5?0.:tone.a;
  gl_FragColor=vec4(color,(id+1.)/7.);
}`;

// Cache the architecture and its visible landmark IDs between camera changes.
// A screen-space pass traces only outside edges, never the internal geometry.
const finish = `precision highp float;
varying vec2 uv;
uniform vec4 angles,frame;
uniform sampler2D city;
uniform float time,quay,hovered,labels;
uniform vec2 pixel;
float building(vec2 p){
  return floor(texture2D(city,p).a*7.+.5)-1.;
}
vec3 water(){
  vec2 screen=(uv*2.-1.)/frame.zw+frame.xy;
  float r=(screen.y-.5*angles.w)/angles.z;
  vec2 p=vec2(angles.x*screen.x+angles.y*r,-angles.y*screen.x+angles.x*r);
  float d=abs(p.y-quay);
  float a=sin(p.x*5.+time+sin(p.y*7.))+sin(p.y*17.+p.x*2.-time*1.7);
  float b=sin(p.y*42.+time*2.+p.x*1.8+sin(p.x*7.+p.y*6.));
  vec3 c=mix(vec3(.18,.68,.67),vec3(.038,.30,.44),smoothstep(0.,9.,d+.27*a));
  c+=.031*a+.014*b;
  c+=vec3(.77,.72,.48)*smoothstep(2.23,2.92,a+b);
  c+=vec3(.34,.3,.22)*smoothstep(.78,1.,cos(12.*d+a-time*1.7))*exp(-d*.98);
  return c;
}
void main(){
  vec4 base=texture2D(city,uv);
  vec3 rgb=base.a<.06 ? water()*clamp(base.g*2.,.53,1.) : base.rgb;
  float id=floor(base.a*7.+.5)-1.;
  vec2 s=pixel*(hovered>0.?2.5:1.65);
  float edge=max(max(building(uv+s.xy),building(uv-s.xy)),max(building(uv+vec2(s.x,-s.y)),building(uv+vec2(-s.x,s.y))));
  if(id<.5 && edge>.5)rgb=mix(rgb,vec3(1.,.84,.39),labels*(edge==hovered?1.:.76));
  if(id==hovered && id>.5)rgb+=vec3(.112,.081,.025);
  float dist=length((uv-.5)*vec2(1.14,1.42));
  float haze=smoothstep(.67,1.,uv.y);
  rgb=mix(rgb,vec3(1.,.74,.52),.38*haze);
  rgb*=1.-.35*smoothstep(.41,.97,dist);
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
    void main(){h=(position.y+1.)*.1;gl_Position=vec4(sundial(position)*2.-1.,-h,1.);}`,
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
      attributes: ["position", "color"],
      uniforms: ["angles", "frame"],
      samplers: ["shade"],
    },
  );
  material.setTexture("shade", shadow);
  mesh.material = material;
  const target = new RenderTargetTexture(
    "Visible buildings",
    { ratio: 1 },
    scene,
    { samplingMode: Texture.NEAREST_SAMPLINGMODE },
  );
  target.renderList = [mesh];
  const composite = new ShaderMaterial(
    "Gilded silhouettes",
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
        "labels",
        "time",
        "quay",
      ],
      samplers: ["city"],
    },
  );
  composite.setTexture("city", target);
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
  let dirty = true,
    lightDirty = true;
  function build(port: Port, portrait: boolean) {
    const { m, sites, quay } = plan(port, portrait);
    const data = new VertexData();
    data.positions = new Float32Array(m.positions);
    data.colors = new Float32Array(m.colors);
    data.indices = new Uint32Array(m.indices);
    data.applyToMesh(mesh);
    composite.setFloat("quay", quay);
    lightDirty = dirty = true;
    return sites;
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
  function project(x: number, y: number, z: number) {
    const u = x * angles.x - z * angles.y,
      v = (x * angles.y + z * angles.x) * angles.z - y * angles.w;
    return {
      x: 0.5 + ((u - frame.x) * frame.z) / 2,
      y: 0.5 - ((v - frame.y) * frame.w) / 2,
    };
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
    const hit = mesh.intersects(new Ray(origin.subtract(dir.scale(50)), dir));
    if (!hit.hit) return 0;
    const i = mesh.getIndices()![hit.faceId * 3];
    const id = mesh.getVerticesData("color")![i * 4 + 3];
    return id < -1 ? -id - 1 : Math.max(0, id);
  }
  function draw(
    time: number,
    visible: boolean,
    hover: number,
    labels: boolean,
    ratio: number,
  ) {
    screen.setEnabled(visible);
    mesh.setEnabled(visible && dirty);
    if (!visible) return;
    if (dirty) {
      if (lightDirty && sun.isReady(mesh)) {
        shadow.render();
        lightDirty = false;
      }
      if (!lightDirty && material.isReady(mesh)) {
        target.render();
        dirty = false;
      }
      mesh.setEnabled(false);
    }
    composite
      .setFloat("time", time)
      .setFloat("hovered", hover)
      .setFloat("labels", +labels)
      .setVector2(
        "pixel",
        new Vector2(
          ratio / engine.getRenderWidth(),
          ratio / engine.getRenderHeight(),
        ),
      );
  }
  return { draw, build, camera, project, pick };
}
