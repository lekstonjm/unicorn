# La Licorne Baroque

Jeu de plateforme mobile à défilement horizontal : une licorne galope de gauche à droite à travers
six étages empilés d'un palais baroque, poursuivie par une **corruption** de fumée ténébreuse qui
grignote l'écran par la gauche.

## Jouer

Aucune dépendance ni build : servir le dossier en HTTP (les modules ES ne marchent pas en `file://`).

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000 (ou http://<ip-du-pc>:8000 depuis le téléphone)
```

En ligne : https://lekstonjm.github.io/unicorn/ (déployé automatiquement par `.github/workflows/pages.yml` à chaque push).

## Commandes

| Geste (pouce ou index) | Clavier | Effet |
|---|---|---|
| Swipe ↑ / tap | ↑, Espace, W/Z | Sauter. Sous un trou du plafond : monter à l'étage du dessus |
| Swipe ↓ | ↓, S | Au-dessus d'un trou du sol : plonger à l'étage du dessous (piqué en l'air) |
| — | P / Échap | Pause |

Les swipes se déclenchent dès que le doigt a parcouru ~22 px (sans attendre qu'on le lève), et on peut
enchaîner haut puis bas sans lever le doigt. Les ordres sont mémorisés un court instant : un swipe ↓
fait juste avant un trou est appliqué en arrivant dessus.

## Règles

- Les trous sont fermés par un **voile arc-en-ciel** : on galope dessus sauf si on swipe ↓.
  Des chevrons ▼ / ▲ signalent les trous utiles à l'approche.
- Obstacles qui ralentissent : buisson de roses épineuses, cristaux d'obsidienne, flaque de goudron,
  et **grille baroque** (impossible à sauter : il faut changer d'étage, une échappatoire précède
  toujours la grille).
- La licorne accélère avec le temps ; la corruption accélère par paliers toutes les 10 s et suit au
  moins 92 % de la vitesse de la licorne : chaque choc coûte du terrain. Vers 2 min elle devient plus
  rapide que la licorne à pleine vitesse.
- Paillettes = 10 points, étoile arc-en-ciel = boost de 3,5 s (on pulvérise les obstacles).
- Score = mètres parcourus + paillettes × 10 + obstacles pulvérisés × 25. Record sauvegardé localement.

## Technique

- `index.html` / `css/style.css` : interface (HUD, écrans titre / pause / fin)
- `js/main.js` : boucle de jeu, caméra, corruption, états, HUD
- `js/player.js` : physique de la licorne + sprite vectoriel animé (galop, crinière et queue arc-en-ciel)
- `js/world.js` : génération procédurale des étages (trous, obstacles, paillettes)
- `js/sprites.js` : sprites pré-rendus (dalles laquées noir et or avec dentelle, obstacles, miroirs, lustres)
- `js/render.js` : rendu Canvas 2D
- `js/shaders.js` : deux couches WebGL — fond (damas baroque, rubans arc-en-ciel acidulés, étoiles)
  et premier plan (corruption en fumée fbm avec yeux luisants, paillettes, aura de boost, vignettage)
- `js/particles.js`, `js/audio.js` (sons synthétisés + boîte à musique baroque), `js/input.js`

Réglages d'équilibrage dans `js/config.js`. Sans WebGL, le jeu bascule sur un rendu 2D simplifié.
