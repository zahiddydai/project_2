export type NavTab = 'Portfolio' | 'Blog' | 'About';

export type ProjectCategory = 'All' | 'Web Design' | 'Illustration' | 'Identity';

export type VisualKey = 'fieldnotes' | 'kanso' | 'sketchbook' | 'paperline';

export interface HeroSettings {
  heading: string;
  body: string;
  buttonLabel: string;
  contactEmail: string;
  dribbbleHandle: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, 'All'>;
  year: string;
  client: string;
  summary: string;
  role: string;
  details: string[];
  visualKey: VisualKey;
  createdAt?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  body: string[];
  createdAt?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface SiteContent {
  hero: HeroSettings;
  projects: ProjectItem[];
  posts: BlogPost[];
}

export const CONTACT_EMAIL = 'hello@sayhello.studio';
export const DRIBBBLE_HANDLE = '@sayhellostudio';

export const DEFAULT_HERO: HeroSettings = {
  heading: 'Say hello!',
  body: "I'd love to hear from you and always welcome any feedback, please don't hesitate to get in touch!",
  buttonLabel: 'Say hey!',
  contactEmail: CONTACT_EMAIL,
  dribbbleHandle: DRIBBBLE_HANDLE,
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'fieldnotes-journal',
    title: 'Fieldnotes Journal',
    category: 'Web Design',
    year: '2026',
    client: 'Fieldnotes Press',
    summary: 'An editorial reading site built around calm typography and generous white margins.',
    role: 'Art direction, UI design, front-end build',
    details: [
      'Removed sidebar clutter so essays stay centered and comfortable to read on both laptop and phone screens.',
      'Paired crisp grotesk headings with a quiet hairline index for browsing past issues by year.',
      'Designed an understated print-ready stylesheet for readers who archive long-form interviews.',
    ],
    visualKey: 'fieldnotes',
  },
  {
    id: 'kanso-tea-room',
    title: 'Kanso Tea Room',
    category: 'Identity',
    year: '2025',
    client: 'Kanso Kyoto',
    summary: 'Packaging labels, menu cards, and a single-color ink stamp system for a neighborhood tea bar.',
    role: 'Visual identity, packaging, illustration',
    details: [
      'Built the whole identity around black ink on uncoated white cotton paper to keep production simple.',
      'Drew four loose brush marks representing morning, afternoon, roasted, and iced infusions.',
      'Laid out seasonal tasting cards with clear origin notes and steeping times.',
    ],
    visualKey: 'kanso',
  },
  {
    id: 'everyday-people-set',
    title: 'Everyday People',
    category: 'Illustration',
    year: '2025',
    client: 'Personal Series',
    summary: 'A set of twenty-four friendly black-and-white character sketches for onboarding and empty states.',
    role: 'Character sketching, vector cleanup',
    details: [
      'Drawn with a uniform rounded brush so every gesture keeps a warm hand-inked rhythm.',
      'Balanced open white silhouettes with solid black hair and sleeve accents for instant contrast at small sizes.',
      'Prepared in modular framing so characters can sit comfortably against the edge of a card or modal.',
    ],
    visualKey: 'sketchbook',
  },
  {
    id: 'paperline-notes',
    title: 'Paperline Notes',
    category: 'Web Design',
    year: '2024',
    client: 'Paperline Tools',
    summary: 'Marketing page and interactive product tour for a distraction-free markdown notebook.',
    role: 'Product design, prototyping',
    details: [
      'Replaced crowded comparison tables with three clear writing scenarios and live keyboard previews.',
      'Kept interactive buttons outlined in crisp charcoal rather than bright gradient fills.',
      'Trimmed page load weight so visitors land directly on the live notebook demo.',
    ],
    visualKey: 'paperline',
  },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'leaving-room-to-breathe',
    title: 'Leaving room to breathe on a screen',
    date: 'November 12, 2026',
    readTime: '4 min read',
    excerpt: 'Why empty white space often does more work than adding another box, border, or label.',
    body: [
      'When a page feels slightly unfinished, the instinct is almost always to add something. A badge here, a subtle box behind a paragraph, another secondary link in the corner. Most of the time, that instinct makes the page harder to read.',
      'Good white space works like quiet conversation. When there is nothing extra competing for attention, a simple greeting, a short note, and one clear button feel confident and welcoming.',
      'Before adding a new element to any layout, I try removing one instead. If the message gets clearer and the page feels lighter, the cut was worth making.',
    ],
  },
  {
    id: 'drawing-with-one-pen',
    title: 'Notes on drawing with a single black pen',
    date: 'September 4, 2026',
    readTime: '3 min read',
    excerpt: 'Limiting character sketches to black ink on white paper forces clearer silhouettes and expressions.',
    body: [
      'Color can hide weak shapes. When you restrict yourself to one solid black stroke on a pure white surface, every curve has to carry its own weight. An awkward hand or rushed eyebrow stands out immediately.',
      'I start with quick thumbnail gestures in pencil, looking for a pose that reads cleanly in under a second. A raised peace sign, a slight tilt of the head, and a generous smile say plenty without intricate shading.',
      'Solid black fills act like anchors. Placing them deliberately on hair or a sleeve cuff draws the eye straight toward the expression.',
    ],
  },
  {
    id: 'writing-short-interfaces',
    title: 'Writing shorter interface copy',
    date: 'July 19, 2026',
    readTime: '3 min read',
    excerpt: 'A friendly sentence usually beats a clever headline when someone just wants to get in touch.',
    body: [
      'Visitors rarely want to decode clever wordplay on a contact page. They want to know whether you are open to hearing from them and which button sends a note.',
      'Reading your copy out loud is still the quickest edit tool I know. If a sentence sounds stiff or overly formal, shorten it until it sounds like something you would actually say over coffee.',
      'Keep buttons direct and human. Saying hello does not need a complicated pitch.',
    ],
  },
];
