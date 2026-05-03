# Brand Voice Studio

Démo portfolio d’un système local de réécriture de contenu multi-agent.

Le produit prend un post source ou une vidéo YouTube avec transcript, le réécrit pour une plateforme sociale cible, évalue le résultat, puis apprend du run pour améliorer les sorties suivantes.

## Pourquoi ce projet existe

La plupart des démos IA s’arrêtent à :

> “générer un post”

Ce projet montre quelque chose de plus utile :
- un workflow **source-first**
- un **passage de relais visible** entre agents
- un **contrôle qualité** avant publication
- une **boucle d’apprentissage** après chaque exécution

L’objectif est de montrer comment un système agentique peut aider une marque, un créateur ou une équipe contenu à transformer une matière existante en vraie copy sociale, adaptée à chaque canal.

## Ce que montre la démo

Depuis l’interface, on peut :
- coller un **post source**
- ou fournir une **URL YouTube** avec transcript
- choisir une **plateforme cible**
- choisir un **angle de copywriting**
- lancer un run et voir les agents se passer le relais

Le système :
1. analyse la source
2. valide la matière extraite
3. la réécrit en copy sociale
4. évalue la sortie
5. enregistre une mémoire de run et des suggestions d’amélioration de prompts

## Workflow agentique

Le produit est présenté en cinq étapes visibles :

1. **Source Analysis**  
   Extrait depuis la source les idées utiles, les claims, les signaux de preuve et les zones d’incertitude.

2. **Source Validation**  
   Vérifie si la matière extraite est suffisamment propre, précise et exploitable pour alimenter le writer.

3. **Content Writer**  
   Réécrit la source dans un format natif à la plateforme visée : LinkedIn, Facebook, Instagram, X ou intro newsletter.

4. **Quality Review**  
   Note la sortie selon la fidélité à la source, la clarté, le ton, la complétude et la qualité du format.

5. **Learning Loop**  
   Enregistre le run et propose des améliorations de prompts à partir des faiblesses récurrentes.

## Positionnement produit

Ce projet n’est pas un outil de scraping éditorial lourd.

C’est un **système de transformation de contenu** pensé pour :
- les équipes de marque
- les créateurs solo
- les agences
- les démonstrations d’ops contenu
- les portfolios orientés workflows IA

Use case central :

> prendre un contenu existant, l’adapter à une nouvelle plateforme et à un nouvel angle éditorial, valider la qualité de la sortie, puis apprendre du résultat

## Vue d’ensemble de l’interface

### `Run`
- choisir le type de source : post ou vidéo
- choisir la plateforme sociale
- choisir l’angle de copywriting
- lancer le run
- visualiser le passage de relais entre agents
- copier la sortie sociale finale

### `Prompts`
- ajuster la doctrine éditoriale globale
- modifier les prompts de chaque agent
- régler la validation, le seuil d’acceptation et le comportement d’apprentissage

### `History`
- inspecter le dernier run
- revoir l’analyse source, la validation, la sortie finale, l’évaluation et les artefacts d’apprentissage

## Formats pris en charge

La démo est optimisée pour :
- post LinkedIn
- post Facebook
- caption Instagram
- thread X
- intro newsletter

## Stack technique

- **Backend :** Node.js + TypeScript
- **Frontend :** React + Vite
- **Persistance :** SQLite
- **LLM :** Gemini

## Lancer le projet en local

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer l’environnement

Créer un fichier `.env` à partir de `.env.example` et renseigner :

```bash
GEMINI_API_KEY=your_key_here
```

Des overrides de modèles sont disponibles dans `.env.example`.

### 3. Lancer le backend

```bash
npm run dev
```

### 4. Lancer l’interface

```bash
npm run ui:dev
```

### 5. Ouvrir l’application

```text
http://127.0.0.1:5173
```

## Flow de démo recommandé

Pour une vidéo portfolio propre :

1. cliquer sur **Reset demo**
2. coller un post source ou fournir une URL YouTube avec transcript
3. choisir un format social
4. choisir un angle comme `AIDA` ou `Storytelling`
5. lancer le run
6. montrer le workflow agents
7. ouvrir la sortie finale et l’évaluation
8. terminer sur le learning loop

## Scripts utiles

```bash
npm run dev
npm run ui:dev
npm run check
npm run test
npm run ui:build
```

## Ce que le projet démontre

- orchestration multi-agent
- rôles spécialisés par prompt
- réécriture sociale orientée plateforme
- revue qualité avant validation
- mémoire de run et amélioration de prompts
- interface pensée pour visualiser le passage de relais en vidéo

## Limites actuelles

- les runs YouTube dépendent de la disponibilité du transcript
- le système n’expose pas la chaîne de pensée brute du modèle
- `Source Validation` est une validation d’entrée avant écriture, pas un fact-check journalistique complet sur le web
- la prévisualisation du workflow est optimisée pour la démonstration, pas pour du streaming temps réel token par token

## Angle portfolio

Le projet est mieux présenté comme :

> un système multi-agent de transformation de contenu qui analyse une source, la valide, la réécrit pour une plateforme sociale cible, évalue la sortie et apprend de chaque run

## Prochaines briques à préparer

Pour bien promouvoir le projet, les prochains livrables recommandés sont :
- une vidéo de démo courte
- 3 captures propres
- un post LinkedIn de lancement
- une page projet sur le site portfolio
