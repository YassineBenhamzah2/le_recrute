# Plans du film « Du dépôt au classement » (section #parcours)

Fichiers attendus : `public/cinema/01.jpg` … `05.jpg` — 16:9, 2400 px de large, JPEG qualité ~82 (< 400 Ko chacun).
Tant qu'un fichier manque, le plan affiche son cadre lumineux CSS : rien ne casse.

Modèle conseillé : **Nano Banana Pro** (marqué « unlim » sur le plan Plus → 0 crédit à vérifier dans l'interface),
format 16:9, résolution 2k. Générer 2–4 variantes par plan, garder la meilleure.

Suffixe commun (à coller à la fin de chaque prompt, identique pour garder le même étalonnage) :

> cinematic film still, anamorphic lens look, shot on ARRI Alexa, deep midnight-blue color grade with a single royal-blue (#2347E0) practical light, soft volumetric haze, shallow depth of field, fine film grain, Morocco, no text, no letters, no logos, no watermark, dark empty negative space in the lower-left third

1. **01.jpg — Un soir, un dossier.**
   A young Moroccan woman in her mid-twenties at a small desk by a window at night in a Casablanca apartment, laptop light on her face, a folder of diplomas beside her, city lights blurred outside, seen in profile, calm determination.

2. **02.jpg — Le score tombe à la seconde.**
   Macro close-up of a printed academic transcript on a desk, a thin royal-blue light line sweeping across the paper like a scanner, the numbers soft and unreadable, dust floating in the beam.

3. **03.jpg — Un premier regard.**
   Over-the-shoulder shot of a Moroccan reviewer in his forties in a quiet office at dusk, studying a document under a desk lamp, two monitors showing scanned pages side by side, neat stacks of folders.

4. **04.jpg — Puis un second.**
   Close-up of a hand holding a rubber stamp just above an official document, the decisive instant before it lands, warm desk-lamp light against cool blue ambient light.

5. **05.jpg — Classés au mérite.**
   Wide shot at dawn: a few young people walking toward a modern public institution building in Rabat, first light turning the horizon from royal blue to soft gold, long shadows, hopeful.

Option crédits (une seule vidéo, pour le plan 1 uniquement) : image → vidéo depuis 01.jpg, 6 s, sans son,
mouvement de caméra lent (push-in), en brouillon 480p d'abord (Seedance 2.5 `draft`), puis finaliser en 1080p.

---

# Film d'ambiance du héros (page d'accueil)

Fichiers attendus : `public/hero/hero.mp4` (+ `public/hero/hero-poster.jpg`, la première image).
La vidéo passe **sous** les particules, à 60 % en mode « screen » : il faut une image **sombre**, où seules les lumières comptent.
Tant que le fichier manque, le héros garde sa scène de particules seule.

1. **Image de départ** — Nano Banana Pro (unlim), 16:9, 2k :
   > Slow aerial night view high above a Moroccan city (Casablanca), the street grid drawn only by tiny lights in royal blue (#2347E0) and soft white, the Atlantic coastline as a dark edge, a thin line of dawn light at the far horizon, almost black sky, cinematic, anamorphic, fine film grain, no text, no logos, no landmarks in close-up

2. **Vidéo** — image → vidéo, **Seedance 2.5 en `draft` (480p) d'abord**, puis finaliser le meilleur en 1080p (seul poste où l'on dépense des crédits) :
   - start_image **et** end_image = la même image de départ (la boucle se referme sans saut)
   - durée 8 s, sans son (`generate_audio: false`), 16:9
   - prompt : *very slow drone push-in, the city lights gently pulse and drift like data flowing along the streets, no cuts, steady, calm, seamless loop*

3. Déposez le MP4 tel quel : je le compresse ensuite (H.264, sans piste audio, < 6 Mo) et j'extrais le poster.
