import { sampleTile } from "./tile.ts";
self.onmessage = ({ data: [x, z, step] }) => {
  const { pos, colors } = sampleTile(x, z, step);
  self.postMessage(
    { x, z, step, pos, colors },
    { transfer: [pos.buffer, colors.buffer] },
  );
};
