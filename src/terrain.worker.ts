import { sampleTile } from "./tile.ts";
self.onmessage = ({ data: [x, z, step] }) => {
  const { pos, colors, climate } = sampleTile(x, z, step);
  self.postMessage(
    { x, z, step, pos, colors, climate },
    { transfer: [pos.buffer, colors.buffer, climate.buffer] },
  );
};
