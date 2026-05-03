Ce dossier contient les carousels LinkedIn prets a monter dans Canva.

Structure :
- un sous-dossier par carousel
- `slides.txt` : texte final slide par slide
- `storyboard.json` : role et intention de chaque slide
- `image-briefs.json` : prompts d'images de fond sans texte

Generation des prompts images :
- node scripts/export-carousel-image-prompts.mjs

Generation des fonds :
- node scripts/generate-carousel-images.mjs
