import { Body, ConvexPolyhedron, Cylinder, Vec3, type World } from "cannon-es";

// Three octagonal rings approximate the broad base and tapered crown of a boulder.
function boulder(r: number, h: number) {
  const vertices: Vec3[] = [],
    faces: number[][] = [];
  for (const [y, scale] of [
    [-0.7, 0.68],
    [0, 0.96],
    [0.68, 0.68],
    [0.94, 0.24],
  ]) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      vertices.push(
        new Vec3(
          Math.cos(angle) * r * scale,
          h * y,
          -Math.sin(angle) * r * 0.85 * scale,
        ),
      );
    }
  }
  for (let k = 0; k < 24; k++) {
    const next = k % 8 === 7 ? k - 7 : k + 1;
    faces.push([k, next, next + 8, k + 8]);
  }
  faces.push([7, 6, 5, 4, 3, 2, 1, 0], [24, 25, 26, 27, 28, 29, 30, 31]);
  return new ConvexPolyhedron({ vertices, faces });
}
type Prop = {
  kind: "rock" | "tree";
  x: number;
  y: number;
  z: number;
  r: number;
  h: number;
  yaw: number;
};
export class Obstacles {
  cells = new Map<string, Prop[]>();
  active = new Map<Prop, Body>();
  last = "";
  add(
    kind: Prop["kind"],
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    yaw = 0,
  ) {
    if (kind === "rock" && h < 0.18) return;
    const key = Math.floor(x / 12) + "," + Math.floor(z / 12);
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key)!.push({ kind, x, y, z, r, h, yaw });
    this.last = "";
  }
  sync(world: World, p: Vec3) {
    const x = Math.floor(p.x / 12),
      z = Math.floor(p.z / 12),
      key = x + "," + z;
    if (this.last === key) return;
    this.last = key;
    const near = new Set<Prop>();
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++)
        for (const prop of this.cells.get(i + "," + j) ?? []) near.add(prop);
    for (const [prop, body] of this.active)
      if (!near.has(prop)) {
        world.removeBody(body);
        this.active.delete(prop);
      }
    for (const prop of near)
      if (!this.active.has(prop)) {
        const { x, y, z, r, h, yaw, kind } = prop;
        const body = new Body({
          mass: 0,
          position: new Vec3(x, y, z),
          shape:
            kind === "tree" ? new Cylinder(0.65 * r, r, h, 10) : boulder(r, h),
        });
        body.quaternion.setFromEuler(0, yaw, 0);
        world.addBody(body);
        this.active.set(prop, body);
      }
  }
}
