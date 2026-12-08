// The specializations FindMyTutor offers. Used by the homepage cards and by tutor
// registration, so every category a parent can click is one a tutor can sign up for.
//   keyword: what the tutor search filters on (matched against a tutor's subjects and title).
export const SUBJECT_CATEGORIES = [
  { id: 'maths', title: 'Mathematics', keyword: 'Math', icon: 'calculator', desc: 'Class 1-12, Algebra, Geometry, Calculus, Vedic Maths' },
  { id: 'physics', title: 'Physics', keyword: 'Physics', icon: 'atom', desc: 'Class 9-12, Mechanics, Electricity, JEE foundation' },
  { id: 'chemistry', title: 'Chemistry', keyword: 'Chemistry', icon: 'flask', desc: 'Organic, Inorganic & Physical, NEET / JEE' },
  { id: 'biology', title: 'Biology & NEET', keyword: 'Biology', icon: 'dna', desc: 'Botany, Zoology, medical entrance prep' },
  { id: 'board', title: 'Board Exam Prep', keyword: 'Board', icon: 'clipboard', desc: 'SEBA, AHSEC, CBSE & ICSE, Class 10 and 12' },
  { id: 'primary', title: 'Primary Classes (1-5)', keyword: 'Primary', icon: 'shapes', desc: 'All subjects, homework help, strong foundations' },
  { id: 'english', title: 'English & Spoken English', keyword: 'English', icon: 'comments', desc: 'Grammar, literature, IELTS, communication' },
  { id: 'languages', title: 'Assamese & Hindi', keyword: 'Assamese', icon: 'language', desc: 'Language, literature & grammar for all classes' },
  { id: 'coding', title: 'Coding & Computer Science', keyword: 'Coding', icon: 'code', desc: 'Python, Java, web development, Class 11-12 CS' },
  { id: 'commerce', title: 'Commerce & Accounts', keyword: 'Commerce', icon: 'chart', desc: 'Accountancy, Business Studies, Economics' },
  { id: 'competitive', title: 'Competitive Exams', keyword: 'Competitive', icon: 'award', desc: 'APSC, ADRE, UPSC, SSC, Banking' },
  { id: 'arts', title: 'Music, Art & Dance', keyword: 'Music', icon: 'music', desc: 'Guitar, keyboard, vocals, drawing, dance' },
];

// Does a tutor teach in this category? Case-insensitive match on their subjects and title.
export function tutorInCategory(tutor, category) {
  const needle = category.keyword.toLowerCase();
  const hay = [...(tutor.subjects || []), tutor.title || ''].join(' ').toLowerCase();
  return hay.includes(needle);
}
