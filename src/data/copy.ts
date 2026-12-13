// Hand-written prose for each section. Moved verbatim from the version 2
// index.html so that every sentence lives in data, not in components.
// Inline links use the tiny markup [label](href); see components/ui/Rich.tsx.

export const hero = {
  eyebrow: "Bangkok · Year 10 student · Founder of DevFoundy",
  title: "Hi, I’m Kenta Takizawa.",
  sub: "Student. Developer. Musician. Technical creative.",
  intro:
    "I’m a student in Bangkok working where technology, creativity and education meet. I build software, run DevFoundy, lead the technical side of school theatre and write music. Most of what I know, I learned by making something.",
  nowTxt: "Tech Director, The Clique · building Frontlines · recording a song",
};

export const about = {
  title: "I learn by building things.",
  lede:
    "I’m Intouch Kenta Takizawa, Kenta to almost everyone: a Year 10 IGCSE student in Bangkok, half Thai and half Japanese, and interested in more things than I have time for.",
  paragraphs: [
    "Software engineering is the career I’m working towards. What keeps it interesting is everything around it. A chord progression, a lighting cue and a revision app are all systems, and I understand each one best once I’ve tried to build it. That’s why my projects jump between music tools, study apps, a strategy game and theatre experiments.",
    "I use AI heavily, often with several coding agents working on a project at once. That doesn’t make the work automatic. I set the goals, make the product and design decisions, review what the agents produce, test it and fix what’s wrong. I’m open about it because it’s how a lot of software is now built, and because you should know what I actually did.",
    "I’m still learning, and this site is a record of where I am now rather than a finished version of me.",
  ],
  principles: [
    { title: "Build it to understand it", text: "Theory clicks for me once I’ve had to make it work." },
    {
      title: "Useful over impressive",
      text: "I care whether something is understandable and enjoyable to use, not just whether it runs.",
    },
    { title: "Own the output", text: "AI makes me faster. Testing, judgement and accountability are still my job." },
  ],
  facts: [
    { label: "Based in", value: "Bangkok, Thailand" },
    { label: "Studying", value: "Year 10, IGCSE" },
    { label: "Building", value: "[DevFoundy](#devfoundy)" },
    { label: "Backstage", value: "[Tech Director, The Clique](#theatre)" },
    { label: "Playing", value: "[Guitar, drums, bass](#music)" },
    { label: "Aiming for", value: "Software engineering" },
  ],
};

export const work = {
  title: "Things I’ve built",
  intro:
    "Most of these are live and free to use. Each one says what works today and what doesn’t yet, and whether an “AI” in the name really means a language model.",
};

export const devfoundy = {
  tagline: "My independent technology and education initiative.",
  lede: "DevFoundy is the name I build under. It brings my apps, a free learning platform and my writing together in one place.",
  body:
    "It isn’t a registered company or a business. It’s an independent initiative I started to make useful software, experiment with new technology and make technical learning easier to get into, and it’s growing as I do.",
  mission: [
    { title: "Mission", text: "Build tools people actually use, and share what I learn while building them." },
    {
      title: "Vision",
      text: "Technical education that anyone can start for free, without needing the right school or the right connections.",
    },
    { title: "Status", text: "Active and independent. Run by me, with AI-assisted development." },
  ],
  academy: {
    title: "DevFoundy Academy",
    imageAlt:
      "DevFoundy Academy course catalogue: 54 published courses and 19 in development across 6 schools",
    body:
      "A free learning platform with **54 published courses** and 19 more in development, across six schools: artificial intelligence, programming, computer science, creative technology, education and professional practice.",
    live: [
      "Structured courses with lessons, exercises and assessments",
      "Learning pathways and a course catalogue with search",
      "Interactive labs for code, prompts, SQL and algorithms",
      "Progress tracking and a dashboard, saved in your browser",
      "Completion certificates, clearly labelled as self-issued",
    ],
    notYet: ["Google sign-in", "Cloud sync across devices"],
    process:
      "Courses are drafted with AI agents to standards I set. Automated checks run every code exercise, and I review the output before anything is published.",
  },
  products: [
    { id: "stagewrite", label: "StageWrite Studio", note: "songwriting" },
    { id: "foundycanvas", label: "FoundyCanvas", note: "visual planning" },
    { id: "flashcards", label: "Foundy Flashcards", note: "revision" },
    { id: "foundyfit", label: "FoundyFit", note: "fitness & wellbeing" },
    { id: "academy", label: "DevFoundy Academy", note: "courses" },
  ],
  whatIDo: [
    "Product ideas",
    "Software development",
    "UI/UX design",
    "Technical architecture",
    "Project management",
    "Documentation",
    "Quality assurance",
    "Deployment",
    "Course development",
    "Branding",
    "Community",
  ],
  writing:
    "My articles and project reflections live in the founder’s journal on DevFoundy. This site stays about me; DevFoundy is where the work and the writing live.",
};

export const beyond = {
  chess: {
    body:
      "I mostly play blitz and bullet. I like sharp tactical positions, and I learn the most by going back over the games I lost. Chess trains pattern recognition and deciding under time pressure, which is also useful when a show cue goes wrong.",
    note: "No official title, and no rating here: it changes every week. Some tournament results:",
  },
  bme: {
    label: "Volunteer · current",
    title: "Be My Eyes",
    body: "I volunteer on video calls to help blind and low-vision people with everyday tasks.",
    storyLabel: "./why-bemyeyes.sh",
    story: [
      "It’s one of the most direct ways I’ve found to use ordinary technology, a phone camera and a video call, to solve a real problem for someone in real time. A call comes in and I describe what I see: an expiry date, a bus number, the colour of a shirt. Usually a small ask, but it matters to the person on the other end.",
      "It connects to my interest in medicine and assistive technology, which is about building systems that extend what people can do. This is the low-tech, human version: being someone’s eyes for thirty seconds.",
      "There are far more volunteers than users, so calls reaching me are rare. That doesn’t bother me. Being one of the people available when others aren’t still feels worth it.",
    ],
  },
  interests: [
    { title: "Electronics & hardware", text: "Taking things apart to see how they work, and occasionally putting them back together." },
    { title: "Psychology", text: "Why people trust, use and get attached to technology, including AI." },
    { title: "Medicine & biotechnology", text: "Where engineering meets the human body." },
    { title: "Research & writing", text: "Learning to read studies properly and separate evidence from opinion." },
    { title: "Fitness", text: "Training regularly, which is partly why FoundyFit and KineticForm exist." },
    { title: "School life", text: "Student council member, 2023–2024." },
  ],
};

export const theatreCopy = {
  title: "Theatre & technical production",
  intro:
    "Theatre is where I learned to lead. As Tech Director for *The Clique*, I’m responsible for the technical side of the show working, every performance, in front of a live audience.",
  taught: [
    "Leadership",
    "Clear communication",
    "Responsibility",
    "Collaboration",
    "Staying calm under pressure",
    "Time management",
    "Problem-solving",
    "Creative decisions",
  ],
  offStage:
    "Off stage I help with school technology and audiovisual work, including a student hackathon, and I’m experimenting with [camera tracking for stage lighting](#project-stagetrack).",
  bridge: {
    title: "Where theatre meets software",
    body:
      "A show and a software release have more in common than people expect. Both need systems thinking, precision, planning, testing and reliable execution, and both punish anyone who skips the rehearsal.",
    rows: [
      ["Writing the cue list", "Writing the spec and test plan"],
      ["Tech rehearsal", "Testing and QA"],
      ["Calling the show", "Running a release"],
      ["A cue fires late on opening night", "A bug reaches production"],
      ["Training the next crew", "Writing documentation"],
    ] as [string, string][],
  },
};

export const musicCopy = {
  lede:
    "I play guitar, drums and bass, study music at school, drum in a band called Green Shecktors and write my own songs. I also like to freestyle when nobody’s listening. Music is where a lot of my software ideas start.",
  workflow: [
    { step: "Idea", text: "a riff or melody on guitar" },
    { step: "Chords", text: "sketched and tested in [StageWrite](#project-stagewrite)" },
    { step: "Arrangement", text: "parts in MuseScore or GarageBand, via MIDI" },
    { step: "Recording", text: "tracking and mixing in a DAW" },
  ],
  workflowNote:
    "StageWrite started because I wanted a better way to develop chord ideas without handing the song to an AI. [Sleeve](#project-sleeve) came from wanting to remember what I listen to and why.",
};

export const educationCopy = {
  title: "Education & learning",
  intro:
    "School gives me breadth and projects give me depth. I’m most engaged when subjects connect: AI and psychology, biology and engineering, maths and music.",
};

export const skillsCopy = {
  title: "Skills, with evidence",
  intro:
    "Tools and disciplines I’ve used in real work, not a claim of expert level. Each group points to where you can see it.",
};

export const nowCopy = {
  goalsNote: "These are goals, not guarantees. I’ll update this as they change.",
};

export const contactCopy = {
  title: "Say hello",
  lede: "I’m happy to hear from developers, musicians, theatre people and anyone working on education.",
  body:
    "If you’re a mentor or a team who would let a student see how you build and ship software, I’d especially like to hear from you.",
};

export const footer = {
  credit: "Designed and built by me with AI coding assistance. No trackers.",
};

/** The engineering notes shown on the page itself (the long version is docs/). */
export const buildNotes = {
  title: "How this site is built",
  intro:
    "Version 3 of this site is an engineering project in its own right. Everything you can read is prerendered HTML; the 3D stage is a progressive enhancement that loads afterwards and can be switched off.",
  points: [
    {
      title: "Content first",
      text: "Every word lives in one typed data file. React renders it to static HTML at build time, so the page is readable before any JavaScript runs and without WebGL at all.",
    },
    {
      title: "One persistent stage",
      text: "A single WebGL canvas sits behind the page. Each section has a camera mark; scrolling moves the camera between marks without taking over the scroll bar.",
    },
    {
      title: "Original shaders",
      text: "The project screens, light beams, floor grid, waveform and connection paths use small GLSL shaders written for this site. Geometry is procedural, so there are no downloaded models.",
    },
    {
      title: "Adaptive quality",
      text: "The site picks a quality tier from your device, watches the frame rate and steps down if it struggles. You can override it, or switch to Brief mode for plain pages.",
    },
    {
      title: "Accessible by default",
      text: "Every 3D interaction has an HTML control: cue buttons drive the stage lights, project buttons drive the exhibition. Reduced-motion settings are respected.",
    },
    {
      title: "Honest about AI",
      text: "I directed AI coding agents through the build, made the design and technical decisions, and reviewed and tested the results. The repository documents the process.",
    },
  ],
  repo: "https://github.com/IntouchKtakizawa/personal-website",
};
