import type { TrackId } from "@/lib/domain";

/**
 * Domain learning roadmaps. Each stage has a small set of topics so the
 * student always knows the next concrete thing to learn.
 *
 * `minLevel` lets the roadmap adapt: a beginner sees the foundation topics,
 * while an intermediate/advanced student starts further down the same path.
 */

export type RoadmapTopicSeed = {
  title: string;
  estHours: number;
  resourceUrl: string;
  level: 0 | 1 | 2; // 0 beginner, 1 intermediate, 2 advanced
};

export type RoadmapStageSeed = {
  title: string;
  description: string;
  topics: RoadmapTopicSeed[];
};

export const LEVEL_INDEX: Record<string, 0 | 1 | 2> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

const ROADMAPS: Record<TrackId, RoadmapStageSeed[]> = {
  ai: [
    {
      title: "Programming foundations",
      description: "Be comfortable writing and debugging Python before touching models.",
      topics: [
        { title: "Python syntax, functions and files", estHours: 8, resourceUrl: "https://docs.python.org/3/tutorial/", level: 0 },
        { title: "NumPy and Pandas basics", estHours: 10, resourceUrl: "https://pandas.pydata.org/docs/user_guide/10min.html", level: 0 },
        { title: "Git and virtual environments", estHours: 4, resourceUrl: "https://git-scm.com/book/en/v2", level: 0 },
      ],
    },
    {
      title: "Mathematics for ML",
      description: "The linear algebra, probability and calculus that ML actually uses.",
      topics: [
        { title: "Linear algebra: vectors, matrices, dot products", estHours: 10, resourceUrl: "https://www.3blue1brown.com/topics/linear-algebra", level: 0 },
        { title: "Probability and distributions", estHours: 8, resourceUrl: "https://www.khanacademy.org/math/statistics-probability", level: 1 },
        { title: "Gradients and optimisation intuition", estHours: 6, resourceUrl: "https://www.khanacademy.org/math/multivariable-calculus", level: 1 },
      ],
    },
    {
      title: "Data analysis",
      description: "Turn raw data into a clean, trustworthy dataset.",
      topics: [
        { title: "Cleaning and exploring a real dataset", estHours: 8, resourceUrl: "https://www.kaggle.com/learn/data-cleaning", level: 0 },
        { title: "Feature engineering", estHours: 8, resourceUrl: "https://www.kaggle.com/learn/feature-engineering", level: 1 },
        { title: "Visualisation with Matplotlib/Seaborn", estHours: 6, resourceUrl: "https://matplotlib.org/stable/tutorials/index.html", level: 1 },
      ],
    },
    {
      title: "Machine learning",
      description: "Train, evaluate and explain classic models.",
      topics: [
        { title: "Regression and classification with scikit-learn", estHours: 12, resourceUrl: "https://scikit-learn.org/stable/getting_started.html", level: 0 },
        { title: "Model evaluation and overfitting", estHours: 6, resourceUrl: "https://scikit-learn.org/stable/modules/model_evaluation.html", level: 1 },
        { title: "Build a mini-project end to end", estHours: 14, resourceUrl: "https://www.kaggle.com/learn/intro-to-machine-learning", level: 1 },
      ],
    },
    {
      title: "Deep learning",
      description: "Neural networks, training loops and transfer learning.",
      topics: [
        { title: "Neural network fundamentals", estHours: 12, resourceUrl: "https://pytorch.org/tutorials/beginner/basics/intro.html", level: 1 },
        { title: "Transfer learning on images or text", estHours: 12, resourceUrl: "https://pytorch.org/tutorials/beginner/transfer_learning_tutorial.html", level: 2 },
        { title: "Evaluation, bias and failure analysis", estHours: 6, resourceUrl: "https://huggingface.co/learn", level: 2 },
      ],
    },
    {
      title: "Generative AI",
      description: "Use LLMs and embeddings responsibly in a real application.",
      topics: [
        { title: "Prompting and structured output", estHours: 6, resourceUrl: "https://ai.google.dev/gemini-api/docs/prompting-strategies", level: 1 },
        { title: "Retrieval augmented generation", estHours: 12, resourceUrl: "https://ai.google.dev/gemini-api/docs/document-processing", level: 2 },
        { title: "Safety, cost and latency trade-offs", estHours: 6, resourceUrl: "https://ai.google.dev/gemini-api/docs/safety-settings", level: 2 },
      ],
    },
    {
      title: "Real-world portfolio",
      description: "Two deployed projects with a clear problem statement and demo.",
      topics: [
        { title: "Ship an end-to-end AI app", estHours: 20, resourceUrl: "https://vercel.com/docs", level: 1 },
        { title: "Write the project case study", estHours: 4, resourceUrl: "https://github.com/readme/guides", level: 1 },
      ],
    },
  ],
  data: [
    {
      title: "Spreadsheets to SQL",
      description: "Move from manual analysis to querying real databases.",
      topics: [
        { title: "Spreadsheet analysis fundamentals", estHours: 6, resourceUrl: "https://support.google.com/docs/answer/6000292", level: 0 },
        { title: "SQL SELECT, JOIN and GROUP BY", estHours: 10, resourceUrl: "https://sqlbolt.com/", level: 0 },
        { title: "Window functions and CTEs", estHours: 8, resourceUrl: "https://mode.com/sql-tutorial/", level: 1 },
      ],
    },
    {
      title: "Python for analytics",
      description: "Pandas and notebooks as your daily tools.",
      topics: [
        { title: "Pandas dataframes", estHours: 10, resourceUrl: "https://pandas.pydata.org/docs/user_guide/10min.html", level: 0 },
        { title: "Exploratory data analysis", estHours: 8, resourceUrl: "https://www.kaggle.com/learn/pandas", level: 1 },
      ],
    },
    {
      title: "Statistics that matter",
      description: "Avoid the classic analysis mistakes.",
      topics: [
        { title: "Sampling, bias and confidence", estHours: 8, resourceUrl: "https://www.khanacademy.org/math/statistics-probability", level: 0 },
        { title: "A/B testing basics", estHours: 6, resourceUrl: "https://www.khanacademy.org/math/statistics-probability/significance-tests-one-sample", level: 1 },
      ],
    },
    {
      title: "Dashboarding",
      description: "Communicate findings so a non-technical reader acts on them.",
      topics: [
        { title: "Build a dashboard in Power BI or Looker Studio", estHours: 10, resourceUrl: "https://lookerstudio.google.com/", level: 1 },
        { title: "Write the insight summary", estHours: 4, resourceUrl: "https://www.storytellingwithdata.com/blog", level: 1 },
      ],
    },
    {
      title: "Portfolio project",
      description: "One dataset, one question, one clear recommendation.",
      topics: [
        { title: "End-to-end analysis project", estHours: 16, resourceUrl: "https://www.kaggle.com/datasets", level: 1 },
      ],
    },
  ],
  web: [
    {
      title: "Web fundamentals",
      description: "HTML, CSS and the browser before any framework.",
      topics: [
        { title: "Semantic HTML and accessibility", estHours: 6, resourceUrl: "https://developer.mozilla.org/en-US/docs/Learn/HTML", level: 0 },
        { title: "CSS layout: flexbox and grid", estHours: 8, resourceUrl: "https://web.dev/learn/css", level: 0 },
        { title: "Responsive design and mobile first", estHours: 4, resourceUrl: "https://web.dev/learn/design", level: 0 },
      ],
    },
    {
      title: "JavaScript and TypeScript",
      description: "The language, not the framework.",
      topics: [
        { title: "Modern JavaScript: modules, async/await", estHours: 12, resourceUrl: "https://javascript.info/", level: 0 },
        { title: "TypeScript types and generics", estHours: 10, resourceUrl: "https://www.typescriptlang.org/docs/handbook/intro.html", level: 1 },
        { title: "Fetching data and handling errors", estHours: 6, resourceUrl: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API", level: 1 },
      ],
    },
    {
      title: "React and Next.js",
      description: "Components, routing and server-side data.",
      topics: [
        { title: "React components, props and state", estHours: 12, resourceUrl: "https://react.dev/learn", level: 0 },
        { title: "Next.js App Router and server components", estHours: 12, resourceUrl: "https://nextjs.org/docs/app", level: 1 },
        { title: "Forms, validation and server actions", estHours: 8, resourceUrl: "https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations", level: 1 },
      ],
    },
    {
      title: "Backend and database",
      description: "Store data properly and expose a clean API.",
      topics: [
        { title: "Relational modelling and Prisma", estHours: 12, resourceUrl: "https://www.prisma.io/docs", level: 1 },
        { title: "Authentication and authorisation", estHours: 10, resourceUrl: "https://nextjs.org/docs/app/building-your-application/authentication", level: 1 },
        { title: "REST design and validation", estHours: 6, resourceUrl: "https://zod.dev/", level: 1 },
      ],
    },
    {
      title: "Ship it",
      description: "Deploy, monitor and write the README.",
      topics: [
        { title: "Deploy to Vercel with environment variables", estHours: 6, resourceUrl: "https://vercel.com/docs/deployments/overview", level: 1 },
        { title: "Full-stack portfolio project", estHours: 20, resourceUrl: "https://github.com/readme/guides", level: 1 },
      ],
    },
  ],
  mobile: [
    {
      title: "Programming refresher",
      description: "Dart or Kotlin basics before UI.",
      topics: [
        { title: "Language basics and async", estHours: 10, resourceUrl: "https://dart.dev/language", level: 0 },
        { title: "Git for solo projects", estHours: 4, resourceUrl: "https://git-scm.com/book/en/v2", level: 0 },
      ],
    },
    {
      title: "App UI",
      description: "Build screens that feel native.",
      topics: [
        { title: "Flutter widgets and layout", estHours: 12, resourceUrl: "https://docs.flutter.dev/ui", level: 0 },
        { title: "Navigation and state", estHours: 10, resourceUrl: "https://docs.flutter.dev/data-and-backend/state-mgmt/intro", level: 1 },
      ],
    },
    {
      title: "Data and APIs",
      description: "Talk to a backend and cache results.",
      topics: [
        { title: "HTTP calls and JSON parsing", estHours: 8, resourceUrl: "https://docs.flutter.dev/data-and-backend/networking", level: 1 },
        { title: "Local storage and offline handling", estHours: 6, resourceUrl: "https://docs.flutter.dev/data-and-backend/serialization/json", level: 1 },
      ],
    },
    {
      title: "Release",
      description: "Get it onto a real device and the store.",
      topics: [
        { title: "Build and sign a release", estHours: 8, resourceUrl: "https://docs.flutter.dev/deployment/android", level: 1 },
        { title: "Ship a small app end to end", estHours: 18, resourceUrl: "https://docs.flutter.dev/get-started/codelab", level: 1 },
      ],
    },
  ],
  cyber: [
    {
      title: "Networking and Linux",
      description: "The ground you stand on.",
      topics: [
        { title: "TCP/IP, DNS and HTTP", estHours: 10, resourceUrl: "https://www.cloudflare.com/learning/", level: 0 },
        { title: "Linux command line", estHours: 8, resourceUrl: "https://linuxjourney.com/", level: 0 },
      ],
    },
    {
      title: "Web security",
      description: "Find and fix the OWASP top issues.",
      topics: [
        { title: "OWASP Top 10 walkthrough", estHours: 12, resourceUrl: "https://owasp.org/www-project-top-ten/", level: 0 },
        { title: "Hands-on labs", estHours: 14, resourceUrl: "https://portswigger.net/web-security", level: 1 },
      ],
    },
    {
      title: "Cryptography and auth",
      description: "Hashing, TLS and session design.",
      topics: [
        { title: "Hashing vs encryption", estHours: 6, resourceUrl: "https://www.cryptohack.org/", level: 1 },
        { title: "Secure session design", estHours: 6, resourceUrl: "https://owasp.org/www-project-cheat-sheets/", level: 1 },
      ],
    },
    {
      title: "Practice and CTFs",
      description: "Prove the skills in real challenges.",
      topics: [
        { title: "Complete 20 CTF challenges", estHours: 20, resourceUrl: "https://tryhackme.com/", level: 1 },
        { title: "Write a vulnerability report", estHours: 6, resourceUrl: "https://owasp.org/www-project-web-security-testing-guide/", level: 2 },
      ],
    },
  ],
  biotech: [
    {
      title: "Life science foundations",
      description: "Strengthen the biology you will build on.",
      topics: [
        { title: "Molecular biology essentials", estHours: 10, resourceUrl: "https://www.khanacademy.org/science/biology", level: 0 },
        { title: "Genetics and sequencing basics", estHours: 8, resourceUrl: "https://www.genome.gov/genetics-glossary", level: 0 },
      ],
    },
    {
      title: "Lab and data skills",
      description: "Wet lab discipline plus the analysis that follows.",
      topics: [
        { title: "Experimental design and controls", estHours: 6, resourceUrl: "https://www.khanacademy.org/science/biology/intro-to-biology/science-of-biology/a/experiments-and-observations", level: 0 },
        { title: "Bioinformatics with Biopython", estHours: 10, resourceUrl: "https://biopython.org/docs/tutorial/Tutorial.html", level: 1 },
      ],
    },
    {
      title: "Healthcare problem solving",
      description: "Connect the science to a real user need.",
      topics: [
        { title: "Interview a clinician or patient group", estHours: 4, resourceUrl: "https://www.designkit.org/methods", level: 1 },
        { title: "Read and summarise three papers", estHours: 8, resourceUrl: "https://pubmed.ncbi.nlm.nih.gov/", level: 1 },
      ],
    },
    {
      title: "Build a bio project",
      description: "A dataset, an analysis and a clear conclusion.",
      topics: [
        { title: "Public health dataset analysis", estHours: 16, resourceUrl: "https://data.worldbank.org/topic/health", level: 1 },
        { title: "Present the findings", estHours: 4, resourceUrl: "https://www.nature.com/articles/d41586-018-06601-z", level: 1 },
      ],
    },
  ],
  health: [
    {
      title: "Clinical context",
      description: "Understand the setting before designing anything.",
      topics: [
        { title: "Healthcare systems and workflows", estHours: 8, resourceUrl: "https://www.who.int/health-topics", level: 0 },
        { title: "Patient safety and privacy basics", estHours: 6, resourceUrl: "https://www.who.int/teams/integrated-health-services/patient-safety", level: 0 },
      ],
    },
    {
      title: "Health data",
      description: "Read, clean and interpret health data responsibly.",
      topics: [
        { title: "Health data literacy", estHours: 10, resourceUrl: "https://www.who.int/data", level: 0 },
        { title: "Ethics, consent and anonymisation", estHours: 6, resourceUrl: "https://www.who.int/publications/i/item/9789240020306", level: 1 },
      ],
    },
    {
      title: "Digital health project",
      description: "Build something small that a clinic could actually use.",
      topics: [
        { title: "Prototype a screening or triage tool", estHours: 18, resourceUrl: "https://www.who.int/publications/i/item/9789241516945", level: 1 },
        { title: "Evaluate it with a real user", estHours: 6, resourceUrl: "https://www.usability.gov/how-to-and-tools/methods/usability-testing.html", level: 1 },
      ],
    },
  ],
  core: [
    {
      title: "Engineering fundamentals",
      description: "Solidify the core subjects employers test.",
      topics: [
        { title: "Core subject revision", estHours: 10, resourceUrl: "https://ocw.mit.edu/", level: 0 },
        { title: "CAD or simulation tool basics", estHours: 10, resourceUrl: "https://www.freecad.org/documentation.php", level: 0 },
      ],
    },
    {
      title: "Embedded and IoT",
      description: "Make hardware talk to software.",
      topics: [
        { title: "Microcontroller basics (Arduino/ESP32)", estHours: 12, resourceUrl: "https://docs.arduino.cc/learn/", level: 1 },
        { title: "Sensors, readings and calibration", estHours: 8, resourceUrl: "https://learn.adafruit.com/", level: 1 },
      ],
    },
    {
      title: "Systems project",
      description: "A working prototype beats a perfect drawing.",
      topics: [
        { title: "Build a small IoT or automation prototype", estHours: 20, resourceUrl: "https://www.hackster.io/", level: 1 },
        { title: "Document the design decisions", estHours: 4, resourceUrl: "https://www.instructables.com/", level: 1 },
      ],
    },
  ],
  business: [
    {
      title: "Business foundations",
      description: "The vocabulary of product, market and money.",
      topics: [
        { title: "Market sizing and segmentation", estHours: 8, resourceUrl: "https://www.coursera.org/learn/uva-darden-market-analytics", level: 0 },
        { title: "Unit economics", estHours: 6, resourceUrl: "https://www.investopedia.com/terms/u/unit-economics.asp", level: 0 },
      ],
    },
    {
      title: "Product thinking",
      description: "Turn a problem into a scoped solution.",
      topics: [
        { title: "Problem statements and user interviews", estHours: 8, resourceUrl: "https://www.designkit.org/methods", level: 0 },
        { title: "Write a one-page product spec", estHours: 6, resourceUrl: "https://www.lennysnewsletter.com/", level: 1 },
      ],
    },
    {
      title: "Analysis and storytelling",
      description: "Numbers plus a decision.",
      topics: [
        { title: "SQL and spreadsheet analysis", estHours: 10, resourceUrl: "https://sqlbolt.com/", level: 1 },
        { title: "Build a case-study deck", estHours: 8, resourceUrl: "https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights", level: 1 },
      ],
    },
    {
      title: "Portfolio",
      description: "Two case studies with measurable outcomes.",
      topics: [
        { title: "Write a full case study", estHours: 14, resourceUrl: "https://www.producthunt.com/", level: 1 },
      ],
    },
  ],
  design: [
    {
      title: "Design foundations",
      description: "Hierarchy, spacing and type.",
      topics: [
        { title: "Layout, spacing and typography", estHours: 8, resourceUrl: "https://www.refactoringui.com/", level: 0 },
        { title: "Colour and accessibility contrast", estHours: 6, resourceUrl: "https://webaim.org/articles/contrast/", level: 0 },
      ],
    },
    {
      title: "Tools",
      description: "Figma fluently, components and variants.",
      topics: [
        { title: "Figma components and auto layout", estHours: 10, resourceUrl: "https://help.figma.com/hc/en-us", level: 0 },
        { title: "Build a small design system", estHours: 10, resourceUrl: "https://m3.material.io/", level: 1 },
      ],
    },
    {
      title: "User research",
      description: "Test with people, not opinions.",
      topics: [
        { title: "Run five usability tests", estHours: 10, resourceUrl: "https://www.nngroup.com/articles/usability-testing-101/", level: 1 },
        { title: "Synthesise findings into decisions", estHours: 6, resourceUrl: "https://www.nngroup.com/articles/affinity-diagram/", level: 1 },
      ],
    },
    {
      title: "Portfolio",
      description: "Case studies that show your reasoning.",
      topics: [
        { title: "Publish a UX case study", estHours: 14, resourceUrl: "https://www.casestudy.club/", level: 1 },
      ],
    },
  ],
  general: [
    {
      title: "Problem solving",
      description: "Get comfortable with code and logic.",
      topics: [
        { title: "Programming basics in any language", estHours: 12, resourceUrl: "https://www.freecodecamp.org/learn/", level: 0 },
        { title: "Solve 30 practice problems", estHours: 12, resourceUrl: "https://leetcode.com/problemset/", level: 0 },
      ],
    },
    {
      title: "Build something",
      description: "A project teaches more than a tutorial.",
      topics: [
        { title: "Build a small tool you would use", estHours: 16, resourceUrl: "https://nextjs.org/learn", level: 0 },
        { title: "Publish it on GitHub with a README", estHours: 4, resourceUrl: "https://docs.github.com/en/repositories", level: 0 },
      ],
    },
    {
      title: "Communication",
      description: "Explain your work in two minutes.",
      topics: [
        { title: "Write a project summary", estHours: 3, resourceUrl: "https://github.com/readme/guides", level: 0 },
        { title: "Practise a demo pitch", estHours: 3, resourceUrl: "https://www.youtube.com/results?search_query=how+to+pitch+a+hackathon+project", level: 0 },
      ],
    },
  ],
};

/**
 * Returns the roadmap for a track, trimmed to the student's current level so
 * an advanced student does not start at "what is a variable".
 */
export function buildRoadmapForTrack(trackId: TrackId, skillLevel: string): RoadmapStageSeed[] {
  const stages = ROADMAPS[trackId] ?? ROADMAPS.general;
  const level = LEVEL_INDEX[skillLevel] ?? 0;

  return stages.map((stage) => {
    const visible = stage.topics.filter((topic) => topic.level >= level);
    return { ...stage, topics: visible.length ? visible : stage.topics.slice(-1) };
  });
}
