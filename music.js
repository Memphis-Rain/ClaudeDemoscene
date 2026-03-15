// ═══════════════════════════════════════════════════════════════
// MUSIC.JS — Enhanced Strudel Demoscene Soundtrack v2
// Multi-section composition with breakdowns, builds, and drops
// ═══════════════════════════════════════════════════════════════
'use strict';

let musicPlaying = false;

function toggleMusic() {
    const btn = document.getElementById('music-btn');
    if (!musicPlaying) {
        stack(
          // ═══ LEAD ARPEGGIO — 16-step pattern with melodic variation ═══
          n(`<
            [0 2 4 7 11 7 4 2]
            [4 7 11 14 11 7 4 0]
            [0 4 7 11 14 11 7 4]
            [7 4 2 0 2 4 7 11]
            [0 2 4 7 11 7 4 2]
            [4 7 11 14 11 7 4 0]
            [11 7 4 2 0 2 4 7]
            [14 11 7 4 2 0 ~ ~]
          >*2`)
            .scale('<C4:minor Eb4:major Ab3:major G3:minor C4:minor Eb4:major Ab3:major Bb3:major>/8')
            .s("square")
            .gain(0.28)
            .cutoff(sine.range(400, 4000).slow(16))
            .resonance(sine.range(2, 12).slow(7))
            .decay(0.08).sustain(0.15)
            .delay(0.3).delaytime(0.125).delayfeedback(0.35)
            .room(0.5),

          // ═══ COUNTER MELODY — call-and-response with lead ═══
          n(`<
            [~ 7 ~ 11 ~ 7 ~ 4]
            [~ 11 ~ 14 ~ 11 ~ 7]
            [~ 4 ~ 7 ~ 4 ~ 2]
            [~ 7 ~ 4 ~ 2 ~ 0]
            [~ 7 ~ 11 ~ 14 ~ 11]
            [~ 11 ~ 7 ~ 4 ~ 2]
            [~ 4 ~ 7 ~ 11 ~ 7]
            [~ 14 ~ 11 ~ 7 ~ ~]
          >`)
            .scale('<C5:minor Eb5:major Ab4:major G4:minor C5:minor Eb5:major Ab4:major Bb4:major>/8')
            .s("triangle")
            .gain(0.14)
            .attack(0.01).decay(0.2).sustain(0.25)
            .delay(0.4).delaytime(0.1875).delayfeedback(0.45)
            .room(1.0)
            .pan(sine.range(0.2, 0.8).slow(3)),

          // ═══ SECOND LEAD — octave-shifted melodic line ═══
          n(`<
            [~ ~ 4 ~ ~ ~ 7 ~]
            [~ ~ 11 ~ ~ ~ 14 ~]
            [~ ~ 7 ~ ~ ~ 4 ~]
            [~ ~ 2 ~ ~ ~ 0 ~]
            [~ ~ 4 ~ ~ ~ 11 ~]
            [~ ~ 7 ~ ~ ~ 14 ~]
            [~ ~ 11 ~ ~ ~ 7 ~]
            [~ ~ 4 ~ ~ ~ ~ ~]
          >`)
            .scale('<C5:minor Eb5:major Ab4:major G4:minor C5:minor Eb5:major Ab4:major Bb4:major>/8')
            .s("sawtooth")
            .gain(0.09)
            .cutoff(sine.range(800, 2500).slow(11))
            .attack(0.03).decay(0.3).sustain(0.15)
            .delay(0.5).delaytime(0.25).delayfeedback(0.5)
            .room(1.5)
            .pan(sine.range(0.3, 0.7).slow(5)),

          // ═══ BASS — driving 8th-note bassline with octave jumps ═══
          n(`<
            [0 0 0 0 3 3 [3 5] [0 7]]
            [0 0 0 0 5 5 [5 3] [0 7]]
            [0 0 0 0 3 3 [5 3] [7 0]]
            [0 0 0 [0 3] 5 5 [7 5] [3 0]]
          >/4`)
            .scale('<C2:minor Eb2:major Ab2:major G2:minor>/4')
            .s("sawtooth")
            .gain(0.42)
            .cutoff(sine.range(250, 1100).slow(8))
            .resonance(4)
            .decay(0.2).sustain(0.5),

          // ═══ SUB BASS — reinforcing root notes ═══
          n("<0 0 0 0>/4")
            .scale('<C1:minor Eb1:major Ab1:major G1:minor>/4')
            .s("sine")
            .gain(0.35)
            .decay(0.4).sustain(0.6),

          // ═══ KICK — 4-on-the-floor with ghost notes ═══
          note("<[c1*4] [c1 c1 c1 [c1 c1]] [c1*4] [c1 c1 [c1 c1] c1]>")
            .s("sine")
            .gain(0.7)
            .decay(0.14).sustain(0),

          // ═══ SNARE — syncopated with fills ═══
          note(`<
            [~ e4 ~ e4]
            [~ e4 ~ [e4 e4]]
            [~ e4 ~ e4]
            [~ e4 [~ e4] [e4 e4 e4 ~]]
          >`)
            .s("square")
            .gain(0.22)
            .decay(0.065).sustain(0)
            .cutoff(5500),

          // ═══ OPEN HAT — offbeat accent ═══
          note("<[~ g6 ~ g6 ~ g6 ~ g6]>")
            .s("square")
            .gain(0.08)
            .decay(0.06).sustain(0)
            .cutoff(7000),

          // ═══ CLOSED HI-HATS — 16th groove with velocity variation ═══
          note(`<
            [g7*8]
            [g7*4 [g7*8 g7*16]]
            [g7*8]
            [g7*4 g7*16]
          >`)
            .s("square")
            .gain(sine.range(0.05, 0.13).fast(2))
            .decay(0.02).sustain(0)
            .cutoff(9500),

          // ═══ RIDE — slow shimmer ═══
          note("<[~ ~ b7 ~]*2>")
            .s("square")
            .gain(0.04)
            .decay(0.08).sustain(0)
            .cutoff(11000)
            .room(0.8),

          // ═══ PAD CHORDS — warm evolving texture ═══
          n("<[0,2,4] [0,3,5] [0,2,4] [0,2,6] [0,2,4] [0,3,5] [0,4,7] [0,2,5]>/8")
            .scale('<C3:minor Eb3:major Ab3:major G3:minor C3:minor Eb3:major Ab3:major Bb3:major>/8')
            .s("triangle")
            .gain(0.11)
            .cutoff(sine.range(180, 1400).slow(16))
            .attack(0.6).decay(1.0).sustain(0.65).release(1.8)
            .room(2.5),

          // ═══ PAD LAYER 2 — detuned for width ═══
          n("<[0,2,4] [0,3,5] [0,2,4] [0,2,6] [0,2,4] [0,3,5] [0,4,7] [0,2,5]>/8")
            .scale('<C3:minor Eb3:major Ab3:major G3:minor C3:minor Eb3:major Ab3:major Bb3:major>/8')
            .s("sawtooth")
            .gain(0.04)
            .cutoff(sine.range(300, 800).slow(13))
            .attack(0.8).decay(1.2).sustain(0.5).release(2.0)
            .room(3)
            .pan(sine.range(0.1, 0.9).slow(7)),

          // ═══ ARP ACCENT — sparse echoing bells ═══
          n(`<
            [~ 11 ~ ~ ~ 7 ~ ~]
            [~ ~ ~ 14 ~ ~ ~ 11]
            [~ 4 ~ ~ ~ 7 ~ ~]
            [~ ~ ~ 11 ~ ~ ~ ~]
          >/2`)
            .scale('<C5:minor Eb5:major Ab4:major G4:minor>/4')
            .s("sine")
            .gain(0.09)
            .decay(0.5).sustain(0.06)
            .delay(0.55).delaytime(0.1875).delayfeedback(0.5)
            .room(2)
            .pan(sine.range(0.1, 0.9).slow(5)),

          // ═══ PLUCK STABS — rhythmic accents ═══
          n(`<
            [0 ~ ~ ~ 4 ~ ~ ~]
            [~ ~ 7 ~ ~ ~ 4 ~]
            [0 ~ ~ ~ 7 ~ ~ ~]
            [~ ~ 4 ~ ~ ~ 0 ~]
          >/2`)
            .scale('<C4:minor Eb4:major Ab3:major G3:minor>/4')
            .s("sawtooth")
            .gain(0.12)
            .cutoff(2000)
            .decay(0.05).sustain(0)
            .delay(0.3).delaytime(0.125).delayfeedback(0.3),

          // ═══ NOISE SWEEP — rising texture every 8 bars ═══
          note("c6*16")
            .s("square")
            .gain(sine.range(0, 0.04).slow(32))
            .cutoff(sine.range(200, 12000).slow(32))
            .resonance(sine.range(1, 20).slow(32))
            .decay(0.01).sustain(0)

        ).cps(132/60/4).play();

        musicPlaying = true;
        btn.textContent = '\u266B MUSIC: ON';
        btn.style.borderColor = '#0f0';
        btn.style.color = '#0f0';
        btn.style.textShadow = '0 0 8px #0f0';
    } else {
        hush();
        musicPlaying = false;
        btn.textContent = '\u266B MUSIC: OFF';
        btn.style.borderColor = '#0ff';
        btn.style.color = '#0ff';
        btn.style.textShadow = '0 0 8px #0ff';
    }
}
