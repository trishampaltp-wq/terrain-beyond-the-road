import { iceBands, materialAt } from "./surfaces.ts";
import {
  silkRoute,
  bendZ,
  bendX,
  bendRadius,
  mergeZ,
  returnLane,
  branch,
  finish,
  forks,
  nearest,
  stops,
  height,
} from "./terrain.ts";
import type { Drive } from "./drive.ts";
export function navigation(d: Drive, jump: (s: number, id: number) => void) {
  const canvas = document.querySelector<HTMLCanvasElement>("#trailmap")!,
    ctx = canvas.getContext("2d")!;
  const select = document.querySelector<HTMLSelectElement>("#start")!;
  stops.forEach(({ name, s }, i) =>
    select.add(new Option(name + " · " + (2100 + s) + " m", String(i))),
  );
  select.add(new Option("Amber Dunes - Return Loop", String(stops.length)));
  document.getElementById("travel")!.onclick = () => {
    const loop = +select.value === stops.length;
    const p = stops[loop ? 0 : +select.value];
    jump(p.s, p.id);
    if (loop)
      d.body.quaternion.setFromEuler(
        0,
        Math.PI + Math.atan((branch(2101, 0) - branch(2099, 0)) / 2),
        0,
      );
  };
  const location = document.getElementById("place")!;
  let last = "",
    painted = -1;
  return () => {
    const { x, z, y } = d.body.position,
      s = -z;
    const { dist, id } = nearest(x, z);
    const name =
      id >= 5
        ? "Amber descent"
        : id !== 4 && s >= 600 && s <= 930 && Math.abs(x - branch(z, 0)) < 90
          ? "Cedar Hollow"
          : z > 1190 && z < 1720
            ? "Rustback Ridge"
            : id === 1 && s >= 300 && s <= 560
              ? "Timberline Pass"
              : id === 3 && s > 1740 && s < 1840
                ? "Falcon Summit"
                : z > 1200
                  ? "Amber Dunes"
                  : z > 595
                    ? "Red Canyon"
                    : z > 245
                      ? "Dry Wash"
                      : dist > 14
                        ? "Backcountry"
                        : id
                          ? forks[id - 1].name
                          : s < 680
                            ? "Karu Pass"
                            : s < 1000
                              ? "Pine Basin"
                              : s < 1210
                                ? "Glacial Ford"
                                : s < 2550
                                  ? "Eagle Valley"
                                  : s < 2830
                                    ? "Snowline"
                                    : s < 3450
                                      ? "Snow Switchbacks"
                                      : "Summit Road";
    const next = id
      ? undefined
      : forks.find((f) => s > f.from - 90 && s < f.from + 12);
    const path = materialAt(x, z);
    const warning = iceBands.some(([a, b]) => s > a - 55 && s <= a);
    const line =
      id === 4
        ? "BEND " +
          (1 +
            silkRoute.bends.reduce(
              (best, v, i, arr) =>
                Math.abs(v - silkRoute.chain[silkRoute.lookup(x, s)]) <
                Math.abs(arr[best] - silkRoute.chain[silkRoute.lookup(x, s)])
                  ? i
                  : best,
              0,
            )) +
          " / " +
          silkRoute.turns +
          " · " +
          Math.round(y + 2350) +
          " M"
        : z > 2106 ||
            (z > mergeZ && Math.abs(x - returnLane(z)) < dist + 0.1 && dist < 5)
          ? "DUNE LOOP · TO RUSTBACK RIDGE"
          : path === "Ice"
            ? "ICE · LOW GRIP"
            : warning
              ? "ICE AHEAD · SLOW"
              : next
                ? (next.side < 0 ? "LEFT · " : "RIGHT · ") +
                  next.name.toUpperCase()
                : s > finish
                  ? "SUMMIT PLATEAU"
                  : path.toUpperCase() + " · " + Math.round(y + 2350) + " M";
    location.classList.toggle("ice", warning || path === "Ice");
    const label = name.toUpperCase() + "<small>" + line + "</small>";
    if (label !== last) {
      location.innerHTML = label;
      last = label;
    }

    if (canvas.hidden || performance.now() - painted < 110) return;
    painted = performance.now();
    ctx.clearRect(0, 0, 400, 400);
    const px = (v: number) => 200 + (v - x) * 1.15,
      py = (v: number) => 242 + (v - z) * 1.15;
    // Hillshade and contours are sampled in the same metre coordinates as the road.
    for (let i = 0; i < 400; i += 8)
      for (let j = 0; j < 400; j += 8) {
        const a = x + (i - 200) / 1.15,
          b = z + (j - 242) / 1.15;
        const h = height(a, b),
          shade = Math.max(0, Math.min(40, 16 + (height(a + 6, b) - h) * 2));
        ctx.fillStyle =
          "rgb(" + (19 + shade) + "," + (34 + shade) + "," + (34 + shade) + ")";
        ctx.fillRect(i, j, 8, 8);
        if (Math.floor(h / 16) !== Math.floor(height(a, b + 7) / 16)) {
          ctx.fillStyle = "#b4d5c52e";
          ctx.fillRect(i, j, 8, 2);
        }
      }
    ctx.lineCap = "round";
    for (const route of [0, 1, 2, 3, 4]) {
      ctx.beginPath();
      if (route === 4) {
        for (let m = 0; m <= silkRoute.length; m += 4) {
          const p = silkRoute.sample(m);
          ctx.lineTo(px(p.x), py(-p.s));
        }
      } else
        for (let j = 0; j <= 400; j += 2) {
          const b = z + (j - 242) / 1.15;
          if (!route && b > bendZ) break;
          if (b < -3670) continue;
          if (route && (-b < forks[route - 1].from || -b > forks[route - 1].to))
            continue;
          const rx = branch(b, !route && b < -3560 ? 6 : route);
          ctx.lineTo(px(rx), j);
        }
      ctx.lineWidth = route ? 6 : 9;
      ctx.strokeStyle = route ? "#4ce4cb" : "#ffac60";
      ctx.stroke();
    }
    ctx.beginPath();
    for (let j = 0; j <= 400; j++) {
      const b = z + (j - 242) / 1.15;
      if (b < -3670 || b > 2140) continue;
      ctx.lineTo(px(branch(b, 5)), j);
    }
    ctx.strokeStyle = "#ffac60";
    ctx.lineWidth = 8;
    ctx.stroke();
    if (z > mergeZ - 180) {
      ctx.beginPath();
      ctx.arc(px(bendX), py(bendZ), bendRadius * 1.15, 0, Math.PI);
      for (let b = bendZ; b >= mergeZ; b--)
        ctx.lineTo(px(returnLane(b)), py(b));
      ctx.lineWidth = 9;
      ctx.strokeStyle = "#ffac60";
      ctx.stroke();
    }
    for (const [a, b] of iceBands) {
      ctx.beginPath();
      for (let m = a; m <= b; m++) ctx.lineTo(px(branch(-m, 0)), py(-m));
      ctx.strokeStyle = "#a9eaff";
      ctx.lineWidth = 11;
      ctx.stroke();
    }
    ctx.beginPath();
    for (let i = 0; i < 400; i += 4) {
      const a = x + (i - 200) / 1.15;
      if (Math.abs(a - branch(-1130, 0)) < 60)
        ctx.lineTo(i, py(-1130 - 3 * Math.sin((a - branch(-1130, 0)) * 0.048)));
    }
    ctx.strokeStyle = "#59c5f5b3";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 23px Arial";
    ctx.fillText("N ↑", 22, 38);
    ctx.save();
    ctx.translate(200, 242);
    const f = d.body.quaternion;
    ctx.rotate(
      -Math.atan2(2 * (f.w * f.y + f.x * f.z), 1 - 2 * (f.x * f.x + f.y * f.y)),
    );
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(16, 16);
    ctx.lineTo(0, 9);
    ctx.lineTo(-16, 16);
    ctx.closePath();
    ctx.strokeStyle = "#152122";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  };
}
