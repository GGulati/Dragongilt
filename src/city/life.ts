import { grain, hash, type Game } from "../game";
import type { fields } from "../region";

type Point = [number, number];
type XYZ = [number, number, number];
const tau = 2 * Math.PI;
const random = (i: number) => hash(i + 5678) / 4294967296;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

// A little articulated courier. Roll into the turn, lead with the wrist on
// each downstroke and trail a wave down the tapering tail.
function courier(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  size: number,
) {
  const beat = t * 3.6,
    bank = 0.26 + 0.53 * Math.cos(t * 0.55),
    yaw = 0.43 * Math.sin(t * 0.48);
  function project([u, v, z]: XYZ): Point {
    const depth = z * Math.cos(bank) + v * Math.sin(bank);
    const k = 160 / (160 + depth);
    return [
      k * (u * Math.cos(yaw) + depth * Math.sin(yaw)),
      k * (v * Math.cos(bank) - z * Math.sin(bank) + depth * 0.16),
    ];
  }
  const poly = (color: string, ...ps: XYZ[]) => {
    c.beginPath();
    for (const p of ps) c.lineTo(...project(p));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  };
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.rotate(0.18 * Math.cos(t * 0.4));
  function wing(side: number) {
    const lift = 0.2 + 0.78 * Math.sin(beat),
      tip = 0.13 + Math.sin(beat - 0.62) * 0.97;
    const wrist: XYZ = [5, -16 * Math.sin(lift), side * 16 * Math.cos(lift)];
    const fan: XYZ[] = [[7, 0, 0]];
    for (let j = 0; j < 7; j++) {
      const span = 17 - j * 1.65 - (j % 2) * 2;
      fan.push([
        6 - j * 4,
        wrist[1] - span * Math.sin(tip) + j * 1.4,
        wrist[2] + side * span * Math.cos(tip),
      ]);
    }
    fan.push([-6, 0, 0]);
    for (let i = 1; i < fan.length; i++)
      poly(i % 2 ? "#653f40" : "#442e3a", wrist, fan[i - 1], fan[i]);
    poly("#352637", [6, 0, 0], wrist, fan[1], [-6, 0, 0]);
  }
  wing(1);
  for (let i = 0; i < 26; i++) {
    const r = i > 11 ? (2 * (26 - i)) / 15 : i < 4 ? 1.1 : 2.4;
    const p = project([
      12 - 1.48 * i,
      0.23 * i - 2.8 + Math.sin(t * 2 - i * 0.34) * i * 0.11,
      Math.sin(t - i * 0.28) * i * 0.13,
    ]);
    c.beginPath();
    c.arc(...p, r, 0, tau);
    c.fillStyle = "#282239";
    c.fill();
  }
  poly("#382838", [14, -2, 0], [9, -4, 0], [6, -7, 0], [8, -2, 0]);
  poly("#352638", [1, 0, 0], [-7, 6, 0], [-5, 0, 0]);
  wing(-1);
  c.restore();
}

function dhow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  t: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = "#fff7cc98";
  for (let i = 0; i < 12; i++)
    c.fillRect(-13 - i * 1.6, 1 + Math.sin(t * 3 + i) + (i % 4), 8, 0.57);
  c.rotate(0.036 * Math.sin(t * 1.7));
  c.fillStyle = "#4a3025";
  c.fillRect(-2, -29, 1, 30);
  c.beginPath();
  c.moveTo(-17, -5);
  c.quadraticCurveTo(-1, -1, 19, -6);
  c.lineTo(11, 0);
  c.lineTo(-11, 0);
  c.fill();
  c.fillStyle = "#fff0b9";
  c.beginPath();
  c.moveTo(-9, -30);
  c.quadraticCurveTo(-8, -26, 17, -8);
  c.lineTo(-2, -6);
  c.closePath();
  c.fill();
  c.fillStyle = "#c85c2a";
  c.beginPath();
  c.moveTo(-4, -22);
  c.lineTo(-14, -8);
  c.lineTo(-5, -6);
  c.fill();
  c.restore();
}

function walker(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  t: number,
  i: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = "#22163066";
  c.beginPath();
  c.ellipse(-2, 0, 4, 1, 0, 0, tau);
  c.fill();
  c.strokeStyle = "#4b271c";
  c.lineWidth = 1.25;
  for (let k = -1; k < 2; k += 2) {
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(k * 1.9 * Math.sin(6 * t + i), 0);
    c.stroke();
  }
  c.translate(0, 0.25 * Math.sin(12 * t));
  c.fillStyle = ["#b72a14", "#31566a", "#efac2f", "#fff0ca"][i % 4];
  c.beginPath();
  c.moveTo(-1.7, -11);
  c.lineTo(1.6, -11);
  c.lineTo(2.5, -3);
  c.lineTo(-2, -3);
  c.fill();
  c.fillStyle = "#572d22";
  c.beginPath();
  c.arc(0, -12, 1.65, 0, tau);
  c.fill();
  c.fillStyle = "#ffe8b4";
  c.fillRect(-2, -14, 3.7, 1.6);
  c.restore();
}

export function atmosphere(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  let width = 0,
    height = 0,
    tall = false,
    night = false,
    bombay = false,
    wet = false,
    flood = false,
    harvest = false,
    scarce = false,
    wedding = false;
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  return {
    setup(g: Game, portrait: boolean, f: ReturnType<typeof fields>) {
      tall = portrait;
      night = g.port === "Colombo";
      bombay = g.port === "Bombay";
      const month = new Date(Date.UTC(1805, 5, g.day + 1)).getUTCMonth() + 1;
      wet = month >= 6 && month <= (night ? 12 : 9);
      flood = f.flood;
      harvest = f.harvest;
      scarce = g.books.stock[g.port][grain] < 10;
      wedding = g.region.cities[g.port].order?.title === "A royal wedding";
      width = tall ? 941 : bombay ? 1536 : 1254;
      height = tall ? 1672 : bombay ? 1024 : 625;
      canvas.width = Math.min(2100, canvas.clientWidth * devicePixelRatio);
      canvas.height = Math.min(2100, canvas.clientHeight * devicePixelRatio);
      c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    },
    draw(t: number, age: number) {
      c.clearRect(0, 0, width, height);
      const rain = flood
        ? 1
        : wet
          ? clamp((Math.cos(((age - 35) * tau) / 69) - 0.25) * 1.7)
          : 0;
      // The sun breaks through the clouds between monsoon showers.
      if (!night) glow(width * 0.63, height * 0.07, width * 0.32, "#ffe3a34a");
      const horizon = tall ? 370 : bombay ? 215 : 161;
      for (let i = 0; i < 120; i++) {
        const x = random(i) * 0.37 + 0.63,
          y = horizon / height + random(i + 124) * 0.68;
        const coast = tall
          ? y < 0.34
            ? 0.65
            : y < 0.6
              ? 0.92
              : 0.79
          : y < 0.31
            ? 0.7
            : y < 0.66
              ? 0.91
              : 0.76;
        if (x < coast) continue;
        c.fillStyle = `rgba(255,235,161,${Math.pow(clamp(Math.sin(i * 8 + t * 2.6)), 4)})`;
        c.fillRect(
          x * width + Math.sin(i + t) * 4,
          y * height,
          3 + random(i + 48) * 11,
          1.5,
        );
      }
      const path = 0.59 + 0.49 * ((t / 68 + 0.22) % 1);
      if (path > (bombay ? 0.57 : 0.76))
        dhow(
          c,
          path * width,
          horizon + height * 0.032 + Math.sin(t * 1.7),
          tall ? 0.81 : 0.66,
          t,
        );
      // Gulls catching the updraft.
      for (let i = 0; i < 10; i++) {
        const x = (((t * 0.025 + i * 0.043 + 0.52) % 1.25) - 0.12) * width,
          y =
            horizon * (0.59 + 0.2 * Math.sin(i + t * 0.45)) +
            0.025 * width * Math.cos(t * 0.23 + i * 0.6);
        const a = Math.sin(t * 4.4 + i * 2.75) * 5;
        c.lineWidth = 1.65;
        c.strokeStyle = night ? "#cdc6b7" : "#392a2b";
        c.beginPath();
        c.moveTo(x - 10, y - a);
        c.quadraticCurveTo(x - 5, y - 5, x, y);
        c.quadraticCurveTo(x + 4, y - 6, x + 10, y - a);
        c.stroke();
      }
      const phase = ((t * 0.026 + 0.34) % 1.45) - 0.16;
      courier(
        c,
        width * phase,
        horizon * (0.69 + 0.09 * Math.sin(t * 0.55)),
        t,
        tall ? 1.26 : 1.06,
      );
      if (bombay) {
        for (let i = 0; i < (harvest ? 13 : 7); i++) {
          const p = (t * 0.033 + random(i + 80)) % 1;
          const u = i % 2 ? p : 1 - p;
          const x = tall ? 712 + u * 152 : 1074 + u * 266;
          const y = (tall ? 942 - u * 124 : 638 - u * 162) - (i % 3) * 10;
          walker(c, x, y, 1.88 - 0.91 * u, t, i);
        }
        for (let i = 0; i < 3; i++) {
          const a =
            i === 0 ? [0.27, 0.35] : i === 1 ? [0.67, 0.33] : [0.42, 0.25];
          for (let k = 0; k < 10; k++) {
            const p = (t / 8 + k * 0.1 + i * 0.2) % 1;
            glow(
              width * a[0] + p * 57 + Math.sin(t * 0.6 + p * 7) * p * 20,
              height * (a[1] + (tall ? 0.09 : 0)) - p * 121,
              9 + p * 30,
              `rgba(255,240,218,${0.23 * (1 - p)})`,
            );
          }
        }
      }
      // Grain sacks stack by the market during harvest.
      if (harvest && !scarce)
        for (let i = 0; i < 10; i++) {
          const x = width * 0.29 + (i % 4) * 13,
            y = height * 0.78 - Math.floor(i / 4) * 16;
          c.beginPath();
          c.ellipse(x, y, 9, 13, -0.1, 0, tau);
          c.fillStyle = "#cf934f";
          c.fill();
          c.strokeStyle = "#784729";
          c.stroke();
          c.fillStyle = "#ffe4a3";
          c.fillRect(x - 5, y - 12, 10, 4);
        }
      if (wedding) {
        for (let i = 0; i < 16; i++) {
          const u = i / 15,
            x = width * (0.09 + u * 0.24),
            y =
              height * ((tall ? 0.274 : 0.157) + Math.sin(u * Math.PI) * 0.026);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + width * 0.016, y);
          c.lineTo(x + width * 0.009, y + 15);
          c.fillStyle = i % 2 ? "#af172d" : "#ffcb42";
          c.fill();
        }
      }
      for (let i = 0; i < 22; i++) {
        const x = width * (0.052 + 0.21 * random(i)),
          y = height * (0.514 + random(i + 40) * (tall ? 0.029 : 0.06));
        glow(x, y, 8 + 6 * Math.cos(i + t * 3), "#ff9d2177");
      }
      if (rain) {
        c.fillStyle = `rgba(26,54,83,${rain * 0.38})`;
        c.fillRect(0, 0, width, height);
        c.strokeStyle = `rgba(210,233,251,${rain * 0.44})`;
        c.lineWidth = 1.35;
        c.beginPath();
        for (let i = 0; i < 540; i++) {
          const speed = (0.54 + random(i + 3) * 0.87) * height;
          const x = (random(i) * width + t * speed * 0.21) % width,
            y = (random(i + 300) * height + t * speed) % height;
          c.moveTo(x, y);
          c.lineTo(x + 4, y + 19);
        }
        c.stroke();
      } else {
        for (let i = 0; i < 38; i++) {
          const x = (random(i) * width + t * 11) % width,
            y =
              (random(i + 132) * height +
                Math.sin(t * 0.47 + i) * 17 -
                ((t * 5) % height) +
                height) %
              height;
          glow(x, y, 2.3 + Math.sin(t * 1.5 + i) * 1.3, "#fff5ad");
        }
      }
      return rain;
    },
  };
}
