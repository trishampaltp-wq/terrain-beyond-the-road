// Poll asynchronously. Never block the renderer waiting for GPU timestamps.
export function frameMeter(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  let pending: WebGLQuery | null = null,
    active = false,
    gpu = 0;
  const intervals: number[] = [];
  return {
    begin(ms: number) {
      intervals.push(ms);
      if (!ext) return;
      if (pending && gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) {
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT))
          gpu = gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(pending);
        pending = null;
      }
      if (!pending && intervals.length % 20 === 0) {
        pending = gl.createQuery();
        if (pending) {
          gl.beginQuery(ext.TIME_ELAPSED_EXT, pending);
          active = true;
        }
      }
    },
    end() {
      if (active) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        active = false;
      }
    },
    sample() {
      intervals.sort((a, b) => a - b);
      const p95 = intervals[Math.floor(intervals.length * 0.95)] ?? 0;
      intervals.length = 0;
      return (
        "p95 " +
        p95.toFixed(1) +
        " ms" +
        (gpu ? " · GPU " + gpu.toFixed(1) + " ms" : "")
      );
    },
  };
}
