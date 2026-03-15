function updateAndDrawCube(ctx, W, H, time) {
  const size = 150;
  const cx = W / 2;
  const cy = H / 2;
  const fl = 500; // focal length

  const angleX = time;
  const angleY = time * 0.7;
  const angleZ = time * 0.3;

  const vertices = [
    [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
    [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]
  ];

  const cosX = Math.cos(angleX), sinX = Math.sin(angleX);
  const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
  const cosZ = Math.cos(angleZ), sinZ = Math.sin(angleZ);

  const projected = vertices.map(([x, y, z]) => {
    // Scale
    x *= size; y *= size; z *= size;
    // Rotate X
    let y1 = y * cosX - z * sinX, z1 = y * sinX + z * cosX;
    // Rotate Y
    let x2 = x * cosY + z1 * sinY, z2 = -x * sinY + z1 * cosY;
    // Rotate Z
    let x3 = x2 * cosZ - y1 * sinZ, y3 = x2 * sinZ + y1 * cosZ;
    // Perspective
    const s = fl / (fl + z2);
    return { x: cx + x3 * s, y: cy + y3 * s };
  });

  const edges = [
    [0,1],[1,2],[2,3],[3,0],
    [4,5],[5,6],[6,7],[7,4],
    [0,4],[1,5],[2,6],[3,7]
  ];

  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = 3;
  ctx.shadowBlur = 25;
  ctx.shadowColor = '#00ffff';

  ctx.beginPath();
  for (const [a, b] of edges) {
    ctx.moveTo(projected[a].x, projected[a].y);
    ctx.lineTo(projected[b].x, projected[b].y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}
