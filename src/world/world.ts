import { h } from '../dom';
import { isStill, onMotionChange } from '../motion';
import { INKS, LINE, LOOKS, MINT, PAPER, SHEET, YOU, lookOf, sheet } from './art';
import { H, W, seeded } from './person';
import { CROWD, away, order, type Formation, type View } from './places';

/**
 * One crowd on one canvas, from the first screen to the last. The graphics
 * chip works out where everyone is, so 17,303 people can walk at once.
 */

export interface World {
  el: HTMLCanvasElement;
  view(): View;
  /** Everyone goes where `place` says. It is asked again if the window changes size. */
  show(place: () => Formation | null, ms?: number): Promise<void>;
  /** In group `g`, light everyone up to this rank. */
  level(g: number, to: number): void;
  /** How wide the hop is that runs along the edge of the light, in ranks. */
  wave: number;
  /** Print lit people in orange only, so letters read as one color. */
  orange: boolean;
  /** A slow ripple that spreads out from you. */
  ripple: boolean;
  /** Runs after every change of size. */
  onfit: (() => void) | null;
  /** Where person 0 is, in CSS pixels. */
  you(): { x: number; y: number };
  hide(hidden: boolean): void;
}

const THINGS = 3;
const ALL = CROWD + THINGS;
const PER = 16; // numbers per person: from, to, group, rank, was, scale, look, tint, seed, flip, old scale, spare

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPath;
layout(location=1) in vec4 aState;
layout(location=2) in vec4 aLook;
layout(location=3) in vec4 aOld;
uniform vec2 uView, uMid;
uniform float uZoom, uT, uTime, uPop, uWave, uAcross;
uniform float uLevel[40];
uniform vec3 uTouch;
uniform vec2 uYou;
uniform float uRipple;
out vec2 vAt;
flat out ivec2 vCell;
flat out float vLit, vTint, vSize;
void main() {
  float seed = aLook.z;
  float t = clamp((uT - seed * 0.3) / 0.7, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec2 p = mix(aPath.xy, aPath.zw, t);
  float level = uLevel[int(aState.x)] - aState.y;
  bool thing = aLook.x > ${LOOKS}.5;
  bool on = t < 0.5 ? aState.z > 0.5 : level > 0.0;
  bool walks = t > 0.0 && t < 1.0 && distance(aPath.xy, aPath.zw) > 3.0;

  // Everyone keeps their own time: mostly still, now and then a blink or a small habit.
  float beat = fract(uTime / (1.8 + seed * 3.0) + seed * 57.0);
  float pose = fract(uTime / (2.6 + seed * 3.0) + seed * 31.0) < 0.05 ? 1.0 : beat > 0.78 ? 2.0 : beat < 0.14 ? 3.0 : 0.0;
  if (walks) pose = 4.0 + mod(floor(uTime * 9.0 + seed * 13.0), 2.0);

  // A hop runs along the edge of the light, and people make way for a finger.
  if (!thing) {
    p.y -= uRipple * pow(max(0.0, sin(length((p - uYou) * uZoom) * uRipple / uView.y * 14.0 - uTime * 1.3)), 10.0) * 7.0;
    if (level > 0.0 && level < uWave) p.y -= sin(3.14159 * level / uWave) * uPop;
    vec2 off = p - vec2(0.0, 9.0) - uTouch.xy;
    float far = length(off);
    if (far < uTouch.z) p += off / max(far, 0.5) * (uTouch.z - far) * 0.7;
  }

  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * vec2(${W}.0, ${H}.0);
  vec2 at = uMid + p * uZoom;
  if (uZoom >= 1.0) at = floor(at + 0.5);
  vSize = uZoom * mix(aOld.x, aState.w, t);
  at += (corner - vec2(${W / 2}, ${H - 1}.0)) * vSize;
  gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
  vAt = aLook.w > 0.5 ? vec2(${W}.0 - corner.x, corner.y) : corner;
  vCell = ivec2((mod(aLook.x, uAcross) * 6.0 + pose) * ${W}.0, floor(aLook.x / uAcross) * ${H}.0);
  vLit = on || thing || aLook.x == ${YOU}.0 ? 1.0 : 0.0;
  vTint = thing || aLook.x == ${YOU}.0 ? -1.0 : aLook.y;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform highp sampler2D uArt;
uniform vec3 uInk[3];
uniform vec3 uLine, uPaper, uMint;
uniform float uOrange;
in vec2 vAt;
flat in ivec2 vCell;
flat in float vLit, vTint, vSize;
out vec4 color;
const ivec3 ORDERS[6] = ivec3[6](ivec3(0,1,2), ivec3(1,2,0), ivec3(2,0,1), ivec3(0,2,1), ivec3(2,1,0), ivec3(1,0,2));
vec2 art(vec2 at) {
  if (at.x < 0.0 || at.y < 0.0 || at.x >= ${W}.0 || at.y >= ${H}.0) return vec2(0.0);
  return floor(texelFetch(uArt, vCell + ivec2(at), 0).rg * 255.0 + 0.5);
}
vec4 look(vec2 at) {
  float base = art(at).r;
  float slip = vSize < 1.5 ? 0.0 : max(1.0, floor(vSize * 0.2 + 0.5)) / vSize;
  int ink = int(art(at - slip).g); // ink printed a hair off its line
  if (base < 0.5 && ink == 0) return vec4(0.0);
  if (vLit < 0.5) return vec4(base > 1.5 || ink > 0 ? uMint : uPaper, 1.0);
  // From far away the lines would turn everyone brown, so each person becomes one bright ink.
  float tiny = clamp((1.7 - vSize) / 0.8, 0.0, 1.0);
  if (vTint < 0.0) return vec4(base > 1.5 ? uLine : ink > 0 ? uInk[ink - 1] : uPaper, 1.0);
  vec3 main = uOrange > 0.5 ? uInk[0] : uInk[ORDERS[int(vTint)].x];
  if (base > 1.5) return vec4(mix(uLine, main, tiny * (1.0 - uOrange * 0.45)), 1.0);
  if (uOrange > 0.5) return vec4(ink > 0 ? uInk[0] : uPaper, 1.0);
  return vec4(ink > 0 ? uInk[ORDERS[int(vTint)][ink - 1]] : uPaper, 1.0);
}
void main() {
  vec2 a = dFdx(vAt) * 0.25, b = dFdy(vAt) * 0.25;
  color = (look(vAt + a + b) + look(vAt + a - b) + look(vAt - a + b) + look(vAt - a - b)) * 0.25;
  if (color.a == 0.0) discard;
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function connect(el: HTMLCanvasElement) {
  const gl = el.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, ALL * PER * 4, gl.DYNAMIC_DRAW);
  for (let a = 0; a < 4; a++) {
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 4, gl.FLOAT, false, PER * 4, a * 16);
    gl.vertexAttribDivisor(a, 1);
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, SHEET.w, SHEET.h, 0, gl.RG, gl.UNSIGNED_BYTE, sheet());
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const at = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1f(at('uAcross'), SHEET.across);
  gl.uniform3fv(at('uInk'), INKS.flatMap(rgb));
  gl.uniform3fv(at('uLine'), rgb(LINE));
  gl.uniform3fv(at('uPaper'), rgb(PAPER));
  gl.uniform3fv(at('uMint'), rgb(MINT));
  const u = Object.fromEntries(['uView', 'uMid', 'uZoom', 'uT', 'uTime', 'uPop', 'uWave', 'uLevel', 'uTouch', 'uRipple', 'uOrange', 'uYou'].map((n) => [n, at(n)]));
  return { gl, u };
}

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export function createWorld(): World {
  const el = h('canvas', { class: 'world', 'aria-hidden': 'true' });
  let link = connect(el);
  const flat = link ? null : el.getContext('2d'); // no graphics chip: plain blocks instead of drawn people

  // People, by number. Positions are in drawn pixels from the middle of the screen.
  const from = { x: new Float32Array(ALL), y: new Float32Array(ALL) };
  const to = { x: new Float32Array(ALL), y: new Float32Array(ALL) };
  const group = new Uint8Array(ALL);
  const rank = new Float32Array(ALL);
  const was = new Uint8Array(ALL);
  const scale = new Float32Array(ALL).fill(1);
  const old = new Float32Array(ALL).fill(1);
  const looks = new Uint16Array(ALL);
  const tints = new Uint8Array(ALL);
  const flips = new Uint8Array(ALL);
  const depth = new Float32Array(ALL);
  const all = new Float32Array(ALL * PER);
  const seed = new Float32Array(ALL);
  const random = seeded(3);
  for (let i = 0; i < ALL; i++) {
    seed[i] = random();
    looks[i] = i ? lookOf(i).look : YOU;
    if (i && i < CROWD) ({ tint: tints[i], flip: flips[i] } = lookOf(i));
  }
  const levels = new Float32Array(40);
  const line = Array.from({ length: ALL }, (_, i) => i);

  let place: (() => Formation | null) | null = null;
  let zoom = { from: 1, to: 1 };
  let start = 0;
  let length = 0;
  let raf = 0;
  let last = 0;
  let pop = 0;
  let hidden = false;
  let placed = false;
  let arrived: (() => void) | null = null;
  const touch = { x: 0, y: 0, r: 0, want: 0, at: 0 };

  const view = (): View => ({ w: el.clientWidth, h: el.clientHeight, dpr: Math.min(3, globalThis.devicePixelRatio || 1) });
  const progress = (now: number) => (length ? Math.min(1, (now - start) / length) : 1);
  const zoomAt = (t: number) => zoom.from * (zoom.to / zoom.from) ** ease(t);
  /** The same sum the graphics chip does. */
  const step = (i: number, t: number) => {
    const s = Math.min(1, Math.max(0, (t - seed[i] * 0.3) / 0.7));
    return s * s * (3 - 2 * s);
  };

  function send() {
    if (!link) return;
    // Whoever stands nearer the front is drawn later.
    for (let i = 0; i < ALL; i++) depth[i] = i < CROWD ? to.y[i] : 1e6;
    line.sort((a, b) => depth[a] - depth[b]);
    let at = 0;
    for (const i of line) {
      all[at] = from.x[i];
      all[at + 1] = from.y[i];
      all[at + 2] = to.x[i];
      all[at + 3] = to.y[i];
      all[at + 4] = group[i];
      all[at + 5] = rank[i];
      all[at + 6] = was[i];
      all[at + 7] = scale[i];
      all[at + 8] = looks[i];
      all[at + 9] = tints[i];
      all[at + 10] = seed[i];
      all[at + 11] = flips[i];
      all[at + 12] = old[i];
      at += PER;
    }
    link.gl.bufferSubData(link.gl.ARRAY_BUFFER, 0, all);
  }

  function draw(now: number) {
    const { w, h: tall, dpr } = view();
    const t = progress(now);
    const k = zoomAt(t) * dpr;
    if (link) {
      const { gl, u } = link;
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uView, el.width, el.height);
      gl.uniform2f(u.uMid, (w * dpr) / 2, (tall * dpr) / 2);
      gl.uniform1f(u.uZoom, k);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uTime, isStill() ? 0.9 : (now / 1000) % 3600);
      gl.uniform1f(u.uPop, isStill() ? 0 : pop);
      gl.uniform1f(u.uWave, world.wave);
      gl.uniform1fv(u.uLevel, levels);
      gl.uniform3f(u.uTouch, (touch.x - w / 2) / (k / dpr), (touch.y - tall / 2) / (k / dpr), touch.r / (k / dpr));
      gl.uniform1f(u.uRipple, world.ripple && !isStill() ? 1 : 0);
      gl.uniform2f(u.uYou, to.x[0], to.y[0]);
      gl.uniform1f(u.uOrange, world.orange ? 1 : 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ALL);
    } else if (flat) {
      flat.setTransform(dpr, 0, 0, dpr, 0, 0);
      flat.clearRect(0, 0, w, tall);
      const z = k / dpr;
      for (const i of line) {
        const s = step(i, t);
        const x = w / 2 + (from.x[i] + (to.x[i] - from.x[i]) * s) * z;
        const y = tall / 2 + (from.y[i] + (to.y[i] - from.y[i]) * s) * z;
        if (x < -20 || y < 0 || x > w + 20 || y > tall + 40 || i >= CROWD) continue;
        const lit = i === 0 || levels[group[i]] > rank[i];
        flat.fillStyle = i === 0 ? LINE : lit ? INKS[i % 3] : MINT;
        flat.fillRect(x - 4 * z, y - 8 * z, 8 * z, 8 * z);
        flat.fillRect(x - 3 * z, y - 14 * z, 6 * z, 5 * z);
      }
    }
  }

  function tick(now: number) {
    raf = 0;
    if (hidden || !placed) return;
    const t = progress(now);
    const busy = t < 1 || pop > 0.05 || Math.abs(touch.want - touch.r) > 0.5 || now - touch.at < 120;
    // Small habits need about fifteen frames a second. Walking gets every frame.
    if (busy || now - last > (world.ripple ? 30 : 62)) {
      const dt = Math.min(100, now - last);
      last = now;
      pop *= Math.exp(-dt / 260);
      touch.r += (touch.want - touch.r) * (1 - Math.exp(-dt / 90));
      draw(now);
      if (t >= 1) finish();
    }
    if (!isStill()) raf = requestAnimationFrame(tick);
  }

  function finish() {
    arrived?.();
    arrived = null;
  }

  function wake() {
    if (hidden || !placed) return finish();
    if (isStill()) {
      cancelAnimationFrame(raf);
      raf = 0;
      length = 0;
      pop = touch.r = touch.want = 0;
      draw(performance.now());
      finish();
    } else if (!raf) raf = requestAnimationFrame(tick);
  }

  /** Freeze everyone where they are now, as the start of the next walk. */
  function hold(now: number) {
    const t = progress(now);
    for (let i = 0; i < ALL; i++) {
      const s = step(i, t);
      from.x[i] += (to.x[i] - from.x[i]) * s;
      from.y[i] += (to.y[i] - from.y[i]) * s;
      old[i] += (scale[i] - old[i]) * s;
      was[i] = levels[group[i]] > rank[i] ? 1 : 0;
    }
    zoom.from = zoomAt(t);
  }

  function arrange(jump: boolean, ms: number) {
    const v = view();
    if (!v.w || !v.h || !(link || flat)) return;
    const next = place?.();
    if (!next) return;
    const now = performance.now();
    if (placed) hold(now);
    const mid = { x: v.w / 2, y: v.h / 2 };
    const edge = away(v, next.zoom);
    const slots = order(next.slots, next.focus ?? mid);
    for (let i = 0; i < CROWD; i++) {
      const s = slots[i - next.first];
      if (s) {
        to.x[i] = (s.x - mid.x) / next.zoom;
        to.y[i] = (s.y - mid.y) / next.zoom;
        group[i] = s.group;
        rank[i] = s.rank;
        scale[i] = s.scale ?? 1;
      } else {
        scale[i] = 1;
        // Not in this one: step out past the edge of the screen.
        const far = Math.hypot(from.x[i], from.y[i]) || 1;
        const out = far > edge ? 1 : (edge + far * 0.5) / far;
        to.x[i] = from.x[i] * out;
        to.y[i] = from.y[i] * out;
      }
    }
    for (let n = 0; n < THINGS; n++) {
      const i = CROWD + n;
      const thing = next.things?.[n];
      const look = looks[i];
      looks[i] = thing?.look ?? 0;
      scale[i] = thing?.scale ?? scale[i];
      to.x[i] = thing ? (thing.x - mid.x) / next.zoom : 0;
      to.y[i] = thing ? (thing.y - mid.y) / next.zoom : edge * 2;
      if (thing) [from.x[i], from.y[i], old[i]] = [to.x[i], look === looks[i] && placed && !jump ? from.y[i] : -edge, scale[i]];
    }
    if (!placed || jump) {
      from.x.set(to.x);
      from.y.set(to.y);
      old.set(scale);
      zoom.from = next.zoom;
    }
    placed = true;
    zoom = { from: zoom.from, to: next.zoom };
    start = now;
    length = jump || isStill() ? 0 : ms;
    send();
  }

  function fit() {
    const { w, h: tall, dpr } = view();
    if (!w || !tall) return;
    el.width = Math.round(w * dpr);
    el.height = Math.round(tall * dpr);
    world.onfit?.();
    arrange(true, 0);
    wake();
  }

  const world: World = {
    el,
    view,
    wave: 6,
    orange: false,
    ripple: false,
    onfit: null,
    show(next, ms = 1600) {
      finish();
      place = next;
      const first = !placed;
      arrange(first, ms);
      return new Promise((done) => {
        arrived = done;
        wake();
      });
    },
    level(g, value) {
      if (levels[g] === value) return;
      levels[g] = value;
      pop = 5;
      wake();
    },
    you() {
      const v = view();
      return { x: v.w / 2 + to.x[0] * zoom.to, y: v.h / 2 + to.y[0] * zoom.to };
    },
    hide(value) {
      hidden = value;
      el.hidden = value;
      if (!value) wake();
    },
  };

  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(el);
  onMotionChange(wake);
  el.addEventListener('webglcontextlost', (e) => e.preventDefault());
  el.addEventListener('webglcontextrestored', () => {
    link = connect(el);
    fit();
  });
  // People make way for a finger or a cursor.
  const poke = (e: PointerEvent) => {
    if (isStill() || hidden) return;
    const box = el.getBoundingClientRect();
    touch.x = e.clientX - box.left;
    touch.y = e.clientY - box.top;
    touch.want = 34;
    touch.at = performance.now();
    wake();
  };
  addEventListener('pointermove', poke, { passive: true });
  addEventListener('pointerdown', poke, { passive: true });
  for (const name of ['pointerup', 'pointercancel', 'blur']) addEventListener(name, () => void (touch.want = 0));
  document.documentElement.addEventListener('pointerleave', () => void (touch.want = 0));
  return world;
}

/** Runs `step` from 0 to 1 over `ms`. With motion off it goes straight to 1. */
export function tween(ms: number, step: (t: number) => void) {
  let raf = 0;
  let begun = 0;
  let live = true;
  const done = new Promise<void>((resolve) => {
    const run = (now: number) => {
      if (!live) return;
      begun ||= now;
      const t = isStill() ? 1 : Math.min(1, (now - begun) / ms);
      step(t);
      if (t < 1) raf = requestAnimationFrame(run);
      else resolve();
    };
    if (isStill()) run(0);
    else raf = requestAnimationFrame(run);
  });
  return {
    done,
    stop() {
      live = false;
      cancelAnimationFrame(raf);
    },
  };
}
