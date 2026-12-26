import { viteSingleFile } from "vite-plugin-singlefile";
export default { build: { target: "esnext" }, plugins: [viteSingleFile()] };
