// Global array to store stars
let stars = [];

function initStars() {
    stars = [];
    for (let i = 0; i < 500; i++) {
        stars.push({
            x: (Math.random() - 0.5) * 2000,
            y: (Math.random() - 0.5) * 2000,
            z: Math.random() * 1000 + 1
        });
    }
}
initStars();

function updateAndDrawStars(ctx, W, H) {
    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= 4;
        if (s.z < 1) {
            s.x = (Math.random() - 0.5) * 2000;
            s.y = (Math.random() - 0.5) * 2000;
            s.z = 1000;
        }
        const sx = s.x / s.z * 200 + W / 2;
        const sy = s.y / s.z * 200 + H / 2;
        if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
        const r = Math.max(0.5, 3 - s.z / 400);
        const a = Math.min(1, (1000 - s.z) / 600);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
        ctx.fill();
    }
}
