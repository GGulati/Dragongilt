import type { Paint } from "./paint";

export type Stamp = { startedAt: number; elapsed: number };
export const impactMs = 210;
export const revealMs = 590;
export const stampDurationMs = 980;

function wax(p: Paint, spread: number, shine: number) {
  const c = p.c;
  c.save();

  c.shadowColor = "#341508a0";
  c.shadowOffsetY = 5;
  c.shadowBlur = 7;
  c.fillStyle = "#7c1e17";
  c.fill(
    new Path2D("M-15 19L-28 51L-14 46L-6 58L5 23M0 17L7 54L16 45L29 50L15 17"),
  );
  c.scale(spread, spread);
  const color = c.createLinearGradient(0, -31, 0, 32);
  color.addColorStop(0, "#ed6951");
  color.addColorStop(0.5, "#982214");
  color.addColorStop(1, "#5f130f");
  c.fillStyle = color;
  c.fill(
    new Path2D(
      "M-22 -21Q-12 -34 -1 -30Q21 -34 27 -15Q37 2 26 15Q23 31 7 29Q-7 36 -25 21Q-34 14 -29 3Q-34 -11 -22 -21",
    ),
  );
  c.shadowColor = "transparent";
  if (spread < 1) {
    c.restore();
    return;
  }
  p.ring(0, 0, 25, "#ff9c6e", "#701e17");
  p.ring(0, 1, 23, "#de6643", "#9d2818");
  for (let i = 0; i < 28; i++) {
    c.rotate(Math.PI / 14);
    p.diamond(0, 20, 1.8, "#f28e62");
  }
  p.icon("dragon", 0, 1, 30, "#570f0c");
  p.icon("dragon", 0, -0.5, 30, "#f89764");
  if (shine > 0 && shine < 1) {
    // Catch the raised rim and the crest as the brass lifts.
    c.beginPath();
    c.arc(0, 0, 25, 0, Math.PI * 2);
    c.clip();
    const left = shine * 90 - 64;
    const light = c.createLinearGradient(left, -8, left + 34, 8);
    light.addColorStop(0, "#ffe38500");
    light.addColorStop(0.5, "#ffe38588");
    light.addColorStop(1, "#ffe38500");
    c.fillStyle = light;
    c.fillRect(-26, -26, 52, 52);
  }
  c.restore();
}

// In the inclined view the knob is above the centre of the brass foot.
function signet(p: Paint, height: number) {
  const c = p.c;
  c.save();
  c.globalAlpha = 1 - height * height;
  c.translate(20 * height, -80 * height);
  c.scale(1 + 0.45 * height, 1 + 0.45 * height);
  c.rotate(0.24 + 0.23 * height);
  const brass = c.createLinearGradient(-25, 0, 25, 0);
  for (const [i, color] of [
    "#794021",
    "#ffde7d",
    "#fff1ac",
    "#bd722d",
    "#7c4016",
    "#e2a64b",
  ].entries()) {
    brass.addColorStop(i / 5, color);
  }
  c.shadowColor = "#46160892";
  c.shadowOffsetY = 4 + 18 * height;
  c.shadowBlur = 5 + 22 * height;
  p.ring(0, 0, 26, "#5c2912", "#5c2912");
  c.shadowColor = "transparent";
  c.fillStyle = brass;
  c.fill(new Path2D("M-26 0V-9H26V0A26 26 0 0 1 -26 0"));
  c.beginPath();
  c.arc(0, -9, 26, 0, Math.PI * 2);
  c.fill();
  p.ring(0, -9, 26, "#643216");
  p.ring(0, -9, 22, "#fff2ab", "#734121");
  p.ring(0, -9, 18, "#ffdb80", "#451816");
  const wood = c.createRadialGradient(-7, -41, 2, 0, -34, 23);
  wood.addColorStop(0, "#ffcc88");
  wood.addColorStop(0.17, "#ba6133");
  wood.addColorStop(0.52, "#76311f");
  wood.addColorStop(0.9, "#351419");
  wood.addColorStop(1, "#6f311e");
  c.shadowColor = "#26060bc0";
  c.shadowBlur = 6;
  c.shadowOffsetY = 4;
  c.fillStyle = wood;
  c.fill(
    new Path2D(
      "M-14 -10Q-9 -17 -17 -24A21 21 0 1 1 17 -24Q9 -17 14 -10Q0 0 -14 -10",
    ),
  );
  c.shadowColor = "transparent";
  p.ring(0, -35, 15, "#f0b65e", "#4c1816");
  p.ring(0, -35, 13, "#be7141");
  p.icon("dragon", 0, -35, 19, "#f7ca76");
  c.restore();
}

export function drawSeal(
  p: Paint,
  x: number,
  y: number,
  r: number,
  elapsed: number,
) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(r / 30, r / 30);
  c.rotate(0.18);
  const rise = Math.max(0, Math.min(1, elapsed / 135));
  const release = impactMs + 85;
  const lift = (elapsed - release) / 180;
  // Wax spreads out from under the die at contact. The crest only
  // appears as the brass clears the paper.
  if (rise > 0) {
    c.save();
    c.globalAlpha = rise;
    wax(
      p,
      elapsed < impactMs ? 0.84 * rise : 1,
      (elapsed - release) / (revealMs - release),
    );
    c.restore();
  }
  if (lift < 1) {
    const fall = Math.max(0, 1 - elapsed / impactMs);
    signet(p, lift > 0 ? lift * lift : 1 - (1 - fall) ** 2);
  }
  c.restore();
}
