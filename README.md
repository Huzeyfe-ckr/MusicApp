# Platine

Une platine vinyle pour écouter ses playlists YouTube et YouTube Music dans le navigateur.

**[Ouvrir l'app](https://huzeyfe-ckr.github.io/MusicApp/)**

![Vue complète : la playlist, le vinyle et la vidéo](docs/vue-complete.jpg)

| Étagère à vinyles | Carnet d'écoute |
| --- | --- |
| ![Les playlists comme des pochettes de disques](docs/etagere.jpg) | ![Le bilan du mois : temps d'écoute, morceaux et artistes](docs/carnet.jpg) |

La vue platine existe en trois éditions : champagne, noir et laiton, noyer.

| Champagne | Noir et laiton | Noyer |
| --- | --- | --- |
| ![Platine champagne](docs/vue-platine.jpg) | ![Platine noire et laiton](docs/platine-noir.jpg) | ![Platine en noyer](docs/platine-noyer.jpg) |

| Sur mobile | Carte à partager |
| --- | --- |
| <img src="docs/mobile.jpg" alt="L'app sur mobile" width="260"> | <img src="docs/carte.jpg" alt="Une carte du morceau en cours" width="340"> |

Il y a aussi les sons du bras et du disque, une lumière qui suit l'heure de la journée, et l'installation sur ordinateur ou téléphone. Tout se règle dans l'onglet Réglages.

## Utilisation

Colle le lien d'une playlist YouTube Music publique ou non répertoriée, puis lance la lecture.

Si l'import échoue, ou pour utiliser la recherche, ajoute une clé « YouTube Data API v3 » (gratuite) dans l'app. Elle reste dans ton navigateur : ne la mets jamais dans ce dépôt.

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvre http://localhost:3000.
