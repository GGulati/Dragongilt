import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { Scene } from "@babylonjs/core/scene";
import type { Vector4 } from "@babylonjs/core/Maths/math.vector";
import { Model } from "./geometry";

// A small flock above mast height. The wrists lag behind the shoulder
// stroke. During the glide each bird banks into its turn above the water.
export function gulls(scene: Scene, angles: Vector4, frame: Vector4) {
  const m = new Model();
  const white = 0xfff2ce,
    grey = 0xbec8d6,
    tip = 0x2d354a;
  for (let i = 0; i < 5; i++) {
    m.id = i;
    m.beam([-0.19, 0, 0], [0.19, 0.014, 0], 0.043, white);
    m.beam([0.19, 0.014, 0], [0.28, 0.008, 0], 0.017, 0xf1a033);
    m.face(grey, [-0.29, 0, -0.09], [-0.29, 0, 0.09], [-0.06, 0.01, 0]);
    for (const s of [-1, 1]) {
      m.face(
        white,
        [-0.104, 0, 0],
        [0.112, 0, 0],
        [0.19, 0.057, s * 0.317],
        [-0.03, 0.054, s * 0.29],
      );
      m.face(
        grey,
        [-0.03, 0.054, s * 0.29],
        [0.19, 0.057, s * 0.317],
        [0.07, 0.033, s * 0.526],
        [-0.082, 0.008, s * 0.496],
      );
      m.face(
        tip,
        [-0.082, 0.008, s * 0.496],
        [0.07, 0.033, s * 0.526],
        [-0.15, -0.039, s * 0.686],
      );
    }
  }
  const mesh = new Mesh("Sea birds", scene),
    data = new VertexData();
  data.positions = m.positions;
  data.colors = m.colors;
  data.indices = m.indices;
  data.applyToMesh(mesh);
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  const material = new ShaderMaterial(
    "Wingbeats",
    scene,
    {
      vertexSource: `
    attribute vec3 position;
    attribute vec4 color;
    uniform float time;
    uniform vec4 angles,frame;
    varying vec3 tint;
    void main(){
      float i=color.a;
      float t=time*(.17+i*.013)+i*.29;
      float stroke=time*7.8+i*3.3;
      vec3 p=position;
      float span=abs(p.z);
      float beat=sin(stroke-span*1.76)*(.45+.38*cos(t*6.));
      p.y+=span*beat-.22*p.z;
      p.z*=cos(beat);
      float r=9.8+i*.63;
      p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz*.71+vec2(r*sin(t),10.-r*cos(t));
      p.y+=7.5+sin(t*2.+i)*.64+.07*sin(stroke);
      float x=dot(p.xz,vec2(angles.x,-angles.y)), z=dot(p.xz,angles.yx);
      float y=z*angles.z-p.y*angles.w;
      float depth=z*angles.w+p.y*angles.z;
      float w=1.-depth/62.;
      gl_Position=vec4((vec2(x,y)-frame.xy)*frame.zw,-.45*w,w);
      tint=color.rgb*(.91+.18*beat);
    }`,
      fragmentSource: `precision mediump float; varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`,
    },
    {
      attributes: ["position", "color"],
      uniforms: ["time", "angles", "frame"],
    },
  );
  material.backFaceCulling = false;
  mesh.material = material;
  return (time: number, visible: boolean) => {
    mesh.setEnabled(visible);
    material
      .setVector4("angles", angles)
      .setVector4("frame", frame)
      .setFloat("time", time);
  };
}
