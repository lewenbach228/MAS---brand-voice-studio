# Plan éditorial 30 jours — Brand Voice Studio

## Recommandation de diffusion

Pour éviter la dispersion :

- **Canal principal : LinkedIn**
- **Canal secondaire : YouTube (courtes démos / captures commentées)**
- **Canaux à ne pas prioriser maintenant : Facebook, X, Instagram**

### Pourquoi ce choix

LinkedIn est le meilleur canal pour ce projet parce que :
- le sujet est à la fois produit, IA, contenu et workflow
- la cible comprend mieux la valeur d’un système multi-agent
- tu peux y publier :
  - démos
  - architecture
  - coulisses de développement
  - limites et arbitrages
  - avant/après

YouTube sert surtout de **preuve visuelle** :
- 1 démo courte du produit
- 1 vidéo “build / retrospective”

Facebook te disperserait trop pour l’instant.  
Tu pourras toujours recycler plus tard les meilleurs posts LinkedIn.

## Objectif du mois

Construire une présence claire autour d’un message simple :

> Brand Voice Studio est un système multi-agent qui prend un contenu source, le valide, le réécrit pour une plateforme sociale cible, évalue la sortie, puis apprend de chaque run.

## Piliers éditoriaux

### 1. Problème
- pourquoi un simple prompt ne suffit pas
- pourquoi les contenus IA sonnent génériques
- pourquoi la réécriture multi-plateforme est difficile

### 2. Produit
- ce que fait Brand Voice Studio
- comment les agents se passent le relais
- comment une source devient une vraie copy sociale

### 3. Architecture
- séparation des rôles
- backend local + SQLite
- boucle d’évaluation
- learning loop

### 4. Limites et honnêteté
- ce que le système sait faire
- ce qu’il ne sait pas faire
- pourquoi ce n’est pas un scraper magique
- pourquoi un score ne remplace pas un humain

### 5. Sécurité et qualité
- prompt injection
- claims vagues
- hallucinations
- amplification marketing
- rôle de Source Validation et Quality Review

### 6. Build in public
- erreurs de conception
- pivots
- bugs de cycle
- ce que tu as appris en rendant le système cohérent

## Formats retenus

### LinkedIn
- post texte
- carousel
- screenshot commenté
- teaser vidéo

### YouTube
- 1 vidéo démo produit
- 1 vidéo retrospective / build in public

## Rythme recommandé

- **3 posts LinkedIn par semaine**
- **1 carousel LinkedIn par semaine**
- **2 vidéos YouTube sur le mois**

Total :
- 12 posts LinkedIn
- 4 carousels LinkedIn
- 2 vidéos YouTube

## Calendrier 30 jours

## Semaine 1 — Positionnement

### Jour 1 — Post LinkedIn
**Thème :** lancement du projet  
**Hook :** J’ai arrêté de construire un simple générateur de posts IA.  
**Angle :** expliquer le problème et présenter la solution  
**CTA :** demander si les gens veulent voir le workflow complet

### Jour 3 — Carousel LinkedIn
**Thème :** pourquoi un simple prompt ne suffit pas  
**Structure :**
1. le mythe
2. le vrai problème
3. pourquoi les contenus IA se ressemblent
4. pourquoi il faut plusieurs rôles
5. conclusion

### Jour 5 — Post LinkedIn
**Thème :** le use case réel du projet  
**Hook :** Le vrai sujet, ce n’est pas de générer du contenu. C’est de transformer une source existante en copy publiable.  
**CTA :** demander si les gens veulent un avant/après

### Jour 7 — YouTube vidéo 1
**Titre :** Démo de Brand Voice Studio en 90 secondes  
**But :** montrer le run complet  
**Support :** utiliser le script vidéo déjà rédigé

## Semaine 2 — Produit

### Jour 9 — Post LinkedIn
**Thème :** avant / après  
**Hook :** J’ai pris un post source banal et je l’ai transformé en post LinkedIn via un workflow multi-agent.  
**Contenu :** source brute + résultat + commentaire

### Jour 11 — Post LinkedIn
**Thème :** passage de relais entre agents  
**Hook :** Ce qui rend un système multi-agent crédible, ce n’est pas le nombre d’agents. C’est la clarté du relais entre eux.  
**CTA :** demander quel maillon les gens jugent le plus critique

### Jour 13 — Carousel LinkedIn
**Thème :** les 4 agents visibles  
**Slides :**
1. Source Analysis
2. Source Validation
3. Content Writer
4. Quality Review
5. Learning Loop

### Jour 14 — Post LinkedIn
**Thème :** pourquoi l’output ne suffit pas  
**Hook :** Une bonne sortie IA sans contrôle qualité, c’est juste une illusion de fiabilité.  
**CTA :** introduire la logique de scoring

## Semaine 3 — Architecture et qualité

### Jour 16 — Post LinkedIn
**Thème :** architecture du système  
**Hook :** J’ai volontairement gardé une architecture locale et simple pour rendre la démo plus solide.  
**Points :**
- Node
- React
- SQLite
- Gemini
- pourquoi pas de cloud inutile

### Jour 18 — Post LinkedIn
**Thème :** ce que l’evaluator t’apprend sur la qualité  
**Hook :** Le plus dur n’était pas de générer du texte. C’était d’apprendre au système à reconnaître un post simplement “correct”.  
**CTA :** proposer un post détaillé sur l’evaluator

### Jour 20 — Carousel LinkedIn
**Thème :** comment je note une sortie  
**Slides :**
1. factual accuracy
2. source coverage
3. prompt compliance
4. clarity
5. tone match
6. completeness

### Jour 21 — YouTube vidéo 2
**Titre :** Ce que j’ai appris en construisant un système multi-agent de réécriture  
**But :** vidéo plus personnelle / retrospective

## Semaine 4 — Limites, sécurité, crédibilité

### Jour 23 — Post LinkedIn
**Thème :** limites honnêtes du projet  
**Hook :** Mon système multi-agent fonctionne, mais voici exactement ce qu’il ne fait pas.  
**Points :**
- pas de chaîne de pensée exposée
- pas de fact-check web complet
- dépendance au transcript YouTube
- score != vérité absolue

### Jour 25 — Post LinkedIn
**Thème :** prompt injection et contenu source  
**Hook :** Dès qu’on laisse entrer une source externe, la sécurité du système change complètement.  
**Points :**
- source malveillante
- instructions cachées
- amplification de promesses
- garde-fous

### Jour 27 — Carousel LinkedIn
**Thème :** les erreurs qui m’ont forcé à pivoter  
**Slides :**
1. vouloir trop scraper
2. vouloir trop configurer
3. evaluator sans source
4. cycle mal géré
5. ce que j’ai simplifié

### Jour 29 — Post LinkedIn
**Thème :** bilan du projet  
**Hook :** Ce projet m’a appris que les systèmes multi-agents deviennent intéressants quand ils ne se contentent pas de générer.  
**CTA :** demander si les gens veulent le repo / la démo / un breakdown technique

## Les 6 contenus prioritaires

Si tu veux aller vite, commence par ceux-là :

1. post LinkedIn de lancement
2. vidéo démo courte
3. post avant/après
4. carousel sur les agents
5. post sur l’evaluator
6. post sur les limites honnêtes

## Règles éditoriales à garder

- parler d’un **use case concret**
- éviter les promesses floues sur “l’IA qui pense”
- montrer le produit, pas seulement le concept
- assumer les limites
- transformer les bugs et pivots en contenus intelligents

## Ce qu’il faut préparer avant publication

- 3 screenshots propres
- 1 vidéo démo courte
- 1 run de référence
- 1 run secondaire
- 1 run backup
- 1 page portfolio
- 1 post LinkedIn de lancement

## Priorité recommandée

### À faire maintenant
1. figer le run de référence
2. enregistrer la vidéo courte
3. écrire le post LinkedIn de lancement

### À faire ensuite
4. produire le carousel “simple prompt vs multi-agent”
5. écrire le post architecture
6. écrire le post limites

## Message central du mois

> Les systèmes multi-agents deviennent vraiment utiles quand ils analysent, valident, réécrivent, évaluent et apprennent — au lieu de simplement générer du texte.
