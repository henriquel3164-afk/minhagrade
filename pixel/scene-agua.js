// @ts-check
// MinhaGrade · cena "Recursos hídricos" em pixel-art (pixelcore). A barragem enche com o progresso do curso.
//   p       0..1: o nível do reservatório (?p=0.6 ou globalThis.MG_SCENE.p); setProgress(p) refaz o bake
//   sky     a cor da faixa do app (--deep), para a cena se fundir com ela: plano 'light' ou 'dark'
// Movimento (laço de T s, passos inteiros em ticks de 1/60 s): chuva sob a nuvem, crista d'água,
// jorro do vertedouro quando p > 0.6. A luz da lâmpada na crista da barragem é uma luz real.
import planLight from './plan.json' with { type: 'json' };
import planDark from './plan-dark.json' with { type: 'json' };
import { createApp, setFrame, withUrlEnv, STEP, bakeScene, blockoutScene, buildPalette, registerPalette, hexToLinear,
  createWind, createLife, createWaterSurface, shapeOf, formOf, materialOf, paintSurface } from './engine/pixelcore.js';

/** monta a cena num canvas. opts: { p: 0..1, mode: 'light' | 'dark' } → { setProgress, setMode, stop, start } */
export async function mount(/** @type {HTMLCanvasElement} */ canvas, /** @type {any} */ opts = {}) {
  const T = 8;                                             // o laço, em segundos
  const PLANS = /** @type {Record<string, any>} */ ({ light: planLight, dark: planDark });
  let mode = PLANS[opts.mode] ? opts.mode : 'light';
  let P = Math.max(0, Math.min(1, +(opts.p ?? 0)));
  const [W, H] = planLight.size, S = setFrame(W, H);

  /** nível da água como fração da altura (o mesmo da cena SVG: y = 112 − 76p num quadro de 130) */
  const levelOf = (/** @type {number} */ p) => (112 - 76 * p) / 130;
  /** o plano com a água no nível de p */
  function planFor(/** @type {number} */ p) {
    const plan = JSON.parse(JSON.stringify(PLANS[mode] || planLight)), L = levelOf(p);
    const w = plan.shapes.find((/** @type {any} */ s) => s.id === 'water');
    w.shape.box = [0, L, 0.71, 0.93 - L];
    plan.light.mirrors = [{ axis: 'y', line: L, plane: 'play' }];
    return plan;
  }
  const PAINT = { shapeOf, formOf, materialOf, paintSurface };

  /** @type {any} */ let B = null;
  /** @type {any} */ let ENV = null;
  /** @type {any[]} */ let LIGHTS = [];
  function build() {
    B = blockoutScene(planFor(P), { view: [W, H], paint: PAINT });
    registerPalette('plan', buildPalette({ colors: B.colors }));
    ENV = withUrlEnv(B.stack.apply({ ...B.env, palette: 'plan', loop: T, bloom: { halo: 0 }, lights: { dither: 0.02 } }));
    LIGHTS = B.lamps.map((/** @type {any} */ l, /** @type {number} */ i) => ({ name: `lamp${i + 1}`, ...l, color: hexToLinear(l.color), kind: 'point' }));
  }
  build();

  // ---- marcas em movimento (px da cena; tudo em px inteiros)
  const CLOUD = { x: Math.round(0.245 * W), y: Math.round(0.15 * H), w: Math.round(0.065 * W) };   // a base da nuvem
  const RAIN_LEN = Math.round(0.11 * H), DROPS = 7;
  const RAIN = 0x9fe3ff, CREST = 0x7fe6da, BODY = 0x1f8fae, DEEP = 0x2aa6c4;
  const OUT = { x: Math.round(0.846 * W), y: Math.round(0.79 * H) };   // a saída do vertedouro, ao pé da barragem
  const GAUGE = { x: Math.round(0.556 * W) + 1, y0: Math.round(0.3 * H), y1: Math.round(0.87 * H) };   // a régua: marcas a cada 5 px
  // o contorno do vale (a mesma linha da cena SVG): uma borda de luz de 1 px no alto do morro da frente
  const VALE = [[0, 0.23], [0.06, 0.26], [0.12, 0.36], [0.18, 0.55], [0.24, 0.72], [0.31, 0.83], [0.64, 0.87], [0.71, 0.88], [0.83, 0.9], [0.9, 0.87], [1, 0.846]];
  const RIM = (() => { const ys = new Int16Array(W);
    for (let x = 0; x < W; x++) { const u = (x + 0.5) / W; let k = 0; while (k < VALE.length - 2 && VALE[k + 1][0] < u) k++;
      const [a, b] = [VALE[k], VALE[k + 1]], t = (u - a[0]) / (b[0] - a[0]); ys[x] = Math.round((a[1] + (b[1] - a[1]) * t) * H); }
    return ys; })();
  const RIM_C = 0x2f6f73, TICK = 0x18181b;

  /** @type {any} */ let M = null;
  function createMovers() {
    const wind = createWind({ x: S.len(8), gust: S.len(12), seed: B.seed, loop: T });
    const life = createLife({ wind, view: [W, H], seed: B.seed, loop: T, layers: B.stack });
    const L = Math.round(levelOf(P) * H);
    const crest = life.add(createWaterSurface({ x: 0, y: L, w: Math.round(0.705 * W), colors: [CREST, BODY, DEEP], amp: 1, swell: 0.6, depth: 2, front: true }));
    return { life, crest };
  }

  const scene = (/** @type {any} */ app) => {
    let tick = 0;
    const step = (/** @type {number} */ dt) => { if (dt > 0) tick++; M.life.update(dt, scene.camera); };
    const enterWorld = () => {
      const baked = bakeScene({ layers: B.stack.layers, stages: B.stages, view: [W, H], size: B.size, seed: B.seed });
      app.renderer.setEnvironment(ENV);
      app.renderer.preloadPalette('plan');
      app.setLayers(baked);
      M = createMovers();
      step(0);
    };
    const scene = {
      camera: { x: B.first[0], y: B.first[1] },
      enter: enterWorld,
      rebuild() { build(); enterWorld(); },
      update() { step(STEP); },
      /** @param {number} t */
      time(t) { M.life.reset(); tick = 0; for (let i = 0, n = Math.round(t / STEP); i < n; i++) step(STEP); step(0); },
      /** @param {any} r */
      render(r) {
        M.life.draw(r.batch, 0, r.camera);
        M.life.draw(r.batch, 1);
        M.life.drawFx(r.fx);
        M.life.lights(r);
        for (const l of LIGHTS) r.addLight(l);
        // chuva: gotas de 1×2 px que caem 1 px por tick, cada uma com a sua fase; forma fechada, o laço fecha
        r.fx.style({ air: true });
        const per = RAIN_LEN + 6;                           // ticks por queda (1 px/tick) + uma pausa
        for (let i = 0; i < DROPS; i++) {
          const k = (tick + i * 11) % per;
          if (k >= RAIN_LEN) continue;
          const x = CLOUD.x + ((i * 9 + 3) % CLOUD.w) - ((k / 6) | 0);   // inclinada com o vento: 1 px a cada 6
          r.fx.rect(x, CLOUD.y + k, 1, 2, RAIN, 0.85);
        }
        r.fx.style({ air: false });
        // borda do vale e marcas da régua (fixas, sem luz própria: tinta exata)
        for (let x = 0; x < W; x++) if (x < Math.round(0.70 * W) || x > Math.round(0.85 * W)) r.fx.rect(x, RIM[x], 1, 1, RIM_C, 1);
        for (let y = GAUGE.y0, i = 0; y < GAUGE.y1; y += 5, i++) r.fx.rect(GAUGE.x, y, i % 5 ? 2 : 4, 1, TICK, 1);
        // jorro do vertedouro (p > 0.6): um arco de blocos que se renova a cada 4 ticks
        if (P > 0.6) {
          const ph = (tick >> 2) % 4;
          for (let j = 0; j < 6; j++) {
            const s = j + ph * 0.25, x = OUT.x + Math.round(s * 1.6), y = OUT.y + Math.round(s * s * 0.28);
            r.fx.rect(x, y, 2, 1, j % 2 ? DEEP : CREST, 1);
          }
        }
      },
      inspect: () => ({ warnings: [...B.warnings, ...M.life.warnings], lamps: LIGHTS.length, loop: T, p: P }),
      boxes: () => [],
    };
    return scene;
  };

  const SKY = { light: [0x08 / 255, 0x3d / 255, 0x52 / 255], dark: [0x06 / 255, 0x2b / 255, 0x3a / 255] };
  const app = await createApp({ canvas, width: W, height: H,
    seed: B.seed, rendererOptions: { depth: B.stack.depth, letterbox: SKY[mode] }, scenes: { main: scene }, initial: 'main' });
  /** para o app: muda o nível (refaz o bake) ou o modo claro/escuro */
  const api = {
    setProgress(/** @type {number} */ p) { p = Math.max(0, Math.min(1, +p || 0)); if (Math.abs(p - P) < 0.002) return; P = p; app.scene?.rebuild?.(); },
    setMode(/** @type {string} */ m) { if (m === mode || !PLANS[m]) return; mode = m; app.scene?.rebuild?.(); },
    stop() { app.stop(); }, start() { app.start(); },
    app,
  };
  app.start();
  return api;

}
