# Platine

Une platine vinyle pour écouter ses playlists YouTube et YouTube Music.

## Lancer l'app

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000 et coller le lien d'une playlist publique ou non répertoriée.

## À savoir

- `npm run build` crée un site statique dans `out/`. Pour GitHub Pages, définir `PAGES_BASE_PATH=/nom-du-depot` avant la commande.
- La playlist est gardée dans le navigateur (`localStorage`). Sans clé, l'import échoue si le premier titre de la playlist interdit la lecture hors de YouTube.
- Une clé « YouTube Data API v3 » (gratuite) lève cette limite. Elle se colle dans l'app, reste dans le navigateur et ne doit jamais être mise dans le dépôt. La limiter aux sites `http://localhost:3000/*` et `https://<compte>.github.io/*`.
- La vidéo YouTube doit rester visible, faire au moins 200 × 200 px et ne rien avoir par-dessus (règles de YouTube).
- L'onde sonore est décorative : YouTube ne donne pas accès au son.
# MusicApp
