#!/usr/bin/env node
// scripts/build-french-a1-seed.js
// Folds scripts/content/french-a1-units.js (hand-authored 12-unit content)
// into lib/seed-lessons.json (replacing the old 6 flat French A1 rows with
// 84 unit-scoped activity rows: 72 core skills + 12 dialogues) and writes
// matching rows into lib/seed-units.json (12 unit metadata rows). Mirrors
// scripts/build-english-a1-seed.js; kept as a separate sibling script (not
// a shared module) so English's working pipeline is never touched by
// French-specific changes. Run this, then `npm run sync:worlds` to
// regenerate the browser fallback bundles, and
// scripts/migrate-french-a1-units.js to push into Supabase. Idempotent:
// safe to re-run.
const fs = require('fs');
const path = require('path');
const { units, language, level, courseTitle, courseDescription } = require('./content/french-a1-units');

const ROOT = path.join(__dirname, '..');
const SEED_LESSONS_PATH = path.join(ROOT, 'lib', 'seed-lessons.json');
const SEED_UNITS_PATH = path.join(ROOT, 'lib', 'seed-units.json');

// The 6 core skills are mandatory for every unit; 'dialogue' is appended
// as an optional 7th activity whenever a unit defines one (all 12 French
// A1 units do), without requiring English's units to carry it too.
const CORE_SKILLS = ['reading', 'listening', 'speaking', 'writing', 'grammar', 'vocabulary'];

// Biographies, lieux et événements réels pour les 12 lectures A1 françaises.
// Le remplacement reste dans le constructeur afin que toute reconstruction
// du cours conserve un contenu vérifiable.
const REAL_A1_READINGS = {
  'bonjour-et-bienvenue': {
    title: 'Zinédine Zidane, un champion français',
    alt: 'Zinédine Zidane célèbre une victoire avec l’équipe de France',
    parts: [
      'Zinédine Zidane est né à Marseille en 1972. Il grandit à La Castellane avec sa famille. Quand il est enfant, il joue au football dans la rue avec ses amis.',
      'Zidane devient un joueur célèbre. En 1998, il marque deux buts en finale de la Coupe du monde. La France gagne le match et devient championne du monde.',
      'Après sa carrière de joueur, Zidane devient entraîneur. Il dirige notamment le Real Madrid en Espagne. Son parcours montre que le travail et la persévérance peuvent mener au succès.'
    ],
    questions: ['Où Zidane est-il né ?', 'Que se passe-t-il en 1998 ?', 'Que fait Zidane après sa carrière de joueur ?', 'Quel club espagnol Zidane entraîne-t-il ?'],
    choices: [
      [['À Marseille', 'À Lyon', 'À Paris', 'À Bordeaux'], 0],
      [['La France devient championne du monde', 'Zidane quitte le football', 'Zidane déménage', 'La finale est annulée'], 0],
      [['Il devient entraîneur', 'Il devient acteur', 'Il ouvre un restaurant', 'Il arrête toute activité'], 0],
      [['Le Real Madrid', 'Le FC Barcelone', 'Le FC Séville', 'Le FC Valencia'], 0]
    ]
  },
  'je-me-presente': {
    title: 'Kylian Mbappé, un champion français',
    alt: 'Kylian Mbappé avec le maillot de l’équipe de France',
    parts: [
      'Kylian Mbappé est né à Bondy, près de Paris, en 1998. Il commence très jeune à jouer au football dans son quartier.',
      'Il devient professionnel à Monaco puis joue pour le Paris-Saint-Germain. En 2018, il gagne la Coupe du monde avec l’équipe de France.',
      'Mbappé est connu pour sa vitesse et ses buts. Il participe aussi à des actions pour aider les jeunes sportifs et les associations.'
    ],
    questions: ['Où Mbappé est-il né ?', 'Avec quel club Mbappé joue-t-il longtemps ?', 'Que gagne-t-il en 2018 ?', 'Pourquoi Mbappé est-il connu ?'],
    choices: [
      [['À Bondy', 'À Marseille', 'À Lyon', 'À Tours'], 0],
      [['Le Paris-Saint-Germain', 'Le Real Madrid', 'Le FC Barcelone', 'L’Olympique lyonnais'], 0],
      [['La Coupe du monde', 'Une médaille d’or olympique', 'Le Tour de France', 'Un prix littéraire'], 0],
      [['Sa vitesse et ses buts', 'Ses chansons', 'Ses films', 'Ses peintures'], 0]
    ]
  },
  'ma-famille-et-mes-amis': {
    title: 'Marie Curie et sa famille de savants',
    alt: 'Marie Curie dans son laboratoire',
    parts: [
      'Marie Curie est née à Varsovie, en Pologne, en 1867. Elle déménage à Paris pour étudier les sciences et travaille avec son mari, Pierre Curie.',
      'Marie et Pierre étudient la radioactivité. Ils découvrent deux éléments chimiques : le polonium et le radium.',
      'Marie reçoit deux prix Nobel. Sa fille Irène Joliot-Curie reçoit aussi un prix Nobel avec son mari pour leurs travaux scientifiques.'
    ],
    questions: ['Où Marie Curie est-elle née ?', 'Avec qui travaille-t-elle à Paris ?', 'Quels éléments découvrent Marie et Pierre ?', 'Qui reçoit aussi un prix Nobel dans la famille ?'],
    choices: [
      [['À Varsovie', 'À Paris', 'À Londres', 'À Madrid'], 0],
      [['Avec Pierre Curie', 'Avec Zinédine Zidane', 'Avec Victor Hugo', 'Avec Coco Chanel'], 0],
      [['Le polonium et le radium', 'L’or et l’argent', 'Le fer et le cuivre', 'L’eau et l’air'], 0],
      [['Irène Joliot-Curie', 'Kylian Mbappé', 'Marie Antoinette', 'Claude Monet'], 0]
    ]
  },
  'a-l-ecole': {
    title: 'Malala, une élève engagée',
    alt: 'Malala Yousafzai devant une école',
    parts: [
      'Malala Yousafzai est née au Pakistan en 1997. Petite, elle aime aller à l’école et apprendre avec ses amis.',
      'Dans sa région, des groupes empêchent certaines filles d’étudier. Malala parle publiquement du droit des filles à recevoir une éducation.',
      'Après une attaque en 2012, elle continue son combat depuis le Royaume-Uni. En 2014, elle reçoit le prix Nobel de la paix.'
    ],
    questions: ['Où Malala est-elle née ?', 'Pourquoi Malala parle-t-elle publiquement ?', 'Où continue-t-elle ses études après 2012 ?', 'Quel prix reçoit-elle en 2014 ?'],
    choices: [
      [['Au Pakistan', 'En France', 'Au Canada', 'Au Brésil'], 0],
      [['Pour défendre le droit des filles à l’école', 'Pour devenir joueuse de football', 'Pour vendre des livres', 'Pour voyager'], 0],
      [['Au Royaume-Uni', 'En Espagne', 'Au Japon', 'Aux États-Unis'], 0],
      [['Le prix Nobel de la paix', 'Le prix Nobel de littérature', 'La Coupe du monde', 'La Médaille des arts'], 0]
    ]
  },
  'ma-journee': {
    title: 'Une journée d’entraînement de Teddy Riner',
    alt: 'Teddy Riner pratique le judo',
    parts: [
      'Teddy Riner est né en Guadeloupe en 1989. Il commence le judo quand il est enfant et poursuit ses études en France.',
      'Chaque semaine, il s’entraine avec discipline. Il travaille les mouvements, la force et la concentration.',
      'Il devient l’un des plus grands judokas de l’histoire. Il remporte plusieurs titres mondiaux et médailles olympiques.'
    ],
    questions: ['Où Teddy Riner est-il né ?', 'Quel sport pratique-t-il ?', 'Que fait-il chaque semaine ?', 'Qu’est-ce qu’il remporte ?'],
    choices: [
      [['En Guadeloupe', 'En France métropolitaine', 'Au Japon', 'Au Canada'], 0],
      [['Le judo', 'Le tennis', 'Le football', 'La natation'], 0],
      [['Il s’entraine avec discipline', 'Il joue au cinéma', 'Il prépare des repas', 'Il voyage tous les jours'], 0],
      [['Des titres mondiaux et olympiques', 'Des prix de musique', 'Des trophées de danse', 'Des prix littéraires'], 0]
    ]
  },
  'l-heure-et-les-dates': {
    title: 'Le 14 juillet, fête nationale française',
    alt: 'Le drapeau français et des feux d’artifice le 14 juillet',
    parts: [
      'Le 14 juillet est la fête nationale française. Cette date rappelle la prise de la Bastille à Paris en 1789.',
      'Cet événement est important dans la Révolution française. Aujourd’hui, il représente la liberté et la citoyenneté.',
      'Chaque année, Paris organise un défilé militaire. Le soir, des feux d’artifice illuminent de nombreuses villes.'
    ],
    questions: ['Quelle date est la fête nationale française ?', 'Quel événement rappelle cette date ?', 'Que représente-t-elle aujourd’hui ?', 'Que voit-on le soir ?'],
    choices: [
      [['Le 14 juillet', 'Le 14 mars', 'Le 1er mai', 'Le 25 décembre'], 0],
      [['La prise de la Bastille', 'La naissance de Paris', 'La construction de la Tour Eiffel', 'Une Coupe du monde'], 0],
      [['La liberté et la citoyenneté', 'La mode et le sport', 'Le commerce', 'Les vacances'], 0],
      [['Des feux d’artifice', 'Des courses de voitures', 'Des matchs de football', 'Des spectacles de danse uniquement'], 0]
    ]
  },
  'a-table': {
    title: 'Serena Williams, une championne de tennis',
    alt: 'Serena Williams sur un court de tennis',
    parts: [
      'Serena Williams est née aux États-Unis en 1981. Elle commence le tennis très jeune avec sa sœur Venus.',
      'Les entraînements demandent beaucoup d’énergie. Serena suit une alimentation saine et mange des fruits, des légumes et des céréales.',
      'Elle gagne 23 titres du Grand Chelem en simple. Sa carrière inspire de nombreux sportifs dans le monde.'
    ],
    questions: ['Où Serena Williams est-elle née ?', 'Avec qui commence-t-elle le tennis ?', 'Quels aliments mange-t-elle ?', 'Combien de titres du Grand Chelem gagne-t-elle ?'],
    choices: [
      [['Aux États-Unis', 'En France', 'Au Canada', 'En Espagne'], 0],
      [['Avec sa sœur Venus', 'Avec Zidane', 'Avec sa mère seulement', 'Avec Mbappé'], 0],
      [['Des fruits, des légumes et des céréales', 'Seulement des bonbons', 'Uniquement du chocolat', 'Rien avant les matchs'], 0],
      [['23', '5', '10', '35'], 0]
    ]
  },
  'chez-moi': {
    title: 'La maison bleue de Frida Kahlo',
    alt: 'La maison bleue de Frida Kahlo à Mexico',
    parts: [
      'Frida Kahlo est née à Mexico en 1907. Sa famille habite une maison bleue dans le quartier de Coyoacán.',
      'Frida peint de nombreux autoportraits. Elle représente aussi la culture et les symboles du Mexique.',
      'Aujourd’hui, la maison bleue est un musée. Les visiteurs découvrent ses tableaux, ses vêtements et ses objets personnels.'
    ],
    questions: ['Où Frida Kahlo est-elle née ?', 'Dans quel quartier se trouve la maison bleue ?', 'Que peint-elle ?', 'Que peut-on visiter aujourd’hui ?'],
    choices: [
      [['À Mexico', 'À Paris', 'À Madrid', 'À Marseille'], 0],
      [['À Coyoacán', 'Au centre de Tours', 'À Versailles', 'À Lyon'], 0],
      [['Des autoportraits et des symboles mexicains', 'Seulement des voitures', 'Des cartes de métro', 'Des documents juridiques'], 0],
      [['Un musée', 'Une gare', 'Un stade', 'Une école de sport'], 0]
    ]
  },
  'dans-ma-ville': {
    title: 'Une journée à Sarajevo',
    alt: 'Vue de Sarajevo et de ses montagnes',
    parts: [
      'Sarajevo est la capitale de la Bosnie-Herzégovine. La ville est entourée de montagnes.',
      'Dans le centre, les visiteurs trouvent des églises, des mosquées et des marchés anciens. Cette diversité montre les cultures qui ont vécu dans la ville.',
      'Les habitants prennent souvent un café dans le quartier de Baščaršija. Ils se promènent aussi près de la rivière Miljacka.'
    ],
    questions: ['Quelle ville est la capitale de la Bosnie-Herzégovine ?', 'Par quoi Sarajevo est-elle entourée ?', 'Que trouve-t-on au centre ?', 'Près de quelle rivière les habitants se promènent-ils ?'],
    choices: [
      [['Sarajevo', 'Paris', 'Rome', 'Berlin'], 0],
      [['Des montagnes', 'Des volcans actifs', 'La mer uniquement', 'Un désert'], 0],
      [['Des églises, des mosquées et des marchés', 'Seulement des stades', 'Seulement des hôtels', 'Seulement des écoles'], 0],
      [['La Miljacka', 'La Seine', 'Le Rhin', 'Le Danube'], 0]
    ]
  },
  'mes-loisirs': {
    title: 'Lionel Messi, enfant passionné de football',
    alt: 'Lionel Messi joue au football',
    parts: [
      'Lionel Messi est né à Rosario, en Argentine, en 1987. Petit, il passe beaucoup de temps à jouer au football.',
      'À treize ans, il rejoint une académie professionnelle à Barcelone. Il s’entraine tous les jours et développe son talent.',
      'Plus tard, il devient champion du monde avec l’Argentine en 2022. Il est considéré comme l’un des grands joueurs de l’histoire.'
    ],
    questions: ['Où Messi est-il né ?', 'Pourquoi Messi rejoint-il Barcelone ?', 'Que fait-il tous les jours ?', 'Que gagne-t-il en 2022 ?'],
    choices: [
      [['À Rosario', 'À Madrid', 'À Paris', 'À Lima'], 0],
      [['Pour rejoindre une académie de football', 'Pour devenir médecin', 'Pour étudier la musique', 'Pour ouvrir un magasin'], 0],
      [['Il s’entraine', 'Il travaille dans un bureau', 'Il cuisine', 'Il voyage en bateau'], 0],
      [['La Coupe du monde', 'Un prix Nobel', 'Une médaille de danse', 'Un tournoi scolaire'], 0]
    ]
  },
  'les-vetements-et-les-achats': {
    title: 'Coco Chanel transforme la mode',
    alt: 'Une exposition sur les créations de Coco Chanel',
    parts: [
      'Coco Chanel est née en France en 1883. Elle ouvre d’abord une boutique de chapeaux à Paris.',
      'Elle propose des vêtements simples et confortables. Elle crée notamment la petite robe noire.',
      'Ses idées changent la mode féminine au XXe siècle. Aujourd’hui, la maison Chanel est connue dans le monde entier.'
    ],
    questions: ['Où Coco Chanel est-elle née ?', 'Que vend-elle au début ?', 'Quel vêtement célèbre crée-t-elle ?', 'Comment ses idées changent-elles la mode ?'],
    choices: [
      [['En France', 'Aux États-Unis', 'En Italie', 'Au Mexique'], 0],
      [['Des chapeaux', 'Des voitures', 'Des ordinateurs', 'Des instruments de musique'], 0],
      [['La petite robe noire', 'Un uniforme militaire', 'Un costume traditionnel', 'Une combinaison de ski'], 0],
      [['Elle propose des vêtements simples et confortables', 'Elle rend les vêtements plus lourds', 'Elle ferme toutes les boutiques', 'Elle interdit la mode'], 0]
    ]
  },
  'la-meteo-et-les-voyages': {
    title: 'Edmund Hillary et Tenzing Norgay',
    alt: 'Tenzing Norgay et Edmund Hillary près de l’Everest',
    parts: [
      'L’Everest est la plus haute montagne du monde. Elle se trouve dans l’Himalaya, à la frontière entre le Népal et le Tibet.',
      'En 1953, Edmund Hillary de Nouvelle-Zélande et Tenzing Norgay du Népal atteignent ensemble le sommet.',
      'Les deux hommes affrontent le froid, le vent et le manque d’oxygène. Leur succès reste un moment important de l’histoire de l’alpinisme.'
    ],
    questions: ['Où se trouve l’Everest ?', 'Qui atteint le sommet en 1953 ?', 'Quels dangers rencontrent les deux hommes ?', 'Pourquoi leur réussite est-elle importante ?'],
    choices: [
      [['Dans l’Himalaya', 'Dans les Alpes', 'Dans les Andes', 'En Afrique'], 0],
      [['Hillary et Tenzing Norgay', 'Zidane et Mbappé', 'Marie Curie et Pierre Curie', 'Messi et Serena'], 0],
      [['Le froid, le vent et le manque d’oxygène', 'La chaleur et la pluie seulement', 'Les embouteillages', 'Les animaux domestiques'], 0],
      [['Elle marque l’histoire de l’alpinisme', 'Elle commence une guerre', 'Elle change la météo', 'Elle crée une ville'], 0]
    ]
  }
};

// Mirrors scripts/build-english-a1-seed.js#shapeReading: keeps reading_text
// (both the normalized schema's lesson_sections.reading_text column and the
// legacy content_json.reading.text field) as the full concatenated text for
// backward compatibility - computed from parts rather than hand-authored twice.
function shapeReading(reading) {
  if (!reading) return null;
  if (!reading.parts) return reading;
  return { ...reading, text: reading.parts.join('\n\n') };
}

function shapeExtra(a) {
  const extra = {};
  if (a.grammarTest) extra.grammarTest = a.grammarTest;
  if (a.listeningType) extra.listeningType = a.listeningType;
  if (a.listeningFormat) extra.listeningFormat = a.listeningFormat;
  if (a.storyTitle) extra.storyTitle = a.storyTitle;
  if (a.mainTranscript) extra.mainTranscript = a.mainTranscript;
  if (a.transcriptSegments) extra.transcriptSegments = a.transcriptSegments;
  if (a.phoneticSupport) extra.phoneticSupport = a.phoneticSupport;
  if (a.dictation) extra.dictationSegmentCount = (a.dictation.segments || []).length;
  if (a.listeningComprehension) extra.listeningComprehension = a.listeningComprehension;
  return Object.keys(extra).length ? extra : null;
}

function buildActivityRow(unit, skill, orderInUnit) {
  const a = unit.activities[skill];
  if (!a) throw new Error(`Unit "${unit.slug}" is missing a "${skill}" activity`);

  const accessTier = unit.accessTier || 'free';
  let reading = shapeReading(a.reading);
  let exercises = a.exercises || [];
  const realReading = skill === 'reading' ? REAL_A1_READINGS[unit.slug] : null;
  if (realReading) {
    reading = {
      ...(reading || {}),
      title: realReading.title,
      illustration: {
        ...(reading?.illustration || {}),
        alt: realReading.alt
      },
      parts: realReading.parts,
      text: realReading.parts.join('\n\n'),
      questions: realReading.questions
    };
    exercises = realReading.questions.map((prompt, index) => {
      const [options, answer] = realReading.choices[index];
      return {
        type: 'mcq',
        prompt,
        options,
        answer,
        evidence: realReading.parts.join(' ')
      };
    });
  }
  return {
    slug: `french-a1-${unit.slug}-${skill}`,
    target_language: language,
    level,
    skill,
    unit_slug: unit.slug, // resolved to a real unit_id at Supabase-insert time
    title: realReading?.title || a.title,
    description: realReading ? 'Une histoire réelle adaptée au niveau français A1.' : (a.description || ''),
    order_index: unit.order * 10 + orderInUnit,
    estimated_minutes: a.duration,
    is_free: accessTier !== 'premium',
    access_tier: accessTier,
    content_json: {
      language: 'Français',
      language_key: language,
      level_title: courseTitle,
      intro: a.intro || '',
      mission: a.mission || '',
      grammar: a.grammarNote || '',
      phrases: a.phrases || [],
      vocabulary: a.vocabulary || [],
      dialogue: a.dialogue || [],
      reading,
      transcript: a.transcript || '',
      dictation: a.dictation || null,
      exercises,
      extra: shapeExtra(a),
      xp_reward: a.xp
    }
  };
}

function buildUnitRow(unit) {
  return {
    slug: unit.slug,
    target_language: language,
    level,
    title: unit.title,
    title_es: unit.titleEs || '',
    description: unit.description || '',
    order_index: unit.order,
    // Optional: objective/outcomes/grammar/vocabulary/scenario for the
    // Ruta de aprendizaje's unit overview panel (see
    // src/js/script.js#renderUnitOverviewCard). Not every unit has it yet.
    unit_overview: unit.unitOverview || null
  };
}

function main() {
  const existingLessons = JSON.parse(fs.readFileSync(SEED_LESSONS_PATH, 'utf8'));
  const keep = existingLessons.filter(
    (row) => !(row.target_language === language && row.level === level)
  );
  const removedCount = existingLessons.length - keep.length;

  const newRows = [];
  units.forEach((unit) => {
    const skillsForUnit = unit.activities.dialogue ? [...CORE_SKILLS, 'dialogue'] : CORE_SKILLS;
    skillsForUnit.forEach((skill, index) => {
      newRows.push(buildActivityRow(unit, skill, index));
    });
  });

  const nextLessons = [...keep, ...newRows];
  fs.writeFileSync(SEED_LESSONS_PATH, JSON.stringify(nextLessons, null, 2) + '\n', 'utf8');

  const unitRows = units.map(buildUnitRow);
  const existingUnits = JSON.parse(fs.readFileSync(SEED_UNITS_PATH, 'utf8'));
  const keepUnits = existingUnits.filter(
    (row) => !(row.target_language === language && row.level === level)
  );
  fs.writeFileSync(
    SEED_UNITS_PATH,
    JSON.stringify([...keepUnits, ...unitRows], null, 2) + '\n',
    'utf8'
  );

  console.log(
    `Replaced ${removedCount} legacy French A1 row(s) with ${newRows.length} unit-scoped activities (${units.length} units).`
  );
  console.log(`Wrote ${unitRows.length} unit rows to ${path.relative(ROOT, SEED_UNITS_PATH)}.`);
  console.log(`Course: "${courseTitle}" - ${courseDescription}`);
}

main();
