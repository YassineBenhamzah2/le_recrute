# Méritia — brief Higgsfield (tout le site)

Idée : **des milliers de lumières qui s'alignent en une seule ligne** — des dossiers dispersés qui deviennent un classement juste.
Palette : nuit (bleu minuit), une seule lumière bleu roi, une touche d'ambre (l'urgence, la clôture).

## Règles
- Images : **Nano Banana Pro**, 2k, marqué « unlim » sur le plan Plus (vérifier que le compteur ne bouge pas). 2 à 4 variantes, garder la meilleure.
- **Générer l'image 1 en premier.** Pour toutes les autres, l'ajouter en *image reference* avec : « match the color grade, lighting and film grain of the reference ».
- Vidéos : seul poste qui consomme des crédits. Toujours depuis une image validée, **draft 480p d'abord**, puis finaliser en 1080p.
- Les personnes sont fictives : jamais présentées comme de vrais candidats ou des témoignages.

## STYLE LOCK — à coller à la fin de CHAQUE prompt image
> cinematic film still, shot on ARRI Alexa 35 with an anamorphic lens, night-to-dawn palette: deep midnight navy shadows (#03061A), a single royal-blue key light (#2347E0), one small warm amber accent (#FFB020), soft volumetric haze, shallow depth of field, fine 35mm film grain, contemporary Morocco, quiet and dignified, no text, no letters, no logos, no watermark

---

## 1. Film du héros (accueil) — `public/hero/hero.mp4` + `hero-poster.jpg`
**Image (16:9)** :
> A vast dark plain at the blue hour, thousands of tiny floating points of royal-blue light drifting in the air like fireflies, slowly gathering into one long, perfectly straight luminous line that runs toward the horizon where a thin band of dawn breaks; a lone young Moroccan woman in a simple dark coat stands small in the lower right, looking at the line; epic scale, minimal composition, the left half of the frame is empty dark sky

**Vidéo** — Seedance 2.5, mode `omni_reference`, start_image = l'image ci-dessus, 8 s, 16:9, `generate_audio: false`, `draft: true` :
> the floating lights slowly drift and align into the luminous line, very slow camera push-in, subtle haze movement, the woman stays still, no cuts, calm and majestic, seamless loop

## 2. Film « Du dépôt au classement » — `public/cinema/01.jpg` … `05.jpg` (16:9)
1. > A young Moroccan woman in her mid-twenties at a small desk by a window at night in a Casablanca apartment, laptop light on her face, a folder of diplomas beside her, city lights blurred outside, seen in profile, calm determination
2. > Macro close-up of a printed academic transcript on a dark desk, a thin royal-blue light line sweeping across the paper like a scanner, the numbers soft and unreadable, dust floating in the beam
3. > Over-the-shoulder shot of a Moroccan reviewer in his forties in a quiet office at dusk, studying a document under a desk lamp, two monitors showing scanned pages side by side, neat stacks of folders
4. > Close-up of a hand holding a rubber stamp just above an official document, the decisive instant before it lands, warm amber desk-lamp light against cool royal-blue ambient light
5. > Wide shot at dawn: a few young people walking toward a modern public institution building in Rabat, first light turning the horizon from royal blue to soft amber, long shadows, hopeful

## 3. Pages — `public/pages/…`
- **concours.jpg** (16:9) — l'attente, l'opportunité :
  > Grand hall of a modern Moroccan public building at night, tall carved cedar-wood walls and zellige-inspired geometric patterns in shadow, a long row of empty chairs facing a single open doorway glowing royal blue, perfect symmetry, light shafts from above
- **simulateur.jpg** (16:9) — l'équité :
  > Macro shot of a precise brass and glass balance scale, perfectly level, on a black background, lit by one royal-blue key light with a thin amber rim light, tiny dust particles, extreme detail
- **institutions.jpg** (16:9) — l'État, la solidité :
  > Architectural detail of modern Moroccan public architecture at dawn, white concrete arches and geometric moucharabieh screens casting long patterned shadows, royal-blue sky gradient, empty and serene
- **auth-connexion.jpg** (3:4) :
  > Portrait of a young Moroccan man in his twenties in a dark shirt standing in a dim corridor, his face softly lit by royal-blue light coming from an open door ahead, calm confident expression, looking slightly off camera
- **auth-inscription.jpg** (3:4) :
  > Portrait of a young Moroccan woman in her twenties with a dark blazer, standing at the threshold of a bright doorway, royal-blue light on her face, a thin amber glow behind her, hopeful, looking forward
- **espace.jpg** (1:1) — l'espace candidat :
  > Top-down view of a single white sheet of paper on a dark wooden desk under a royal-blue lamp, a fountain pen beside it, a small amber light reflection, minimal
- **horizon.jpg** (21:9) — fond du dernier appel (« … ferme dans ») :
  > The curve of the Earth seen from high above the clouds at dawn, a thin arc of royal-blue light fading into amber at the center, vast empty dark sky above, calm

## 4. Option (crédits) — `public/cinema/01.mp4`
Seedance 2.5 depuis 01.jpg, 6 s, sans son, draft d'abord :
> very slow push-in toward the woman, the laptop light flickers softly on her face, the city lights breathe outside the window, no cuts

---

**Budget** : 13 images ≈ 0 crédit (unlim) · 1 vidéo héros (obligatoire) · 1 vidéo plan 1 (option).
Déposez les fichiers aux chemins indiqués (ou n'importe où : donnez-moi le dossier), je compresse et je refais le design autour.
