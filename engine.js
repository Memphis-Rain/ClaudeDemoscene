// ═══════════════════════════════════════════════════════════════
// ENGINE.JS — Demoscene Engine Core v2
// Timer, scene state machine, transitions, CRT post-processing
// ═══════════════════════════════════════════════════════════════
'use strict';

// ─── TIMER ───────────────────────────────────────────────────
const Timer = {
    time: 0,
    delta: 0,
    paused: false,
    speed: 1.0,
    _last: -1,
    update(ts) {
        if (this._last < 0) { this._last = ts; this.delta = 0; return; }
        const raw = ts - this._last;
        this._last = ts;
        this.delta = this.paused ? 0 : raw * this.speed;
        this.time += this.delta;
    },
    get t() { return this.time / 1000; },
    get dt() { return this.delta / 1000; }
};

// ─── UTILITIES ───────────────────────────────────────────────
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function easeInOut(t) { return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; }
function easeOut(t) { return 1 - (1-t)*(1-t); }
function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}
function hsl(h, s, l) {
    return `hsl(${h % 360},${s}%,${l}%)`;
}

// ─── SCENE TIMELINE ──────────────────────────────────────────
let _timeline = [];
let _totalDuration = 0;

function buildTimeline() {
    _timeline = [];
    let t = 0;
    for (const s of SCENES) {
        _timeline.push({ scene: s, startMs: t, endMs: t + s.duration });
        t += s.duration;
    }
    _totalDuration = t;
}

function getSceneIndex(timeMs) {
    for (let i = _timeline.length - 1; i >= 0; i--) {
        if (timeMs >= _timeline[i].startMs) return i;
    }
    return 0;
}

// ─── TRANSITION OVERLAY ──────────────────────────────────────
function drawTransition(ctx, W, H, type, progress, nextSceneName) {
    const p = clamp(progress, 0, 1);
    switch (type) {
        case 'fade':
            ctx.fillStyle = `rgba(0,0,0,${p})`;
            ctx.fillRect(0, 0, W, H);
            break;
        case 'fadeIn':
            ctx.fillStyle = `rgba(0,0,0,${1 - p})`;
            ctx.fillRect(0, 0, W, H);
            break;
        case 'flash':
            if (p < 0.3) {
                ctx.fillStyle = `rgba(255,255,255,${p / 0.3})`;
            } else {
                ctx.fillStyle = `rgba(255,255,255,${1 - (p - 0.3) / 0.7})`;
            }
            ctx.fillRect(0, 0, W, H);
            break;
        case 'pixelate':
            const blockSize = Math.max(2, Math.floor(p * 40));
            ctx.fillStyle = `rgba(0,0,0,${p * 0.8})`;
            for (let y = 0; y < H; y += blockSize * 2) {
                for (let x = 0; x < W; x += blockSize * 2) {
                    if (Math.random() < p)
                        ctx.fillRect(x, y, blockSize, blockSize);
                }
            }
            break;
        case 'glitch':
            // Horizontal slice displacement
            const slices = 8 + Math.floor(p * 12);
            for (let i = 0; i < slices; i++) {
                if (Math.random() > p * 0.7) continue;
                const sy = Math.floor(Math.random() * H);
                const sh = 2 + Math.floor(Math.random() * 30);
                const dx = (Math.random() - 0.5) * p * 80;
                ctx.drawImage(ctx.canvas, 0, sy, W, sh, dx, sy, W, sh);
            }
            ctx.fillStyle = `rgba(0,0,0,${p * 0.5})`;
            ctx.fillRect(0, 0, W, H);
            break;
        case 'nc':
            // Norton Commander file-launch transition
            if (typeof renderNCFlash === 'function') {
                const fileName = (typeof NC_SCENE_FILES !== 'undefined' && nextSceneName)
                    ? (NC_SCENE_FILES[nextSceneName] || 'DEMO     EXE') : 'DEMO     EXE';
                renderNCFlash(ctx, W, H, p, fileName);
            }
            break;
    }
}

// ─── CRT POST-PROCESSING ────────────────────────────────────
let _postCanvas, _postCtx;

function initPost(W, H) {
    _postCanvas = document.createElement('canvas');
    _postCanvas.width = W;
    _postCanvas.height = H;
    _postCtx = _postCanvas.getContext('2d', { willReadFrequently: true });
}

function renderCRT(ctx, W, H, t) {
    if (!_postCanvas || _postCanvas.width !== W || _postCanvas.height !== H) {
        initPost(W, H);
    }

    // Copy current frame to post-processing canvas
    _postCtx.drawImage(ctx.canvas, 0, 0);

    // ── Chromatic Aberration ──
    // Shift R and B channels by reading pixel data
    const aberration = 1.5 + Math.sin(t * 0.7) * 0.8;
    const glitchBurst = Math.random() < 0.03 ? Math.random() * 8 : 0;
    const abTotal = aberration + glitchBurst;
    if (abTotal > 0.5) {
        try {
            const imgData = _postCtx.getImageData(0, 0, W, H);
            const src = new Uint8ClampedArray(imgData.data);
            const dst = imgData.data;
            const ab = Math.round(abTotal);
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    const i = (y * W + x) * 4;
                    // Red from left offset
                    const rxSrc = Math.max(0, x - ab);
                    dst[i] = src[(y * W + rxSrc) * 4];
                    // Green stays
                    // dst[i+1] = src[i+1]; // already there
                    // Blue from right offset
                    const bxSrc = Math.min(W - 1, x + ab);
                    dst[i+2] = src[(y * W + bxSrc) * 4 + 2];
                }
            }
            _postCtx.putImageData(imgData, 0, 0);
        } catch(e) { /* security error on cross-origin, skip */ }
    }

    // ── Hue shift (subtle, time-based) ──
    // Apply via CSS filter on the post canvas draw
    const hueShift = Math.sin(t * 0.15) * 8 + Math.sin(t * 0.4) * 3;

    // ── Screen shake (occasional) ──
    const shakeChance = Math.random();
    let shakeX = 0, shakeY = 0;
    if (shakeChance < 0.02) {
        shakeX = (Math.random() - 0.5) * 6;
        shakeY = (Math.random() - 0.5) * 4;
    }

    // Draw post-processed frame back with hue rotation
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.filter = `hue-rotate(${hueShift}deg)`;
    ctx.drawImage(_postCanvas, shakeX, shakeY);
    ctx.filter = 'none';
    ctx.restore();

    // ── Scanlines ──
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < H; y += 3) {
        ctx.fillRect(0, y, W, 1);
    }

    // ── Scanline flicker (random bright band) ──
    if (Math.random() < 0.15) {
        const flickerY = Math.random() * H;
        const flickerH = 1 + Math.random() * 3;
        ctx.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.04})`;
        ctx.fillRect(0, flickerY, W, flickerH);
    }

    // ── Horizontal glitch lines (rare) ──
    if (Math.random() < 0.04) {
        const gy = Math.floor(Math.random() * H);
        const gh = 1 + Math.floor(Math.random() * 4);
        const gx = (Math.random() - 0.5) * 20;
        ctx.drawImage(ctx.canvas, 0, gy, W, gh, gx, gy, W, gh);
    }

    // ── Vignette ──
    const g = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.35, W/2, H/2, Math.max(W,H)*0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // ── CRT curvature effect (subtle darkening at edges) ──
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, 3, H);
    ctx.fillRect(W - 3, 0, 3, H);
    ctx.fillRect(0, 0, W, 2);
    ctx.fillRect(0, H - 2, W, 2);

    // ── Phosphor glow (very subtle green tint) ──
    ctx.fillStyle = 'rgba(0,255,0,0.008)';
    ctx.fillRect(0, 0, W, H);
}

// ─── RENDER LOOP ─────────────────────────────────────────────
let _canvas, _ctx, _W, _H;
let _fps = 0, _fc = 0, _ft = 0;

function initEngine(canvas) {
    _canvas = canvas;
    _ctx = canvas.getContext('2d');
    _resize();
    window.addEventListener('resize', _resize);
    buildTimeline();
    if (typeof initAllEffects === 'function') initAllEffects(_W, _H);
    // Keyboard controls
    window.addEventListener('keydown', (e) => {
        switch (e.code) {
            case 'Space':
                e.preventDefault();
                Timer.paused = !Timer.paused;
                if (Timer.time >= _totalDuration) { Timer.time = 0; Timer.paused = false; }
                break;
            case 'ArrowRight':
                Timer.time = Math.min(_totalDuration, Timer.time + 5000);
                break;
            case 'ArrowLeft':
                Timer.time = Math.max(0, Timer.time - 5000);
                break;
            case 'ArrowUp':
                Timer.speed = Math.min(4, Timer.speed + 0.25);
                break;
            case 'ArrowDown':
                Timer.speed = Math.max(0.25, Timer.speed - 0.25);
                break;
        }
    });
    requestAnimationFrame(_frame);
}

function _resize() {
    _W = _canvas.width = window.innerWidth;
    _H = _canvas.height = window.innerHeight;
    if (typeof onDemoResize === 'function') onDemoResize(_W, _H);
}

function _frame(ts) {
    Timer.update(ts);
    let t = Timer.time;
    const dt = Timer.delta;

    // FPS
    _fc++;
    _ft += dt;
    if (_ft >= 1000) {
        _fps = Math.round(_fc * 1000 / _ft);
        _fc = 0;
        _ft = 0;
    }

    // Clear
    _ctx.fillStyle = '#000';
    _ctx.fillRect(0, 0, _W, _H);

    // Loop: wrap time around total duration
    const loopT = t % _totalDuration;

    // Active scene
    const idx = getSceneIndex(loopT);
    const entry = _timeline[idx];
    if (entry) {
        const sceneT = (loopT - entry.startMs) / 1000;
        const sceneDt = dt / 1000;
        const sceneProgress = clamp((loopT - entry.startMs) / entry.scene.duration, 0, 1);

        // Render scene
        entry.scene.render(_ctx, _W, _H, sceneT, sceneDt, sceneProgress);

        // Transition OUT (end of scene)
        const trans = entry.scene.transition;
        if (trans) {
            const transStart = entry.endMs - trans.duration;
            if (loopT >= transStart) {
                const tp = (loopT - transStart) / trans.duration;
                const nextName = (idx + 1 < _timeline.length) ? _timeline[idx + 1].scene.name : _timeline[0].scene.name;
                drawTransition(_ctx, _W, _H, trans.type, tp, nextName);
            }
        }

        // Transition IN (start of scene, if prev scene had transition)
        if (idx > 0) {
            const prev = _timeline[idx - 1].scene.transition;
            if (prev) {
                const fadeInDur = prev.duration * 0.5;
                if (loopT < entry.startMs + fadeInDur) {
                    const tp = (loopT - entry.startMs) / fadeInDur;
                    drawTransition(_ctx, _W, _H, 'fadeIn', tp);
                }
            }
        }
        // Transition IN from loop (first scene after wrap)
        if (idx === 0 && t >= _totalDuration) {
            const loopFade = 2000;
            if (loopT < loopFade) {
                drawTransition(_ctx, _W, _H, 'fadeIn', loopT / loopFade);
            }
        }
    }

    // CRT post-processing
    renderCRT(_ctx, _W, _H, t / 1000);

    // HUD
    _ctx.shadowBlur = 0;
    _ctx.globalAlpha = 0.6;
    _ctx.fillStyle = '#0f0';
    _ctx.font = '12px monospace';
    const sceneName = entry ? entry.scene.name : '---';
    const loopNum = Math.floor(t / _totalDuration);
    const loopStr = loopNum > 0 ? ` L${loopNum}` : '';
    _ctx.fillText(`FPS:${_fps} T:${(loopT/1000).toFixed(1)}s [${sceneName}]${Timer.paused?' PAUSED':''}${loopStr}`, 8, 16);
    _ctx.globalAlpha = 1;

    requestAnimationFrame(_frame);
}

// ─── GLOBAL API (for Chrome DevTools MCP) ────────────────────
window.demo = {
    pause()       { Timer.paused = true; },
    resume()      { Timer.paused = false; },
    toggle()      { Timer.paused = !Timer.paused; },
    setTime(ms)   { Timer.time = Math.max(0, ms); },
    getTime()     { return Timer.time; },
    setSpeed(s)   { Timer.speed = s; },
    getScene()    { const i = getSceneIndex(Timer.time % _totalDuration); return _timeline[i]?.scene.name; },
    get fps()     { return _fps; },
    get paused()  { return Timer.paused; },
    get total()   { return _totalDuration; },
    scenes() {
        return _timeline.map(e =>
            `${e.scene.name}: ${(e.startMs/1000).toFixed(1)}s — ${(e.endMs/1000).toFixed(1)}s`
        );
    }
};
