// ═══════════════════════════════════════════════════════════════
// DEMO.JS — All visual effects, scene compositions, sequence
// ═══════════════════════════════════════════════════════════════
'use strict';

// ─── STARFIELD ───────────────────────────────────────────────
let stars = [];
function initStarfield(n = 800) {
    stars = [];
    for (let i = 0; i < n; i++) {
        stars.push({
            x: (Math.random() - 0.5) * 2400,
            y: (Math.random() - 0.5) * 2400,
            z: Math.random() * 1000 + 1
        });
    }
}

function renderStarfield(ctx, W, H, t, dt, speedMul = 1) {
    const spd = 5 * speedMul;
    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const prevZ = s.z;
        s.z -= spd * dt * 60;
        if (s.z < 1) {
            s.x = (Math.random() - 0.5) * 2400;
            s.y = (Math.random() - 0.5) * 2400;
            s.z = 1000;
            continue;
        }
        const f = 250;
        const sx = s.x / s.z * f + W / 2;
        const sy = s.y / s.z * f + H / 2;
        if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
        const psx = s.x / prevZ * f + W / 2;
        const psy = s.y / prevZ * f + H / 2;
        const a = Math.min(1, (1000 - s.z) / 500);
        const r = Math.max(0.5, 3.5 - s.z / 280);
        ctx.beginPath();
        ctx.moveTo(psx, psy);
        ctx.lineTo(sx, sy);
        ctx.strokeStyle = `rgba(200,220,255,${a * 0.4})`;
        ctx.lineWidth = r * 0.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fill();
    }
}

// ─── PLASMA ──────────────────────────────────────────────────
function renderPlasma(ctx, W, H, t, alphaVal = 100) {
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;
    const step = 4;
    const tt = t * 2;
    for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
            const v1 = Math.sin(x * 0.01 + tt);
            const v2 = Math.sin(y * 0.012 + tt * 0.7);
            const v3 = Math.sin((x + y) * 0.008 + tt * 0.5);
            const v4 = Math.sin(Math.sqrt(x * x + y * y) * 0.005 + tt * 0.3);
            const v = (v1 + v2 + v3 + v4) * 0.25 + 0.5;
            const r = Math.floor(255 * (0.5 + 0.5 * Math.sin(v * Math.PI * 2)));
            const g = Math.floor(255 * (0.5 + 0.5 * Math.sin(v * Math.PI * 2 + 2.094)));
            const b = Math.floor(255 * (0.5 + 0.5 * Math.sin(v * Math.PI * 2 + 4.188)));
            for (let dy = 0; dy < step && y + dy < H; dy++) {
                for (let dx = 0; dx < step && x + dx < W; dx++) {
                    const idx = ((y + dy) * W + (x + dx)) * 4;
                    data[idx] = r; data[idx+1] = g; data[idx+2] = b; data[idx+3] = alphaVal;
                }
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);
}

// ─── WIREFRAME CUBE ──────────────────────────────────────────
function renderCube(ctx, W, H, t, opts = {}) {
    const { cx = W/2, cy = H/2, size = 150, color = '#00ffff', glow = 25 } = opts;
    const fl = 500;
    const aX = t, aY = t * 0.7, aZ = t * 0.3;
    const verts = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    const cX = Math.cos(aX), sX = Math.sin(aX);
    const cY = Math.cos(aY), sY = Math.sin(aY);
    const cZ = Math.cos(aZ), sZ = Math.sin(aZ);
    const proj = verts.map(([x, y, z]) => {
        x *= size; y *= size; z *= size;
        let y1 = y*cX - z*sX, z1 = y*sX + z*cX;
        let x2 = x*cY + z1*sY, z2 = -x*sY + z1*cY;
        let x3 = x2*cZ - y1*sZ, y3 = x2*sZ + y1*cZ;
        const s = fl / (fl + z2);
        return { x: cx + x3*s, y: cy + y3*s, z: z2 };
    });
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    ctx.shadowBlur = glow;
    ctx.shadowColor = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [a, b] of edges) {
        ctx.moveTo(proj[a].x, proj[a].y);
        ctx.lineTo(proj[b].x, proj[b].y);
    }
    ctx.stroke();
    for (const p of proj) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}

// ─── TUNNEL (with turning/wobble) ────────────────────────────
let _tunW, _tunH;
function initTunnel(W, H) {
    const step = 4;
    _tunW = Math.ceil(W / step);
    _tunH = Math.ceil(H / step);
}

function renderTunnel(ctx, W, H, t) {
    const step = 4;
    if (!_tunW || _tunW !== Math.ceil(W / step)) initTunnel(W, H);
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;
    const maxDist = Math.min(_tunW, _tunH) * 0.5;
    // Moving center — the tunnel "turns"
    const cx = _tunW / 2 + Math.sin(t * 0.6) * _tunW * 0.18 + Math.sin(t * 1.1) * _tunW * 0.08;
    const cy = _tunH / 2 + Math.cos(t * 0.45) * _tunH * 0.15 + Math.cos(t * 0.9) * _tunH * 0.06;
    // Tunnel shape distortion — make it oval/breathing
    const scaleX = 1.0 + Math.sin(t * 0.8) * 0.2;
    const scaleY = 1.0 + Math.cos(t * 0.65) * 0.15;
    for (let ty = 0; ty < _tunH; ty++) {
        for (let tx = 0; tx < _tunW; tx++) {
            const dx = (tx - cx) * scaleX, dy = (ty - cy) * scaleY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 0.5) continue;
            const angle = Math.atan2(dy, dx) / Math.PI;
            // Wobble the texture coordinates
            const wobble = Math.sin(angle * 4 + t * 2) * 0.3;
            const u = angle + t * 0.3 + wobble * 0.05;
            const v = 80 / dist + t * 2.2;
            const check = ((Math.floor(u * 8) + Math.floor(v * 8)) & 1);
            const fog = clamp(dist / maxDist, 0, 1);
            const bright = (check * 0.85 + 0.08) * (1 - fog * 0.7);
            // Color shifts with depth
            const hue = (angle + t * 0.2 + dist * 0.008) * Math.PI;
            const r = Math.floor((0.5 + 0.5 * Math.sin(hue)) * bright * 255);
            const g = Math.floor((0.5 + 0.5 * Math.sin(hue + 2.094)) * bright * 255);
            const b = Math.floor((0.5 + 0.5 * Math.sin(hue + 4.188)) * bright * 255);
            const px = tx * step, py = ty * step;
            for (let dy2 = 0; dy2 < step && py + dy2 < H; dy2++) {
                for (let dx2 = 0; dx2 < step && px + dx2 < W; dx2++) {
                    const pi = ((py + dy2) * W + (px + dx2)) * 4;
                    data[pi] = r; data[pi+1] = g; data[pi+2] = b; data[pi+3] = 255;
                }
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);
}

// ─── DOT SPHERE ──────────────────────────────────────────────
function renderDotSphere(ctx, cx, cy, radius, t, numPts = 200) {
    const fl = 400;
    const phi_inc = Math.PI * (3 - Math.sqrt(5));
    const cA = Math.cos(t), sA = Math.sin(t);
    const cB = Math.cos(t * 0.6), sB = Math.sin(t * 0.6);
    const dots = [];
    for (let i = 0; i < numPts; i++) {
        const y0 = 1 - (i / (numPts - 1)) * 2;
        const r0 = Math.sqrt(1 - y0 * y0);
        const theta = phi_inc * i;
        let x = r0 * Math.cos(theta) * radius;
        let y = y0 * radius;
        let z = r0 * Math.sin(theta) * radius;
        const x1 = x * cA + z * sA;
        const z1 = -x * sA + z * cA;
        const y1 = y * cB - z1 * sB;
        const z2 = y * sB + z1 * cB;
        const s = fl / (fl + z2);
        dots.push({ sx: cx + x1 * s, sy: cy + y1 * s, z: z2, i });
    }
    dots.sort((a, b) => a.z - b.z);
    for (const d of dots) {
        const bright = clamp((d.z + radius) / (2 * radius), 0.15, 1);
        const hue = ((d.i / numPts) + t * 0.08) * 360;
        const sz = Math.max(1.5, 4 * (fl / (fl + d.z)));
        ctx.beginPath();
        ctx.arc(d.sx, d.sy, sz, 0, Math.PI * 2);
        ctx.fillStyle = hsl(hue, 90, bright * 55);
        ctx.fill();
    }
}

// ─── RASTER BARS ─────────────────────────────────────────────
function renderRasterBars(ctx, W, H, t, alpha = 0.3) {
    const numBars = 7;
    const barH = H * 0.03;
    for (let i = 0; i < numBars; i++) {
        const baseY = H * 0.2 + (H * 0.6) * (i / numBars);
        const y = baseY + Math.sin(t * 2 + i * 0.8) * H * 0.08;
        const hue = (i * 50 + t * 60) % 360;
        const grad = ctx.createLinearGradient(0, y - barH, 0, y + barH);
        grad.addColorStop(0, `hsla(${hue},100%,50%,0)`);
        grad.addColorStop(0.5, `hsla(${hue},100%,60%,${alpha})`);
        grad.addColorStop(1, `hsla(${hue},100%,50%,0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, y - barH, W, barH * 2);
    }
}

// ─── SINE WAVE SCROLLER ─────────────────────────────────────
function renderSineScroller(ctx, W, H, t, text, opts = {}) {
    const { y: baseY = H - 35, speed = 120, amp = 22, freq = 0.4, fontSize = 28, color1 = '#FF00FF', color2 = '#00FFFF' } = opts;
    ctx.save();
    ctx.font = `bold ${fontSize}px monospace`;
    const charW = ctx.measureText('A').width;
    const totalW = text.length * charW;
    const scrollOff = (t * speed) % totalW;
    const grad = ctx.createLinearGradient(0, baseY - amp - fontSize, 0, baseY + amp);
    grad.addColorStop(0, color1);
    grad.addColorStop(0.5, '#FFFFFF');
    grad.addColorStop(1, color2);
    ctx.fillStyle = grad;
    ctx.shadowBlur = 12;
    ctx.shadowColor = color1;
    for (let i = 0; i < text.length; i++) {
        let cx = (W + charW * i - scrollOff) % totalW - charW;
        if (cx < -charW) cx += totalW;
        if (cx > W + charW) continue;
        const vy = Math.sin(i * freq + t * 4) * amp;
        ctx.fillText(text[i], cx, baseY + vy);
    }
    ctx.restore();
}

// ─── BOOT SEQUENCE ───────────────────────────────────────────
const BOOT_LINES = [
    { t: 0.3,  text: 'AWARD BIOS v4.51PG \u2014 AN ENERGY STAR ALLY', col: '#aaa' },
    { t: 0.5,  text: 'Copyright (C) 1995, Award Software Inc.', col: '#888' },
    { t: 1.0,  text: '', col: '' },
    { t: 1.2,  text: 'Intel Pentium CPU at 100MHz', col: '#aaa' },
    { t: 1.8,  text: 'Memory Test:  16384K OK', col: '#aaa' },
    { t: 2.6,  text: '', col: '' },
    { t: 2.8,  text: 'Detecting IDE drives...', col: '#888' },
    { t: 3.3,  text: '  Primary Master:  WDC AC2850F  850MB', col: '#aaa' },
    { t: 3.7,  text: '  Primary Slave:   ATAPI CD-ROM 24X', col: '#aaa' },
    { t: 4.3,  text: '', col: '' },
    { t: 4.5,  text: 'Starting MS-DOS...', col: '#888' },
    { t: 5.2,  text: '', col: '' },
    { t: 5.5,  text: 'C:\\>NC', col: '#0f0' },
    { t: 6.2,  text: 'Loading Norton Commander...', col: '#ff0' },
    { t: 7.0,  text: '', col: '' },
];

function renderBoot(ctx, W, H, t) {
    const marginX = Math.floor(W * 0.08);
    const lineH = 20;
    const startY = Math.floor(H * 0.15);
    ctx.font = '16px monospace';
    const charsPerSec = 60;
    for (let i = 0; i < BOOT_LINES.length; i++) {
        const line = BOOT_LINES[i];
        if (t < line.t) break;
        if (!line.text) continue;
        const elapsed = t - line.t;
        const numChars = Math.min(line.text.length, Math.floor(elapsed * charsPerSec));
        ctx.fillStyle = line.col;
        ctx.fillText(line.text.substring(0, numChars), marginX, startY + i * lineH);
    }
    if (t >= 7.2) {
        const barW = W * 0.5;
        const barX = marginX;
        const barY = startY + BOOT_LINES.length * lineH + 10;
        const progress = clamp((t - 7.2) / 1.8, 0, 1);
        ctx.strokeStyle = '#0f0';
        ctx.strokeRect(barX, barY, barW, 18);
        ctx.fillStyle = '#0f0';
        ctx.fillRect(barX + 2, barY + 2, (barW - 4) * progress, 14);
        ctx.fillStyle = '#ff0';
        ctx.fillText(`Loading... ${Math.floor(progress * 100)}%`, barX + barW + 15, barY + 14);
    }
    if (t >= 9.2) {
        ctx.globalAlpha = clamp((t - 9.2) * 3, 0, 1) * ((Math.sin(t * 8) > 0) ? 1 : 0.3);
        ctx.fillStyle = '#0ff';
        ctx.font = 'bold 24px monospace';
        ctx.fillText('>> READY <<', marginX, startY + (BOOT_LINES.length + 2) * lineH + 20);
        ctx.globalAlpha = 1;
    }
    if (t < 7.0 && Math.sin(t * 6) > 0) {
        const lastLine = BOOT_LINES.filter(l => t >= l.t && l.text).pop();
        if (lastLine) {
            const li = BOOT_LINES.indexOf(lastLine);
            const elapsed = t - lastLine.t;
            const numChars = Math.min(lastLine.text.length, Math.floor(elapsed * charsPerSec));
            const cursorX = marginX + ctx.measureText(lastLine.text.substring(0, numChars)).width;
            ctx.fillStyle = lastLine.col;
            ctx.font = '16px monospace';
            ctx.fillRect(cursorX + 2, startY + li * lineH - 14, 9, 16);
        }
    }
}

// ─── NORTON COMMANDER ────────────────────────────────────────
const CMD_LEFT = [
    { n: '..           <DIR>', d: true },
    { n: '2NDREAL  EXE  487293', d: false },
    { n: 'STARDUST EXE  312847', d: false },
    { n: 'CRYSTAL  COM  256128', d: false },
    { n: 'MEGADEMO EXE  645120', d: false },
    { n: 'PLASMA   COM   98304', d: false },
    { n: 'TUNNELVS EXE  156672', d: false },
    { n: 'FRACTALS EXE  234567', d: false },
    { n: 'README   1ST    2048', d: false },
    { n: 'FILE_ID  DIZ     512', d: false },
    { n: 'GREETS   NFO    1024', d: false },
];
const CMD_RIGHT = [
    { n: '..           <DIR>', d: true },
    { n: 'GAMES        <DIR>', d: true },
    { n: 'TOOLS        <DIR>', d: true },
    { n: 'BLASTEM  EXE 2457600', d: false },
    { n: 'KWAKE    EXE 3891200', d: false },
    { n: 'RACER3D  EXE 1234567', d: false },
    { n: 'PUZZLER  EXE  987654', d: false },
    { n: 'PRINZPER EXE  456789', d: false },
    { n: 'WOLF4D   EXE  789012', d: false },
    { n: 'TETRIZ   COM   32768', d: false },
    { n: 'DIGGER   COM   65536', d: false },
];

function drawNCPanel(ctx, x, y, w, h, title, files, cursorIdx, fontSize, lineH) {
    // Border
    ctx.strokeStyle = '#00aaaa';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    // Title bar
    const tw = ctx.measureText(` ${title} `).width;
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(x + w/2 - tw/2 - 4, y - 2, tw + 8, lineH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(` ${title} `, x + w/2 - tw/2, y + fontSize - 2);
    // Header
    ctx.fillStyle = '#ffff00';
    ctx.fillText(' Name         Ext   Size', x + 4, y + lineH + fontSize);
    // Separator
    ctx.strokeStyle = '#00aaaa';
    ctx.beginPath();
    ctx.moveTo(x, y + lineH * 1.8);
    ctx.lineTo(x + w, y + lineH * 1.8);
    ctx.stroke();
    // Files
    for (let i = 0; i < files.length; i++) {
        const fy = y + lineH * (i + 2.2) + fontSize * 0.3;
        if (fy + lineH > y + h) break;
        if (i === cursorIdx) {
            ctx.fillStyle = '#00aaaa';
            ctx.fillRect(x + 2, fy - fontSize + 4, w - 4, lineH);
            ctx.fillStyle = '#000000';
        } else {
            ctx.fillStyle = files[i].d ? '#ffffff' : '#00ffff';
        }
        ctx.fillText(' ' + files[i].n, x + 4, fy);
    }
    // Bottom info
    ctx.fillStyle = '#aaaaaa';
    const infoY = y + h - 4;
    ctx.fillText(` ${files.length} files`, x + 4, infoY);
}

function renderCommander(ctx, W, H, t) {
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(0, 0, W, H);
    const fontSize = Math.max(12, Math.min(16, Math.floor(W / 85)));
    ctx.font = `${fontSize}px monospace`;
    const lineH = fontSize + 6;
    const margin = 10;
    const panelW = (W - margin * 3) / 2;
    const panelH = H - lineH * 3.5;
    const panelY = lineH * 1.5;
    // Cursor moves down through files, then stops at MEGADEMO
    const cursor = Math.min(4, Math.floor(t * 1.5));
    drawNCPanel(ctx, margin, panelY, panelW, panelH, 'C:\\DEMOS', CMD_LEFT, cursor, fontSize, lineH);
    drawNCPanel(ctx, margin * 2 + panelW, panelY, panelW, panelH, 'C:\\GAMES', CMD_RIGHT, -1, fontSize, lineH);
    // Top command line
    ctx.fillStyle = '#000040';
    ctx.fillRect(0, 0, W, lineH * 1.3);
    ctx.fillStyle = '#aaa';
    ctx.fillText(' C:\\> ', 4, lineH - 2);
    // Clock in top right
    ctx.fillStyle = '#888';
    const mins = Math.floor(t) % 60;
    const hrs = 23;
    ctx.fillText(`${hrs}:${mins < 10 ? '0' : ''}${mins}`, W - 70, lineH - 2);
    // Memory indicator
    ctx.fillStyle = '#0a0';
    ctx.fillText('640K Free', W / 2 - 40, lineH - 2);
    // Function keys bar
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, H - lineH * 1.8, W, lineH * 1.8);
    const fkeys = ['1Help','2Menu','3View','4Edit','5Copy','6Move','7MkDir','8Del','9Pull','10Quit'];
    const fkW = W / fkeys.length;
    for (let i = 0; i < fkeys.length; i++) {
        ctx.fillStyle = '#000';
        ctx.fillRect(i * fkW + 1, H - lineH * 1.5, fkW - 2, lineH * 1.2);
        ctx.fillStyle = i === 4 && t > 6 ? '#ffff00' : '#00ffff';
        ctx.fillText(fkeys[i], i * fkW + 6, H - lineH * 0.5);
    }
    // File viewer dialog — user browses the README
    if (t > 5 && t < 10) {
        const dw = Math.min(500, W * 0.5);
        const dh = Math.min(180, H * 0.3);
        const dx = W/2 - dw/2, dy = H/2 - dh/2;
        ctx.fillStyle = '#000';
        ctx.fillRect(dx + 4, dy + 4, dw, dh);
        ctx.fillStyle = '#008080';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(dx, dy, dw, dh);
        ctx.strokeRect(dx + 3, dy + 3, dw - 6, dh - 6);
        ctx.fillStyle = '#ffff00';
        ctx.font = `bold ${fontSize}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('View: README.1ST', dx + dw/2, dy + 20);
        ctx.textAlign = 'left';
        ctx.font = `${fontSize}px monospace`;
        ctx.fillStyle = '#fff';
        const readmeLines = [
            'DIGITAL DREAMS MEGADEMO v1.0',
            '============================',
            'By: CLAUDE CODE / ANTHROPIC',
            '',
            'Requires: 486DX2-66, 8MB RAM',
            'Sound: SB16 / GUS',
            '',
            'Press ENTER to run MEGADEMO.EXE',
        ];
        for (let i = 0; i < readmeLines.length; i++) {
            const lt = t - 5 - i * 0.15;
            if (lt < 0) break;
            const nc = Math.min(readmeLines[i].length, Math.floor(lt * 60));
            ctx.fillStyle = i === 0 ? '#0ff' : i === 2 ? '#0f0' : '#ccc';
            ctx.fillText(' ' + readmeLines[i].substring(0, nc), dx + 10, dy + 40 + i * lineH);
        }
    }
}

// ─── NC FLASH (quick Norton Commander file-launch overlay) ───
// Maps scene names to what filename is "selected" in NC
const NC_SCENE_FILES = {
    'STARFIELD': 'STARDUST EXE',
    'GAMES':     'GAMES        <DIR>',
    'TRON':      'TRON     EXE',
    'PLASMA':    'PLASMA   COM',
    'METABALLS': 'METABALL EXE',
    'TUNNEL':    'TUNNELVS EXE',
    'TWISTER':   'TWISTER  COM',
    'ASCIIMORPH':'ASCIIMRP EXE',
    'MATRIX':    'MATRIX   EXE',
    'FINALE':    'MEGADEMO EXE',
};

// Renders a quick NC panel with a highlighted file and "executing" animation
// t: 0..1 progress through the flash
function renderNCFlash(ctx, W, H, t, fileName) {
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(0, 0, W, H);
    const fontSize = Math.max(12, Math.min(16, Math.floor(W / 85)));
    ctx.font = `${fontSize}px monospace`;
    const lineH = fontSize + 6;
    const margin = 10;
    const panelW = (W - margin * 3) / 2;
    const panelH = H - lineH * 3.5;
    const panelY = lineH * 1.5;

    // Build a file list with the target file highlighted
    const fakeFiles = [
        { n: '..           <DIR>', d: true },
        { n: '2NDREAL  EXE  487293', d: false },
        { n: fileName.padEnd(21), d: fileName.includes('<DIR>') },
        { n: 'STARDUST EXE  312847', d: false },
        { n: 'CRYSTAL  COM  256128', d: false },
        { n: 'PLASMA   COM   98304', d: false },
        { n: 'TUNNELVS EXE  156672', d: false },
        { n: 'FRACTALS EXE  234567', d: false },
        { n: 'GREETS   NFO    1024', d: false },
    ];

    drawNCPanel(ctx, margin, panelY, panelW, panelH, 'C:\\DEMOS', fakeFiles, 2, fontSize, lineH);
    drawNCPanel(ctx, margin * 2 + panelW, panelY, panelW, panelH, 'C:\\GAMES', CMD_RIGHT, -1, fontSize, lineH);

    // Function keys bar
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, H - lineH * 1.8, W, lineH * 1.8);
    const fkeys = ['1Help','2Menu','3View','4Edit','5Copy','6Move','7MkDir','8Del','9Pull','10Quit'];
    const fkW = W / fkeys.length;
    for (let i = 0; i < fkeys.length; i++) {
        ctx.fillStyle = '#000';
        ctx.fillRect(i * fkW + 1, H - lineH * 1.5, fkW - 2, lineH * 1.2);
        ctx.fillStyle = '#00ffff';
        ctx.fillText(fkeys[i], i * fkW + 6, H - lineH * 0.5);
    }

    // Show "executing" state in bottom half of transition
    if (t > 0.4) {
        const execT = (t - 0.4) / 0.6;
        // Black screen taking over
        ctx.fillStyle = `rgba(0,0,0,${execT})`;
        ctx.fillRect(0, 0, W, H);
        // DOS command line appearing
        if (execT > 0.3) {
            ctx.fillStyle = '#aaa';
            ctx.font = `${fontSize}px monospace`;
            const name = fileName.split(' ')[0].trim();
            ctx.fillText(`C:\\DEMOS>${name}`, margin, H * 0.4);
            if (execT > 0.6) {
                ctx.fillStyle = '#0f0';
                ctx.fillText('Loading...', margin, H * 0.4 + lineH * 1.5);
            }
        }
    }
}

// ─── SPACE SHOOTER MINI-GAME ─────────────────────────────────
function renderSpaceShooter(ctx, W, H, t) {
    ctx.fillStyle = '#080818';
    ctx.fillRect(0, 0, W, H);
    // Stars
    for (let i = 0; i < 60; i++) {
        const sx = (i * 73 + 17) % W;
        const sy = ((i * 137 + t * (20 + (i % 3) * 15)) % (H + 20)) - 10;
        ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 4) * 0.15})`;
        ctx.fillRect(sx, sy, 2, 2);
    }
    // Ship
    const shipX = W / 2 + Math.sin(t * 2) * W * 0.15;
    const shipY = H * 0.82;
    ctx.fillStyle = '#0ff';
    ctx.beginPath();
    ctx.moveTo(shipX, shipY - 18);
    ctx.lineTo(shipX - 14, shipY + 12);
    ctx.lineTo(shipX + 14, shipY + 12);
    ctx.fill();
    ctx.fillStyle = '#088';
    ctx.fillRect(shipX - 3, shipY - 5, 6, 10);
    // Aliens
    const alienSize = 14;
    const cols = 8, rows = 4;
    const startX = W / 2 - (cols * alienSize * 2.5) / 2;
    const startAY = H * 0.08 + Math.sin(t * 1.2) * 15;
    const shiftX = Math.sin(t * 0.6) * W * 0.1;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const hash = (r * 13 + c * 37 + 7) % 19;
            if (hash < t * 2) continue;
            const ax = startX + c * alienSize * 2.5 + shiftX;
            const ay = startAY + r * alienSize * 2.2;
            const hue = (r * 70 + c * 25 + t * 40) % 360;
            ctx.fillStyle = hsl(hue, 100, 65);
            ctx.shadowBlur = 8;
            ctx.shadowColor = hsl(hue, 100, 70);
            // Alien body
            ctx.fillRect(ax - 7, ay - 6, 14, 12);
            ctx.fillRect(ax - 10, ay - 3, 3, 5);
            ctx.fillRect(ax + 7, ay - 3, 3, 5);
            // Antenna
            ctx.fillRect(ax - 4, ay - 9, 2, 4);
            ctx.fillRect(ax + 2, ay - 9, 2, 4);
            // Eyes
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fff';
            ctx.fillRect(ax - 4, ay - 4, 4, 4);
            ctx.fillRect(ax + 1, ay - 4, 4, 4);
            ctx.fillStyle = '#000';
            ctx.fillRect(ax - 3, ay - 3, 2, 2);
            ctx.fillRect(ax + 2, ay - 3, 2, 2);
        }
    }
    // Bullets
    for (let i = 0; i < 3; i++) {
        const bt = (t * 4 + i * 0.4) % 1.5;
        if (bt < 0.8) {
            const bx = W / 2 + Math.sin((t - bt / 4) * 2) * W * 0.15;
            const by = shipY - 18 - bt * H * 0.9;
            ctx.fillStyle = '#ff0';
            ctx.fillRect(bx - 1, by, 3, 10);
        }
    }
    // Explosions
    for (let i = 0; i < 4; i++) {
        const et = (t * 1.5 + i * 1.1) % 4;
        if (et < 0.5) {
            const ex = W * 0.2 + (i * 271) % (W * 0.6);
            const ey = H * 0.1 + (i * 137) % (H * 0.3);
            const er = et * 30;
            ctx.globalAlpha = 1 - et * 2;
            ctx.fillStyle = '#ff4400';
            ctx.beginPath();
            ctx.arc(ex, ey, er, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(ex, ey, er * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    }
    // HUD
    ctx.fillStyle = '#fff';
    ctx.font = '14px monospace';
    ctx.fillText('SCORE: ' + Math.floor(t * 150), 15, 25);
    ctx.fillText('LIVES: \u25A0\u25A0\u25A0', W - 130, 25);
}

// ─── PLATFORMER MINI-GAME ───────────────────────────────────
function renderPlatformer(ctx, W, H, t) {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1a1a4e');
    sky.addColorStop(0.6, '#3a2a6e');
    sky.addColorStop(1, '#1a1a3e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // Moon
    ctx.fillStyle = 'rgba(255,255,200,0.15)';
    ctx.beginPath();
    ctx.arc(W * 0.8, H * 0.15, 40, 0, Math.PI * 2);
    ctx.fill();
    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 4; i++) {
        const cx = ((i * 250 - t * 15) % (W + 200)) - 100;
        ctx.beginPath();
        ctx.arc(cx, 60 + i * 35, 30, 0, Math.PI * 2);
        ctx.arc(cx + 30, 55 + i * 35, 25, 0, Math.PI * 2);
        ctx.arc(cx + 55, 60 + i * 35, 28, 0, Math.PI * 2);
        ctx.fill();
    }
    const blockSz = 28;
    const groundY = H * 0.72;
    const scrollX = t * 90;
    // Background mountains
    ctx.fillStyle = '#1a1040';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W; x += 30) {
        const mh = Math.sin((x + scrollX * 0.2) * 0.005) * 80 + Math.sin((x + scrollX * 0.2) * 0.012) * 40;
        ctx.lineTo(x, groundY - 100 - mh);
    }
    ctx.lineTo(W, groundY);
    ctx.fill();
    // Ground
    for (let x = -blockSz; x < W + blockSz; x += blockSz) {
        const wx = x - (scrollX % blockSz);
        ctx.fillStyle = '#2d8b2d';
        ctx.fillRect(wx, groundY, blockSz - 1, blockSz);
        ctx.fillStyle = '#1a6b1a';
        ctx.fillRect(wx, groundY + blockSz, blockSz - 1, H - groundY);
        ctx.fillStyle = '#3aab3a';
        ctx.fillRect(wx, groundY, blockSz - 1, 4);
    }
    // Platforms
    const plats = [[200, -70, 3], [420, -110, 2], [600, -55, 4], [850, -90, 2]];
    for (const [px, py, pw] of plats) {
        const ppx = ((px - scrollX) % (W + 500)) - 250;
        ctx.fillStyle = '#8b5e14';
        ctx.fillRect(ppx, groundY + py, pw * blockSz, blockSz * 0.5);
        ctx.fillStyle = '#6b4e0a';
        ctx.fillRect(ppx, groundY + py + blockSz * 0.5, pw * blockSz, blockSz * 0.2);
    }
    // Coins
    ctx.fillStyle = '#ffdd00';
    for (let i = 0; i < 6; i++) {
        const coinX = ((280 + i * 110 - scrollX) % (W + 500)) - 250;
        const coinY = groundY - 35 + Math.sin(t * 3.5 + i) * 8;
        ctx.beginPath();
        ctx.arc(coinX, coinY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cc9900';
        ctx.font = '10px monospace';
        ctx.fillText('$', coinX - 3, coinY + 3);
        ctx.fillStyle = '#ffdd00';
    }
    // Character
    const charX = W * 0.3;
    const jumpH = Math.max(0, Math.sin(t * 4.5)) * 55;
    const charY = groundY - 20 - jumpH;
    const runPhase = Math.sin(t * 12);
    // Body
    ctx.fillStyle = '#e03030';
    ctx.fillRect(charX - 7, charY - 14, 14, 14);
    // Head
    ctx.fillStyle = '#ffcc88';
    ctx.fillRect(charX - 5, charY - 24, 10, 11);
    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(charX, charY - 20, 3, 3);
    ctx.fillRect(charX - 4, charY - 20, 3, 3);
    // Cap
    ctx.fillStyle = '#e03030';
    ctx.fillRect(charX - 6, charY - 26, 14, 4);
    // Legs
    ctx.fillStyle = '#2244cc';
    ctx.fillRect(charX - 5 + runPhase * 3, charY, 5, 10);
    ctx.fillRect(charX + 1 - runPhase * 3, charY, 5, 10);
    // HUD
    ctx.fillStyle = '#fff';
    ctx.font = '14px monospace';
    ctx.fillText('WORLD 1-1   COINS: ' + Math.floor(t * 3) + '   TIME: ' + Math.max(0, Math.floor(300 - t * 10)), 15, 25);
}

// ─── TEXT ADVENTURE ──────────────────────────────────────────
const ADV_LINES = [
    { t: 0.0, text: '> LOOK AROUND', col: '#0f0' },
    { t: 0.4, text: '', col: '' },
    { t: 0.6, text: 'You are standing in a dark dungeon.', col: '#ccc' },
    { t: 0.9, text: 'Moss covers the ancient stone walls.', col: '#ccc' },
    { t: 1.2, text: 'Glowing runes pulse faintly in blue.', col: '#88f' },
    { t: 1.5, text: '', col: '' },
    { t: 1.7, text: 'A flickering torch illuminates a', col: '#ccc' },
    { t: 1.9, text: 'narrow passage to the NORTH.', col: '#ff0' },
    { t: 2.2, text: '', col: '' },
    { t: 2.4, text: 'There is a 3.5" FLOPPY DISK here.', col: '#0ff' },
    { t: 2.7, text: '', col: '' },
    { t: 2.9, text: '> TAKE FLOPPY', col: '#0f0' },
    { t: 3.2, text: '', col: '' },
    { t: 3.4, text: 'You pick up the floppy disk.', col: '#ccc' },
    { t: 3.6, text: 'The label reads: "DEMO.EXE"', col: '#f0f' },
    { t: 3.9, text: '', col: '' },
    { t: 4.1, text: '> RUN DEMO.EXE', col: '#0f0' },
    { t: 4.4, text: '', col: '' },
    { t: 4.6, text: 'The screen explodes with color!', col: '#ff0' },
];

function renderTextAdventure(ctx, W, H, t) {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, W, H);
    const fontSize = 18;
    const lineH = 24;
    const marginX = W * 0.12;
    const startY = H * 0.15;
    const cps = 85;
    ctx.font = `${fontSize}px monospace`;
    for (const line of ADV_LINES) {
        if (t < line.t || !line.text) continue;
        const elapsed = t - line.t;
        const nc = Math.min(line.text.length, Math.floor(elapsed * cps));
        const idx = ADV_LINES.indexOf(line);
        ctx.fillStyle = line.col;
        ctx.fillText(line.text.substring(0, nc), marginX, startY + idx * lineH);
    }
    // Cursor
    if (Math.sin(t * 6) > 0) {
        const last = ADV_LINES.filter(l => t >= l.t && l.text).pop();
        if (last) {
            const idx = ADV_LINES.indexOf(last);
            const elapsed = t - last.t;
            const nc = Math.min(last.text.length, Math.floor(elapsed * cps));
            const cx = marginX + ctx.measureText(last.text.substring(0, nc)).width + 3;
            ctx.fillStyle = last.col;
            ctx.fillRect(cx, startY + idx * lineH - fontSize + 3, 10, fontSize);
        }
    }
    // Border decoration
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.strokeRect(marginX - 15, startY - 30, W - marginX * 2 + 30, H * 0.7);
}

// ─── RACING MINI-GAME ───────────────────────────────────────
function renderRacing(ctx, W, H, t) {
    // Sky
    ctx.fillStyle = '#0a0a2a';
    ctx.fillRect(0, 0, W, H * 0.35);
    // Stars
    for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.2})`;
        ctx.fillRect((i * 73) % W, (i * 47) % (H * 0.35), 2, 2);
    }
    // Road
    const vanY = H * 0.35;
    for (let y = Math.floor(vanY); y < H; y++) {
        const p = (y - vanY) / (H - vanY);
        const rw = p * W * 0.7;
        const rx = W / 2 - rw / 2 + Math.sin(t * 1.5 + p * 4) * p * 60;
        const stripe = Math.sin((y + t * 350) * 0.08);
        ctx.fillStyle = stripe > 0 ? '#333' : '#3a3a3a';
        ctx.fillRect(rx, y, rw, 1);
        // Center line
        if (Math.sin((y + t * 350) * 0.04) > 0.3) {
            ctx.fillStyle = '#ff0';
            ctx.fillRect(W / 2 - 2 + Math.sin(t * 1.5 + p * 4) * p * 60, y, 4, 1);
        }
        // Edge lines
        ctx.fillStyle = p < 0.01 ? 'transparent' : '#e00';
        ctx.fillRect(rx, y, 3, 1);
        ctx.fillRect(rx + rw - 3, y, 3, 1);
    }
    // Roadside objects
    for (let i = 0; i < 6; i++) {
        const objT = ((t * 2 + i * 0.5) % 3);
        const objP = objT / 3;
        if (objP > 0.95) continue;
        const objScale = objP * 3;
        const side = i % 2 === 0 ? -1 : 1;
        const objX = W / 2 + side * (objP * W * 0.4 + 30) + Math.sin(t * 1.5 + objP * 4) * objP * 60;
        const objY = vanY + objP * (H - vanY);
        ctx.fillStyle = '#1a4a1a';
        ctx.fillRect(objX - 3 * objScale, objY - 20 * objScale, 6 * objScale, 20 * objScale);
        ctx.fillStyle = '#0a8a0a';
        ctx.beginPath();
        ctx.arc(objX, objY - 20 * objScale, 10 * objScale, 0, Math.PI * 2);
        ctx.fill();
    }
    // Car
    const carX = W / 2 + Math.sin(t * 1.8) * 70;
    const carY = H * 0.82;
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(carX - 16, carY - 22, 32, 42);
    ctx.fillStyle = '#880000';
    ctx.fillRect(carX - 13, carY - 17, 26, 16);
    ctx.fillStyle = '#aaddff';
    ctx.fillRect(carX - 11, carY - 15, 22, 10);
    ctx.fillStyle = '#222';
    ctx.fillRect(carX - 19, carY - 16, 5, 14);
    ctx.fillRect(carX + 14, carY - 16, 5, 14);
    ctx.fillRect(carX - 19, carY + 8, 5, 14);
    ctx.fillRect(carX + 14, carY + 8, 5, 14);
    // HUD
    ctx.fillStyle = '#fff';
    ctx.font = '14px monospace';
    ctx.fillText('SPEED: ' + Math.floor(180 + Math.sin(t * 3) * 30) + ' KM/H', 15, 25);
    ctx.fillText('LAP 3/5', W - 100, 25);
    ctx.fillStyle = '#0f0';
    ctx.fillText('BEST: 1:23.45', W - 160, 45);
}

// ─── ROTOZOOM (XOR pattern) ──────────────────────────────────
function renderRotozoom(ctx, W, H, t) {
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;
    const step = 3;
    const cx = W / 2, cy = H / 2;
    const scale = 1.5 + Math.sin(t * 0.4) * 0.8;
    const angle = t * 0.6;
    const ca = Math.cos(angle) / scale;
    const sa = Math.sin(angle) / scale;
    for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
            const dx = x - cx, dy = y - cy;
            const u = Math.floor(dx * ca - dy * sa);
            const v = Math.floor(dx * sa + dy * ca);
            const xor = (u ^ v) & 0xFF;
            const hue = (xor / 255 + t * 0.1) * Math.PI * 2;
            const r = Math.floor((0.5 + 0.5 * Math.sin(hue)) * xor);
            const g = Math.floor((0.5 + 0.5 * Math.sin(hue + 2.094)) * xor);
            const b = Math.floor((0.5 + 0.5 * Math.sin(hue + 4.188)) * xor);
            for (let dy2 = 0; dy2 < step && y + dy2 < H; dy2++) {
                for (let dx2 = 0; dx2 < step && x + dx2 < W; dx2++) {
                    const pi = ((y + dy2) * W + (x + dx2)) * 4;
                    data[pi] = r; data[pi + 1] = g; data[pi + 2] = b; data[pi + 3] = 255;
                }
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);
}

// ─── MATRIX RAIN ─────────────────────────────────────────────
let _matrixCanvas, _matrixDrops, _matrixW;
function initMatrix(W, H) {
    _matrixCanvas = document.createElement('canvas');
    _matrixCanvas.width = W;
    _matrixCanvas.height = H;
    const mctx = _matrixCanvas.getContext('2d');
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, W, H);
    const charSz = 14;
    const cols = Math.ceil(W / charSz);
    _matrixDrops = new Float32Array(cols);
    for (let i = 0; i < cols; i++) _matrixDrops[i] = Math.random() * -30;
    _matrixW = W;
    // Pre-fill some content
    for (let f = 0; f < 80; f++) _updateMatrix(W, H, 0.016);
}

function _updateMatrix(W, H, dt) {
    const mctx = _matrixCanvas.getContext('2d');
    const charSz = 14;
    const cols = _matrixDrops.length;
    mctx.fillStyle = 'rgba(0,0,0,0.04)';
    mctx.fillRect(0, 0, W, H);
    mctx.font = `${charSz}px monospace`;
    for (let i = 0; i < cols; i++) {
        const ch = String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96));
        const x = i * charSz;
        const y = _matrixDrops[i] * charSz;
        mctx.fillStyle = '#fff';
        mctx.fillText(ch, x, y);
        mctx.fillStyle = '#0f0';
        mctx.fillText(String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96)), x, y - charSz);
        mctx.fillStyle = '#080';
        mctx.fillText(String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96)), x, y - charSz * 3);
        _matrixDrops[i] += dt * 15;
        if (_matrixDrops[i] * charSz > H && Math.random() > 0.97) _matrixDrops[i] = 0;
    }
}

function renderMatrixRain(ctx, W, H, t, dt) {
    if (!_matrixCanvas || _matrixW !== W) initMatrix(W, H);
    if (dt > 0) _updateMatrix(W, H, dt);
    ctx.drawImage(_matrixCanvas, 0, 0);
}

// ─── BIG TEXT REVEAL ─────────────────────────────────────────
function renderBigText(ctx, W, H, t, text, color, glowCol) {
    const fontSize = Math.min(W / (text.length * 0.65), H * 0.12);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold ${fontSize}px monospace`;
    const cps = 6;
    const nc = Math.min(text.length, Math.floor(t * cps));
    for (let i = 0; i < nc; i++) {
        const age = t - i / cps;
        const flash = age < 0.12;
        ctx.shadowBlur = flash ? 50 : 18;
        ctx.shadowColor = flash ? '#fff' : glowCol;
        ctx.fillStyle = flash ? '#fff' : color;
        const totalW = text.length * fontSize * 0.6;
        const charX = W / 2 - totalW / 2 + i * fontSize * 0.6 + fontSize * 0.3;
        ctx.fillText(text[i], charX, H / 2);
    }
    ctx.restore();
}

// ─── PIXEL ART: RETRO PC ────────────────────────────────────
function drawRetroPC(ctx, x, y, s, t) {
    ctx.fillStyle = '#777';
    ctx.fillRect(x - 14*s, y - 11*s, 28*s, 20*s);
    ctx.fillStyle = '#999';
    ctx.fillRect(x - 13*s, y - 10*s, 26*s, 18*s);
    ctx.fillStyle = '#444';
    ctx.fillRect(x - 11*s, y - 9*s, 22*s, 15*s);
    ctx.fillStyle = '#001a00';
    ctx.fillRect(x - 10*s, y - 8*s, 20*s, 13*s);
    ctx.fillStyle = '#0c0';
    ctx.font = `${Math.max(6, Math.floor(2.2*s))}px monospace`;
    const lines = ['C:\\>DIR', 'DEMO  EXE', 'README TXT', 'KEYGEN COM'];
    for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x - 9*s, y - 5*s + i * 3*s);
    ctx.fillStyle = '#666';
    ctx.fillRect(x - 5*s, y + 9*s, 10*s, 2*s);
    ctx.fillRect(x - 7*s, y + 11*s, 14*s, 1.5*s);
    ctx.fillStyle = Math.sin(t * 2) > 0 ? '#0f0' : '#040';
    ctx.fillRect(x + 9*s, y + 6*s, 1.5*s, 1.5*s);
    ctx.fillStyle = '#555';
    ctx.fillRect(x - 10*s, y + 14*s, 20*s, 3*s);
    ctx.fillStyle = '#666';
    for (let i = 0; i < 8; i++) {
        ctx.fillRect(x - 9*s + i * 2.3*s, y + 14.5*s, 1.8*s, 0.8*s);
        ctx.fillRect(x - 9*s + i * 2.3*s + 0.3*s, y + 15.8*s, 1.5*s, 0.8*s);
    }
}

function drawFloppy(ctx, x, y, s, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(-8*s, -9*s, 16*s, 18*s);
    ctx.fillStyle = '#888';
    ctx.fillRect(-3*s, -9*s, 6*s, 3.5*s);
    ctx.fillStyle = '#111';
    ctx.fillRect(-1*s, -9*s, 2*s, 2.5*s);
    ctx.fillStyle = '#ddd';
    ctx.fillRect(-6*s, 0, 12*s, 7*s);
    ctx.fillStyle = '#333';
    ctx.font = `${Math.max(6, Math.floor(2*s))}px monospace`;
    ctx.fillText('DEMO', -4*s, 4*s);
    ctx.fillStyle = '#c00';
    ctx.font = `${Math.max(5, Math.floor(1.5*s))}px monospace`;
    ctx.fillText('1.44MB', -4*s, 6*s);
    ctx.fillStyle = '#111';
    ctx.fillRect(5*s, -9*s, 2*s, 2*s);
    ctx.restore();
}

// ─── STORY TEXT ──────────────────────────────────────────────
const STORY_LINES = [
    '', '', '',
    'IT WAS 1995...',
    '',
    'YOUR FIRST PC:',
    'A 486 DX2-66 WITH 8MB RAM',
    'SOUNDBLASTER 16 WAS PURE MAGIC',
    '',
    '14.4K MODEM CONNECTED YOU',
    'TO THE BBS WORLD',
    'ANSI ART IN GLORIOUS 16 COLORS',
    '',
    'YOU TRADED DEMOS ON FLOPPIES',
    'FUTURE CREW... TRITON... ORANGE...',
    '',
    'SECOND REALITY BLEW YOUR MIND',
    '3D IN REAL TIME? IMPOSSIBLE!',
    '',
    'CODING THROUGH THE NIGHT',
    'PUSHING EVERY PIXEL',
    'EVERY CPU CYCLE COUNTED',
    '',
    '...THIRTY YEARS LATER...',
    '',
    'THE MACHINES DREAM IN CODE',
    'AI WRITES THE DEMOS',
    'BUT THE SPIRIT LIVES ON',
    '',
    'THIS IS FOR THE MIDNIGHT CODERS',
    'THE SCENE IS ETERNAL',
    '', '', '',
];

function renderStoryScroll(ctx, W, H, t) {
    const lineH = 34;
    const scrollSpeed = 50;
    const scrollOffset = t * scrollSpeed;
    const startY = H * 0.85;
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < STORY_LINES.length; i++) {
        const ly = startY + i * lineH - scrollOffset;
        if (ly < -lineH || ly > H + lineH) continue;
        const line = STORY_LINES[i];
        if (!line) continue;
        const fadeTop = smoothstep(H * 0.1, H * 0.25, ly);
        const fadeBot = smoothstep(H * 0.9, H * 0.75, ly);
        const alpha = Math.min(fadeTop, fadeBot);
        const isTitle = line.startsWith('IT WAS') || line.startsWith('...') || line === 'THE SCENE IS ETERNAL';
        ctx.globalAlpha = alpha;
        ctx.font = isTitle ? 'bold 30px monospace' : '22px monospace';
        ctx.fillStyle = isTitle ? '#fff' : '#cdf';
        ctx.shadowBlur = isTitle ? 15 : 0;
        ctx.shadowColor = isTitle ? '#48f' : 'transparent';
        ctx.fillText(line, W / 2, ly);
    }
    ctx.restore();
}

// ─── FIRE EFFECT ─────────────────────────────────────────────
let _fireData;
function renderFire(ctx, W, H, t, intensity = 1) {
    const step = 3;
    const fw = Math.ceil(W / step);
    const fh = Math.ceil(H / step);
    if (!_fireData || _fireData.length !== fw * fh) _fireData = new Float32Array(fw * fh);
    for (let x = 0; x < fw; x++) {
        _fireData[(fh - 1) * fw + x] = (Math.random() * 0.5 + 0.5) * intensity;
        _fireData[(fh - 2) * fw + x] = (Math.random() * 0.3 + 0.3) * intensity;
    }
    for (let y = 1; y < fh - 2; y++) {
        for (let x = 1; x < fw - 1; x++) {
            _fireData[y * fw + x] = (
                _fireData[(y+1)*fw + x-1] + _fireData[(y+1)*fw + x] +
                _fireData[(y+1)*fw + x+1] + _fireData[(y+2)*fw + x]
            ) / 4.04;
        }
    }
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;
    for (let fy = 0; fy < fh; fy++) {
        for (let fx = 0; fx < fw; fx++) {
            const v = clamp(_fireData[fy * fw + fx], 0, 1);
            const r = Math.floor(Math.min(255, v * 600));
            const g = Math.floor(Math.min(255, v * 200));
            const b = Math.floor(Math.min(255, v * 60));
            const px = fx * step, py = fy * step;
            for (let dy = 0; dy < step && py + dy < H; dy++) {
                for (let dx = 0; dx < step && px + dx < W; dx++) {
                    const pi = ((py + dy) * W + (px + dx)) * 4;
                    data[pi] = r; data[pi+1] = g; data[pi+2] = b; data[pi+3] = v > 0.01 ? 255 : 0;
                }
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);
}

// ─── METABALLS ──────────────────────────────────────────────
function renderMetaballs(ctx, W, H, t) {
    const step = 5;
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;
    const balls = [
        { x: W * 0.5 + Math.sin(t * 1.1) * W * 0.25, y: H * 0.5 + Math.cos(t * 0.9) * H * 0.2, r: 90 },
        { x: W * 0.5 + Math.cos(t * 0.8) * W * 0.3, y: H * 0.5 + Math.sin(t * 1.3) * H * 0.25, r: 70 },
        { x: W * 0.5 + Math.sin(t * 1.5 + 2) * W * 0.2, y: H * 0.5 + Math.cos(t * 1.1 + 1) * H * 0.3, r: 80 },
        { x: W * 0.5 + Math.cos(t * 0.6 + 3) * W * 0.35, y: H * 0.5 + Math.sin(t * 0.7 + 2) * H * 0.15, r: 60 },
        { x: W * 0.5 + Math.sin(t * 2.0) * W * 0.15, y: H * 0.5 + Math.cos(t * 1.7) * H * 0.35, r: 55 },
    ];
    for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
            let sum = 0;
            for (const b of balls) {
                const dx = x - b.x, dy = y - b.y;
                sum += (b.r * b.r) / (dx * dx + dy * dy + 1);
            }
            if (sum > 1.0) {
                const v = Math.min(sum - 1.0, 2.0) / 2.0;
                const hue = (sum * 2 + t) * Math.PI;
                const r = Math.floor((0.5 + 0.5 * Math.sin(hue)) * 255 * v);
                const g = Math.floor((0.5 + 0.5 * Math.sin(hue + 2.094)) * 255 * v);
                const b2 = Math.floor((0.5 + 0.5 * Math.sin(hue + 4.188)) * 255 * v);
                for (let dy = 0; dy < step && y + dy < H; dy++) {
                    for (let dx = 0; dx < step && x + dx < W; dx++) {
                        const pi = ((y + dy) * W + (x + dx)) * 4;
                        data[pi] = r; data[pi+1] = g; data[pi+2] = b2; data[pi+3] = 255;
                    }
                }
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);
}

// ─── COPPER BARS (Amiga-style) ──────────────────────────────
function renderCopperBars(ctx, W, H, t) {
    const numBars = 12;
    const barH = H / (numBars * 2.5);
    for (let i = 0; i < numBars; i++) {
        const baseY = H * 0.1 + (H * 0.8) * (i / numBars);
        const y = baseY + Math.sin(t * 2.5 + i * 0.55) * H * 0.06;
        const hue = (i * 30 + t * 80) % 360;
        for (let dy = 0; dy < barH; dy++) {
            const p = dy / barH;
            const bright = Math.sin(p * Math.PI);
            const a = bright * 0.6;
            ctx.fillStyle = `hsla(${hue},100%,${50 + bright * 30}%,${a})`;
            ctx.fillRect(0, y + dy, W, 1);
        }
    }
}

// ─── TWISTER (rotating vertical bars) ───────────────────────
function renderTwister(ctx, W, H, t) {
    const numSlices = Math.floor(H / 3);
    const barWidth = W * 0.25;
    const cx = W / 2;
    for (let i = 0; i < numSlices; i++) {
        const y = (i / numSlices) * H;
        const angle = t * 2 + i * 0.04;
        const xOff = Math.sin(angle) * barWidth;
        const width = Math.abs(Math.cos(angle)) * barWidth * 0.8 + 10;
        const hue = (i * 2 + t * 60) % 360;
        const bright = 40 + Math.abs(Math.cos(angle)) * 40;
        ctx.fillStyle = hsl(hue, 90, bright);
        ctx.fillRect(cx + xOff - width / 2, y, width, 4);
    }
}

// ─── TRON LIGHT CYCLES ──────────────────────────────────────
// Light cycle trails stored as path segments
let _tronTrails = [];
let _tronLastT = -1;

function initTronTrails() {
    _tronTrails = [];
    // Generate deterministic trails for 3 cycles
    const colors = ['#00e5ff', '#ff6600', '#cc00ff'];
    for (let c = 0; c < 3; c++) {
        const trail = { color: colors[c], points: [], speed: 80 + c * 20 };
        // Generate a long path with right-angle turns
        let x = 0.2 + c * 0.3, y = 0.5 + c * 0.15;
        let dx = 1, dy = 0;
        const seed = c * 1337;
        for (let s = 0; s < 60; s++) {
            const segLen = 0.05 + ((seed + s * 73) % 17) / 17 * 0.15;
            trail.points.push({ x, y });
            x += dx * segLen;
            y += dy * segLen;
            // Wrap within bounds
            x = ((x % 1) + 1) % 1;
            y = 0.1 + ((((y - 0.1) % 0.8) + 0.8) % 0.8);
            // Turn at right angles (deterministic)
            if ((seed + s * 37) % 3 === 0) {
                const tmp = dx;
                dx = (seed + s) % 2 === 0 ? -dy : dy;
                dy = (seed + s) % 2 === 0 ? tmp : -tmp;
            }
        }
        trail.points.push({ x, y });
        _tronTrails.push(trail);
    }
}

function renderTron(ctx, W, H, t) {
    // ── Horizon and ground grid ──
    const horizon = H * 0.38;

    // Sky - deep dark blue
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
    skyGrad.addColorStop(0, '#000008');
    skyGrad.addColorStop(1, '#000820');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizon);

    // Ground - dark with perspective grid
    const groundGrad = ctx.createLinearGradient(0, horizon, 0, H);
    groundGrad.addColorStop(0, '#001018');
    groundGrad.addColorStop(1, '#000008');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizon, W, H - horizon);

    // Glow line at horizon
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#00e5ff';
    ctx.strokeStyle = '#00a0cc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(W, horizon);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // ── Perspective grid on ground ──
    const vanX = W / 2, vanY = horizon;
    const gridSpacing = 50;
    const scrollZ = (t * 120) % gridSpacing;

    // Vertical lines (converge to vanishing point)
    ctx.lineWidth = 0.8;
    for (let i = -20; i <= 20; i++) {
        const baseX = vanX + i * gridSpacing;
        const p = Math.abs(i) / 20;
        ctx.strokeStyle = `rgba(0,180,220,${0.15 - p * 0.08})`;
        ctx.beginPath();
        ctx.moveTo(vanX, vanY);
        ctx.lineTo(baseX, H);
        ctx.stroke();
    }

    // Horizontal lines (perspective depth)
    for (let i = 0; i < 25; i++) {
        const z = (i * gridSpacing + scrollZ);
        const p = z / (25 * gridSpacing);
        const y = vanY + p * p * (H - vanY) * 2.5;
        if (y > H) continue;
        const a = 0.2 * (1 - p);
        ctx.strokeStyle = `rgba(0,180,220,${a})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }

    // ── Grid on sky (subtle wireframe mountains / structures) ──
    ctx.strokeStyle = 'rgba(0,120,180,0.08)';
    ctx.lineWidth = 0.5;
    for (let i = -8; i <= 8; i++) {
        const baseX = vanX + i * 80;
        ctx.beginPath();
        ctx.moveTo(vanX, vanY);
        ctx.lineTo(baseX, 0);
        ctx.stroke();
    }

    // ── Tron buildings / structures on horizon ──
    const buildingSeed = 42;
    for (let i = 0; i < 20; i++) {
        const bx = ((i * 137 + buildingSeed) % W);
        const bw = 8 + (i * 73 % 25);
        const bh = 20 + (i * 47 % 80);
        const dist = Math.abs(bx - W / 2) / (W / 2);
        const a = 0.15 * (1 - dist);
        ctx.fillStyle = `rgba(0,40,60,${a + 0.05})`;
        ctx.fillRect(bx - bw / 2, horizon - bh, bw, bh);
        // Glowing edges
        ctx.strokeStyle = `rgba(0,200,255,${a * 0.5})`;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bx - bw / 2, horizon - bh, bw, bh);
        // Window lights
        if (bh > 40) {
            ctx.fillStyle = `rgba(0,200,255,${a * 0.6})`;
            for (let wy = horizon - bh + 6; wy < horizon - 4; wy += 10) {
                for (let wx = bx - bw / 2 + 3; wx < bx + bw / 2 - 3; wx += 7) {
                    if ((wx + wy + i) % 3 === 0) ctx.fillRect(wx, wy, 3, 4);
                }
            }
        }
    }

    // ── Light cycle trails (3D projected onto ground plane) ──
    if (_tronTrails.length === 0) initTronTrails();

    for (const trail of _tronTrails) {
        const trailLen = trail.points.length;
        const headIdx = (t * 3.5) % trailLen;
        const visibleLen = Math.min(trailLen - 1, 15 + t * 0.5);

        ctx.shadowBlur = 12;
        ctx.shadowColor = trail.color;
        ctx.strokeStyle = trail.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        let started = false;
        for (let i = Math.max(0, Math.floor(headIdx - visibleLen)); i <= Math.floor(headIdx) && i < trailLen; i++) {
            const pt = trail.points[i];
            // Project to screen (perspective on ground plane)
            const gx = pt.x * W;
            const gz = pt.y; // depth
            const py = vanY + gz * gz * (H - vanY) * 2;
            const px = vanX + (gx - vanX) * gz * 1.5;
            if (py > H || py < vanY) continue;

            if (!started) { ctx.moveTo(px, py); started = true; }
            else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Draw cycle head (glowing dot)
        if (Math.floor(headIdx) < trailLen) {
            const hp = trail.points[Math.floor(headIdx)];
            const hgx = hp.x * W;
            const hgz = hp.y;
            const hpy = vanY + hgz * hgz * (H - vanY) * 2;
            const hpx = vanX + (hgx - vanX) * hgz * 1.5;
            if (hpy <= H && hpy >= vanY) {
                ctx.shadowBlur = 25;
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(hpx, hpy, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = trail.color;
                ctx.beginPath();
                ctx.arc(hpx, hpy, 6, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.shadowBlur = 0;
    }

    // ── Floating disc / ring in sky ──
    const discY = horizon * 0.4 + Math.sin(t * 0.3) * 20;
    const discRx = 80 + Math.sin(t * 0.5) * 15;
    const discRy = discRx * 0.3;
    ctx.strokeStyle = 'rgba(0,229,255,0.35)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#00e5ff';
    ctx.beginPath();
    ctx.ellipse(W / 2, discY, discRx, discRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(W / 2, discY, discRx * 0.6, discRy * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // ── Identity disc particles (rotating around the ring) ──
    for (let i = 0; i < 12; i++) {
        const angle = t * 1.5 + i * (Math.PI * 2 / 12);
        const px = W / 2 + Math.cos(angle) * discRx;
        const py = discY + Math.sin(angle) * discRy;
        ctx.fillStyle = `rgba(0,229,255,${0.5 + Math.sin(t * 3 + i) * 0.3})`;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    // ── "DIGITAL FRONTIER" text with glow ──
    if (t > 2 && t < 12) {
        const ta = smoothstep(2, 3.5, t) * smoothstep(12, 10, t);
        ctx.save();
        ctx.globalAlpha = ta;
        ctx.textAlign = 'center';
        ctx.font = `bold ${Math.min(48, W / 20)}px monospace`;
        ctx.shadowBlur = 30;
        ctx.shadowColor = '#00e5ff';
        ctx.fillStyle = '#00e5ff';
        ctx.fillText('THE DIGITAL FRONTIER', W / 2, horizon * 0.75);
        ctx.font = `${Math.min(20, W / 50)}px monospace`;
        ctx.fillStyle = '#0088aa';
        ctx.shadowBlur = 15;
        ctx.fillText('I TRIED TO PICTURE CLUSTERS OF INFORMATION', W / 2, horizon * 0.75 + 35);
        ctx.fillText('AS THEY MOVED THROUGH THE COMPUTER', W / 2, horizon * 0.75 + 58);
        ctx.restore();
    }
}

// ─── PARALLAX LANDSCAPE ─────────────────────────────────────
function renderLandscape(ctx, W, H, t) {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.6);
    sky.addColorStop(0, '#000020');
    sky.addColorStop(0.4, '#100030');
    sky.addColorStop(0.7, '#200040');
    sky.addColorStop(1, '#400060');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars in sky
    for (let i = 0; i < 100; i++) {
        const sx = (i * 97 + 13) % W;
        const sy = (i * 53 + 7) % (H * 0.5);
        const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = `rgba(255,255,255,${twinkle * 0.6})`;
        ctx.fillRect(sx, sy, 1.5, 1.5);
    }

    // 3 parallax mountain layers
    const layers = [
        { y: 0.55, speed: 0.1, color: '#1a0030', height: 0.12 },
        { y: 0.62, speed: 0.25, color: '#2a0050', height: 0.10 },
        { y: 0.68, speed: 0.5, color: '#3a0070', height: 0.08 },
    ];
    for (const l of layers) {
        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 4) {
            const mh = Math.sin((x + t * l.speed * 100) * 0.008) * H * l.height
                     + Math.sin((x + t * l.speed * 100) * 0.015) * H * l.height * 0.5
                     + Math.sin((x + t * l.speed * 100) * 0.003) * H * l.height * 1.5;
            ctx.lineTo(x, H * l.y - mh);
        }
        ctx.lineTo(W, H);
        ctx.fill();
    }

    // Ground with grid
    const groundY = H * 0.72;
    ctx.fillStyle = '#200040';
    ctx.fillRect(0, groundY, W, H - groundY);
    // Perspective grid
    ctx.strokeStyle = 'rgba(255,0,255,0.2)';
    ctx.lineWidth = 1;
    const gridSpacing = 60;
    const scrollOff = (t * 80) % gridSpacing;
    // Horizontal lines
    for (let i = 0; i < 15; i++) {
        const p = i / 15;
        const y = groundY + p * p * (H - groundY);
        ctx.globalAlpha = 0.15 + p * 0.3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }
    // Vertical lines (perspective)
    ctx.globalAlpha = 0.25;
    for (let i = -10; i < 20; i++) {
        const baseX = (i * gridSpacing - scrollOff);
        ctx.beginPath();
        ctx.moveTo(W / 2 + (baseX - W / 2) * 0.1, groundY);
        ctx.lineTo(baseX, H);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

// ─── WIREFRAME TORUS ────────────────────────────────────────
function renderTorus(ctx, cx, cy, t, R, r, color) {
    R = R || 120;
    r = r || 45;
    const fl = 500;
    const segsR = 20, segsr = 12;
    const cA = Math.cos(t * 0.7), sA = Math.sin(t * 0.7);
    const cB = Math.cos(t * 0.5), sB = Math.sin(t * 0.5);
    const points = [];
    for (let i = 0; i < segsR; i++) {
        const theta = (i / segsR) * Math.PI * 2;
        for (let j = 0; j < segsr; j++) {
            const phi = (j / segsr) * Math.PI * 2;
            let x = (R + r * Math.cos(phi)) * Math.cos(theta);
            let y = (R + r * Math.cos(phi)) * Math.sin(theta);
            let z = r * Math.sin(phi);
            // Rotate
            const y1 = y * cA - z * sA, z1 = y * sA + z * cA;
            const x1 = x * cB + z1 * sB, z2 = -x * sB + z1 * cB;
            const s = fl / (fl + z2);
            points.push({ sx: cx + x1 * s, sy: cy + y1 * s, z: z2, i, j });
        }
    }
    ctx.strokeStyle = color || '#ff00ff';
    ctx.lineWidth = 1.2;
    ctx.shadowBlur = 8;
    ctx.shadowColor = color || '#ff00ff';
    ctx.globalAlpha = 0.7;
    // Draw rings
    for (let i = 0; i < segsR; i++) {
        ctx.beginPath();
        for (let j = 0; j <= segsr; j++) {
            const p = points[i * segsr + (j % segsr)];
            j === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
    }
    // Draw cross sections
    for (let j = 0; j < segsr; j++) {
        ctx.beginPath();
        for (let i = 0; i <= segsR; i++) {
            const p = points[(i % segsR) * segsr + j];
            i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
}

// ─── PARTICLE EXPLOSION ─────────────────────────────────────
let _particles = [];
function initParticles(n, W, H) {
    _particles = [];
    for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 200;
        _particles.push({
            x: W / 2, y: H / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0.5 + Math.random() * 2.5,
            hue: Math.random() * 360,
            size: 1 + Math.random() * 3,
        });
    }
}

function renderParticles(ctx, W, H, t, dt) {
    for (const p of _particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 30 * dt; // gravity
        p.life -= dt;
        if (p.life <= 0) continue;
        const a = Math.min(1, p.life);
        ctx.fillStyle = `hsla(${p.hue},100%,60%,${a})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    }
}

// ─── ASCII MORPH — Characters form 2D & 3D shapes ──────────
// Signature effect: ASCII characters morph between flat shapes
// AND a real-time 3D rotating cube/sphere projected to 2D
const ASCII_CHARS = '@#W$%&?!+;:,.';
const ASCII_N = 300;

// ── 2D shape generators (all return n points in 0..1 space) ──

function makeSkullPoints(n) {
    const pts = [];
    for (let i = 0; i < n * 0.55; i++) {
        const a = (i / (n * 0.55)) * Math.PI * 2;
        const r = a > Math.PI ? 0.22 + Math.sin(a * 3) * 0.04 : 0.28;
        pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.44 + Math.sin(a) * r * 1.1 });
    }
    for (let i = 0; i < n * 0.12; i++) {
        const a = (i / (n * 0.12)) * Math.PI * 2;
        pts.push({ x: 0.42 + Math.cos(a) * 0.06, y: 0.38 + Math.sin(a) * 0.06 });
    }
    for (let i = 0; i < n * 0.12; i++) {
        const a = (i / (n * 0.12)) * Math.PI * 2;
        pts.push({ x: 0.58 + Math.cos(a) * 0.06, y: 0.38 + Math.sin(a) * 0.06 });
    }
    // Nose
    for (let i = 0; i < n * 0.06; i++) {
        const a = (i / (n * 0.06)) * Math.PI * 2;
        pts.push({ x: 0.5 + Math.cos(a) * 0.025, y: 0.48 + Math.sin(a) * 0.03 });
    }
    // Teeth
    for (let i = 0; i < n * 0.08; i++) {
        const p = i / (n * 0.08);
        pts.push({ x: 0.4 + p * 0.2, y: 0.58 + ((i % 2) * 0.015) });
    }
    while (pts.length < n) {
        const j = pts.length;
        pts.push({ x: 0.5 + Math.sin(j * 2.3) * 0.03, y: 0.56 + (j % 3) * 0.01 });
    }
    return pts;
}

function makeFloppyPoints(n) {
    const pts = [];
    const m = 0.18;
    const perSide = Math.floor(n * 0.45);
    for (let i = 0; i < perSide; i++) {
        const p = i / perSide;
        const side = Math.floor(p * 4);
        const sp = (p * 4) % 1;
        switch(side) {
            case 0: pts.push({ x: m + sp * (1 - 2*m), y: m }); break;
            case 1: pts.push({ x: 1-m, y: m + sp * (1 - 2*m) }); break;
            case 2: pts.push({ x: 1-m - sp * (1 - 2*m), y: 1-m }); break;
            case 3: pts.push({ x: m, y: 1-m - sp * (1 - 2*m) }); break;
        }
    }
    for (let i = 0; i < n * 0.15; i++) {
        const p = i / (n * 0.15);
        pts.push({ x: 0.38 + p * 0.24, y: m + 0.02 + (i % 3) * 0.05 });
    }
    for (let i = 0; i < n * 0.1; i++) {
        const p = i / (n * 0.1);
        pts.push({ x: 0.48 + (i % 2) * 0.04, y: m + 0.01 + p * 0.08 });
    }
    while (pts.length < n) {
        const j = pts.length;
        pts.push({ x: 0.32 + (j * 17 % 100) / 100 * 0.36, y: 0.55 + (j * 31 % 100) / 100 * 0.18 });
    }
    return pts;
}

function makeStarPoints(n) {
    const pts = [];
    const spikes = 5;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const spike = Math.floor((i / n) * spikes * 2);
        const r = spike % 2 === 0 ? 0.33 : 0.14;
        pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r * 1.05 });
    }
    return pts;
}

// ── 3D shape generators → project to 2D at given time ──

function make3DCubePoints(n, t) {
    const pts = [];
    const fl = 3.5;
    const aX = t * 0.8, aY = t * 0.6, aZ = t * 0.3;
    const cX = Math.cos(aX), sX = Math.sin(aX);
    const cY = Math.cos(aY), sY = Math.sin(aY);
    const cZ = Math.cos(aZ), sZ = Math.sin(aZ);
    // Distribute points along edges of a cube
    const edgePts = 12; // points per edge
    const edges = [
        [[-1,-1,-1],[1,-1,-1]], [[1,-1,-1],[1,1,-1]], [[1,1,-1],[-1,1,-1]], [[-1,1,-1],[-1,-1,-1]],
        [[-1,-1,1],[1,-1,1]], [[1,-1,1],[1,1,1]], [[1,1,1],[-1,1,1]], [[-1,1,1],[-1,-1,1]],
        [[-1,-1,-1],[-1,-1,1]], [[1,-1,-1],[1,-1,1]], [[1,1,-1],[1,1,1]], [[-1,1,-1],[-1,1,1]],
    ];
    let idx = 0;
    for (const [a, b] of edges) {
        for (let i = 0; i < edgePts && idx < n; i++, idx++) {
            const p = i / edgePts;
            let x = a[0] + (b[0] - a[0]) * p;
            let y = a[1] + (b[1] - a[1]) * p;
            let z = a[2] + (b[2] - a[2]) * p;
            // Rotate
            let y1 = y*cX - z*sX, z1 = y*sX + z*cX;
            let x2 = x*cY + z1*sY, z2 = -x*sY + z1*cY;
            let x3 = x2*cZ - y1*sZ, y3 = x2*sZ + y1*cZ;
            const s = fl / (fl + z2);
            pts.push({ x: 0.5 + x3 * s * 0.22, y: 0.5 + y3 * s * 0.22 });
        }
    }
    // Fill remaining with face-center points
    while (pts.length < n) {
        const j = pts.length;
        const face = j % 6;
        let x = (((j * 17) % 100) / 50 - 1) * 0.8;
        let y = (((j * 31) % 100) / 50 - 1) * 0.8;
        let z = 0;
        switch(face) {
            case 0: z = -1; break;
            case 1: z = 1; break;
            case 2: z = x; x = -1; break;
            case 3: z = x; x = 1; break;
            case 4: z = y; y = -1; break;
            case 5: z = y; y = 1; break;
        }
        let y1 = y*cX - z*sX, z1 = y*sX + z*cX;
        let x2 = x*cY + z1*sY, z2 = -x*sY + z1*cY;
        let x3 = x2*cZ - y1*sZ, y3 = x2*sZ + y1*cZ;
        const s = fl / (fl + z2);
        pts.push({ x: 0.5 + x3 * s * 0.22, y: 0.5 + y3 * s * 0.22 });
    }
    return pts;
}

function make3DSpherePoints(n, t) {
    const pts = [];
    const fl = 3.5;
    const aX = t * 0.5, aY = t * 0.7;
    const cX = Math.cos(aX), sX = Math.sin(aX);
    const cY = Math.cos(aY), sY = Math.sin(aY);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
        const yy = 1 - (i / (n - 1)) * 2;
        const r0 = Math.sqrt(1 - yy * yy);
        const theta = goldenAngle * i;
        let x = r0 * Math.cos(theta);
        let y = yy;
        let z = r0 * Math.sin(theta);
        // Rotate
        let y1 = y*cX - z*sX, z1 = y*sX + z*cX;
        let x2 = x*cY + z1*sY, z2 = -x*sY + z1*cY;
        const s = fl / (fl + z2);
        pts.push({ x: 0.5 + x2 * s * 0.25, y: 0.5 + y1 * s * 0.25 });
    }
    return pts;
}

function make3DTorusPoints(n, t) {
    const pts = [];
    const fl = 4;
    const aX = t * 0.6, aY = t * 0.4;
    const cA = Math.cos(aX), sA = Math.sin(aX);
    const cB = Math.cos(aY), sB = Math.sin(aY);
    const R = 0.7, r = 0.3;
    const segsR = Math.ceil(Math.sqrt(n * 1.5));
    const segsr = Math.ceil(n / segsR);
    let idx = 0;
    for (let i = 0; i < segsR && idx < n; i++) {
        const theta = (i / segsR) * Math.PI * 2;
        for (let j = 0; j < segsr && idx < n; j++, idx++) {
            const phi = (j / segsr) * Math.PI * 2;
            let x = (R + r * Math.cos(phi)) * Math.cos(theta);
            let y = (R + r * Math.cos(phi)) * Math.sin(theta);
            let z = r * Math.sin(phi);
            const y1 = y*cA - z*sA, z1 = y*sA + z*cA;
            const x1 = x*cB + z1*sB, z2 = -x*sB + z1*cB;
            const s = fl / (fl + z2);
            pts.push({ x: 0.5 + x1 * s * 0.22, y: 0.5 + y1 * s * 0.22 });
        }
    }
    while (pts.length < n) pts.push(pts[pts.length % (pts.length || 1)]);
    return pts;
}

// ── ASCII Morph state ──
let _asciiShapes2D = [];
let _asciiParticles = [];
let _asciiPrevShape = -1;

function initAsciiMorph(n) {
    // 2D shapes (computed once)
    _asciiShapes2D = [
        makeSkullPoints(n),
        makeFloppyPoints(n),
        makeStarPoints(n),
    ];
    _asciiParticles = [];
    for (let i = 0; i < n; i++) {
        _asciiParticles.push({
            x: 0.5, y: 0.5,
            char: ASCII_CHARS[i % ASCII_CHARS.length],
            hue: (i / n) * 360,
        });
    }
}

function renderAsciiMorph(ctx, W, H, t) {
    const n = _asciiParticles.length;
    if (n === 0) { initAsciiMorph(ASCII_N); return; }

    // Shape sequence: skull, 3D-cube, floppy, 3D-sphere, star, 3D-torus
    const shapeDur = 2.5;
    const morphDur = 0.8;
    const shapeOrder = ['skull', 'cube3d', 'floppy', 'sphere3d', 'star', 'torus3d'];
    const totalShapes = shapeOrder.length;
    const cycleLen = shapeDur * totalShapes;
    const ct = t % cycleLen;
    const shapeIdx = Math.floor(ct / shapeDur) % totalShapes;
    const nextIdx = (shapeIdx + 1) % totalShapes;
    const shapeT = ct % shapeDur;
    const morphProgress = shapeT > (shapeDur - morphDur)
        ? (shapeT - (shapeDur - morphDur)) / morphDur : 0;
    const mp = easeInOut(clamp(morphProgress, 0, 1));

    // Get current and next point sets
    function getShape(name) {
        switch(name) {
            case 'skull':    return _asciiShapes2D[0];
            case 'floppy':   return _asciiShapes2D[1];
            case 'star':     return _asciiShapes2D[2];
            case 'cube3d':   return make3DCubePoints(n, t);
            case 'sphere3d': return make3DSpherePoints(n, t);
            case 'torus3d':  return make3DTorusPoints(n, t);
        }
    }

    const current = getShape(shapeOrder[shapeIdx]);
    const next = getShape(shapeOrder[nextIdx]);
    const is3D = shapeOrder[shapeIdx].endsWith('3d');
    const names = { skull: 'SKULL', cube3d: '3D CUBE', floppy: 'FLOPPY DISK', sphere3d: '3D SPHERE', star: 'STAR', torus3d: '3D TORUS' };

    const fontSize = Math.max(10, Math.min(16, Math.floor(W / 75)));
    ctx.font = `bold ${fontSize}px monospace`;

    // Sort by depth hint for 3D shapes (index-based approximation)
    const indices = [];
    for (let i = 0; i < n; i++) indices.push(i);

    for (const i of indices) {
        const p = _asciiParticles[i];
        const cx = current[i] ? current[i].x : 0.5;
        const cy = current[i] ? current[i].y : 0.5;
        const nx = next[i] ? next[i].x : 0.5;
        const ny = next[i] ? next[i].y : 0.5;
        p.x = lerp(cx, nx, mp);
        p.y = lerp(cy, ny, mp);

        const sx = p.x * W;
        const sy = p.y * H;
        if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;

        const hue = (p.hue + t * 35) % 360;
        const pulse = 0.65 + 0.35 * Math.sin(t * 3 + i * 0.12);

        // Pick character: denser chars for "closer" points in 3D
        if (is3D || mp > 0) {
            const charIdx = Math.floor((i + t * 15) % ASCII_CHARS.length);
            p.char = ASCII_CHARS[charIdx];
        }

        ctx.fillStyle = `hsla(${hue},100%,65%,${pulse})`;
        ctx.shadowBlur = 5;
        ctx.shadowColor = `hsl(${hue},100%,50%)`;
        ctx.fillText(p.char, sx, sy);
    }
    ctx.shadowBlur = 0;

    // Shape label
    const nameAlpha = morphProgress === 0 ? smoothstep(0, 0.4, shapeT) : (1 - mp);
    ctx.save();
    ctx.globalAlpha = nameAlpha * 0.7;
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.min(40, W / 22)}px monospace`;
    ctx.shadowBlur = 20;
    ctx.shadowColor = is3D ? '#ff00ff' : '#0ff';
    ctx.fillStyle = is3D ? '#ff00ff' : '#0ff';
    ctx.fillText(names[shapeOrder[shapeIdx]], W / 2, H * 0.92);
    ctx.restore();
}

// ─── VIGNETTE / CREDITS ──────────────────────────────────────
function renderVignette(ctx, cx, cy, innerR, outerR) {
    const grd = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grd.addColorStop(0, 'rgba(0,0,0,0.85)');
    grd.addColorStop(0.65, 'rgba(0,0,0,0.4)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, outerR * 2);
}

const CREDITS = [
    { text: 'DIGITAL DREAMS', size: 44, color: '#fff', glow: '#08f' },
    { text: 'AN AI DEMOSCENE PRODUCTION', size: 20, color: '#aaa', glow: '' },
    { text: '', size: 20 },
    { text: 'CODE  VISUALS  DESIGN', size: 16, color: '#888', glow: '' },
    { text: 'CLAUDE CODE (ANTHROPIC)', size: 24, color: '#0ff', glow: '#0ff' },
    { text: 'MODEL: CLAUDE OPUS 4.6', size: 14, color: '#088', glow: '' },
    { text: '', size: 20 },
    { text: 'MUSIC ENGINE', size: 16, color: '#888', glow: '' },
    { text: 'STRUDEL.CC', size: 24, color: '#f0f', glow: '#f0f' },
    { text: '', size: 20 },
    { text: 'LOCAL MODEL EXPERIMENT', size: 16, color: '#888', glow: '' },
    { text: 'QWEN 3.5 VIA OLLAMA', size: 24, color: '#ff0', glow: '#ff0' },
    { text: '', size: 20 },
    { text: 'GREETINGS TO', size: 16, color: '#888', glow: '' },
    { text: 'FUTURE CREW . TRITON . ORANGE', size: 20, color: '#0f0', glow: '#0f0' },
    { text: 'FARBRAUSCH . CONSPIRACY . RGBA', size: 20, color: '#0f0', glow: '#0f0' },
    { text: 'AND ALL DEMOSCENE LEGENDS', size: 18, color: '#8f8', glow: '' },
    { text: '', size: 20 },
    { text: 'REMEMBERING THE DOS ERA', size: 16, color: '#888', glow: '' },
    { text: 'FILE MANAGERS . SHOOTERS . RPGS', size: 18, color: '#aaf', glow: '' },
    { text: 'PLATFORMERS . RACERS . PUZZLES', size: 18, color: '#aaf', glow: '' },
    { text: 'AND EVERY GAME THAT SHAPED US', size: 16, color: '#88a', glow: '' },
    { text: '', size: 20 },
    { text: '- - - - -', size: 20, color: '#444', glow: '' },
    { text: '', size: 20 },
    { text: 'THE SCENE IS FOREVER', size: 32, color: '#fff', glow: '#f08' },
    { text: '2026', size: 48, color: '#fff', glow: '#08f' },
];

function renderCredits(ctx, W, H, t) {
    const lineH = 36;
    const scrollSpeed = 32;
    const scrollOffset = t * scrollSpeed;
    const startY = H * 0.9;
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < CREDITS.length; i++) {
        const c = CREDITS[i];
        const ly = startY + i * lineH - scrollOffset;
        if (ly < -50 || ly > H + 50 || !c.text) continue;
        const fadeTop = smoothstep(H * 0.05, H * 0.2, ly);
        const fadeBot = smoothstep(H * 0.95, H * 0.8, ly);
        ctx.globalAlpha = Math.min(fadeTop, fadeBot);
        ctx.font = `bold ${c.size}px monospace`;
        ctx.fillStyle = c.color || '#fff';
        ctx.shadowBlur = c.glow ? 20 : 0;
        ctx.shadowColor = c.glow || 'transparent';
        ctx.fillText(c.text, W / 2, ly);
    }
    ctx.restore();
}

// ═══════════════════════════════════════════════════════════════
// SCENE COMPOSITIONS
// ═══════════════════════════════════════════════════════════════
const GREETINGS_TEXT = '    GREETINGS TO ALL DEMOSCENERS! . FUTURE CREW . TRITON . ORANGE . FARBRAUSCH . CONSPIRACY . RGBA . STILL PUSHING PIXELS IN 2026 .     ';
const SCROLLER_TEXT  = '    HELLO FROM THE AI DEMOSCENE . CRAFTED BY CLAUDE CODE . MUSIC BY STRUDEL.CC . LOCAL LLM: QWEN 3.5 VIA OLLAMA . THE SCENE LIVES ON! .     ';
const GAMES_TEXT     = '    REMEMBER THESE? . LATE NIGHTS WITH NO SLEEP . SAVING TO FLOPPY EVERY 5 MINUTES . 640K OUGHT TO BE ENOUGH . IRQ 7 CONFLICTS WERE REAL . AUTOEXEC.BAT WAS YOUR BEST FRIEND .     ';

function sceneBoot(ctx, W, H, t, dt) {
    renderBoot(ctx, W, H, t);
}

function sceneCommander(ctx, W, H, t, dt) {
    renderCommander(ctx, W, H, t);
}

function sceneStarfield(ctx, W, H, t, dt) {
    renderRasterBars(ctx, W, H, t, 0.12);
    renderStarfield(ctx, W, H, t, dt, 1.2);
    renderStoryScroll(ctx, W, H, t);
    const floppyX = W * 0.85 + Math.sin(t * 0.5) * W * 0.05;
    const floppyY = H * 0.3 + Math.sin(t * 0.7) * 30;
    const floppyAlpha = smoothstep(2, 4, t) * smoothstep(17, 15, t);
    ctx.globalAlpha = floppyAlpha;
    drawFloppy(ctx, floppyX, floppyY, 5, Math.sin(t * 0.3) * 0.15);
    ctx.globalAlpha = 1;
}

function sceneGames(ctx, W, H, t, dt) {
    const vDur = 4;
    const vi = Math.min(3, Math.floor(t / vDur));
    const vt = t - vi * vDur;
    switch (vi) {
        case 0: renderSpaceShooter(ctx, W, H, vt); break;
        case 1: renderPlatformer(ctx, W, H, vt); break;
        case 2: renderTextAdventure(ctx, W, H, vt); break;
        case 3: renderRacing(ctx, W, H, vt); break;
    }
    // Title label
    const titles = ['SPACE WARS', 'JUMP QUEST', 'DARK DUNGEON', 'TURBO RACER'];
    const ta = smoothstep(0, 0.4, vt) * smoothstep(vDur, vDur - 0.4, vt);
    ctx.save();
    ctx.globalAlpha = ta * 0.8;
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px monospace';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fff';
    ctx.fillStyle = '#fff';
    ctx.fillText(titles[vi], W / 2, H - 15);
    ctx.restore();
    // Scene scroller
    renderSineScroller(ctx, W, H, t, GAMES_TEXT, { y: H - 45, fontSize: 20, color1: '#ff8800', color2: '#00ff88' });
    // Fade between vignettes
    const fadeOut = smoothstep(vDur - 0.25, vDur, vt);
    if (fadeOut > 0 && vi < 3) {
        ctx.fillStyle = `rgba(0,0,0,${fadeOut})`;
        ctx.fillRect(0, 0, W, H);
    }
}

function sceneCoding(ctx, W, H, t, dt) {
    renderTron(ctx, W, H, t);
}

function scenePlasma(ctx, W, H, t, dt) {
    renderPlasma(ctx, W, H, t, 100);
    renderStarfield(ctx, W, H, t, dt, 0.6);
    renderVignette(ctx, W/2, H/2, 40, Math.min(W, H) * 0.4);
    renderCube(ctx, W, H, t);
    const sx = W/2 + Math.cos(t * 0.5) * W * 0.25;
    const sy = H/2 + Math.sin(t * 0.5) * H * 0.15;
    renderDotSphere(ctx, sx, sy, 60, t, 120);
    renderSineScroller(ctx, W, H, t, GREETINGS_TEXT);
}

function sceneMetaballs(ctx, W, H, t, dt) {
    renderMetaballs(ctx, W, H, t);
    renderCopperBars(ctx, W, H, t);
    renderTorus(ctx, W / 2, H / 2, t, 100, 35, '#ff00ff');
    renderSineScroller(ctx, W, H, t, GREETINGS_TEXT, { color1: '#ff0088', color2: '#00ffff' });
}

function sceneTunnel(ctx, W, H, t, dt) {
    renderTunnel(ctx, W, H, t);
    renderRasterBars(ctx, W, H, t, 0.2);
    const pcX = W * 0.15 + Math.sin(t * 0.4) * W * 0.06;
    const pcY = H * 0.25 + Math.cos(t * 0.55) * 25;
    const pcAlpha = smoothstep(1, 3, t) * smoothstep(13, 11, t);
    ctx.globalAlpha = pcAlpha;
    drawRetroPC(ctx, pcX, pcY, 4.5, t);
    ctx.globalAlpha = 1;
    renderSineScroller(ctx, W, H, t, SCROLLER_TEXT, { color1: '#ff8800', color2: '#ff00ff' });
}

function sceneTwister(ctx, W, H, t, dt) {
    renderLandscape(ctx, W, H, t);
    renderTwister(ctx, W, H, t);
    // Floating dot sphere
    const sx = W * 0.8 + Math.sin(t * 0.6) * W * 0.08;
    const sy = H * 0.25 + Math.cos(t * 0.8) * H * 0.1;
    renderDotSphere(ctx, sx, sy, 50, t, 100);
    renderSineScroller(ctx, W, H, t, SCROLLER_TEXT, { color1: '#ff00ff', color2: '#8800ff' });
}

function sceneAsciiMorph(ctx, W, H, t, dt) {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);
    // Very subtle starfield background
    renderStarfield(ctx, W, H, t, dt, 0.2);
    renderAsciiMorph(ctx, W, H, t);
    renderSineScroller(ctx, W, H, t, SCROLLER_TEXT, { y: H - 30, fontSize: 18, color1: '#00ffff', color2: '#ff00ff' });
}

function sceneMatrix(ctx, W, H, t, dt) {
    if (t < 7) {
        renderMatrixRain(ctx, W, H, t, dt);
        if (t > 1.5) renderBigText(ctx, W, H, t - 1.5, 'DEMO OR DIE', '#0f0', '#0f0');
        if (t > 4) {
            ctx.globalAlpha = smoothstep(4, 5, t);
            renderBigText(ctx, W, H * 1.3, t - 4, 'THE SCENE LIVES', '#0a0', '#080');
            ctx.globalAlpha = 1;
        }
    } else {
        renderRotozoom(ctx, W, H, t);
        // Subtle overlay
        ctx.globalAlpha = 0.15;
        renderMatrixRain(ctx, W, H, t, dt);
        ctx.globalAlpha = 1;
        renderSineScroller(ctx, W, H, t, GREETINGS_TEXT, { color1: '#00ff88', color2: '#8800ff' });
    }
}

function sceneFinale(ctx, W, H, t, dt) {
    if (t < 8) {
        // Epic buildup: fire + metaballs + particles
        renderFire(ctx, W, H, t, 0.7);
        ctx.globalAlpha = 0.25;
        renderPlasma(ctx, W, H, t, 80);
        ctx.globalAlpha = 1;
        renderStarfield(ctx, W, H, t, dt, 2.5);
        renderCube(ctx, W, H, t * 1.5, { size: 180 + Math.sin(t) * 40, color: '#ff00ff', glow: 35 });
        renderTorus(ctx, W / 2, H / 2 + 50, t * 1.2, 250, 70, '#0088ff');
        renderDotSphere(ctx, W/2, H/2, 200 + Math.sin(t * 0.5) * 50, t, 300);
        renderRasterBars(ctx, W, H, t, 0.25);
        renderCopperBars(ctx, W, H, t);
        // Big title flash at start
        if (t < 3) {
            const ta = smoothstep(0.5, 1.5, t) * smoothstep(3, 2, t);
            ctx.globalAlpha = ta;
            renderBigText(ctx, W, H, t, 'DIGITAL DREAMS', '#fff', '#08f');
            ctx.globalAlpha = 1;
        }
    } else {
        renderStarfield(ctx, W, H, t, dt, 0.4);
        ctx.globalAlpha = 0.15;
        renderPlasma(ctx, W, H, t, 60);
        ctx.globalAlpha = 1;
        renderCube(ctx, W, H, t, { cx: W * 0.85, cy: H * 0.2, size: 60, color: '#0088ff', glow: 15 });
        renderDotSphere(ctx, W * 0.15, H * 0.25, 40, t, 80);
        renderTorus(ctx, W * 0.5, H * 0.85, t, 40, 15, '#ff00ff');
        renderCredits(ctx, W, H, t - 8);
    }
    // Fade to black for loop
    if (t > 36) {
        const fp = clamp((t - 36) / 3, 0, 1);
        ctx.fillStyle = `rgba(0,0,0,${fp})`;
        ctx.fillRect(0, 0, W, H);
    }
}

// ═══════════════════════════════════════════════════════════════
// SCENE SEQUENCE
// ═══════════════════════════════════════════════════════════════
// ─── INIT / RESIZE ──────────────────────────────────────────
function initAllEffects(W, H) {
    initStarfield(800);
    initTunnel(W, H);
    initMatrix(W, H);
    initParticles(300, W, H);
    initAsciiMorph(200);
    initTronTrails();
}

function onDemoResize(W, H) {
    initTunnel(W, H);
}

const SCENES = [
    { name: 'BOOT',      duration: 10000,  render: sceneBoot,      transition: { type: 'flash', duration: 1000 } },
    { name: 'COMMANDER', duration: 13000,  render: sceneCommander, transition: { type: 'nc', duration: 2500 } },
    { name: 'STARFIELD', duration: 20000,  render: sceneStarfield, transition: { type: 'nc', duration: 2500 } },
    { name: 'GAMES',     duration: 17000,  render: sceneGames,     transition: { type: 'nc', duration: 2500 } },
    { name: 'TRON',      duration: 15000,  render: sceneCoding,    transition: { type: 'glitch', duration: 1500 } },
    { name: 'PLASMA',    duration: 18000,  render: scenePlasma,    transition: { type: 'nc', duration: 2500 } },
    { name: 'METABALLS', duration: 14000,  render: sceneMetaballs, transition: { type: 'nc', duration: 2500 } },
    { name: 'TUNNEL',    duration: 15000,  render: sceneTunnel,    transition: { type: 'nc', duration: 2500 } },
    { name: 'TWISTER',   duration: 14000,  render: sceneTwister,   transition: { type: 'glitch', duration: 1200 } },
    { name: 'ASCIIMORPH',duration: 16000,  render: sceneAsciiMorph, transition: { type: 'nc', duration: 2500 } },
    { name: 'MATRIX',    duration: 14000,  render: sceneMatrix,    transition: { type: 'nc', duration: 2500 } },
    { name: 'FINALE',    duration: 40000,  render: sceneFinale,    transition: { type: 'fade', duration: 2000 } },
];

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════
function initAllEffects(W, H) {
    initStarfield(800);
    initTunnel(W, H);
}

function onDemoResize(W, H) {
    initTunnel(W, H);
    _matrixCanvas = null;
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        if (Timer.time >= _totalDuration - 1000) {
            Timer.time = 0;
            initStarfield(800);
            _matrixCanvas = null;
        } else {
            Timer.paused = !Timer.paused;
        }
    }
    if (e.code === 'ArrowRight') Timer.time += 5000;
    if (e.code === 'ArrowLeft') Timer.time = Math.max(0, Timer.time - 5000);
});
