import type { Exercise, Localized, Muscle, MuscleId } from './types';

const L = (en: string, fr: string): Localized => ({ en, fr });

export const muscles: Muscle[] = [
  { id: 'pectorals', name: L('Pectorals', 'Pectoraux'), view: 'front' },
  {
    id: 'front_delts',
    name: L('Front delts', 'Deltoïdes antérieurs'),
    view: 'front',
  },
  {
    id: 'side_delts',
    name: L('Side delts', 'Deltoïdes latéraux'),
    view: 'front',
  },
  { id: 'biceps', name: L('Biceps', 'Biceps'), view: 'front' },
  { id: 'forearms', name: L('Forearms', 'Avant-bras'), view: 'front' },
  { id: 'abs', name: L('Abdominals', 'Abdominaux'), view: 'front' },
  { id: 'obliques', name: L('Obliques', 'Obliques'), view: 'front' },
  { id: 'quads', name: L('Quadriceps', 'Quadriceps'), view: 'front' },
  { id: 'upper_back', name: L('Upper back', 'Haut du dos'), view: 'back' },
  { id: 'lats', name: L('Lats', 'Grand dorsal'), view: 'back' },
  {
    id: 'rear_delts',
    name: L('Rear delts', 'Deltoïdes postérieurs'),
    view: 'back',
  },
  { id: 'triceps', name: L('Triceps', 'Triceps'), view: 'back' },
  { id: 'lower_back', name: L('Lower back', 'Lombaires'), view: 'back' },
  { id: 'glutes', name: L('Glutes', 'Fessiers'), view: 'back' },
  { id: 'hamstrings', name: L('Hamstrings', 'Ischio-jambiers'), view: 'back' },
  { id: 'calves', name: L('Calves', 'Mollets'), view: 'back' },
];

export function muscleName(id: MuscleId): Localized {
  return muscles.find((muscle) => muscle.id === id)?.name ?? L(id, id);
}

export const exercises: Exercise[] = [
  {
    id: 'barbell-bench-press',
    name: L('Barbell bench press', 'Développé couché barre'),
    category: 'chest',
    primaryMuscles: ['pectorals'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'barbells',
    difficulty: 'intermediate',
    type: 'compound',
    environments: ['gym'],
    instructions: [
      L(
        'Lie on the bench with eyes under the bar and feet flat on the floor.',
        'Allongez-vous, les yeux sous la barre, pieds à plat au sol.',
      ),
      L(
        'Lower the bar with control to the lower chest, elbows at about 45 degrees.',
        'Descendez la barre sous contrôle jusqu’au bas des pectoraux, coudes à environ 45 degrés.',
      ),
      L(
        'Press up until the arms are straight without locking the elbows hard.',
        'Poussez jusqu’à tendre les bras sans verrouiller les coudes brutalement.',
      ),
    ],
    mistakes: [
      L(
        'Bouncing the bar off the chest.',
        'Faire rebondir la barre sur la poitrine.',
      ),
      L('Flaring the elbows to 90 degrees.', 'Écarter les coudes à 90 degrés.'),
    ],
    safety: [
      L(
        'Use safety arms or spotters for heavy sets.',
        'Utilisez les sécurités ou un partenaire pour les charges lourdes.',
      ),
    ],
    published: true,
  },
  {
    id: 'dumbbell-bench-press',
    name: L('Dumbbell bench press', 'Développé couché haltères'),
    category: 'chest',
    primaryMuscles: ['pectorals'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'dumbbells',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Hold a dumbbell in each hand at chest height, palms facing forward.',
        'Tenez un haltère dans chaque main à hauteur de poitrine, paumes vers l’avant.',
      ),
      L(
        'Lower the weights until the elbows are just below the bench line.',
        'Descendez les haltères jusqu’à ce que les coudes passent légèrement sous le banc.',
      ),
      L(
        'Press up and slightly together, keeping the wrists stacked over the elbows.',
        'Poussez vers le haut en rapprochant légèrement, poignets alignés sur les coudes.',
      ),
    ],
    mistakes: [
      L(
        'Letting the dumbbells drift wide at the bottom.',
        'Laisser les haltères s’écarter en bas du mouvement.',
      ),
    ],
    safety: [
      L(
        'Place the dumbbells on the thighs before sitting up.',
        'Posez les haltères sur les cuisses avant de vous redresser.',
      ),
    ],
    published: true,
  },
  {
    id: 'push-up',
    name: L('Push-up', 'Pompes'),
    category: 'chest',
    primaryMuscles: ['pectorals'],
    secondaryMuscles: ['front_delts', 'triceps', 'abs'],
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['home', 'outdoor', 'gym'],
    instructions: [
      L(
        'Set hands slightly wider than the shoulders and body in a straight line.',
        'Mains légèrement plus larges que les épaules, corps en ligne droite.',
      ),
      L(
        'Lower the chest toward the floor, elbows at about 45 degrees.',
        'Descendez la poitrine vers le sol, coudes à environ 45 degrés.',
      ),
      L(
        'Push the floor away and return to the start with a tight core.',
        'Repoussez le sol et revenez en position de départ, gainage actif.',
      ),
    ],
    mistakes: [
      L(
        'Sagging hips or a raised head.',
        'Hanches qui tombent ou tête relevée.',
      ),
    ],
    safety: [
      L(
        'Stop if you feel sharp wrist or shoulder pain; regress to incline push-ups.',
        'Arrêtez en cas de douleur vive au poignet ou à l’épaule ; passez aux pompes inclinées.',
      ),
    ],
    published: true,
  },
  {
    id: 'cable-fly',
    name: L('Cable fly', 'Écartés à la poulie'),
    category: 'chest',
    primaryMuscles: ['pectorals'],
    secondaryMuscles: ['front_delts'],
    equipment: 'cable',
    difficulty: 'beginner',
    type: 'isolation',
    environments: ['gym'],
    instructions: [
      L(
        'Set pulleys at shoulder height and step forward into a split stance.',
        'Réglez les poulies à hauteur d’épaules et avancez en fente.',
      ),
      L(
        'Bring the handles together in a wide arc in front of the chest.',
        'Ramenez les poignées en arc large devant la poitrine.',
      ),
      L(
        'Return slowly, feeling a stretch across the chest.',
        'Revenez lentement en ressentant l’étirement des pectoraux.',
      ),
    ],
    mistakes: [
      L(
        'Turning it into a press with bent arms.',
        'Transformer le mouvement en développé en pliant les bras.',
      ),
    ],
    safety: [
      L(
        'Keep a soft bend in the elbows throughout.',
        'Gardez une légère flexion des coudes pendant tout le mouvement.',
      ),
    ],
    published: true,
  },
  {
    id: 'pull-up',
    name: L('Pull-up', 'Tractions'),
    category: 'back',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'forearms'],
    equipment: 'bodyweight',
    difficulty: 'advanced',
    type: 'compound',
    environments: ['gym', 'outdoor'],
    instructions: [
      L(
        'Grip the bar slightly wider than shoulder width, arms fully extended.',
        'Prise un peu plus large que les épaules, bras tendus.',
      ),
      L(
        'Pull the elbows down toward the hips until the chin clears the bar.',
        'Tirez les coudes vers les hanches jusqu’à passer le menton au-dessus de la barre.',
      ),
      L(
        'Lower under control to a full hang.',
        'Redescendez sous contrôle jusqu’à une suspension complète.',
      ),
    ],
    mistakes: [
      L(
        'Swinging or kipping during early sets.',
        'Se balancer ou faire du kipping sur les premières séries.',
      ),
    ],
    safety: [
      L(
        'Use assisted or band variations until the shoulders feel stable.',
        'Utilisez des variantes assistées ou élastiques jusqu’à ce que les épaules soient stables.',
      ),
    ],
    published: true,
  },
  {
    id: 'one-arm-dumbbell-row',
    name: L('One-arm dumbbell row', 'Rowing haltère unilatéral'),
    category: 'back',
    primaryMuscles: ['lats', 'upper_back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'dumbbells',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Place one knee and hand on a bench, back flat, dumbbell hanging below the shoulder.',
        'Genou et main sur un banc, dos plat, haltère pendu sous l’épaule.',
      ),
      L(
        'Pull the dumbbell toward the hip, leading with the elbow.',
        'Tirez l’haltère vers la hanche en menant avec le coude.',
      ),
      L(
        'Lower fully to a stretch and repeat.',
        'Redescendez complètement jusqu’à l’étirement et répétez.',
      ),
    ],
    mistakes: [
      L(
        'Rotating the torso to lift heavier weight.',
        'Tourner le buste pour soulever plus lourd.',
      ),
    ],
    safety: [
      L(
        'Keep the spine neutral; reduce load if the lower back rounds.',
        'Gardez la colonne neutre ; réduisez la charge si le bas du dos s’arrondit.',
      ),
    ],
    published: true,
  },
  {
    id: 'lat-pulldown',
    name: L('Lat pulldown', 'Tirage vertical'),
    category: 'back',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'upper_back'],
    equipment: 'machines',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['gym'],
    instructions: [
      L(
        'Grip the bar wider than shoulders and sit with thighs secured.',
        'Prise plus large que les épaules, cuisses bien calées.',
      ),
      L(
        'Pull the bar to the upper chest while keeping the chest tall.',
        'Tirez la barre vers le haut de la poitrine en gardant la poitrine haute.',
      ),
      L(
        'Return slowly until the arms are straight.',
        'Revenez lentement jusqu’à tendre les bras.',
      ),
    ],
    mistakes: [
      L(
        'Leaning far back and using momentum.',
        'Se pencher fortement en arrière et utiliser l’élan.',
      ),
    ],
    safety: [
      L(
        'Release the bar gently; do not let it snap up.',
        'Relâchez la barre doucement ; ne la laissez pas remonter brusquement.',
      ),
    ],
    published: true,
  },
  {
    id: 'dumbbell-shoulder-press',
    name: L('Dumbbell shoulder press', 'Développé épaules haltères'),
    category: 'shoulders',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps', 'upper_back'],
    equipment: 'dumbbells',
    difficulty: 'intermediate',
    type: 'compound',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Sit tall with dumbbells at shoulder height, palms forward.',
        'Assis droit, haltères à hauteur d’épaules, paumes vers l’avant.',
      ),
      L(
        'Press overhead until the arms are nearly straight.',
        'Poussez au-dessus de la tête jusqu’à presque tendre les bras.',
      ),
      L(
        'Lower with control to shoulder height.',
        'Redescendez sous contrôle à hauteur d’épaules.',
      ),
    ],
    mistakes: [
      L(
        'Arching the lower back to finish the rep.',
        'Cambrer le bas du dos pour finir la répétition.',
      ),
    ],
    safety: [
      L(
        'Keep the ribs down and avoid pressing behind the neck.',
        'Gardez les côtes basses et évitez de pousser derrière la nuque.',
      ),
    ],
    published: true,
  },
  {
    id: 'lateral-raise',
    name: L('Lateral raise', 'Élévations latérales'),
    category: 'shoulders',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['front_delts'],
    equipment: 'dumbbells',
    difficulty: 'beginner',
    type: 'isolation',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Stand with light dumbbells at your sides, a slight bend in the elbows.',
        'Debout, haltères légers le long du corps, coudes légèrement fléchis.',
      ),
      L(
        'Raise the arms out to the sides up to shoulder height.',
        'Montez les bras sur les côtés jusqu’à hauteur d’épaules.',
      ),
      L(
        'Lower slowly over three seconds.',
        'Redescendez lentement en trois secondes.',
      ),
    ],
    mistakes: [
      L(
        'Swinging the body to lift the weight.',
        'Balancer le corps pour soulever la charge.',
      ),
    ],
    safety: [
      L(
        'Choose a weight that keeps the movement controlled.',
        'Choisissez une charge qui garde le mouvement contrôlé.',
      ),
    ],
    published: true,
  },
  {
    id: 'dumbbell-curl',
    name: L('Dumbbell curl', 'Curl biceps haltères'),
    category: 'biceps',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: 'dumbbells',
    difficulty: 'beginner',
    type: 'isolation',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Stand tall with elbows close to the ribs.',
        'Debout, coudes près des côtes.',
      ),
      L(
        'Curl the weights up while keeping the upper arms still.',
        'Remontez les haltères sans bouger les bras supérieurs.',
      ),
      L(
        'Lower over two to three seconds.',
        'Redescendez en deux à trois secondes.',
      ),
    ],
    mistakes: [
      L(
        'Using the hips to swing the weight up.',
        'Utiliser les hanches pour balancer la charge.',
      ),
    ],
    safety: [
      L(
        'Keep the wrists neutral to protect the elbows.',
        'Gardez les poignets neutres pour protéger les coudes.',
      ),
    ],
    published: true,
  },
  {
    id: 'bench-dip',
    name: L('Bench dip', 'Dips sur banc'),
    category: 'triceps',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['front_delts', 'pectorals'],
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['home', 'outdoor'],
    instructions: [
      L(
        'Place hands on a sturdy bench behind you, legs extended.',
        'Mains sur un banc solide derrière vous, jambes tendues.',
      ),
      L(
        'Lower the hips by bending the elbows to about 90 degrees.',
        'Descendez le bassin en fléchissant les coudes à environ 90 degrés.',
      ),
      L(
        'Press back up without locking the elbows.',
        'Remontez sans verrouiller les coudes.',
      ),
    ],
    mistakes: [
      L(
        'Letting the shoulders roll forward.',
        'Laisser les épaules partir vers l’avant.',
      ),
    ],
    safety: [
      L(
        'Bend the knees to make the movement easier.',
        'Fléchissez les genoux pour alléger le mouvement.',
      ),
    ],
    published: true,
  },
  {
    id: 'back-squat',
    name: L('Back squat', 'Squat barre'),
    category: 'legs',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'lower_back', 'abs'],
    equipment: 'barbells',
    difficulty: 'advanced',
    type: 'compound',
    environments: ['gym'],
    instructions: [
      L(
        'Rest the bar on the upper back, feet about shoulder width, brace the core.',
        'Barre sur le haut du dos, pieds écartés à la largeur des épaules, gainez.',
      ),
      L(
        'Sit down and back until the hip crease passes the knee.',
        'Descendez en poussant les hanches vers l’arrière jusqu’à passer le genou.',
      ),
      L(
        'Drive up through the midfoot to standing.',
        'Remontez en poussant à travers le médio-pied.',
      ),
    ],
    mistakes: [
      L('Knees collapsing inward.', 'Genoux qui rentrent vers l’intérieur.'),
    ],
    safety: [
      L(
        'Use safety pins and a warm-up set before working weight.',
        'Utilisez les sécurités et une série d’échauffement avant la charge de travail.',
      ),
    ],
    published: true,
  },
  {
    id: 'goblet-squat',
    name: L('Goblet squat', 'Goblet squat'),
    category: 'legs',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['abs'],
    equipment: 'dumbbells',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Hold one dumbbell vertically against the chest.',
        'Tenez un haltère à la verticale contre la poitrine.',
      ),
      L(
        'Squat down keeping the chest tall and heels grounded.',
        'Descendez en gardant la poitrine haute et les talons au sol.',
      ),
      L(
        'Stand up by pressing through the whole foot.',
        'Remontez en poussant à travers tout le pied.',
      ),
    ],
    mistakes: [
      L('Heels lifting off the floor.', 'Talons qui décollent du sol.'),
    ],
    safety: [
      L(
        'Use a box for depth if needed.',
        'Utilisez un box pour régler la profondeur si besoin.',
      ),
    ],
    published: true,
  },
  {
    id: 'romanian-deadlift',
    name: L('Romanian deadlift', 'Soulevé de terre roumain'),
    category: 'glutes',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lower_back', 'forearms'],
    equipment: 'dumbbells',
    difficulty: 'intermediate',
    type: 'compound',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Stand holding dumbbells in front of the thighs, soft knees.',
        'Debout, haltères devant les cuisses, genoux souples.',
      ),
      L(
        'Hinge at the hips, sliding the weights down the legs with a flat back.',
        'Fléchissez les hanches et descendez les haltères le long des jambes, dos plat.',
      ),
      L(
        'Drive the hips forward to return to standing.',
        'Poussez les hanches vers l’avant pour revenir debout.',
      ),
    ],
    mistakes: [L('Rounding the lower back.', 'Arrondir le bas du dos.')],
    safety: [
      L(
        'Stop the descent where your back starts to round.',
        'Arrêtez la descente dès que le dos commence à s’arrondir.',
      ),
    ],
    published: true,
  },
  {
    id: 'glute-bridge',
    name: L('Glute bridge', 'Pont fessier'),
    category: 'glutes',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['home', 'gym', 'outdoor'],
    instructions: [
      L(
        'Lie on the back with knees bent and feet flat.',
        'Allongé sur le dos, genoux fléchis, pieds au sol.',
      ),
      L(
        'Lift the hips until the body forms a straight line from knees to shoulders.',
        'Soulevez le bassin jusqu’à aligner genoux et épaules.',
      ),
      L(
        'Squeeze the glutes at the top, then lower slowly.',
        'Contractez les fessiers en haut, puis redescendez lentement.',
      ),
    ],
    mistakes: [
      L(
        'Overarching the lower back at the top.',
        'Cambrer le bas du dos en haut du mouvement.',
      ),
    ],
    safety: [
      L(
        'Keep the ribs down and push through the heels.',
        'Gardez les côtes basses et poussez par les talons.',
      ),
    ],
    published: true,
  },
  {
    id: 'reverse-lunge',
    name: L('Reverse lunge', 'Fentes arrière'),
    category: 'legs',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'compound',
    environments: ['home', 'outdoor', 'gym'],
    instructions: [
      L('Stand tall, then step one foot back.', 'Debout, reculez un pied.'),
      L(
        'Lower the back knee toward the floor with the front shin upright.',
        'Descendez le genou arrière vers le sol, tibia avant vertical.',
      ),
      L(
        'Push through the front foot to stand.',
        'Poussez par le pied avant pour revenir debout.',
      ),
    ],
    mistakes: [
      L(
        'Front knee traveling far beyond the toes.',
        'Genou avant qui dépasse largement les orteils.',
      ),
    ],
    safety: [
      L(
        'Hold a wall for balance if needed.',
        'Tenez-vous à un mur pour l’équilibre si nécessaire.',
      ),
    ],
    published: true,
  },
  {
    id: 'standing-calf-raise',
    name: L('Standing calf raise', 'Mollets debout'),
    category: 'legs',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'machines',
    difficulty: 'beginner',
    type: 'isolation',
    environments: ['gym', 'home'],
    instructions: [
      L(
        'Stand on the balls of the feet with the heels hanging off an edge.',
        'Debout sur l’avant du pied, talons au bord d’une marche.',
      ),
      L(
        'Rise as high as possible onto the toes.',
        'Montez le plus haut possible sur la pointe des pieds.',
      ),
      L(
        'Lower until the calves stretch, then repeat.',
        'Descendez jusqu’à étirer les mollets, puis répétez.',
      ),
    ],
    mistakes: [
      L(
        'Bouncing at the bottom without control.',
        'Rebondir en bas sans contrôle.',
      ),
    ],
    safety: [
      L('Hold a support for balance.', 'Tenez un support pour l’équilibre.'),
    ],
    published: true,
  },
  {
    id: 'plank',
    name: L('Plank', 'Gainage planche'),
    category: 'core',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques', 'lower_back'],
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'isolation',
    environments: ['home', 'outdoor', 'gym'],
    instructions: [
      L(
        'Rest on the forearms with elbows under the shoulders.',
        'Appuyé sur les avant-bras, coudes sous les épaules.',
      ),
      L(
        'Form a straight line from head to heels, squeezing the glutes.',
        'Alignez la tête et les talons, serrez les fessiers.',
      ),
      L('Hold while breathing steadily.', 'Tenez en respirant régulièrement.'),
    ],
    mistakes: [
      L('Hips sagging or piking up.', 'Hanches qui s’affaissent ou remontent.'),
    ],
    safety: [
      L(
        'Stop if you feel pain in the lower back.',
        'Arrêtez en cas de douleur lombaire.',
      ),
    ],
    published: true,
  },
  {
    id: 'kettlebell-swing',
    name: L('Kettlebell swing', 'Swing kettlebell'),
    category: 'full_body',
    primaryMuscles: ['glutes', 'hamstrings'],
    secondaryMuscles: ['lower_back', 'upper_back'],
    equipment: 'kettlebell',
    difficulty: 'intermediate',
    type: 'compound',
    environments: ['home', 'outdoor', 'gym'],
    instructions: [
      L(
        'Hinge at the hips with the kettlebell between the legs.',
        'Fléchissez les hanches, kettlebell entre les jambes.',
      ),
      L(
        'Snap the hips forward so the bell floats to chest height.',
        'Projetez les hanches vers l’avant pour que la kettlebell monte à hauteur de poitrine.',
      ),
      L(
        'Let the bell swing back down and hinge again.',
        'Laissez la kettlebell redescendre et refléchissez les hanches.',
      ),
    ],
    mistakes: [
      L(
        'Squatting the movement instead of hinging.',
        'Transformer le mouvement en squat au lieu d’un mouvement de hanches.',
      ),
    ],
    safety: [
      L(
        'Keep the arms loose; the power comes from the hips.',
        'Gardez les bras relâchés ; la puissance vient des hanches.',
      ),
    ],
    published: true,
  },
  {
    id: 'rowing-intervals',
    name: L('Rowing intervals', 'Intervalles rameur'),
    category: 'cardio',
    primaryMuscles: ['quads', 'upper_back'],
    secondaryMuscles: ['lats'],
    equipment: 'machines',
    difficulty: 'beginner',
    type: 'cardio',
    environments: ['gym'],
    instructions: [
      L(
        'Strap in and press through the legs first, then lean back and pull.',
        'Calez-vous et poussez d’abord avec les jambes, puis penchez-vous et tirez.',
      ),
      L(
        'Recover by reversing the order: arms, body, then legs.',
        'Récupérez en inversant l’ordre : bras, buste, puis jambes.',
      ),
      L(
        'Keep intervals at a pace you can maintain for the set.',
        'Gardez un rythme tenable sur toute la série.',
      ),
    ],
    mistakes: [
      L(
        'Pulling with the arms before the legs drive.',
        'Tirer avec les bras avant la poussée des jambes.',
      ),
    ],
    safety: [
      L(
        'Stop if breathing becomes uncontrolled or you feel dizzy.',
        'Arrêtez si la respiration devient incontrôlable ou si vous avez des vertiges.',
      ),
    ],
    published: true,
  },
  {
    id: 'hip-mobility-90-90',
    name: L('Hip mobility 90/90', 'Mobilité hanche 90/90'),
    category: 'full_body',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['lower_back'],
    equipment: 'bodyweight',
    difficulty: 'beginner',
    type: 'mobility',
    environments: ['home', 'outdoor', 'gym'],
    instructions: [
      L(
        'Sit with both knees bent at 90 degrees, one in front and one to the side.',
        'Asseyez-vous, genoux fléchis à 90 degrés, un devant et un sur le côté.',
      ),
      L(
        'Rotate the torso gently over the front leg.',
        'Tournez doucement le buste au-dessus de la jambe avant.',
      ),
      L(
        'Hold for 30 to 45 seconds, breathing slowly.',
        'Tenez 30 à 45 secondes en respirant lentement.',
      ),
    ],
    mistakes: [
      L(
        'Forcing the range with bouncing.',
        'Forcer l’amplitude avec des rebonds.',
      ),
    ],
    safety: [
      L(
        'Work within a comfortable range; never push into sharp pain.',
        'Restez dans une amplitude confortable ; jamais de douleur vive.',
      ),
    ],
    published: true,
  },
];

export function getExercise(id: string): Exercise | undefined {
  return exercises.find((exercise) => exercise.id === id);
}
