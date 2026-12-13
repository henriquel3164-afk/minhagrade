# MinhaGrade · cena "Recursos hídricos" (pixelcore)

Deliverable: loop (faixa do topo do app, roda sem parar; laço de 8 s)
Anchor: none

FRAME      260×94 (a proporção 360:130 da cena SVG); o menor elemento que precisa ler são as marcas da régua (1 px a cada 5 px) e as gotas (1×2 px). Escala inteira do renderer (3× num celular de 400 px CSS a DPR 2); sobra em volta na cor da faixa (letterbox = --deep)
INPUT      a cena SVG do app (autoridade para o que existe e onde: vale, reservatório, régua, torre de tomada, barragem, pluviômetro, nuvem com chuva, rio a jusante, jorro acima de 60 %); as cores do tema água (não mudam)
PLANES     fore: o morro e o fundo do vale, silhueta escura com borda de luz de 1 px (21–37) · play: água, barragem, torre, régua, pluviômetro (50–100) · mid: morros (31–47) · far: serra (38–54) · sky: a cor da faixa
SHAPES     vale (contorno da SVG), água (caixa até o nível), barragem (trapézio), crista, torre, ponte, régua + tampa vermelha, saída, poste + funil do pluviômetro, nuvem, lâmpada
FORMS      barragem: plano com yaw 35 · torre e régua: cilindros · nuvem: domo · morros e serra: relevo · água: plana com reflexo
MATERIALS  barragem: painéis (juntas de concretagem) · morros: grão · água: listras horizontais, reflect .55, gloss .6
LIGHT      key de 125° (alto à esquerda), elevação 40, #e6f4ff · fill .42/.55 · névoa #2b6f84 20–60 % · uma lâmpada quente (#ffd27a) na crista · reflexo da água na linha do nível
MOTION     crista d'água (createWaterSurface, amp 1) · chuva: 7 gotas, 1 px por tick, fase própria, inclinada 1 px a cada 6 · jorro: arco de 6 blocos que se renova a cada 4 ticks (só com p > 0,6)
PALETTE    82 cores geradas pelo plano (ramps por material), sem cor nova fora do tema
FORMAT     bundle IIFE embutido no index.html como texto (#mgscene), avaliado depois da primeira pintura; setProgress(p) refaz o bake · BANNED: sprite/bitmap colado · QA: água, barragem, vale, morros
