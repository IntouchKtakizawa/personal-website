// Portfolio content: the single source of truth for every word on the site.
// Edit here; React components render it and the build prerenders it to HTML.
import type { Achievement, Category, ChessResult, Education, LearningItem, Music, NowItem, Profile, Project, SkillGroup, TheatreCue } from "./types";
//
// Everything here is plain text: the renderer escapes it, so write normal
// characters (’ — & …) rather than HTML entities.
//
// Honesty rules for this file
// - Status must describe what is live today. Built-but-not-switched-on
//   features go in `next`, never in `highlights`.
// - Only add a credential with `evidenceUrl` if a certificate exists.
// - No grades, timetables, school names, exact dates or other students' names.

export const profile: Profile = {
  name: "Kenta Takizawa",
  fullName: "Intouch Kenta Takizawa",
  location: "Bangkok, Thailand",
  siteUrl: "https://kentalabs.vercel.app/",
  email: "intouch.k.takizawa@gmail.com",
  updated: "December 2026",
  roles: [
    "student developer",
    "founder of DevFoundy",
    "theatre tech director",
    "guitarist & drummer",
    "songwriter",
    "chess player",
    "still learning",
  ],
};

export const links = {
  github: "https://github.com/IntouchKtakizawa",
  devfoundy: "https://devfoundy.github.io/DevFoundy/",
  journal: "https://devfoundy.github.io/DevFoundy/journal.html",
  academy: "https://devfoundyacadamy.is-cool.dev/",
  devfoundyGithub: "https://github.com/DevFoundy",
};

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export const categories: Category[] = [
  { id: "ai", label: "AI" },
  { id: "productivity", label: "Productivity" },
  { id: "education", label: "Education" },
  { id: "music", label: "Music tech" },
  { id: "games", label: "Game dev" },
  { id: "creative", label: "Creative tech" },
  { id: "experimental", label: "Experimental" },
];

// status.tone: "live" | "building" | "early" | "archived"
// size: "flagship" (one, rendered large), "feature" (image card), "compact" (text card)
export const projects: Project[] = [
  {
    id: "stagewrite",
    title: "StageWrite Studio",
    aka: "formerly StageWrite AI",
    size: "flagship",
    categories: ["music", "creative"],
    status: { label: "Live · version 2 in active development", tone: "live" },
    year: "2026",
    summary:
      "A songwriting studio for musicians who want help developing their own ideas, not a machine that writes the song for them.",
    description:
      "Pick a genre and mood, generate a chord progression, then tap any chord to hear it, swap it or lock it. StageWrite builds a backing band around your chords (piano, guitar tones, ukulele, bass and drums), shows guitar, ukulele and piano diagrams, suggests alternatives such as borrowed chords and tritone substitutions, and exports MIDI, MusicXML or chord charts.",
    highlights: [
      "Mobile-first rewrite (StageWrite 2) in React and TypeScript: bottom tab bar, floating transport, big touch targets",
      "Installs on iPhone and Android from the browser and works offline after the first visit",
      "Chord shapes are computed for any chord, with alternate fingerings",
      "Songs with multiple sections, repeats, transposition and full undo/redo",
    ],
    involvement:
      "My longest-running project: hundreds of hours across several versions. I decide what it should do and how it should feel, design the interface, make the music-theory calls, and test every change on my phone and laptop. Much of the code is written with AI coding agents that I direct, review and correct.",
    honesty:
      "Despite the original name, StageWrite does not use a language model. Its suggestions come from music-theory rules running on your device.",
    learned:
      "Rewriting version 1.6 from scratch taught me that architecture decisions matter more as a project grows, and that designing for a phone first changes almost every interface decision.",
    stack: ["React", "TypeScript", "Vite", "Web Audio", "PWA", "Vitest"],
    image: { src: "images/projects/stagewrite.webp", alt: "StageWrite Studio's Write screen: a four-chord verse in C major with a play button and tempo control" },
    repo: "https://github.com/IntouchKtakizawa/stagewrite-ai",
    live: "https://stagewrite.is-local.org/",
    featured: true,
  },
  {
    id: "frontlines",
    title: "Frontlines",
    size: "feature",
    categories: ["games", "creative"],
    status: { label: "Playable · in active development", tone: "building" },
    year: "2026",
    summary:
      "A browser-based 3D real-time strategy game: capture fortresses, manage an economy and command units across campaigns, story chapters and training scenarios.",
    description:
      "Built with Three.js and a React HUD. It includes an interactive tutorial, a story campaign, field operations, skirmish modes and a training ground. Recent work has moved away from adding features and towards whether the game is actually fun: strategic depth, variety and decisions that matter.",
    involvement:
      "Game and level design, narrative, balancing, playtesting and UX. I run structured playtests and audits, then direct AI coding agents through each overhaul and review the results.",
    learned:
      "A long feature list doesn't make a game fun. Playtesting with clear questions changed what I build next.",
    stack: ["TypeScript", "Three.js", "React", "Vite", "Vitest"],
    image: { src: "images/projects/frontlines.webp", alt: "Frontlines key art: an armoured commander with a blue banner on a fortress wall above a valley of castles" },
    live: "https://intouchktakizawa.github.io/frontline/",
    note: "Source code is private.",
    featured: true,
  },
  {
    id: "foundycanvas",
    title: "FoundyCanvas",
    size: "feature",
    categories: ["productivity", "education"],
    status: { label: "Live · open source", tone: "live" },
    year: "2026",
    summary:
      "A visual workspace for turning messy thoughts into plans: brainstorm on an infinite canvas, branch ideas into mind maps, then convert them into tasks.",
    description:
      "The canvas, Kanban board and task list share one data model, so a change in one view appears in the others. Mind maps are keyboard-driven (Tab for a child, Enter for a sibling). Work is stored in the browser and exports to JSON, Markdown, CSV, PNG or SVG.",
    highlights: [
      "Optional Google account to sync a workspace across devices",
      "No analytics and no AI dependency",
    ],
    next: ["Real-time collaborative editing (exploring, not built)"],
    involvement:
      "Product idea, interaction design and testing. Built with AI coding agents under my direction.",
    learned:
      "Keeping three views in sync is mostly a data-model problem, not a UI problem.",
    stack: ["React", "TypeScript", "Zustand", "Dexie", "Supabase", "Vite"],
    image: { src: "images/projects/foundycanvas.webp", alt: "FoundyCanvas showing a product roadmap mind map with task nodes and a details panel" },
    repo: "https://github.com/IntouchKtakizawa/Foundy-Canvas",
    live: "https://foundycanvas.is-a-fullstack.dev/",
    featured: true,
  },
  {
    id: "flashcards",
    title: "Foundy Flashcards",
    size: "feature",
    categories: ["education", "productivity"],
    status: { label: "Live · works offline, no account needed", tone: "live" },
    year: "2026",
    summary:
      "A privacy-first flashcard app built around active recall and spaced repetition, made because I wanted revision to take less time.",
    description:
      "Paste notes or drop a DOCX, PDF, CSV or text file and QuickImport turns question-and-answer blocks into cards you can review before importing. Six study modes, FSRS spaced-repetition scheduling, Markdown and maths support.",
    next: [
      "Google sign-in, cloud sync and deck sharing are built but not yet switched on",
    ],
    involvement:
      "Designed the study flow and import format around how I actually revise; directed and reviewed the AI-assisted build and tested it with real study notes.",
    learned:
      "An import tool has to fail gracefully: one bad card shouldn't reject a whole file.",
    stack: ["React", "TypeScript", "Dexie", "ts-fsrs", "Firebase", "Vite"],
    image: { src: "images/projects/flashcards.webp", alt: "Foundy Flashcards home screen offering Import cards, Create a deck or Try a starter deck" },
    repo: "https://github.com/IntouchKtakizawa/Foundy-Flashcards",
    live: "https://foundyflashcards.is-local.org/",
    featured: true,
  },
  {
    id: "foundyfit",
    title: "FoundyFit",
    size: "feature",
    categories: ["productivity"],
    status: { label: "Version 1.1 live · family features planned", tone: "building" },
    year: "2026",
    summary:
      "A playful fitness and wellbeing app that rewards showing up, not body measurements. Version 1 is single-user; the long-term idea is a family app.",
    description:
      "Plan workouts, log any activity, check in on how you feel and earn XP and rewards. It has a calendar with recurring plans, a private wellness journal, challenges, an original cartoon mascot, and English, Japanese and Thai. Everything stays on the device.",
    next: [
      "Family groups, shared challenges and cross-device accounts (planned for 2.0)",
      "Wearable integration and push notifications (planned)",
    ],
    involvement:
      "Concept, feature priorities, reward design and wellbeing guardrails. I decided what it should never score.",
    learned:
      "Gamification needs limits: daily caps and no penalties for rest days.",
    stack: ["React", "TypeScript", "Dexie", "Zustand", "PWA", "Vite"],
    image: { src: "images/projects/foundyfit.webp", alt: "FoundyFit welcome screen with an orange mascot and the line Get active. Level up. Together." },
    repo: "https://github.com/IntouchKtakizawa/FoundyFit",
    live: "https://intouchktakizawa.github.io/FoundyFit/",
    featured: true,
  },
  {
    id: "sleeve",
    title: "Sleeve",
    size: "feature",
    categories: ["music"],
    status: { label: "Live", tone: "live" },
    year: "2026",
    summary:
      "A music journal for rating records, keeping listening notes and finding something new to play.",
    description:
      "Search Apple Music or paste a Spotify link, rate songs and albums out of 10, and keep notes. Connect Last.fm (or import Spotify listening history) to rate what you actually played. A random roll and genre shuffles help with discovery, and recap cards and taste-match links make it social without sharing your notes.",
    involvement:
      "Interface and product design. The vinyl-inspired look is meant to make logging music feel like handling a record.",
    learned:
      "Working with several music services means designing for missing data.",
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS"],
    image: { src: "images/projects/sleeve.webp", alt: "Sleeve home screen with the headline Music worth remembering and a row of vinyl records" },
    repo: "https://github.com/IntouchKtakizawa/sleeve",
    live: "https://sleeve.is-local.org/",
    featured: true,
  },
  {
    id: "academy",
    title: "DevFoundy Academy",
    size: "compact",
    categories: ["education"],
    status: { label: "Live · 54 courses published", tone: "live" },
    year: "2026",
    summary:
      "A free learning platform with structured courses, pathways, interactive labs and assessments. More in the DevFoundy section below.",
    stack: ["JavaScript", "HTML", "CSS", "Node test runner"],
    screen: { src: "images/projects/academy.webp", alt: "DevFoundy Academy course catalogue: 54 published courses and 19 in development across 6 schools", width: 1280, height: 800 },
    repo: "https://github.com/DevFoundy/academy",
    live: "https://devfoundyacadamy.is-cool.dev/",
    featured: true,
  },
  {
    id: "stagetrack",
    title: "StageTrack",
    size: "compact",
    categories: ["creative", "ai", "experimental"],
    status: { label: "Early experiment", tone: "early" },
    year: "2026",
    summary:
      "Camera-based tracking for theatre. The prototype draws a live skeleton overlay on rehearsal video and measures how fast performers move. The longer-term idea, not yet built, is letting that data inform lighting cues.",
    learned:
      "Computer vision is easy to demo and hard to make reliable under stage lighting.",
    stack: ["JavaScript", "Computer vision"],
    note: "Private prototype, no public link yet.",
  },
  {
    id: "midpoint",
    title: "Midpoint",
    size: "compact",
    categories: ["productivity", "experimental"],
    status: { label: "Live", tone: "live" },
    year: "2026",
    summary:
      "Finds a fair meeting spot for two or more people by ranking places on real travel time for everyone, using OpenStreetMap and OSRM routing.",
    why:
      "Why OSRM, not Google Maps? A paid distance-matrix API gets expensive quickly. OSRM keeps the project free and self-hostable.",
    story: [
      "Meeting up with friends always turned into the same argument: someone picks a spot, and it’s usually convenient for them, not everyone. I wanted to replace that with a calculation, so the fair spot isn’t just whoever spoke first.",
    ],
    storyLabel: "./why-midpoint.sh",
    screen: { src: "images/projects/midpoint.webp", alt: "Midpoint results in Bangkok: a map with numbered meeting spots and a ranked list showing each person's travel time", width: 1000, height: 484 },
    stack: ["TypeScript", "OpenStreetMap", "OSRM"],
    repo: "https://github.com/IntouchKtakizawa/Midpoint",
    live: "https://midpoint-two.vercel.app",
  },
  {
    id: "kineticform",
    title: "KineticForm",
    size: "compact",
    categories: ["productivity"],
    status: { label: "Live web build", tone: "live" },
    year: "2026",
    summary:
      "A mobile-first workout planner for logging sets and tracking progress, with device-local storage and optional calendar scheduling. My first React Native and Expo project.",
    stack: ["React Native", "Expo", "TypeScript"],
    repo: "https://github.com/IntouchKtakizawa/KineticForm",
    live: "https://kineticform.is-cool.dev/",
  },
  {
    id: "debateai",
    title: "DebateAI",
    size: "compact",
    categories: ["ai", "education"],
    status: { label: "Demo", tone: "building" },
    year: "2026",
    summary:
      "A debate preparation workspace with timed speech drafts, round history and structured model responses. The public demo uses prewritten sample output; live AI needs a model connection.",
    stack: ["Next.js", "TypeScript", "Zod", "Ollama"],
    repo: "https://github.com/IntouchKtakizawa/DebateAI",
    live: "https://intouchktakizawa.github.io/DebateAI/",
  },
  {
    id: "jarvis",
    title: "JARVIS",
    size: "compact",
    categories: ["ai", "experimental"],
    status: { label: "Prototype · runs locally", tone: "early" },
    year: "2026",
    summary:
      "My personal assistant experiment: chat, voice, notes and saved conversations, with model tool calls and interactive panels. The interface needs a local Node.js server and a model connection.",
    stack: ["JavaScript", "Node.js", "Tool calling"],
    repo: "https://github.com/IntouchKtakizawa/jarvis-local-assistant",
  },
  {
    id: "littleworld",
    title: "Little World",
    size: "compact",
    categories: ["games", "experimental"],
    status: { label: "Live", tone: "live" },
    year: "2026",
    summary:
      "A browser simulation of residents with routines, needs and relationships, extended with city-building and a strategy map. Behaviour runs on simulation rules, not a language model.",
    stack: ["JavaScript", "Canvas"],
    repo: "https://github.com/IntouchKtakizawa/little-world-ai-town",
    live: "https://intouchktakizawa.github.io/little-world-ai-town/",
  },
  {
    id: "algos",
    title: "AlgosTheComic",
    size: "compact",
    categories: ["ai", "creative"],
    status: { label: "Channel", tone: "archived" },
    year: "2025",
    summary:
      "A fun-fact video channel run by an automated pipeline. It reached about 10K views on YouTube and 4,421 on Instagram at its peak.",
    story: [
      "GPT writes the script, ElevenLabs narrates it and an automation tool assembles the video, so no episode needs manual editing. It was my first time chaining AI tools into a pipeline rather than using them one at a time.",
    ],
    storyLabel: "./how-its-built.sh",
    stack: ["GPT", "ElevenLabs", "Automation"],
    links: [
      { label: "YouTube", href: "https://www.youtube.com/@AlgosTheComic" },
      { label: "Instagram", href: "https://www.instagram.com/algosthecomic/" },
    ],
  },
  {
    id: "portfolio",
    title: "This portfolio (version 3)",
    size: "compact",
    categories: ["creative", "experimental"],
    status: { label: "Live · you are here", tone: "live" },
    year: "2026",
    summary:
      "A prerendered React site with an optional real-time 3D stage: a project exhibition, a theatre rig you can cue, and quality tiers that adapt to your device.",
    why: "Every word is plain HTML first. The 3D layer is an enhancement you can switch off.",
    stack: ["React", "TypeScript", "Three.js", "React Three Fiber", "GLSL", "Vite", "Playwright"],
    repo: "https://github.com/IntouchKtakizawa/personal-website",
    caseStudy: { label: "How it’s built", href: "#build-notes" },
    note: "Built with AI coding agents that I directed and reviewed.",
  },
  {
    id: "zombie",
    title: "ZOMBIE Invader",
    size: "compact",
    categories: ["games"],
    status: { label: "Where it started", tone: "archived" },
    year: "Early",
    summary:
      "A zombie survival game made in Scratch: my first real attempt at programming logic and game design.",
    stack: ["Scratch"],
    links: [{ label: "Scratch", href: "https://scratch.mit.edu/projects/893676050/" }],
  },
];

// ---------------------------------------------------------------------------
// Theatre and technical production (no photos of other students; no names)
// ---------------------------------------------------------------------------

export const theatre: TheatreCue[] = [
  {
    role: "Tech Director",
    production: "The Clique (inspired by Mean Girls)",
    when: "Current",
    current: true,
    summary:
      "Leading the technical team: lighting, audio playback, projection and show control, from planning through tech rehearsals to performance.",
    storyLabel: "./why-tech-director.sh",
    story: [
      "After learning projection, I wanted to understand the whole system, not just my one piece of it. Lighting, sound, QLab: seeing how everything connects is what interests me, and that pushed me to take on the Tech Director role.",
      "When we started, our team was only four people, and shortly after, one member left, which left the rest of us struggling to keep up. I didn’t want future members to go through that, so a big part of why I wanted this role was to build a calmer environment for the team. As Tech Director I’m responsible for whether the entire technical side works, not just one station, and I like that much more than doing a single task. I also want to train the next generation of the team, so the program keeps running well after I leave. I want to leave it stronger than I found it, not just hold the title.",
    ],
  },
  {
    role: "Tech Team Lead & Projection Technician",
    production: "Aladdin",
    when: "2026",
    summary: "Led the tech team and ran projection to support live scene design and staging.",
    storyLabel: "./why-projection.sh",
    story: [
      "Working front of house on Hakuna Matata, I saw the technical side of a production up close for the first time. I was more interested in how the show was being run than I expected, and that pulled me towards projection for Aladdin.",
      "Show control (projection, timing, cues) is basically engineering happening live with no room for error. Projection sits between the creative and the technical side of a show, and that overlap is exactly what I find interesting. It was also the first time I was trusted with systems where a mistake would show, live, in front of an audience. Instead of stressing me out, that pressure made me want to get better.",
    ],
  },
  {
    role: "Visual & Performing Arts representative",
    production: "School open house",
    when: "2026",
    summary: "Represented the department and welcomed prospective students and families.",
    storyLabel: "./why-vpa-representative.sh",
    story: [
      "The teachers in our Visual and Performing Arts department have gone above and beyond to build our creativity and confidence. I volunteered because I wanted to give something back and help new students see how supportive and active the department is.",
    ],
  },
  {
    role: "House Usher",
    production: "Hakuna Matata",
    when: "2025",
    summary: "Front-of-house operations and audience experience: where my interest in the technical side began.",
  },
];

export const theatreResponsibilities: string[] = [
  "Technical direction and production planning",
  "Stage lighting and lighting cue planning",
  "Audio playback and show control in QLab",
  "Projection",
  "Backdrop preparation",
  "Running technical rehearsals",
  "Calling and coordinating cues",
  "Training and supporting newer technicians",
  "Troubleshooting under pressure",
  "Working with performers, directors and crew",
];

// ---------------------------------------------------------------------------
// Music (no copyrighted audio or album artwork)
// ---------------------------------------------------------------------------

export const music: Music = {
  instruments: ["Guitar", "Drums", "Bass"],
  tools: ["GarageBand", "MuseScore", "MIDI", "StageWrite"],
  originals: [
    {
      title: "OUT OF REACH",
      status: "Original song · recording in progress",
      note: "Written and arranged by me. Not released yet.",
    },
  ],
  performances: [
    { when: "2026", text: "Drummer with Green Shecktors at a school rock concert" },
    { when: "2026", text: "Drummer with Green Shecktors at a school concert" },
    { when: "2026", text: "Performed with Green Shecktors (formerly BadiohLeg)" },
  ],
  listening: [
    "Radiohead",
    "Muse",
    "Linkin Park",
    "Laufey",
    "Daniel Caesar",
  ],
  genres: [
    "Alternative rock",
    "Indie",
    "Experimental",
    "Jazz",
    "Bossa nova",
    "Japanese jazz fusion",
    "Gothic",
    "Musical theatre",
  ],
};

// ---------------------------------------------------------------------------
// Education and learning
// ---------------------------------------------------------------------------

export const education: Education = {
  stage: "Year 10 · IGCSE",
  subjects: [
    "Computer Science",
    "Mathematics",
    "Physics",
    "Chemistry",
    "Biology",
    "Psychology",
    "English Literature",
    "Music",
    "Thai",
  ],
  aLevelHopes: ["Computer Science", "Mathematics", "Physics"],
};

export const achievements: Achievement[] = [
  { title: "1st place — Japanese category, Eastern Language Interhouse", when: "2026", note: "Out of four teams" },
  { title: "Top of Year — Japanese", when: "2025–2026" },
  { title: "Top of Year — Japanese", when: "2024–2025" },
  { title: "Top of Year — Financial Literacy", when: "2024–2025" },
];

// kind: "certificate" (needs evidenceUrl) | "completed" | "in-progress" | "study"
// Entries with `show: false` are kept for reference but not rendered.
export const learning: LearningItem[] = [
  {
    title: "AI Foundations",
    provider: "OpenAI Academy",
    kind: "study", // change to "certificate" and add evidenceUrl once the certificate link is ready
    show: true,
    evidenceUrl: "",
  },
  {
    title: "AI Design & API",
    provider: "OpenAI Academy",
    kind: "study", // see above
    show: true,
    evidenceUrl: "",
  },
  {
    title: "Large language models and AI agents",
    provider: "Independent study and project work",
    kind: "study",
    show: true,
  },
  {
    title: "Computer vision for live performance",
    provider: "Independent study (StageTrack)",
    kind: "study",
    show: true,
  },
  {
    title: "Course design and learning science",
    provider: "Independent study (DevFoundy Academy)",
    kind: "study",
    show: true,
  },
];

// ---------------------------------------------------------------------------
// Skills: shown as groups with the projects that used them. No percentages.
// ---------------------------------------------------------------------------

export const skills: SkillGroup[] = [
  {
    id: "software",
    group: "Software development",
    items: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Vite", "Python (basics)", "Git & GitHub", "Responsive design", "API integration"],
    evidence: ["stagewrite", "foundycanvas", "midpoint"],
  },
  {
    id: "ai",
    group: "AI",
    items: ["AI-assisted development", "Prompt engineering", "LLM experimentation", "Multi-agent coding workflows", "AI product prototyping"],
    evidence: ["jarvis", "debateai", "algos"],
  },
  {
    id: "infra",
    group: "Infrastructure & workflow",
    items: ["GitHub Pages", "Cloudflare Pages", "Vercel", "Firebase", "Supabase", "Authentication", "Offline sync", "Automated testing", "Technical documentation"],
    evidence: ["flashcards", "foundycanvas", "academy"],
  },
  {
    id: "creative",
    group: "Creative technology",
    items: ["Three.js", "WebGL shaders (AI-assisted)", "Blender", "Computer vision", "Video editing"],
    evidence: ["frontlines", "stagetrack", "stagewrite", "portfolio"],
  },
  {
    id: "musictech",
    group: "Music technology",
    items: ["Web Audio", "MIDI", "DAWs"],
    evidence: ["stagewrite", "sleeve"],
  },
  {
    id: "theatre",
    group: "Theatre production",
    items: ["QLab", "Stage lighting", "Projection", "Show control"],
    evidenceText: "Tech Director for The Clique · projection for Aladdin",
  },
  {
    id: "people",
    group: "Working with people",
    items: ["Technical leadership", "Project management", "Collaboration", "Problem-solving", "Product thinking", "Research", "Creative direction", "Communication"],
    evidenceText: "Tech Director for The Clique · founder of DevFoundy",
  },
];

// ---------------------------------------------------------------------------
// Chess: no ratings or titles. Results are the owner's own records.
// ---------------------------------------------------------------------------

export const chess: ChessResult[] = [
  { event: "Kings College Chess Tournament", when: "2026", result: "3rd overall · 4/6", detail: "280 competitors. Played the national champion of Thailand (loss) and three FIDE-rated opponents (1 win, 2 losses)" },
  { event: "GBAC Chess Tournament", when: "2026", result: "Team 1st", detail: "School boys’ team, 8–12 schools. 5 games: 4 wins, 1 loss" },
  { event: "Pattana Chess Tournament", when: "2025", result: "4th individual · team 3rd", detail: "6 games: 4 wins, 2 losses. Faced two FIDE-rated players (1 win, 1 loss)" },
  { event: "Kings College Chess Tournament", when: "2025", result: "Individual 12th–18th", detail: "School team" },
];

// ---------------------------------------------------------------------------
// Now and next
// ---------------------------------------------------------------------------

export const now: NowItem[] = [
  { area: "Theatre", text: "Tech Director for The Clique." },
  { area: "Games", text: "Making Frontlines more fun to play, guided by playtesting." },
  { area: "Education", text: "Getting DevFoundy Academy accounts and sync ready to switch on." },
  { area: "Music", text: "Recording OUT OF REACH." },
  { area: "Chess", text: "Blitz and bullet, and reviewing my mistakes." },
];

export const next: string[] = [
  "Study Computer Science, Mathematics and Physics at A Level",
  "Study software engineering, computer science or AI at university",
  "Grow DevFoundy into something sustainable that makes technical education easier to reach",
  "Keep building things that connect technology with music, theatre and learning",
];
