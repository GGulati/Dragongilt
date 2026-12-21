import land from "../land.txt?raw";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import type { Scene } from "@babylonjs/core/scene";
import type { Port } from "../world";

// Each strip is mounted in model space and turns out of sight with the wall.
export function signPainter(scene: Scene) {
  const sign = new DynamicTexture(
    "Shop fronts",
    { width: 1024, height: 2048 },
    scene,
    true,
  );
  const c = sign.getContext() as CanvasRenderingContext2D;
  function paint(port: Port) {
    ["Bank", "Tavern", "Warehouse", "Journal", "", port, "Atlas"].forEach(
      (text, i) => {
        c.save();
        c.translate(512, i * 256 + 128);
        c.fillStyle = [
          "#40311c",
          "#58251e",
          "#354342",
          "#1f3e4a",
          "#3f3328",
          "#715644",
          "#552626",
        ][i];
        c.fillRect(-512, -128, 1024, 256);
        c.fillStyle = c.strokeStyle = "#ffe2a0";
        c.lineWidth = 5;
        if (text) {
          c.fillRect(-512, -109, 1024, 5);
          c.fillRect(-512, 104, 1024, 5);
          c.font = "600 175px Cinzel,serif";
          c.letterSpacing = "12px";
          c.textBaseline = "middle";
          c.textAlign = "center";
          c.fillText(text.toUpperCase(), 0, 10, 960);
        } else {
          c.scale(4, 1);
          c.beginPath();
          c.arc(0, 0, 111, 0, 2 * Math.PI);
          c.stroke();
          for (let i = 0; i < 12; i++) {
            c.rotate(Math.PI / 6);
            c.fillRect(-4, -100, 8, 19);
          }
          c.rotate(0.72);
          c.fillRect(-6, -84, 12, 89);
          c.rotate(-1.57);
          c.fillRect(-7, -64, 14, 71);
        }
        c.restore();
      },
    );
    c.save();
    c.beginPath();
    c.rect(0, 1792, 1024, 256);
    c.clip();
    c.fillStyle = "#ccad71";
    c.fillRect(0, 1792, 1024, 256);
    c.translate(512, 1920);
    c.scale(28, -11);
    c.translate(-77, -15);
    c.fillStyle = "#32747b";
    c.strokeStyle = "#753823";
    c.lineWidth = 0.21;
    const coast = new Path2D(land);
    c.fill(coast);
    c.stroke(coast);
    for (const [x, y] of [
      [72.88, 19.08],
      [73.82, 15.49],
      [79.86, 6.93],
    ]) {
      c.fillStyle = "#9c2218";
      c.beginPath();
      c.arc(x, y, 0.76, 0, 2 * Math.PI);
      c.fill();
    }
    c.restore();
    c.strokeStyle = "#704a2ea1";
    c.lineWidth = 2;
    c.strokeRect(17, 1798, 990, 243);
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(192, 1943);
      c.lineTo(944, 1801 + i * 54);
      c.stroke();
    }
    c.save();
    c.translate(192, 1943);
    c.scale(1, 0.39);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.fillStyle = i % 2 ? "#a03517" : "#512813";
      c.beginPath();
      c.moveTo(-19, 0);
      c.lineTo(0, i % 2 ? 121 : 76);
      c.lineTo(19, 0);
      c.fill();
    }
    c.restore();
    sign.update(false);
  }
  return { sign, paint };
}
