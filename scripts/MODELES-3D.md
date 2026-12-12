# Modèles 3D de l'atelier

Les fichiers `public/models/costume-droit.glb` et `public/models/costume-croise.glb` sont fabriqués à partir de
modèles Sketchfab sous licence CC BY 4.0. Les auteurs sont crédités sous le costume
(`credits` dans `src/components/atelier/models3d.ts`).

| Modèle d'origine (format GLB) | Auteur | Utilisé pour |
| --- | --- | --- |
| [Man Black Business Suit](https://sketchfab.com/3d-models/man-black-business-suit-7a669a06fb954d459985ccaa98672177) | Style3D CG | costume droit : veste, gilet, chemise, cravate, pantalon |
| [Double-Breasted Formal Blazer](https://sketchfab.com/3d-models/double-breasted-formal-blazer-9e19a3739042402ca7c27b7384923c22) | SathwikBannu | veste croisée |
| [Black Suit](https://sketchfab.com/3d-models/black-suit-aa409a429ecf4766b1c0e8c83fc15771) | sxnneh | souliers |

Les fichiers sources ne sont pas dans le dépôt : les télécharger sur Sketchfab (« Download 3D Model », GLB).

## Reconstruire

Depuis la racine du projet, avec les trois fichiers sources dans un dossier `SRC` :

```sh
# 1. Costume droit découpé en vêtements (veste, gilet, chemise, cravate, pantalon, boutons)
node scripts/preparer-costume.mjs "$SRC/man_black_business_suit.glb" tmp/decoupe.glb \
  "--boutons=blinn6SG,1_blinn6SG_6,Button_1061-Button,Button_1062-Button,1_blinn6SG" \
  "--garder=-Button1,NKNK-Button,-Button" "--gilet=1_blinn6SG,NKNK-Button" --revers=70,71,80,81

# 2. Même costume habillé de la veste croisée
node scripts/assembler-veste.mjs tmp/decoupe.glb "$SRC/double-breasted_formal_blazer.glb" tmp/croise.glb \
  "--noms=Black_Cloth.002:veste,Top_BlackPart.002:veste revers,Top_part_02.002:veste revers,blinn1.001:veste,Inside_01.002:doublure,Buttons.001:boutons"

# 3. Souliers sous les deux pantalons
node scripts/ajouter-souliers.mjs tmp/decoupe.glb "$SRC/black_suit.glb" tmp/droit-chausse.glb --noeuds=Object_4,Object_6
node scripts/ajouter-souliers.mjs tmp/croise.glb "$SRC/black_suit.glb" tmp/croise-chausse.glb --noeuds=Object_4,Object_6

# 4. Compression (environ 3 Mo par costume ; pas de simplification : elle fait traverser
#    la doublure du pantalon à travers le drap)
npm run modele:optimiser -- tmp/droit-chausse.glb public/models/costume-droit.glb
npm run modele:optimiser -- tmp/croise-chausse.glb public/models/costume-croise.glb
```

`npm run modele:inspecter -- fichier.glb` liste les pièces, matériaux et positions d'un modèle.
`node scripts/preparer-costume.mjs ... --detail` affiche le classement de chaque panneau.

## Ce que font les scripts

- **preparer-costume.mjs** : le costume Style3D range toutes ses pièces dans une seule texture. Le script
  sépare chaque panneau du maillage et le classe selon sa teinte dans cette texture (clair : chemise ; rayé :
  cravate ; bleuté : gilet ; descend aux chevilles : pantalon ; le reste : veste). Il recalcule les normales
  (rabats de poche sombres sinon) et allège les boutons. `--revers` désigne les panneaux du parement
  (numéros affichés par `--detail`) : ils passent en satin pour le smoking.
- **assembler-veste.mjs** : retire la veste droite et pose l'autre veste à sa place, à la même taille.
- **ajouter-souliers.mjs** : pose les souliers sous l'ourlet du pantalon.
- **uv-tissu.mjs** : ajoute à chaque vêtement des coordonnées de tissu en mètres (TEXCOORD_1). La photo du
  tissu se répète ainsi au même pas sur toutes les pièces et tous les modèles (`repeat` = photos par mètre).
