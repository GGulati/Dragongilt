import type { Interface, View } from "../ui";
import type { Port } from "../world";
import type { Paint } from "../paint";

// Keep the trader's or ruler's face in the visible part of the room. In
// portrait this is the space above the controls, in landscape to their left.
type Rooms = Partial<Record<View, [string, number, number]>>;
const portraits: Record<Port, Rooms> = {
  Bombay: {
    Market: ["market", 0.2, 0.26],
    Bank: ["bank", 0.21, 0.31],
    Court: ["court", 0.2, 0.28],
    Warehouse: ["warehouse", 0.13, 0.32],
    Dragon: ["courier", 0.38, 0.29],
  },
  Goa: {
    Court: ["goa-court", 0.22, 0.16],
    Market: ["goa-market", 0.23, 0.21],
    Bank: ["goa-bank", 0.21, 0.22],
    Warehouse: ["goa-warehouse", 0.19, 0.21],
  },
  Colombo: {
    Court: ["colombo-court", 0.21, 0.18],
    Market: ["colombo-market", 0.23, 0.22],
    Bank: ["colombo-bank", 0.21, 0.19],
    Warehouse: ["colombo-warehouse", 0.16, 0.14],
  },
};
export function interiors(ui: Interface) {
  const pictures = new Map<string, HTMLImageElement>();
  function image(name: string) {
    let art = pictures.get(name);
    if (!art) {
      art = new Image();
      art.onload = () => ui.redraw();
      art.src = "./" + name + ".webp";
      pictures.set(name, art);
    }
    return art;
  }
  return (p: Paint, view: View) => {
    const { w, h, c } = p;
    const port = ui.game.port.toLowerCase();
    // Keep the local skyline behind Asha in the southern ports.
    const localDragon = port !== "bombay" && view === "Dragon";
    const subject = portraits[ui.game.port][view];
    const [name, fx, fy] =
      view === "Cargo"
        ? ["hold", 0.22, 0.54]
        : view === "Journal" || view === "Atlas"
          ? ["desk", 0.22, 0.5]
          : (subject ?? [port, 0.35, 0.3]);
    const art = image(localDragon ? port : "city/" + name);
    if (!art.naturalWidth) return;
    const market = view === "Market";
    const above = (subject || localDragon) && w < (market ? 900 : 850) && h > w;
    const roomHeight = above
      ? Math.max(0, market ? Math.min(180, (h - 525) * 0.54) : (h - 466) * 0.84)
      : h;
    const height = Math.max(
      (w * art.naturalHeight) / art.naturalWidth,
      roomHeight * (above ? 1.22 : 1),
    );
    const width = (height * art.naturalWidth) / art.naturalHeight;
    const x = Math.max(
      w - width,
      Math.min(0, w * (above ? 0.4 : 0.2) - (localDragon ? 0.39 : fx) * width),
    );
    const y = Math.max(
      roomHeight - height,
      Math.min(
        0,
        roomHeight * (above ? 0.43 : 0.32) - (localDragon ? 0.24 : fy) * height,
      ),
    );
    c.fillStyle = "#131a27";
    c.fillRect(0, 0, w, h);
    if (localDragon) {
      c.save();
      c.translate(x + width, y);
      c.scale(-1, 1);
      c.drawImage(art, 0, 0, width, height);
      c.restore();
    } else c.drawImage(art, x, y, width, height);
    if (above && y + height < h) {
      const shade = c.createLinearGradient(0, roomHeight, 0, y + height);
      shade.addColorStop(0, "#131a2700");
      shade.addColorStop(1, "#131a27");
      c.fillStyle = shade;
      c.fillRect(0, roomHeight, w, h - roomHeight);
    }
  };
}
