window.AirScanMapGeometry = {
  routeChoices(candidates, x, y) {
    const N = 32;
    return candidates.map(c => {
      let best = Infinity, prog = 0;
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N;
        const ax = (1-t0)*(1-t0)*c.x0 + 2*(1-t0)*t0*c.cx + t0*t0*c.x1;
        const ay = (1-t0)*(1-t0)*c.y0 + 2*(1-t0)*t0*c.cy + t0*t0*c.y1;
        const bx = (1-t1)*(1-t1)*c.x0 + 2*(1-t1)*t1*c.cx + t1*t1*c.x1;
        const by = (1-t1)*(1-t1)*c.y0 + 2*(1-t1)*t1*c.cy + t1*t1*c.y1;
        const dx = bx - ax, dy = by - ay;
        const lenSq = dx*dx + dy*dy;
        let t = lenSq === 0 ? 0 : ((x-ax)*dx + (y-ay)*dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const px = ax + t*dx, py = ay + t*dy;
        const d = Math.hypot(x-px, y-py);
        if (d < best) { best = d; prog = (i + t) / N; }
      }
      return { code: c.code, distance: best, progress: prog };
    }).sort((a, b) => a.distance - b.distance);
  }
};
