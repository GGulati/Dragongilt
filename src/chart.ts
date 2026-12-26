import { type Port } from "./game";
import { type Paint } from "./paint";

export const paper = "#fcf5e6";

// Each plate is a lettered watercolour. The four coordinates are
// the harbour and the centre of its printed name, in plate reference units.
type Plate = {
  width: number;
  height: number;
  ports: Record<Port, [number, number, number, number]>;
};

const plates = {
  tall: {
    width: 529,
    height: 940,
    ports: {
      Bombay: [91, 317, 220, 303],
      Goa: [139, 430, 253, 411],
      Colombo: [347, 662, 270, 688],
    },
  },
  square: {
    width: 760,
    height: 760,
    ports: {
      Bombay: [205, 261, 328, 250],
      Goa: [248, 359, 351, 341],
      Colombo: [427, 542, 355, 575],
    },
  },
  wide: {
    width: 1120,
    height: 630,
    ports: {
      Bombay: [411, 154, 541, 146],
      Goa: [440, 255, 560, 247],
      Colombo: [548, 493, 690, 482],
    },
  },
} satisfies Record<string, Plate>;

export class AtlasArt {
  private images = new Map<string, HTMLImageElement>();
  constructor(private redraw: () => void) {}
  image(name: string) {
    let art = this.images.get(name);
    if (!art) {
      art = new Image();
      art.onload = this.redraw;
      art.src = "./" + name + ".webp";
      this.images.set(name, art);
    }
    return art;
  }
}

// Use a single transform for the page, route, seals and touch targets.
// Use the mean of the two page heights when choosing the edition, so
// tapping a port never switches from one drawing to another.
export function openChart(
  p: Paint,
  art: AtlasArt,
  height: number,
  pageHeight = height,
) {
  const { c, w } = p;
  const ratio = w / pageHeight;
  const edition = ratio < 0.76 ? "tall" : ratio < 1.35 ? "square" : "wide";
  const plate = plates[edition];
  const image = art.image("atlas-" + edition);
  const aspect = plate.width / plate.height;
  const width = Math.min(w, height * aspect * 1.12);
  const ph = Math.min(height, (w / aspect) * 1.12);
  const x = (w - width) / 2,
    y = (height - ph) / 2;
  const sx = width / plate.width,
    sy = ph / plate.height;
  c.fillStyle = paper;
  c.fillRect(0, 0, w, height);
  if (image.naturalWidth) {
    c.drawImage(image, x, y, width, ph);
    // Let the wash fade into the margins and the space for route details.
    const clear = paper + "00";
    if (x > 0) {
      const sides = c.createLinearGradient(x, 0, x + width, 0);
      sides.addColorStop(0, paper);
      sides.addColorStop(0.06, clear);
      sides.addColorStop(0.94, clear);
      sides.addColorStop(1, paper);
      c.fillStyle = sides;
      c.fillRect(x, y, width, ph);
    }
    const ends = c.createLinearGradient(0, y, 0, y + ph);
    ends.addColorStop(0, y > 0 ? paper : clear);
    ends.addColorStop(0.05, clear);
    ends.addColorStop(0.94, clear);
    ends.addColorStop(1, paper);
    c.fillStyle = ends;
    c.fillRect(x, y, width, ph);
  }
  return {
    scale: Math.min(sx, sy),
    port(port: Port) {
      const [u, v, tx, ty] = plate.ports[port];
      return {
        x: x + u * sx,
        y: y + v * sy,
        nameX: x + tx * sx,
        nameY: y + ty * sy,
      };
    },
  };
}
