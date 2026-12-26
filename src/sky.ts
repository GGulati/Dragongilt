import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { Scene } from "@babylonjs/core/scene";
import { grounded, type Game } from "./game";

// All flight geometry shares a camera and clock. Positive z faces the camera.
// Body coordinates use Asha's nose-to-tail length as one world unit.
const common = `
precision highp float;
uniform float t, aspect, storm, landed, moonlight;
varying vec2 uv;
float gust(){return storm*(sin(t*6.7)*.35+sin(t*3.8)*.65);}
float light(){return storm*pow(max(cos((t-1.3)*2.6),0.),14.);}
`;

const panorama =
  common +
  `
attribute vec3 position;
void main(){
 uv=position.xy;
 gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),.98,1.);
}`;

const coast =
  common +
  `
uniform sampler2D art, squall, origin, destination, delta, gardens;
uniform float latitude, headwind;
uniform float progress, originAspect, destinationAspect;
// See the actual port below the rider as she clears or approaches the
// headland. The harbour recedes through haze behind the passing cloud bank.
vec3 shoreline(vec3 openSea) {
 float distanceToPort=min(progress,1.-progress);
 if(distanceToPort>.24 || landed>.5) return openSea;
 float approach=step(.5,progress);
 float ratio=mix(originAspect,destinationAspect,approach);
 float away=smoothstep(.005,.24,distanceToPort);
 vec2 crop=min(vec2(1.),vec2(aspect/ratio,ratio/aspect))*mix(.79,.99,away);
 // Track to the right during both takeoff and landing.
 float track=mix(.38+.18*away,.62-.18*away,approach);
 vec2 center=vec2(track,.36+.25*away);
 vec2 q=uv*crop+(1.-crop)*center;
 vec3 port=approach<.5?texture2D(origin,q).rgb:texture2D(destination,q).rgb;
 // Diffuse gold at the edge of the low-lying mist.
 float ridge=.08*sin(uv.x*8.+t*.42)+.035*sin(uv.x*17.-t*.35);
 float veil=1.-smoothstep(-.32,.32,uv.y+ridge+.45-1.9*away);
 vec3 color=mix(port*.82,openSea,veil);
 return mix(color,mix(vec3(1.,.92,.8),vec3(.58,.72,1.),moonlight),.58*4.*veil*(1.-veil));
}
void main(){
 vec2 crop=min(vec2(1.),vec2(aspect/1.7778,1.7778/aspect))*.91;
 // Increasing the sample coordinate carries the coastline to the left.
 float pan=.21+.34*progress+headwind*.004*sin(t*3.1);
 vec2 center=mix(vec2(pan,.35),vec2(.96,.58),landed);
 vec2 d=(uv-.5)*crop;
 float roll=.009*sin(t*.97)+.023*gust();
 vec2 p=mat2(1.,roll,-roll,1.)*d+crop*.5+(1.-crop)*center;
 p.y+=.006*sin(t*1.35);
 // Glints follow the band of reflected sunlight on open water.
 float sea=smoothstep(.34,.45,p.y)*(1.-smoothstep(.52,.65,p.x));
 float wave=sin(p.y*690.+t*2.6+sin(p.x*149.+t*1.3))+sin(p.x*77.+p.y*318.-t*1.8);
 p.y+=sea*wave*.00062;
 // Pass the Mandovi estuary even on direct Bombay–Colombo flights.
 // The island used for emergency landings stays in view while grounded.
 float goa=(1.-smoothstep(.08,.31,abs(latitude-.25)))*(1.-landed);
 float ceylon=smoothstep(.55,.76,latitude)*(1.-landed);
 vec2 wide=vec2(.41+(p.x-.5)*.438+.22*(progress-.5),p.y);
 vec3 clearSky=mix(texture2D(art,p).rgb,texture2D(delta,wide).rgb,goa);
 clearSky=mix(clearSky,texture2D(gardens,wide).rgb,ceylon);
 sea*=1.-max(goa,ceylon);
 vec3 sky=mix(clearSky,texture2D(squall,p).rgb,storm);
 sky+=sea*smoothstep(1.45,2.,wave)*vec3(.37,.27,.16)*sky.r;
 sky+=light()*vec3(.24,.28,.34)*exp(-length((p-vec2(.49,.24))*4.));
 gl_FragColor=vec4(shoreline(sky),1.);
}`;

const actor =
  common +
  `
attribute vec3 position;
uniform float side, progress;
varying float brightness;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

// Roll each bone about the line of flight. The far and near wings have
// opposite depth and share a wrist beat, with a little differential banking.
vec3 bone(float angle){
 float c=side*cos(angle);
 return vec3(.64*c,-sin(angle),.768*c);
}
vec3 wing(float beat,float bank){
 float span=(uv.x-.035)*mix(1.19,1.34,smoothstep(.5,1.35,aspect));
 float chord=(uv.y-.93)*.52;
 float wrist=mix(.39,.44,smoothstep(.5,1.35,aspect));
 // Rest on the outstretched wings between runs of powered strokes.
 float power=1.-.84*smoothstep(.48,.91,cos(t*1.075+2.25))*(1.-storm);
 float lift=sin(beat)*power;
 float recover=smoothstep(-.35,.9,cos(beat))*power;
 float arm=.08+.62*lift+side*bank;
 float forearm=.14+.62*power*sin(beat-.36)+side*bank+.17*recover;
 float hand=.045+.54*power*sin(beat-.92)+side*bank-.16*recover;
 vec3 joint=side>0.?vec3(.595,.295,.085):vec3(.482,.242,-.105);
 // Shoulder, elbow, wrist, then the flexible distal fingers.
 vec3 p=joint + bone(arm)*min(span,.20)
    +bone(forearm)*clamp(span-.20,0.,wrist-.20)
    +bone(hand)*clamp(span-wrist,0.,.44)
    +bone(hand-.16-.16*recover)*max(0.,span-wrist-.44);
 // Pitch the airfoil on recovery. Air pressure bows the membrane between spars.
 float s=smoothstep(0.,wrist,span);
 float trailing=chord+.41*s;
 float pitch=.365+.08*sin(beat-.62);
 p+=vec3(.13*trailing+side*.045*s,-.049*s+trailing*.44,-.69*trailing);
 p.y+=chord*pitch-.033*sin(7.*trailing)*s*(1.-.55*lift);
 p.x+=.064*recover*s;
 brightness=.86+.13*lift+.08*sin(beat-.8)+.12*uv.y;
 if(side<0.)brightness*=.82;
 return p;
}

vec3 body(float beat){
 // Build a relief around the neck, chest, muzzle and tail. Counter-pitch
 // the skull around the collar, and let the rider and tail follow the lift.
 vec3 p=vec3(uv.x,.5*uv.y,position.z);
 float skull=1.-smoothstep(.30,.50,p.x);
 vec3 neck=p-vec3(.425,.26,0.);
 neck.xy=rot(skull*(.042*sin(beat-.9)+.041*sin(t*1.43)))*neck.xy;
 neck.xz=rot(skull*.072*sin(t*1.26))*neck.xz;
 p=neck+vec3(.425,.26,0.);
 float tail=smoothstep(.76,1.,p.x);
 vec3 tip=p-vec3(.76,.255,-.06);
 tip.yz=rot(tail*.52*sin(t*2.29))*tip.yz;
 tip.xy=rot(tail*.21*sin(t*2.4-uv.x*4.))*tip.xy;
 p=tip+vec3(.76,.255,-.06);
 float rider=smoothstep(.49,.52,p.x)*(1.-smoothstep(.15,.21,p.y));
 p.y+=rider*(.005*sin(beat-.55)+smoothstep(.55,.66,p.x)*.016*sin(t*9.-p.x*32.));
 float shade=smoothstep(.23,.65,uv.x+.10*sin(beat))*(.5-.5*sin(beat));
 brightness=1.-.29*shade;
 return p;
}
void main(){
 uv=position.xy;
 float beat=t*3.28+1.68+.23*sin(t*3.28+.5)+.25*sin(t*1.64);
 // Bank off the roost, level out over the coast, then turn into harbour.
 float turn=smoothstep(0.,.21,progress)-smoothstep(.79,1.,progress);
 float bank=.059*sin(.93*t)+gust()*.07+.14*(1.-turn)*sign(progress-.5);
 vec3 p=side==0.?body(beat):wing(beat,bank);
 p.xy-=vec2(.50,.25);
 p.xz=rot(.061*sin(.89*t))*p.xz;
 p.yz=rot(bank)*p.yz;
 // Level the muzzle in cruise, pitch up off the roost and settle on approach.
 float climb=.09*(1.-smoothstep(0.,.21,progress))-.10*smoothstep(.79,1.,progress);
 p.xy=rot(.105+climb+.045*sin(beat-.4)+.044*sin(.75*t))*p.xy;
 // The rig runs from nose to tail in +x. Turn the whole posed dragon
 // towards the destination, keeping skin, eyes and wing roots attached.
 p.x=-p.x;
 float focus=1.-p.z*.28;
 float size=min(aspect*.92,.738)*(.937+.066*cos(1.08*t))*(.84+.16*turn);
 float lead=mix(.035,.105,smoothstep(.55,1.5,aspect));
 vec2 anchor=vec2(.48+lead*(progress-.5)+.014*sin(.83*t),.45+.013*sin(1.76*t)+.013*sin(beat-.6)+.021*gust());
 vec2 xy=p.xy*size/vec2(aspect,1.)+(anchor-.5)*focus;
 gl_Position=vec4(xy*vec2(2.,-2.),-p.z*.38,focus);
}`;

const hide =
  common +
  `
uniform sampler2D art;
uniform float side;
varying float brightness;
void main(){
 vec4 tex=texture2D(art,uv);
 if(tex.a<.004)discard;
 vec3 rgb=tex.rgb*brightness;
 if(side==0.){
   vec2 eye=(uv-vec2(.16,.353))*vec2(56.,39.);
   eye.y+=.35*eye.x;
   float lid=abs(mod(t+2.3,5.7)-2.85);
   float open=smoothstep(.02,.15,lid+.045*eye.y);
   rgb=mix(rgb,vec3(.085,.052,.059),(1.-open)*(1.-smoothstep(.4,1.,length(eye))));
   rgb+=vec3(.57,.20,.025)*exp(-1.65*length(eye))*open;
 }else{
   // Blend scales into the shoulder and soften the far wing in aerial haze.
   tex.a*=smoothstep(.012,.085,uv.x+.15*(1.-uv.y));
   if(side<0.)rgb=mix(rgb,vec3(.64,.57,.60),.13*uv.x);
 }
 rgb*=mix(vec3(1.),vec3(.67,.83,1.05),storm);
 rgb+=light()*.34*vec3(.67,.86,1.)*tex.rgb;
 rgb*=mix(vec3(1.),vec3(.64,.72,.93),moonlight);
 gl_FragColor=vec4(rgb,tex.a);
}`;

const clouds =
  common +
  `
attribute vec3 position;
uniform float layer;
void main(){
 uv=position.xy;
 float nearLayer=step(2.,layer);
 float width=1.06+nearLayer*.45-.35*mod(layer,2.);
 float phase=fract(.36+layer*.37+t*(.106+.067*layer));
 float x=aspect-phase*(aspect+width);
 float y=.505+.16*mod(layer,2.)+.066*nearLayer-.105*phase;
 vec2 p=vec2((x+uv.x*width)/aspect,y+uv.y*width/3.);
 gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),.8-nearLayer*1.6,1.);
}`;
const haze =
  common +
  `
uniform sampler2D art;
uniform float layer;
void main(){
 vec4 c=texture2D(art,uv);
 c.rgb*=mix(vec3(1.),vec3(.40,.55,.73),max(storm,moonlight));
 float edge=smoothstep(0.,.065,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 c.a*=edge*(layer<2.?.74:.48)*(1.-landed);
 gl_FragColor=c;
}`;

// One batch of rain streaks. Each drop has its own depth and terminal
// velocity. Fade the rain with the weather so it also freezes on pause.
const rain =
  common +
  `
attribute vec3 position;
varying float opacity;
void main(){
 uv=position.xy;
 float id=position.z;
 float depth=fract(sin(id*7.13)*417.31);
 float speed=.64+depth*.84;
 float y=fract(sin(id*2.24)*538.34+t*speed)*1.1-.05;
 float x=fract(sin(id*3.73)*821.59-y*.52/(aspect+.12))*(aspect+.12)-.06;
 float len=(uv.y-.5)*(.014+.03*depth);
 vec2 point=vec2((x-len*.52+(uv.x-.5)*.003*speed)/aspect,y+len);
 opacity=storm*(.12+.32*depth);
 gl_Position=vec4(point*vec2(2.,-2.)+vec2(-1.,1.),-.85,1.);
}`;
const streak =
  common +
  `
varying float opacity;
void main(){
 vec2 d=uv*2.-1.;
 gl_FragColor=vec4(.84,.91,1.,opacity*max(0.,1.-dot(d,d)));
}`;

// Height of the overlapping volumes in the painted view, in body lengths.
function relief(x: number, y: number) {
  const dome = (cx: number, cy: number, rx: number, ry: number) =>
    Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2));
  return (
    0.09 * dome(0.21, 0.37, 0.24, 0.32) +
    0.076 * dome(0.46, 0.57, 0.19, 0.39) +
    0.06 * dome(0.61, 0.71, 0.21, 0.28) -
    0.12 * Math.max(0, x - 0.64)
  );
}

export function sky(scene: Scene) {
  const textures = new Map<string, Texture>();
  function get(name: string) {
    let tex = textures.get(name);
    if (!tex) {
      tex = new Texture("./" + name + ".webp", scene, false, false);
      tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
      textures.set(name, tex);
    }
    return tex;
  }
  const layers: Mesh[] = [];
  function surface(
    name: string,
    vertexSource: string,
    fragmentSource: string,
    texture: string | null,
    cols = 1,
    rows = 1,
    copies = 1,
  ) {
    const alpha = layers.length > 0;
    const material = new ShaderMaterial(
      name,
      scene,
      { vertexSource, fragmentSource },
      {
        attributes: ["position"],
        uniforms: [
          "aspect",
          "t",
          "storm",
          "landed",
          "side",
          "layer",
          "progress",
          "moonlight",
          "latitude",
          "headwind",
          "originAspect",
          "destinationAspect",
        ],
        samplers: !texture
          ? []
          : alpha
            ? ["art"]
            : ["art", "squall", "origin", "destination", "delta", "gardens"],
        needAlphaBlending: alpha,
      },
    );
    material.backFaceCulling = false;
    if (texture) material.setTexture("art", get(texture));
    const mesh = new Mesh(name, scene);
    const data = new VertexData();
    const vertices: number[] = [],
      indices: number[] = [];
    for (let n = 0; n < copies; n++)
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const x = i / cols,
            y = j / rows;
          const k = vertices.length / 3;
          vertices.push(x, y, texture === "asha" ? relief(x, y) : n);
          if (i && j)
            indices.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2);
        }
    data.positions = vertices;
    data.indices = indices;
    data.applyToMesh(mesh);
    mesh.material = material;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.alphaIndex = layers.length;
    layers.push(mesh);
    return material;
  }
  const landscape = surface("Sea", panorama, coast, "coast")
    .setTexture("squall", get("monsoon"))
    .setTexture("delta", get("delta"))
    .setTexture("gardens", get("gardens"));
  function setPort(slot: "origin" | "destination", name: string) {
    const art = get("city/" + name.toLowerCase());
    landscape.setTexture(slot, art);
    const { width, height } = art.getSize();
    landscape.setFloat(slot + "Aspect", height ? width / height : 1.78);
  }
  function cloud(i: number) {
    surface("Cloud " + i, clouds, haze, "cloud").setFloat("layer", i);
  }
  cloud(0);
  cloud(1);
  for (const side of [-1, 0, 1]) {
    surface(
      side === 0 ? "Rider" : "Wing " + side,
      actor,
      hide,
      side === 0 ? "asha" : "wing",
      96,
      48,
    ).setFloat("side", side);
  }
  cloud(2);
  cloud(3);
  const drops = surface("Rain", rain, streak, null, 1, 1, 520);
  let weather = 0,
    last = 0,
    previousStorm = 0;
  return (g: Game, seconds: number | null, progress: number) => {
    const visible = seconds !== null;
    // Warm both textures during the transition from the chart.
    const f = g.flight;
    if (f) {
      const latitude = { Bombay: 0, Goa: 0.25, Colombo: 1 };
      landscape
        .setFloat(
          "latitude",
          latitude[f.from] * (1 - progress) + latitude[f.to] * progress,
        )
        .setFloat("headwind", Number(f.wind === "Headwind"));
      setPort("origin", f.from);
      setPort("destination", f.to);
    }
    const night =
      f?.from === "Colombo" ? 1 - progress : f?.to === "Colombo" ? progress : 0;
    const moonlight = Math.max(0, (night - 0.74) / 0.26);
    const down = grounded(g);
    const storm = Number(!!g.flight && g.flight.flown === g.flight.stormAt);
    const dt = seconds === null ? 0 : seconds - last;
    weather =
      dt < 0 || (dt === 0 && previousStorm !== storm)
        ? storm
        : weather +
          Math.sign(storm - weather) *
            Math.min(1.9 * dt, Math.abs(storm - weather));
    last = seconds ?? 0;
    previousStorm = storm;
    const aspect = scene.getEngine().getAspectRatio(scene.activeCamera!);
    for (const mesh of layers) {
      mesh.setEnabled(
        visible &&
          (!down || mesh === layers[0]) &&
          (mesh.material !== drops || weather > 0),
      );
      if (visible)
        (mesh.material as ShaderMaterial)
          .setFloat("aspect", aspect)
          .setFloat("t", seconds)
          .setFloat("progress", progress)
          .setFloat("moonlight", moonlight)
          .setFloat("storm", weather)
          .setFloat("landed", Number(down));
    }
    return weather;
  };
}
