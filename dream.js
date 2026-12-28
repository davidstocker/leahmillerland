/* ───────────────────────────────────────────────────────────
   dream.js — the fog behind the name, for leahmiller.land

   One full-screen quad running a domain-warped fBm field:
   Portland fog up and to the left, a Southern California
   sunset pooling low and to the right, drifting very slowly
   and fading toward the middle so the name always wins.
   ─────────────────────────────────────────────────────────── */

import * as THREE from './vendor/three.module.js';

const canvas = document.getElementById('dream');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
} catch (err) {
  canvas.style.display = 'none';   // no WebGL — the ink background stands in
  throw err;
}
renderer.setClearColor(0x060a14, 1);

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// clicks: a small ring of slots, so rapid taps overlap instead of
// cutting each other off
const STRIKES    = 4;
const STRIKE_DUR = 0.62;   // seconds a struck bolt burns

const uniforms = {
  uTime: { value: 0 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uStrikePos:  { value: Array.from({ length: STRIKES }, () => new THREE.Vector2(0, 0)) },
  uStrikeTime: { value: new Array(STRIKES).fill(-1000.0) },
  uStrikeSeed: { value: new Array(STRIKES).fill(0.0) }
};

scene.add(new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec2  uRes;
      uniform vec2  uStrikePos[${STRIKES}];
      uniform float uStrikeTime[${STRIKES}];
      uniform float uStrikeSeed[${STRIKES}];
      varying vec2  vUv;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
        for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = m * p; a *= 0.5; }
        return v;
      }

      // two randoms from a seed — re-rolled every cycle, so no two
      // passes of a given streak are alike
      vec2 hash2(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.xx + q.yz) * q.zy);
      }

      // 1-D noise interpolated LINEARLY, not smoothly — the kinks are the
      // whole point, they are what makes a bolt look struck rather than drawn
      float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }

      float jag(float x) {
        float v = 0.0, a = 1.0, fq = 1.0;
        for (int i = 0; i < 4; i++) {
          float xi = x * fq;
          float i0 = floor(xi);
          v += a * (mix(h1(i0), h1(i0 + 1.0), xi - i0) - 0.5) * 2.0;
          fq *= 2.17;
          a *= 0.55;
        }
        return v;
      }

      // the loud palette — these are meant to be brighter than the fog
      vec3 pizazz(float s) {
        vec3 aqua  = vec3(0.30, 0.98, 0.96);
        vec3 rose  = vec3(1.00, 0.38, 0.72);
        vec3 gold  = vec3(1.00, 0.82, 0.40);
        vec3 lilac = vec3(0.68, 0.58, 1.00);
        float k = s * 3.0;
        vec3 c = mix(aqua, rose,  clamp(k,        0.0, 1.0));
        c      = mix(c,    gold,  clamp(k - 1.0,  0.0, 1.0));
        c      = mix(c,    lilac, clamp(k - 2.0,  0.0, 1.0));
        return c;
      }

      void main() {
        vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
        float t = uTime * 0.026;

        // noise fed through noise, twice over — this is what makes it curl
        vec2 q = vec2(fbm(p * 1.4 + vec2(0.0, t)),
                      fbm(p * 1.4 + vec2(5.2, 1.3) - t * 0.6));
        vec2 r = vec2(fbm(p * 1.4 + 2.2 * q + vec2(1.7, 9.2) + t * 0.7),
                      fbm(p * 1.4 + 2.2 * q + vec2(8.3, 2.8) + t * 0.5));
        float f = fbm(p * 1.4 + 2.0 * r);

        vec3 ink    = vec3(0.024, 0.039, 0.078);  // night
        vec3 fog    = vec3(0.180, 0.470, 0.470);  // Portland green-grey
        vec3 violet = vec3(0.450, 0.360, 0.690);  // dream
        vec3 coral  = vec3(0.880, 0.470, 0.400);  // Pacific sunset
        vec3 gold   = vec3(0.900, 0.720, 0.420);

        float lowRight = smoothstep(-0.3, 0.7, vUv.x) * smoothstep(0.9, 0.1, vUv.y);
        float highLeft = smoothstep(0.8, 0.0, vUv.x) * smoothstep(0.1, 0.9, vUv.y);

        vec3 col = ink;
        col = mix(col, violet * 0.44, clamp(f * f * 2.0, 0.0, 1.0));
        col = mix(col, fog * 0.42, clamp(length(q) * 0.72 * (0.45 + highLeft), 0.0, 1.0));
        col = mix(col, coral * 0.34, clamp(r.x * r.x * 1.5 * lowRight, 0.0, 1.0));
        col = mix(col, gold * 0.22, clamp(r.y * r.y * 0.8 * lowRight, 0.0, 1.0));

        col *= 0.90 + 0.10 * sin(uTime * 0.06);   // a slow breath

        float d = length(vUv - 0.5);
        col *= smoothstep(0.95, 0.24, d) * 0.5 + 0.5;   // keep the middle quiet

        // ── crackles ───────────────────────────────────────────
        // Five slots on mismatched periods. Each fires a short, jagged
        // bolt that flickers and dies in under half a second — three
        // filaments per bolt, diverging and rejoining, so it reads as
        // electricity rather than a drawn line.
        float aspect = uRes.x / uRes.y;
        vec3 glow = vec3(0.0);

        for (int i = 0; i < 5; i++) {
          float fi = float(i);

          vec2  slot   = hash2(vec2(fi * 12.9 + 0.5, 7.0));
          float period = 4.0 + slot.x * 9.5;
          float dur    = 0.44 / period;
          float phase  = (uTime + slot.y * 31.0 + fi * 5.3) / period;
          float cyc    = floor(phase);
          float tt     = fract(phase);

          float lit = step(tt, dur);
          float u   = tt / dur;                 // 0..1 through the flash

          vec2 r1 = hash2(vec2(fi * 7.1 + 1.0, cyc));
          vec2 r2 = hash2(vec2(fi * 3.3 + 19.0, cyc * 1.7 + 5.0));

          float ang  = mix(-1.9, 1.9, r1.x);
          vec2  dir  = vec2(cos(ang), sin(ang));
          vec2  perp = vec2(-dir.y, dir.x);

          vec2  mid = vec2(mix(-aspect * 0.60, aspect * 0.60, r2.x),
                           mix(-0.40, 0.40, r2.y));
          float len = mix(0.55, 1.20, r1.y);

          vec2  e = p - mid;
          float x = dot(e, dir);
          float y = dot(e, perp);

          float t01 = clamp(x / len + 0.5, 0.0, 1.0);
          float env = sin(3.14159265 * t01);    // pinned at both ends
          float on  = step(abs(x), len * 0.5);

          // the bolt redraws itself a few times while it burns
          float strike = floor(u * 6.0);
          float seed   = r1.x * 53.0 + cyc * 7.0 + strike * 3.3;

          vec3  c = pizazz(fract(r1.y * 3.7 + fi * 0.23));
          float bolt = 0.0;
          vec3  bloom = vec3(0.0);

          for (int k = 0; k < 3; k++) {
            float fk = float(k);
            float amp = 0.090 * (1.0 - fk * 0.22);
            float off = (fk - 1.0) * 0.016 * env;     // filaments diverge
            float yy  = y - jag(x * (7.0 + fk * 2.3) + seed + fk * 17.0) * amp * env - off;

            float w  = 0.0024 + fk * 0.0009;
            float d2 = yy * yy;
            bolt  += exp(-d2 / (w * w)) * (1.0 - fk * 0.28);
            bloom += c * exp(-d2 / (w * w * 150.0)) * 0.44;
          }

          // flicker hard, then die
          float flash = exp(-u * 4.2) * (0.52 + 0.48 * sin(u * 44.0 + r1.y * 6.3));
          flash = max(flash, 0.0);

          vec3 core = mix(vec3(1.0), c, 0.52) * bolt;
          glow += (core + bloom) * env * on * flash * lit;
        }

        // let them crackle behind the name rather than through it
        glow *= mix(0.28, 1.0, smoothstep(0.09, 0.38, d));
        col += glow * 0.85;

        // ── struck ─────────────────────────────────────────────
        // One bolt per click. It comes down from off the top of the
        // screen and converges on the exact point that was hit: the
        // jag is wide up top and tapers to nothing at the end, so the
        // strike lands rather than merely passing through. Then the
        // impact blooms and dies with the bolt.
        vec3 struck = vec3(0.0);

        for (int i = 0; i < ${STRIKES}; i++) {
          float u = (uTime - uStrikeTime[i]) / ${STRIKE_DUR.toFixed(2)};
          if (u < 0.0 || u > 1.0) continue;

          vec2  tgt  = uStrikePos[i];
          float seed = uStrikeSeed[i];

          // entry point above the top edge, leaning one way or the other
          vec2 src = vec2(tgt.x + (hash2(vec2(seed, 3.0)).x - 0.5) * 0.9, 0.68);

          vec2  seg  = tgt - src;
          float len  = max(length(seg), 0.001);
          vec2  dir  = seg / len;
          vec2  perp = vec2(-dir.y, dir.x);

          vec2  e = p - src;
          float x = dot(e, dir);            // 0 at the top, len at the click
          float y = dot(e, perp);
          float t01 = clamp(x / len, 0.0, 1.0);

          // the far end decays rather than being cut: a hard stop at the
          // strike point leaves a straight edge where the bloom is clipped
          float tail  = exp(-pow(max(x - len, 0.0) / 0.018, 2.0));
          float on    = step(0.0, x) * tail;
          float taper = smoothstep(1.0, 0.16, t01);   // → 0 at the strike point

          float restrike = floor(u * 7.0);            // redraws while it burns
          float sd = seed * 53.0 + restrike * 3.3;

          vec3  c = pizazz(fract(seed * 1.7));
          float bolt = 0.0;
          vec3  bloom = vec3(0.0);

          for (int k = 0; k < 3; k++) {
            float fk  = float(k);
            float amp = 0.100 * (1.0 - fk * 0.22);
            float off = (fk - 1.0) * 0.018 * taper;
            float yy  = y - jag(x * (6.0 + fk * 2.3) + sd + fk * 17.0) * amp * taper - off;

            float w  = 0.0030 + fk * 0.0011;
            float d2 = yy * yy;
            bolt  += exp(-d2 / (w * w)) * (1.0 - fk * 0.26);
            bloom += c * exp(-d2 / (w * w * 170.0)) * 0.60;
          }

          // never quite extinguishes between flickers — a click should
          // read as one continuous strike, not a stutter
          float flash = max(exp(-u * 3.0) * (0.72 + 0.28 * sin(u * 40.0 + seed * 6.3)), 0.0);

          vec2  hv  = p - tgt;
          float hit = exp(-dot(hv, hv) / 0.0020) * exp(-u * 5.0)
                    + exp(-dot(hv, hv) / 0.0300) * exp(-u * 7.0) * 0.30;

          vec3 core = mix(vec3(1.0), c, 0.46) * bolt;
          struck += (core + bloom) * on * flash
                  + mix(vec3(1.0), c, 0.35) * hit * 1.8;
        }

        // struck bolts are the point of the gesture, so they hold up
        // better than the ambient ones where they cross the name
        struck *= mix(0.55, 1.0, smoothstep(0.05, 0.30, d));
        col += struck * 1.25;

        col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;   // de-band
        gl_FragColor = vec4(col, 1.0);
      }
    `
  })
));

/* ─── sizing ─────────────────────────────────────────────── */

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  uniforms.uRes.value.set(w * dpr, h * dpr);
}

resize();
window.addEventListener('resize', resize, { passive: true });

/* ─── loop ───────────────────────────────────────────────── */

const clock = new THREE.Clock();
let elapsed = 0;
let running = true;

function render() {
  uniforms.uTime.value = elapsed;
  renderer.render(scene, camera);
}

function frame() {
  if (!running) return;
  elapsed += Math.min(clock.getDelta(), 0.05);
  render();
  requestAnimationFrame(frame);
}

/* ─── clicks ─────────────────────────────────────────────── */

let slot = 0;

function strike(ev) {
  if (reduced || !running) return;

  const w = window.innerWidth;
  const h = window.innerHeight;

  // screen pixels → the shader's centred, aspect-corrected space
  const x = (ev.clientX / w - 0.5) * (w / h);
  const y = 0.5 - ev.clientY / h;

  const i = slot++ % STRIKES;
  uniforms.uStrikePos.value[i].set(x, y);
  uniforms.uStrikeTime.value[i] = elapsed;
  uniforms.uStrikeSeed.value[i] = Math.random() * 97.0;
}

if (!reduced) {
  window.addEventListener('pointerdown', strike, { passive: true });
}

if (reduced) {
  elapsed = 14;              // one still frame, held
  render();
} else {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
    } else if (!running) {
      running = true;
      clock.getDelta();      // swallow the gap so nothing lurches
      requestAnimationFrame(frame);
    }
  });
  requestAnimationFrame(frame);
}
