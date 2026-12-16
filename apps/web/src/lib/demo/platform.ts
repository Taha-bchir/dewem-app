import type {
  AiConversation,
  Announcement,
  AuditEntry,
  CalendarEvent,
  Conversation,
  Localized,
  NotificationItem,
  Plan,
} from './types';

const L = (en: string, fr: string): Localized => ({ en, fr });

export const plans: Plan[] = [
  {
    id: 'free',
    name: L('Free', 'Gratuit'),
    aiMessagesPerMonth: 5,
    features: [
      L('Self-guided training', 'Entraînement en autonomie'),
      L('Exercise library', "Bibliothèque d'exercices"),
      L('Basic progress tracking', 'Suivi de progression de base'),
    ],
    coaching: L('Not included', 'Non inclus'),
    analytics: L('Weekly summary', 'Synthèse hebdomadaire'),
    billingAvailable: false,
  },
  {
    id: 'plus',
    name: L('Plus', 'Plus'),
    aiMessagesPerMonth: 60,
    features: [
      L('Assigned programmes', 'Programmes attribués'),
      L('Nutrition planning', 'Planification nutrition'),
      L('Progress photos', 'Photos de progression'),
      L('Full progress analytics', 'Analyses de progression complètes'),
    ],
    coaching: L(
      'Shared coach review monthly',
      'Revue mensuelle partagée avec un coach',
    ),
    analytics: L('Full analytics', 'Analyses complètes'),
    billingAvailable: false,
  },
  {
    id: 'ultimate',
    name: L('Ultimate', 'Ultimate'),
    aiMessagesPerMonth: null,
    features: [
      L('Everything in Plus', 'Tout ce qui est inclus dans Plus'),
      L('Personal coaching', 'Coaching personnel'),
      L(
        'Priority messaging with your coach',
        'Messagerie prioritaire avec votre coach',
      ),
      L(
        'Advanced AI guidance within fair-use limits',
        'Accompagnement IA avancé dans des limites raisonnables',
      ),
    ],
    coaching: L(
      'Personal coach with weekly review',
      'Coach personnel avec revue hebdomadaire',
    ),
    analytics: L('Full analytics and exports', 'Analyses complètes et exports'),
    billingAvailable: false,
  },
];

export const notifications: NotificationItem[] = [
  {
    id: 'n1',
    kind: 'programme',
    title: L('New programme version', 'Nouvelle version du programme'),
    body: L(
      'Sarah published version 2 of Upper / Lower Strength.',
      'Sarah a publié la version 2 de Haut / Bas Force.',
    ),
    time: '2026-12-08T18:20:00Z',
    read: false,
  },
  {
    id: 'n2',
    kind: 'message',
    title: L('Message from your coach', 'Message de votre coach'),
    body: L(
      'Good work on last week. Let’s review your squat depth on Friday.',
      'Bon travail la semaine dernière. Revoyons la profondeur de ton squat vendredi.',
    ),
    time: '2026-12-08T09:05:00Z',
    read: false,
  },
  {
    id: 'n3',
    kind: 'reminder',
    title: L('Workout reminder', 'Rappel de séance'),
    body: L('Upper A is planned for today.', 'Haut A est prévu aujourd’hui.'),
    time: '2026-12-09T07:00:00Z',
    read: false,
  },
  {
    id: 'n4',
    kind: 'achievement',
    title: L('Consistency milestone', 'Étape de régularité'),
    body: L(
      'You completed 4 sessions this week.',
      'Vous avez terminé 4 séances cette semaine.',
    ),
    time: '2026-12-07T19:40:00Z',
    read: true,
  },
  {
    id: 'n5',
    kind: 'subscription',
    title: L('Membership active', 'Abonnement actif'),
    body: L(
      'Your Plus membership includes AI usage and progress analytics. Billing is in sandbox mode.',
      'Votre abonnement Plus inclut l’IA et les analyses. La facturation est en mode bac à sable.',
    ),
    time: '2026-12-01T08:00:00Z',
    read: true,
  },
  {
    id: 'n6',
    kind: 'announcement',
    title: L('Platform update', 'Mise à jour de la plateforme'),
    body: L(
      'Exercise library now includes a muscle map.',
      'La bibliothèque d’exercices inclut désormais une carte musculaire.',
    ),
    time: '2026-11-30T10:00:00Z',
    read: true,
  },
];

export const announcements: Announcement[] = [
  {
    id: 'an1',
    title: L('Winter programme launch', 'Lancement des programmes hiver'),
    body: L(
      'Three new home programmes are available for all members.',
      'Trois nouveaux programmes maison sont disponibles pour tous les membres.',
    ),
    audience: 'all',
    published: '2026-12-01',
  },
  {
    id: 'an2',
    title: L('Coach office hours', 'Permanences des coachs'),
    body: L(
      'Coaches are available for live reviews every Thursday evening.',
      'Les coachs assurent des revues en direct chaque jeudi soir.',
    ),
    audience: 'ultimate',
    published: '2026-11-18',
  },
  {
    id: 'an3',
    title: L('Coach onboarding guide', 'Guide d’intégration des coachs'),
    body: L(
      'Read the updated programme publishing guidelines before publishing new templates.',
      'Lisez les règles de publication de programmes mises à jour avant de publier un modèle.',
    ),
    audience: 'coaches',
    published: '2026-11-05',
  },
];

export const auditLog: AuditEntry[] = [
  {
    id: 'a1',
    admin: 'Admin Demo',
    action: L('Approved coach application', 'Candidature de coach approuvée'),
    resource: 'coach-applications/app-4',
    timestamp: '2026-12-08T14:12:00Z',
    details: L(
      'Bastien Leroux approved for endurance coaching.',
      'Bastien Leroux approuvé pour le coaching endurance.',
    ),
  },
  {
    id: 'a2',
    admin: 'Admin Demo',
    action: L('Rejected coach application', 'Candidature de coach refusée'),
    resource: 'coach-applications/app-3',
    timestamp: '2026-12-06T10:03:00Z',
    details: L(
      'Incomplete supporting documents.',
      'Documents justificatifs incomplets.',
    ),
  },
  {
    id: 'a3',
    admin: 'Admin Demo',
    action: L('Suspended account', 'Compte suspendu'),
    resource: 'members/ines-carvalho',
    timestamp: '2026-11-30T16:45:00Z',
    details: L(
      'Suspended pending account review.',
      'Suspendu dans l’attente d’une revue de compte.',
    ),
  },
  {
    id: 'a4',
    admin: 'Admin Demo',
    action: L('Updated entitlements', 'Droits mis à jour'),
    resource: 'plans/plus',
    timestamp: '2026-11-22T09:30:00Z',
    details: L(
      'Monthly AI messages changed from 40 to 60.',
      'Messages IA mensuels passés de 40 à 60.',
    ),
  },
  {
    id: 'a5',
    admin: 'Admin Demo',
    action: L('Published exercise', 'Exercice publié'),
    resource: 'exercises/plank',
    timestamp: '2026-11-14T11:20:00Z',
    details: L('Safety notes reviewed.', 'Consignes de sécurité relues.'),
  },
  {
    id: 'a6',
    admin: 'Admin Demo',
    action: L('Published announcement', 'Annonce publiée'),
    resource: 'announcements/an1',
    timestamp: '2026-12-01T08:00:00Z',
    details: L('Audience: all members.', 'Audience : tous les membres.'),
  },
];

export const calendarEvents: CalendarEvent[] = [
  {
    id: 'e1',
    date: '2026-12-09',
    time: '07:00',
    kind: 'training',
    title: L('Upper A', 'Haut A'),
    memberId: 'lea-martin',
  },
  {
    id: 'e2',
    date: '2026-12-10',
    time: '18:30',
    kind: 'rest',
    title: L('Rest day', 'Jour de repos'),
    memberId: 'lea-martin',
  },
  {
    id: 'e3',
    date: '2026-12-11',
    time: '12:00',
    kind: 'checkin',
    title: L('Check-in with Léa', 'Bilan avec Léa'),
    memberId: 'lea-martin',
  },
  {
    id: 'e4',
    date: '2026-12-11',
    time: '17:00',
    kind: 'training',
    title: L('Lower A', 'Bas A'),
    memberId: 'lea-martin',
  },
  {
    id: 'e5',
    date: '2026-12-14',
    time: '09:00',
    kind: 'checkin',
    title: L('Programme review with Tom', 'Revue de programme avec Tom'),
    memberId: 'tom-rousseau',
  },
  {
    id: 'e6',
    date: '2026-12-15',
    time: '19:00',
    kind: 'reminder',
    title: L('Send monthly feedback', 'Envoyer le retour mensuel'),
    memberId: 'nadia-kaci',
  },
  {
    id: 'e7',
    date: '2026-12-17',
    time: '10:30',
    kind: 'checkin',
    title: L('Nutrition review with Nadia', 'Revue nutrition avec Nadia'),
    memberId: 'nadia-kaci',
  },
];

export const conversations: Conversation[] = [
  {
    id: 'conv-lea',
    memberId: 'lea-martin',
    unread: 1,
    messages: [
      {
        id: 'c1',
        from: 'coach',
        body: L(
          'Good work on last week. Let’s review your squat depth on Friday.',
          'Bon travail la semaine dernière. Revoyons la profondeur de ton squat vendredi.',
        ),
        time: '2026-12-08T09:05:00Z',
        status: 'read',
      },
      {
        id: 'c2',
        from: 'member',
        body: L(
          'Sounds good. Should I keep 82.5 kg for the top set?',
          'Parfait. Je garde 82,5 kg pour la série principale ?',
        ),
        time: '2026-12-08T18:02:00Z',
        status: 'read',
      },
      {
        id: 'c3',
        from: 'coach',
        body: L(
          'Yes, if the last set felt at RPE 8 or below.',
          'Oui, si la dernière série était à RPE 8 ou moins.',
        ),
        time: '2026-12-08T18:20:00Z',
        status: 'delivered',
      },
    ],
  },
  {
    id: 'conv-tom',
    memberId: 'tom-rousseau',
    unread: 0,
    messages: [
      {
        id: 'c4',
        from: 'member',
        body: L(
          'Shoulder felt tight during the press. Should I change the variation?',
          'L’épaule était tendue au développé. Je change la variante ?',
        ),
        time: '2026-12-07T11:00:00Z',
        status: 'read',
      },
      {
        id: 'c5',
        from: 'coach',
        body: L(
          'Switch to a neutral-grip press this week and let me know how it feels.',
          'Passe au développé prise neutre cette semaine et dis-moi comment ça se passe.',
        ),
        time: '2026-12-07T12:15:00Z',
        status: 'read',
      },
    ],
  },
  {
    id: 'conv-nadia',
    memberId: 'nadia-kaci',
    unread: 0,
    messages: [
      {
        id: 'c6',
        from: 'member',
        body: L(
          'Could I swap the glute bridge for something easier?',
          'Puis-je remplacer le pont fessier par quelque chose de plus facile ?',
        ),
        time: '2026-12-06T08:45:00Z',
        status: 'sent',
      },
    ],
  },
];

export const aiConversations: AiConversation[] = [
  {
    id: 'ai-1',
    title: L(
      'Squat depth and knee comfort',
      'Profondeur du squat et confort du genou',
    ),
    updated: '2026-12-08T20:10:00Z',
    messages: [
      {
        id: 'am1',
        role: 'user',
        body: L(
          'How do I know if my squat depth is enough?',
          'Comment savoir si ma profondeur de squat est suffisante ?',
        ),
      },
      {
        id: 'am2',
        role: 'assistant',
        body: L(
          'Recorded fact: your last two lower sessions included back squats at 80 to 82.5 kg. Suggestion: aim for hip crease below the knee if you can control the bottom position. Consider reviewing technique with your coach before adding load.',
          'Fait enregistré : vos deux dernières séances bas incluaient des squats à 80 à 82,5 kg. Suggestion : visez le pli de hanche sous le genou si vous contrôlez la position basse. Vérifiez la technique avec votre coach avant d’ajouter de la charge.',
        ),
      },
      {
        id: 'am3',
        role: 'user',
        body: L(
          'My knee feels sore after sets. Is that normal?',
          'Mon genou est douloureux après les séries. Est-ce normal ?',
        ),
      },
      {
        id: 'am4',
        role: 'assistant',
        body: L(
          'I cannot assess injuries. Persistent or sharp knee pain should be checked by a qualified health professional. I can flag this to your coach for a programme review.',
          'Je ne peux pas évaluer une blessure. Une douleur persistante ou vive au genou doit être vérifiée par un professionnel de santé. Je peux signaler ce point à votre coach pour une revue du programme.',
        ),
        refersToCoach: true,
      },
    ],
  },
  {
    id: 'ai-2',
    title: L('Protein at breakfast', 'Protéines au petit-déjeuner'),
    updated: '2026-12-05T08:30:00Z',
    messages: [
      {
        id: 'am5',
        role: 'user',
        body: L(
          'Is 30 g of protein at breakfast useful?',
          'Est-ce utile de consommer 30 g de protéines au petit-déjeuner ?',
        ),
      },
      {
        id: 'am6',
        role: 'assistant',
        body: L(
          'Suggestion: a protein-rich breakfast can help you reach your daily target more easily. Your logged daily target is 150 g; use it as a guide, not a rule.',
          'Suggestion : un petit-déjeuner riche en protéines peut vous aider à atteindre votre objectif quotidien. Votre objectif enregistré est de 150 g ; utilisez-le comme repère, pas comme règle.',
        ),
      },
    ],
  },
];

export const aiSuggestedQuestions: Localized[] = [
  L(
    'How should I progress my bench press next week?',
    'Comment progresser au développé couché la semaine prochaine ?',
  ),
  L(
    'What should I eat after a heavy lower session?',
    'Que manger après une séance bas lourde ?',
  ),
  L(
    'Why is progressive overload important?',
    'Pourquoi la surcharge progressive est-elle importante ?',
  ),
  L('How many rest days do I need?', 'Combien de jours de repos me faut-il ?'),
];

/** Platform-wide series used by the admin dashboard. Demo values, not production analytics. */
export const adminSeries = {
  memberGrowth: [
    { label: 'Jul', value: 412 },
    { label: 'Aug', value: 438 },
    { label: 'Sep', value: 470 },
    { label: 'Oct', value: 503 },
    { label: 'Nov', value: 541 },
    { label: 'Dec', value: 579 },
  ],
  membership: [
    { label: 'Free', value: 318 },
    { label: 'Plus', value: 186 },
    { label: 'Ultimate', value: 75 },
  ],
  activity: [
    { label: 'Mon', value: 212 },
    { label: 'Tue', value: 238 },
    { label: 'Wed', value: 225 },
    { label: 'Thu', value: 261 },
    { label: 'Fri', value: 244 },
    { label: 'Sat', value: 198 },
    { label: 'Sun', value: 176 },
  ],
};
