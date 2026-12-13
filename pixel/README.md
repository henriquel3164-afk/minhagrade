# Cenas pixel-art (pixelcore)

A cena do tema **Recursos hídricos** é desenhada pelo motor WebGL2 da skill [pixelcore](https://github.com/xikhar/pixelcore)
(licença MIT). O `index.html` carrega o motor já empacotado, como texto, em `<script type="text/plain" id="mgscene">`,
e só o avalia depois da primeira pintura. Sem WebGL2 (ou com erro) o app mostra a cena SVG de sempre.

| arquivo | o que é |
|---|---|
| `scene-agua.js` | a cena: `mount(canvas, { p, mode })` → `{ setProgress, setMode, stop, start }` |
| `brief.json`, `brief-dark.json` | a descrição da cena em frações do quadro (modo claro e escuro: só muda a cor do céu = `--deep`) |
| `plan.json`, `plan-dark.json` | o plano gerado a partir do brief (`refkit.mjs plan --brief`) |
| `DECISIONS.md` | a especificação da cena |
| `bundle-entry.js` | a entrada do pacote (`window.MGPixelScene.agua`) |
| `dev-main.js` | página de teste (`?p=0.6&mode=dark`) |

## Refazer o pacote

```bash
S=~/.claude/skills/pixelcore
node $S/scripts/new-project.mjs cena --kind loop --size 260x94   # copia o motor para cena/engine
cp pixel/* cena/ && cd cena
node $S/scripts/refkit.mjs plan --brief brief.json --out plan.json
node $S/scripts/refkit.mjs plan --brief brief-dark.json --out plan-dark.json
npx esbuild bundle-entry.js --bundle --minify --format=iife --target=es2020 --legal-comments=none --outfile=mgscene.js
```

Depois troque o conteúdo de `<script type="text/plain" id="mgscene">` no `index.html` pelo `mgscene.js`.

Uma linha do motor foi ajustada (`engine/gfx/renderer.js`, no ResizeObserver): quando a caixa em pixels do aparelho
volta igual à caixa CSS com DPR > 1, usa CSS × DPR. Sem isso, a cena sai numa escala menor nesses ambientes.
