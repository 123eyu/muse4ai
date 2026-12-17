// The macOS app icon (.icns) made from resources/icon.png at packaging time, so the repository keeps one icon source.
// An .icns file is a header ("icns" + total length) and entries (type + length + data); since macOS 10.7 an entry
// may hold a whole PNG. One 1024×1024 PNG (type ic10) is enough: Finder and the Dock scale it down.

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The icns entry type for a square PNG of this many pixels per side (Apple's PNG-capable types). */
export const ICNS_PNG_TYPES = { 16: "icp4", 32: "icp5", 64: "icp6", 128: "ic07", 256: "ic08", 512: "ic09", 1024: "ic10" };

/** Width and height from a PNG's IHDR chunk; throws when the bytes are not a PNG. */
export function pngSize(png) {
  if (png.length < 24 || !png.subarray(0, 8).equals(PNG_SIGNATURE) || png.toString("latin1", 12, 16) !== "IHDR") {
    throw new Error("not a PNG file");
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/** An .icns file holding this PNG as its one image. */
export function icnsFromPng(png) {
  const { width, height } = pngSize(png);
  const type = ICNS_PNG_TYPES[width];
  if (width !== height || !type) throw new Error(`icon.png must be square and one of ${Object.keys(ICNS_PNG_TYPES).join(", ")} pixels per side, not ${width}×${height}`);
  const entry = Buffer.alloc(8);
  entry.write(type, 0, "latin1");
  entry.writeUInt32BE(8 + png.length, 4);
  const header = Buffer.alloc(8);
  header.write("icns", 0, "latin1");
  header.writeUInt32BE(8 + entry.length + png.length, 4);
  return Buffer.concat([header, entry, png]);
}
