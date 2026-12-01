#!/usr/bin/env node
// scripts/build-english-a1-seed.js
// Folds scripts/content/english-a1-units.js (hand-authored 12-unit content)
// into lib/seed-lessons.json (replacing the old 6 flat English A1 rows with
// 72 unit-scoped activity rows) and writes lib/seed-units.json (12 unit
// metadata rows). Run this, then `npm run sync:worlds` to regenerate the
// browser fallback bundles, and scripts/migrate-english-a1-units.js to push
// into Supabase. Idempotent: safe to re-run.
const fs = require('fs');
const path = require('path');
const { units, language, level, courseTitle, courseDescription } = require('./content/english-a1-units');

const ROOT = path.join(__dirname, '..');
const SEED_LESSONS_PATH = path.join(ROOT, 'lib', 'seed-lessons.json');
const SEED_UNITS_PATH = path.join(ROOT, 'lib', 'seed-units.json');

const SKILL_ORDER = ['reading', 'listening', 'speaking', 'writing', 'grammar', 'vocabulary'];

// Real-world reading replacements for the English A1 route. These keep the
// beginner level simple while replacing invented classroom stories with
// verifiable biographies, places and public events.
const REAL_A1_READINGS = {
  hello: {
    title: 'Zinedine Zidane: A Football Champion',
    alt: 'Zinedine Zidane celebrates a football victory',
    parts: [
      'Zinedine Zidane was born in Marseille, France, in 1972. His family came from Algeria. When he was a child, he played football in the streets of La Castellane with his friends.',
      'Zidane became a famous football player. He played for clubs in France and Italy and then for the Spanish club Real Madrid. In 1998, he scored two goals in the World Cup final, and France became champion.',
      'After his playing career, Zidane worked as a coach. He later managed Real Madrid and won important trophies. His story shows how practice and determination can lead to success.'
    ],
    questions: ['Where was Zidane born?', 'What happened in 1998?', 'What did Zidane do after his playing career?']
  },
  'about-me': {
    title: 'Greta Thunberg: A Young Activist',
    alt: 'Greta Thunberg speaking at a public climate event',
    parts: [
      'Greta Thunberg is a young environmental activist from Sweden. She was born in Stockholm in 2003. As a teenager, she began talking about the danger of climate change.',
      'In 2018, Greta started a school strike for climate action. On Fridays, she stayed outside the Swedish parliament and held a sign. Students in many other countries soon joined her.',
      'Greta now speaks at international meetings and asks leaders to protect the environment. Her message is clear: the planet needs immediate action.'
    ],
    questions: ['Which country is Greta from?', 'What did she start in 2018?', 'What does Greta ask leaders to do?']
  },
  'family-and-friends': {
    title: 'The Curie Family of Scientists',
    alt: 'Marie Curie working in a laboratory',
    parts: [
      'Marie Curie was born in Warsaw, Poland, in 1867. She moved to Paris to study science. She married Pierre Curie, and they worked together on radioactivity.',
      'Marie and Pierre discovered two elements: polonium and radium. Marie later became the first woman to win a Nobel Prize. She also won a second Nobel Prize for her work in chemistry.',
      'Marie and Pierre had two daughters. Their daughter Irene later became a scientist and won a Nobel Prize too. The Curie family helped change the history of science.'
    ],
    questions: ['Where was Marie Curie born?', 'What did Marie and Pierre discover?', 'Who also won a Nobel Prize in the Curie family?'],
    exerciseChoices: [
      [['Warsaw', 'Paris', 'London', 'Madrid'], 0],
      [['Polonium and radium', 'Gold and silver', 'Coal and iron', 'Water and salt'], 0],
      [['Marie Curie', 'Pierre Curie', 'Irene Curie', 'Both Marie and Pierre'], 2],
      [['Two', 'One', 'Three', 'Four'], 0],
      [['The history of science', 'Ancient art', 'Modern music', 'Sports'], 0]
    ]
  },
  'my-school': {
    title: 'Malala at School',
    alt: 'Malala Yousafzai standing outside a school',
    parts: [
      'Malala Yousafzai was born in Pakistan in 1997. She lived in the Swat Valley, where she loved going to school and learning with her friends.',
      'When extremists stopped girls from going to school, Malala spoke about her right to education. In 2012, she was seriously injured, but she survived and continued her campaign.',
      'Malala moved to the United Kingdom and continued her studies. In 2014, she became the youngest person to receive the Nobel Peace Prize.'
    ],
    questions: ['Where was Malala born?', 'Why did Malala speak publicly?', 'What award did she receive in 2014?']
  },
  'daily-routine': {
    title: 'A Training Day with Teddy Riner',
    alt: 'Teddy Riner practicing judo',
    parts: [
      'Teddy Riner is a French judoka. He was born in Guadeloupe in 1989 and began practicing judo when he was a child.',
      'Riner trained for many hours every week. He worked on basic movements, strength and discipline. His routine helped him win many world and Olympic titles.',
      'Today, Riner is one of the most successful judoka in history. He says that preparation and patience are important parts of sporting success.'
    ],
    questions: ['Where was Teddy Riner born?', 'What sport does he practice?', 'What helped Riner become successful?']
  },
  'time-and-dates': {
    title: 'Bastille Day in France',
    alt: 'A French flag and fireworks on Bastille Day',
    parts: [
      'Bastille Day is a national holiday in France. It takes place every year on July 14. It remembers the storming of the Bastille prison in Paris in 1789.',
      'The event was an important moment in the French Revolution. Today, it represents the beginning of a new political system based on freedom and citizenship.',
      'On July 14, people watch a military parade in Paris and enjoy fireworks in the evening. Families and friends often celebrate together.'
    ],
    questions: ['When is Bastille Day?', 'What event does the holiday remember?', 'What happens in Paris on the evening of July 14?']
  },
  'food-and-drinks': {
    title: 'The Breakfast of Olympic Athlete Serena Williams',
    alt: 'Serena Williams preparing for a tennis match',
    parts: [
      'Serena Williams is an American tennis player. She began playing tennis as a child with her sister Venus. Healthy food helped both sisters prepare for training.',
      'Williams also followed a plant-based diet for part of her life. Her meals included fruit, vegetables and grains. She said that simple, nutritious food gave her energy.',
      'During her career, Serena won 23 Grand Slam singles titles. She became a model of strength and determination for athletes around the world.'
    ],
    questions: ['What sport does Serena Williams play?', 'What food helped Serena prepare for training?', 'How many Grand Slam singles titles did she win?']
  },
  'my-home': {
    title: 'Frida Kahlo and the Blue House',
    alt: 'The colorful Blue House of Frida Kahlo',
    parts: [
      'Frida Kahlo was born in Mexico City in 1907. The Blue House was her family home. It is now a museum that visitors can enter.',
      'Kahlo spent much of her life in this house. She painted self-portraits and scenes inspired by Mexican culture. Her art is known around the world.',
      'The rooms of the house show her paintings and personal objects. Visitors can learn about her life, her art and the history of Mexico.'
    ],
    questions: ['Where was Frida Kahlo born?', 'What is the Blue House now?', 'What kind of art is she famous for?']
  },
  'my-town': {
    title: 'A Day in Sarajevo',
    alt: 'A view of Sarajevo with mountains and old buildings',
    parts: [
      'Sarajevo is the capital of Bosnia and Herzegovina. The city is surrounded by mountains and has a long history.',
      'In Sarajevo, people can find churches, mosques and old markets near each other. This mixture shows the many cultures that lived in the city.',
      'The city center is busy during the day. People visit Baščaršija, drink coffee and walk beside the Miljacka River.'
    ],
    questions: ['What is Sarajevo the capital of?', 'What can visitors find near each other?', 'Where do people drink coffee in Sarajevo?']
  },
  'free-time': {
    title: 'Lionel Messi: Football in His Free Time',
    alt: 'Lionel Messi training and playing football',
    parts: [
      'Lionel Messi was born in Rosario, Argentina, in 1987. As a child, football was his favorite free-time activity.',
      'Messi moved to Barcelona when he was thirteen to join a professional football academy. He practiced every day and developed his skills.',
      'He later became a star player for Barcelona and the Argentina national team. In 2022, he helped Argentina win the World Cup.'
    ],
    questions: ['Where was Messi born?', 'Why did Messi move to Barcelona?', 'What happened with Argentina in 2022?']
  },
  'clothes-and-shopping': {
    title: 'Coco Chanel and Modern Fashion',
    alt: 'A Chanel fashion exhibition',
    parts: [
      'Coco Chanel was born in France in 1883. She opened a hat shop in Paris and later created a fashion house.',
      'Chanel wanted clothes to be simple and comfortable. She became famous for jersey dresses and the little black dress.',
      'Her ideas changed women’s fashion in the twentieth century. Today, Chanel is one of the best-known fashion brands in the world.'
    ],
    questions: ['Where was Coco Chanel born?', 'What kind of clothes did she create?', 'How did her ideas affect fashion?']
  },
  'weather-and-travel': {
    title: 'The First Ascent of Mount Everest',
    alt: 'Mount Everest beneath clouds',
    parts: [
      'Mount Everest is the highest mountain on Earth. It is located in the Himalayas, on the border between Nepal and Tibet.',
      'In 1953, Edmund Hillary from New Zealand and Tenzing Norgay from Nepal reached the summit together. They faced cold weather, strong winds and low oxygen.',
      'Their achievement was a major moment in the history of exploration. Today, Everest is visited by experienced climbers from many countries.'
    ],
    questions: ['Where is Mount Everest located?', 'Who reached the summit in 1953?', 'What difficulties did the climbers face?']
  }
};

// reading_text (both the normalized schema's lesson_sections.reading_text
// column and the legacy content_json.reading.text field) keeps holding the
// full concatenated text for backward compatibility (print/PDF view, "show
// full text" after the last part, Tutor IA "explain this paragraph"
// prompts) - computed from parts rather than hand-authored twice.
function shapeReading(reading) {
  if (!reading) return null;
  if (!reading.parts) return reading;
  return { ...reading, text: reading.parts.join('\n\n') };
}

// Extra pedagogical fields beyond what English A1 has always carried -
// stored under content_json.extra (see
// 202607220001_rich_listening_content.sql, course_lessons.extra jsonb).
// Mirrors scripts/build-spanish-a1-seed.js#shapeExtra exactly, now that the
// Listening pilot unit (scripts/content/english-a1-units.js's "hello" unit)
// carries the same rich fields Spanish A1 already does. grammarTest and
// listeningComprehension are answer-bearing question banks (see
// lib/grammarTestSanitizer.js) - never sent to the client as-is, only
// through that sanitizer (see scripts/sync-worlds-from-seed.js).
function shapeExtra(a) {
  const extra = {};
  // A1 assessments contain exactly ten questions. Keep this normalization
  // in the builder itself so rebuilding Listening content can never restore
  // older twelve-question authoring banks.
  if (a.grammarTest) {
    extra.grammarTest = {
      ...a.grammarTest,
      questions: (a.grammarTest.questions || []).slice(0, 10)
    };
  }
  if (a.listeningType) extra.listeningType = a.listeningType;
  // storyTitle/mainTranscript/transcriptSegments: the official ElevenLabs
  // story narration's title, literal transcript, and per-sentence
  // breakdown (see scripts/content/english-a1-units.js's own header note on
  // these fields - never edited, only copied straight through). Was missing
  // here entirely, so units 2-12's story transcripts never reached
  // lib/seed-lessons.json/course_lessons.extra even after a migration run -
  // added alongside the transcript data itself, not a separate pass.
  if (a.storyTitle) extra.storyTitle = a.storyTitle;
  if (a.mainTranscript) extra.mainTranscript = a.mainTranscript;
  if (a.transcriptSegments) extra.transcriptSegments = a.transcriptSegments;
  if (a.difficulty) extra.difficulty = a.difficulty;
  if (a.durationSeconds) extra.durationSeconds = a.durationSeconds;
  if (a.speakers) extra.speakers = a.speakers;
  if (a.phoneticSupport) extra.phoneticSupport = a.phoneticSupport;
  if (a.dictation) extra.dictationSegmentCount = (a.dictation.segments || []).length;
  if (a.listeningComprehension) extra.listeningComprehension = a.listeningComprehension;
  return Object.keys(extra).length ? extra : null;
}

function buildActivityRow(unit, skill) {
  const a = unit.activities[skill];
  if (!a) throw new Error(`Unit "${unit.slug}" is missing a "${skill}" activity`);

  const skillIndex = SKILL_ORDER.indexOf(skill);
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
      questions: [
        ...realReading.questions,
        'Is this a real-world story?',
        'What kind of information does the story provide?'
      ]
    };
    const answerText = realReading.parts.join(' ');
    const readingPrompts = [
      ...realReading.questions,
      'The reading describes a real person or event.',
      'The information in the reading is useful for learning English.'
    ];
    exercises = readingPrompts.slice(0, 5).map((prompt, index) => {
      const customChoice = realReading.exerciseChoices?.[index];
      return {
        type: 'mcq',
        prompt,
        options: customChoice?.[0] || (
          index >= 3
            ? ['True', 'False']
            : ['It is explained in the story', 'It is not mentioned', 'It is a guess', 'It is fictional']
        ),
        answer: customChoice?.[1] ?? 0,
        evidence: answerText
      };
    });
  }
  return {
    slug: `english-a1-${unit.slug}-${skill}`,
    target_language: language,
    level,
    skill,
    unit_slug: unit.slug, // resolved to a real unit_id at Supabase-insert time
    title: realReading?.title || a.title,
    description: realReading ? 'A real story at English A1 level.' : (a.description || ''),
    order_index: unit.order * 10 + skillIndex,
    estimated_minutes: a.duration,
    is_free: true,
    access_tier: 'free',
    content_json: {
      language: 'English',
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
      // dictation.segments here carries `text` - authoring-time answer key
      // only (mirrors scripts/build-spanish-a1-seed.js). Never reaches the
      // browser: scripts/sync-worlds-from-seed.js#shapeBrowserLesson
      // intentionally omits `dictation` from the public bundle.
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
    SKILL_ORDER.forEach((skill) => {
      newRows.push(buildActivityRow(unit, skill));
    });
  });

  const nextLessons = [...keep, ...newRows];
  fs.writeFileSync(SEED_LESSONS_PATH, JSON.stringify(nextLessons, null, 2) + '\n', 'utf8');

  // Merge rather than overwrite: lib/seed-units.json is shared across
  // languages (French A1 also writes into it via
  // scripts/build-french-a1-seed.js) - replacing only this course's own
  // rows keeps re-running this script safe regardless of what else has
  // been seeded into the file.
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
    `Replaced ${removedCount} legacy English A1 row(s) with ${newRows.length} unit-scoped activities (${units.length} units).`
  );
  console.log(`Wrote ${unitRows.length} unit rows to ${path.relative(ROOT, SEED_UNITS_PATH)}.`);
  console.log(`Course: "${courseTitle}" - ${courseDescription}`);
}

main();
