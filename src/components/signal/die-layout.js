// An illustrative floorplan, organized around the path of the memory read.
// Coordinates are in scene units, not a particular processor's physical dimensions.
export const materials = {
  core: { face: '#17313b', edge: '#6997a6', shadow: '#0d1c27', track: '#74a9b2' },
  cache: { face: '#193c42', edge: '#69aea6', shadow: '#112730', track: '#74b7a8' },
  mesh: { face: '#293444', edge: '#867f9b', shadow: '#182633', track: '#9693b2' },
  io: { face: '#424537', edge: '#b39b72', shadow: '#231f21', track: '#bfa27c' },
};

export const floorplan = [
  { x: -515, z: -436, w: 143, d: 184, rows: 3, cols: 4, kind: 'core', rotation: false },
  { x: -300, z: -442, w: 274, d: 101, rows: 3, cols: 7, kind: 'core', rotation: true },
  { x: -302, z: -307, w: 222, d: 151, rows: 4, cols: 5, kind: 'core', rotation: true },
  { x: -524, z: -217, w: 145, d: 423, rows: 10, cols: 3, kind: 'cache', rotation: false },
  { x: -296, z: -87, w: 177, d: 168, rows: 5, cols: 4, kind: 'cache', rotation: false },
  { x: -89, z: -281, w: 201, d: 273, rows: 7, cols: 5, kind: 'mesh', rotation: true },
  { x: 160, z: -437, w: 307, d: 306, rows: 7, cols: 7, kind: 'cache', rotation: false },
  { x: 2, z: 16, w: 426, d: 182, rows: 5, cols: 9, kind: 'mesh', rotation: false },
  { x: -526, z: 255, w: 322, d: 396, rows: 9, cols: 7, kind: 'cache', rotation: true },
  { x: -175, z: 319, w: 270, d: 135, rows: 3, cols: 6, kind: 'mesh', rotation: false },
  { x: 131, z: 322, w: 296, d: 104, rows: 3, cols: 7, kind: 'io', rotation: true },
  { x: -178, z: 508, w: 457, d: 153, rows: 4, cols: 10, kind: 'io', rotation: false },
];

export function createTiles() {
  return floorplan.flatMap(({ x, z, w, d, rows, cols, kind, rotation }, zone) => {
    const horizontal = w / cols, vertical = d / rows;
    const cells = [];
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        // Repeated banks read as a floorplan rather than randomly arranged scenery.
        const slot = ix + iz * cols;
        const cellX = x + ix * horizontal + 3, cellZ = z + iz * vertical + 3;
        // Leave a deliberate bay between the banks for the tag comparator.
        if (cellX < -200 && cellX + horizontal > -278 && cellZ < 15 && cellZ + vertical > -92) continue;
        cells.push({
          x: cellX, z: cellZ,
          w: horizontal - 6, d: vertical - 6,
          h: (kind === 'cache' ? 9 : kind === 'io' ? 18 : 14) + ((slot + zone * 3) % 4) * 2,
          material: materials[kind], rotation, slot,
        });
      }
    }
    return cells;
  });
}

export const vias = Array.from({ length: 37 }, (_, i) => ({
  x: -517 + i * 29,
  z: -487 + (i % 2) * 13,
}));
