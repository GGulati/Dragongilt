import { type Port } from "./game";
import { type Paint } from "./paint";

// Each plate is a complete, lettered engraving. The four coordinates are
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
      Bombay: [94, 316, 223, 302],
      Goa: [139, 427, 256, 408],
      Colombo: [347, 662, 270, 688],
    },
  },
  square: {
    width: 760,
    height: 760,
    ports: {
      Bombay: [215, 257, 333, 246],
      Goa: [252, 351, 358, 335],
      Colombo: [426, 541, 367, 568],
    },
  },
  wide: {
    width: 1120,
    height: 630,
    ports: {
      Bombay: [413, 154, 543, 145],
      Goa: [448, 254, 562, 244],
      Colombo: [548, 493, 692, 482],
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
  if (image.naturalWidth) {
    c.save();
    c.shadowColor = "#160900aa";
    c.shadowBlur = 15;
    c.shadowOffsetY = 4;
    c.drawImage(image, x, y, width, ph);
    c.restore();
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
