import { sampleTile } from "./tile.ts";
self.onmessage = ({ data: [x, z, step] }) => {
  const { pos, colors, climate, field } = sampleTile(x, z, step);
  self.postMessage(
    { x, z, step, pos, colors, climate, field },
    { transfer: [pos.buffer, colors.buffer, climate.buffer, field.buffer] },
  );
};
