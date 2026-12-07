# Données historiques

## Volumétrie

| Dataset | Entrées | Fichier |
| --- | --- | --- |
| Pilotes | 205 | `src/data/drivers.ts` |
| Écuries | 62 | `src/data/teams.ts` |
| Circuits | 80 | `src/data/circuits.ts` |
| Livrées | 78 | `src/data/liveries.ts` |
| Memes | 142 | `src/data/memes.ts` |
| Cartes générées | 1 150 | `src/data/catalog.ts` |

Les cartes ne sont pas écrites à la main : elles sont générées à partir des enregistrements historiques.
Une même personne peut donc avoir plusieurs variantes (carrière, Première Édition, Vainqueur de Course, Champion du Monde,
Panthéon, saison de titre, édition limitée) **sans dupliquer ni inventer de statistiques**.

## Règles éditoriales

1. **Faits et humour sont séparés.** Les biographies, palmarès et contextes de circuits sont factuels. Les
   blagues vivent uniquement dans `memes.ts`, champ `description` ; le champ `context` documente l'événement
   réel (ou précise qu'il s'agit d'une blague communautaire sans événement précis).
2. **Aucune donnée présentée comme historique n'est inventée.** Les variantes réutilisent les totaux de
   carrière enregistrés (victoires, podiums, poles, titres, années).
3. **Visuels identifiés.** Les cartes utilisent des photographies Wikimedia Commons sous licence CC BY / CC BY-SA,
   créditées dans `src/data/photos.ts` et sur la page « Crédits photos », ou des illustrations vectorielles
   originales (casque, monoplace stylisée, tracé de circuit et 18 motifs de memes). Les logos d'écuries sont des
   marques téléchargées depuis Wikipédia / Wikimedia Commons, référencées dans `src/data/teamLogos.ts` et utilisées
   uniquement pour identifier les constructeurs ; les écuries sans fichier exploitable reçoivent un wordmark
   typographique. Une carte sans photo exacte reçoit une photo d'illustration de sa catégorie, signalée comme telle
   sur sa fiche.
4. **Tracés stylisés.** Les silhouettes de circuits sont des dessins dans une boîte 0–100, pas des données
   géographiques. L'interface l'indique (« tracé stylisé »).
5. **Aucun historique de prix simulé.** Les graphiques n'affichent que les transactions réellement
   enregistrées localement. Sans données, la fiche affiche « données insuffisantes ».

## Sources

Les données ont été compilées à partir des archives publiques du championnat du monde de Formule 1
(palmarès officiels, bases statistiques historiques telles que les archives Wikipedia / StatsF1 / FORIX,
programmes et résultats de Grands Prix). Les noms d'écuries, modèles de voitures, circuits et sponsors sont
des faits historiques.

### Précision

- Les totaux des pilotes et écuries suivent les records connus jusqu'à la fin de la saison 2025.
- Les podiums/poles de certains pilotes des années 1950–1970 et quelques chiffres 2025 sont arrondis à l'unité
  la plus proche.
- Les totaux historiques des constructeurs sont des meilleures estimations consolidées.
- Les records du tour ne sont renseignés que lorsque la version officielle est bien documentée.
- Les compteurs de virages des circuits routiers anciens sont arrondis lorsque les sources divergent.

**Aucune donnée n'est garantie exacte au sens d'une base officielle.** Pour un usage éditorial ou un record
précis, vérifiez la valeur auprès d'une source FIA/officielle avant publication.

## Corriger ou enrichir

1. Modifier l'enregistrement concerné dans le fichier de dataset (identifiants en kebab-case, chaînes en
   guillemets doubles, textes en français).
2. Les identifiants doivent rester stables : ils servent de clé aux cartes, aux sauvegardes et aux prix.
3. Relancer `bun run typecheck` puis `bun run build`. Le catalogue se régénère automatiquement.
4. Les sauvegardes existantes ne sont pas invalidées : `sanitizeState` ignore les cartes devenues inconnues.

## Attribution

- Les illustrations de cartes et de memes sont originales (SVG générés par le projet).
- Les polices (Chakra Petch, Inter, JetBrains Mono) sont chargées depuis Google Fonts.
- Les icônes proviennent de Lucide (licence ISC).
- Les noms et marques cités appartiennent à leurs propriétaires. Ce projet de fan n'est pas affilié à la FIA,
  à la Formula One Group ni aux écuries.
