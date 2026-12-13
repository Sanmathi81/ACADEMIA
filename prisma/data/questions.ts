/**
 * Assessment question bank used to seed QuizQuestion.
 * Every question has a hint (shown before the answer) and an explanation
 * (shown after), so the arena can guide instead of just scoring.
 */

export type SeedQuestion = {
  domain: string;
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  kind: "mcq" | "aptitude" | "reasoning" | "interview" | "programming";
  prompt: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
};

export const QUESTIONS: SeedQuestion[] = [
  // -------------------------------------------------------------------------
  // AI & Data Science
  // -------------------------------------------------------------------------
  {
    domain: "AI & Data Science",
    topic: "Python for Data",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "Which pandas method gives you the number of missing values per column?",
    options: ["df.isna().sum()", "df.count()", "df.dropna()", "df.fillna(0).sum()"],
    correctIndex: 0,
    hint: "You want a boolean mask first, then aggregate it.",
    explanation:
      "`df.isna()` returns a boolean frame; `.sum()` then counts True values per column. `df.count()` counts non-null values instead, which is a different number.",
  },
  {
    domain: "AI & Data Science",
    topic: "Model Evaluation",
    difficulty: "intermediate",
    kind: "mcq",
    prompt:
      "A fraud dataset has 0.5% positives. Your model predicts 'not fraud' every time and reports 99.5% accuracy. What is the real problem?",
    options: [
      "Accuracy hides the failure on the minority class; precision/recall or PR-AUC are needed",
      "The dataset is too small",
      "The model is underfitting",
      "Accuracy is calculated incorrectly",
    ],
    correctIndex: 0,
    hint: "Think about what accuracy averages over when one class dominates.",
    explanation:
      "With heavy class imbalance, a trivial majority-class predictor scores high accuracy while catching zero fraud. Use precision, recall, F1 or PR-AUC, and consider resampling or class weights.",
  },
  {
    domain: "AI & Data Science",
    topic: "Machine Learning",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "What does overfitting look like?",
    options: [
      "Low training error, much higher validation error",
      "High training error and high validation error",
      "Training and validation error both fall steadily",
      "The model trains too slowly",
    ],
    correctIndex: 0,
    hint: "Compare the two error curves.",
    explanation:
      "Overfitting means the model memorised the training set: training error is low while validation error is high. Regularisation, more data, or a simpler model are the usual fixes.",
  },
  {
    domain: "AI & Data Science",
    topic: "Deep Learning",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "Why do we need a non-linear activation function in a neural network?",
    options: [
      "Otherwise stacked layers collapse into a single linear transformation",
      "It makes training faster in all cases",
      "It reduces the number of parameters",
      "It prevents overfitting by definition",
    ],
    correctIndex: 0,
    hint: "Consider what a composition of linear functions is.",
    explanation:
      "A composition of linear functions is still linear, so without a non-linearity the depth buys you nothing. Activations let the network represent curved decision boundaries.",
  },
  {
    domain: "AI & Data Science",
    topic: "Statistics",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "What does a p-value of 0.03 mean in a standard hypothesis test?",
    options: [
      "Assuming the null hypothesis is true, data this extreme would occur 3% of the time",
      "There is a 3% chance the null hypothesis is true",
      "The effect size is 3%",
      "The result will replicate 97% of the time",
    ],
    correctIndex: 0,
    hint: "It is a probability of the data, conditional on the null.",
    explanation:
      "A p-value is P(data at least this extreme | null hypothesis). It is not the probability that the null is true, and it says nothing about effect size or replication.",
  },
  {
    domain: "AI & Data Science",
    topic: "Feature Engineering",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "You fit a StandardScaler on the full dataset before the train/test split. What is wrong?",
    options: [
      "Information from the test set leaks into training, inflating your score",
      "Nothing, scaling is always safe",
      "The scaler will fail to converge",
      "It removes the need for cross-validation",
    ],
    correctIndex: 0,
    hint: "Which data is allowed to influence preprocessing?",
    explanation:
      "Fitting the scaler on all rows leaks test-set statistics into training. Fit on the training split only, then transform validation and test data with those parameters.",
  },
  {
    domain: "AI & Data Science",
    topic: "Generative AI",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "In retrieval-augmented generation, what is the retrieval step for?",
    options: [
      "Supplying relevant source text so the model answers from evidence instead of memory",
      "Compressing the model so it runs faster",
      "Fine-tuning the model's weights",
      "Randomising the output to sound natural",
    ],
    correctIndex: 0,
    hint: "Where does the model's knowledge come from at answer time?",
    explanation:
      "RAG retrieves relevant documents and places them in the prompt, grounding the answer in citable evidence and reducing confident fabrication.",
  },
  {
    domain: "AI & Data Science",
    topic: "SQL for Data",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "Which SQL clause filters groups after aggregation?",
    options: ["HAVING", "WHERE", "ORDER BY", "LIMIT"],
    correctIndex: 0,
    hint: "WHERE runs before grouping.",
    explanation:
      "WHERE filters rows before grouping; HAVING filters the aggregated groups. `SELECT dept, COUNT(*) FROM t GROUP BY dept HAVING COUNT(*) > 5` is the pattern.",
  },
  {
    domain: "AI & Data Science",
    topic: "Model Evaluation",
    difficulty: "advanced",
    kind: "mcq",
    prompt:
      "Two models have identical accuracy, but model A has much higher recall and lower precision. When is A the better choice?",
    options: [
      "When missing a positive case is far more costly than a false alarm",
      "When you need fewer false positives",
      "When the classes are perfectly balanced",
      "When you care only about overall correctness",
    ],
    correctIndex: 0,
    hint: "Recall measures how many positives you caught.",
    explanation:
      "High recall means few missed positives. For screening tasks (disease triage, fraud flags) a false alarm is cheap and a miss is expensive, so A is preferable.",
  },
  {
    domain: "AI & Data Science",
    topic: "Mathematics",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "What does the dot product of two vectors measure?",
    options: [
      "How much one vector points in the direction of the other",
      "The distance between their endpoints",
      "Their element-wise product",
      "The angle between them in degrees",
    ],
    correctIndex: 0,
    hint: "It is proportional to the cosine of the angle between them.",
    explanation:
      "a·b = |a||b|cos θ. It measures directional alignment, which is why it appears in attention scores, cosine similarity and projections.",
  },

  // -------------------------------------------------------------------------
  // Web Development
  // -------------------------------------------------------------------------
  {
    domain: "Web Development",
    topic: "JavaScript",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "What is the difference between `==` and `===` in JavaScript?",
    options: [
      "`==` coerces types before comparing; `===` compares type and value",
      "They are identical",
      "`===` coerces types; `==` does not",
      "`==` only works on numbers",
    ],
    correctIndex: 0,
    hint: "One of them allows '1' to equal 1.",
    explanation:
      "`==` performs type coercion (`'1' == 1` is true), `===` requires the same type and value (`'1' === 1` is false). Prefer `===` to avoid surprises.",
  },
  {
    domain: "Web Development",
    topic: "HTTP",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "Which HTTP status code means the request was understood but rejected due to invalid input?",
    options: ["400", "401", "404", "500"],
    correctIndex: 0,
    hint: "Authentication is a different code.",
    explanation:
      "400 Bad Request covers validation failures. 401 means unauthenticated, 404 not found, 500 server error.",
  },
  {
    domain: "Web Development",
    topic: "React",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "Why does React warn when you use the array index as a `key` for a reorderable list?",
    options: [
      "Index keys follow position, so React can reuse the wrong component state after reordering",
      "Indexes are slower to read",
      "Keys must be globally unique across the app",
      "React requires string keys only",
    ],
    correctIndex: 0,
    hint: "Think about what happens to state when items move.",
    explanation:
      "The key is React's identity for an element. With index keys, moving an item keeps the old key, so state (like input text) sticks to the wrong row. Use a stable id.",
  },
  {
    domain: "Web Development",
    topic: "CSS",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "Which CSS layout is designed for one-dimensional layout with flexible spacing?",
    options: ["Flexbox", "CSS Grid", "Float", "Position absolute"],
    correctIndex: 0,
    hint: "One dimension = a row or a column.",
    explanation:
      "Flexbox handles a single axis (row or column). Grid handles two dimensions at once. Floats are a legacy layout hack.",
  },
  {
    domain: "Web Development",
    topic: "Security",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "Where should an API key for a third-party service live?",
    options: [
      "On the server, read from environment variables",
      "In the frontend bundle as a constant",
      "In a public GitHub repository",
      "In a cookie readable by JavaScript",
    ],
    correctIndex: 0,
    hint: "Anything shipped to the browser is public.",
    explanation:
      "Anything in the client bundle is downloadable. Keep secrets server-side in environment variables and proxy calls through your own backend.",
  },
  {
    domain: "Web Development",
    topic: "Databases",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "A user must never see another user's records. What is the reliable way to enforce it?",
    options: [
      "Derive the user id from the authenticated session on the server for every query",
      "Hide the other user's id in the UI",
      "Trust a userId sent in the request body",
      "Rely on the database being private",
    ],
    correctIndex: 0,
    hint: "Which input can a client fake?",
    explanation:
      "Never trust a client-supplied id. Read the identity from the verified session and scope every query to it, so a forged request has nothing to forge.",
  },
  {
    domain: "Web Development",
    topic: "Next.js",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "What is a Server Action in Next.js?",
    options: [
      "An async function that runs on the server and can be called from a component",
      "A background cron job",
      "A React hook for fetching data",
      "A build-time static generator",
    ],
    correctIndex: 0,
    hint: "It replaces a lot of hand-written API boilerplate for mutations.",
    explanation:
      "Server Actions run on the server and are invoked from client or server components, giving typed mutations without a separate API route.",
  },
  {
    domain: "Web Development",
    topic: "Accessibility",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "A clickable div that opens a modal fails which basic accessibility requirement?",
    options: [
      "It is not keyboard focusable or operable, unlike a button",
      "It cannot be styled",
      "It loads more slowly than a button",
      "It cannot have an onClick handler",
    ],
    correctIndex: 0,
    hint: "Try reaching it with the Tab key.",
    explanation:
      "A div is not in the tab order and does not respond to Enter/Space. Use a real `<button>`, which gets focus, semantics and keyboard behaviour for free.",
  },
  {
    domain: "Web Development",
    topic: "Performance",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "Your page ships a 900 KB JavaScript bundle. What is usually the highest-impact first fix?",
    options: [
      "Find and remove or code-split the largest dependencies",
      "Add more console logs",
      "Increase the server's RAM",
      "Convert images to GIF",
    ],
    correctIndex: 0,
    hint: "Look at the bundle, not the server.",
    explanation:
      "The bundle must be downloaded and parsed on the client. Code-splitting, lazy loading, and replacing heavy libraries with lighter ones usually gives the biggest win.",
  },
  {
    domain: "Web Development",
    topic: "TypeScript",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "What does TypeScript actually enforce at runtime?",
    options: [
      "Nothing — types are erased at compile time",
      "All type constraints, at runtime",
      "Only interface checks",
      "Only generic constraints",
    ],
    correctIndex: 0,
    hint: "Think about what ships to the browser.",
    explanation:
      "TypeScript is erased during compilation; nothing enforces types at runtime. Validate untrusted input (forms, APIs) with a runtime schema such as Zod.",
  },
];

// ---------------------------------------------------------------------------
// Programming & problem solving (Problem-Solving Arena)
// ---------------------------------------------------------------------------
export const CHALLENGES: SeedQuestion[] = [
  {
    domain: "Programming",
    topic: "Complexity",
    difficulty: "beginner",
    kind: "programming",
    prompt:
      "You must find whether an array of 1,000,000 integers contains a duplicate. What is the most efficient approach?",
    options: [
      "Walk once, tracking seen values in a hash set — O(n) time",
      "Sort, then compare neighbours — O(n log n) time",
      "Nested loops comparing every pair — O(n²) time",
      "Convert to a string and search it",
    ],
    correctIndex: 0,
    hint: "You get one pass. What can you remember as you go?",
    explanation:
      "A hash set gives O(n) time and O(n) space: you stop at the first repeat. Sorting works in O(n log n) but changes the input order. Nested loops are far too slow at this size.",
  },
  {
    domain: "Programming",
    topic: "Arrays",
    difficulty: "intermediate",
    kind: "programming",
    prompt:
      "Given a sorted array and a target sum, find two numbers that add to it in O(n) time. Which technique fits?",
    options: [
      "Two pointers moving inward from both ends",
      "Binary search for every element",
      "Sort again inside the loop",
      "Recursion over all subsets",
    ],
    correctIndex: 0,
    hint: "The array is already sorted — that is a gift.",
    explanation:
      "Because the array is sorted, moving the left pointer right increases the sum and the right pointer left decreases it. One pass, O(n) time, O(1) extra space.",
  },
  {
    domain: "Programming",
    topic: "Strings",
    difficulty: "beginner",
    kind: "programming",
    prompt: "Which check determines whether a string is a palindrome most directly?",
    options: [
      "Compare the string with its reverse",
      "Count the characters",
      "Sort the characters",
      "Compare its length to its hash",
    ],
    correctIndex: 0,
    hint: "A palindrome reads the same both ways.",
    explanation:
      "Comparing with the reverse is the clearest definition-level check (O(n) time, O(n) space). A two-pointer comparison does the same in O(1) space if you want the optimisation.",
  },
  {
    domain: "Programming",
    topic: "Recursion",
    difficulty: "intermediate",
    kind: "programming",
    prompt: "What is the essential requirement for a recursive function to terminate?",
    options: [
      "A base case that returns without recursing further",
      "A loop inside the function",
      "A global counter",
      "A try/catch block",
    ],
    correctIndex: 0,
    hint: "Every recursion needs a floor.",
    explanation:
      "Without a base case that stops the recursion, the call stack grows until it overflows. Also ensure each call moves toward that base case.",
  },
  {
    domain: "Programming",
    topic: "Data Structures",
    difficulty: "intermediate",
    kind: "programming",
    prompt: "You need a queue that supports push and pop from both ends efficiently. Which structure?",
    options: ["Deque (double-ended queue)", "Stack", "Hash map", "Binary heap"],
    correctIndex: 0,
    hint: "Both ends need O(1) operations.",
    explanation:
      "A deque supports O(1) insertion and removal at both ends. A stack only does one end, a hash map has no ordering, and a heap only exposes the minimum or maximum.",
  },
  {
    domain: "Programming",
    topic: "Debugging",
    difficulty: "beginner",
    kind: "programming",
    prompt: "A function returns `undefined` for valid input. What is the best first step?",
    options: [
      "Check whether every code path returns a value, especially the branch taken",
      "Rewrite the function from scratch",
      "Add a random fallback return",
      "Assume the caller is wrong",
    ],
    correctIndex: 0,
    hint: "Follow the path that actually runs.",
    explanation:
      "A missing return in one branch is the most common cause. Trace the input through the branches (or log at each exit) before changing anything — rewriting hides the bug rather than finding it.",
  },
  {
    domain: "Programming",
    topic: "Big-O",
    difficulty: "advanced",
    kind: "programming",
    prompt: "Rank these from fastest to slowest growth for large n: O(log n), O(1), O(n), O(n log n), O(n²).",
    options: [
      "O(1), O(log n), O(n), O(n log n), O(n²)",
      "O(1), O(n), O(log n), O(n²), O(n log n)",
      "O(log n), O(1), O(n log n), O(n), O(n²)",
      "O(n), O(1), O(log n), O(n²), O(n log n)",
    ],
    correctIndex: 0,
    hint: "Constant first, then halving, then linear.",
    explanation:
      "O(1) < O(log n) < O(n) < O(n log n) < O(n²). This ordering is why a binary search beats a linear scan, and why a sort dominates a single pass.",
  },
  {
    domain: "Programming",
    topic: "Testing",
    difficulty: "intermediate",
    kind: "programming",
    prompt: "Your tests pass but users report a bug. What is the most useful response?",
    options: [
      "Write a failing test that reproduces the reported bug, then fix it",
      "Add more assertions to the existing passing tests",
      "Delete the failing user reports",
      "Increase the test timeout",
    ],
    correctIndex: 0,
    hint: "First make the bug visible in an automated way.",
    explanation:
      "A reproduction test proves the bug exists and prevents it from returning. Fixing blind means you cannot tell whether you actually fixed it.",
  },

  // -------------------------------------------------------------------------
  // Aptitude
  // -------------------------------------------------------------------------
  {
    domain: "Aptitude",
    topic: "Percentages",
    difficulty: "beginner",
    kind: "aptitude",
    prompt: "A laptop costs ₹40,000. Its price drops 20%, then rises 20%. What is the final price?",
    options: ["₹38,400", "₹40,000", "₹41,600", "₹36,000"],
    correctIndex: 0,
    hint: "The second 20% applies to a smaller base.",
    explanation:
      "40000 × 0.8 = 32000, then 32000 × 1.2 = 38400. A drop and rise of the same percentage never cancel out — the rise is computed on the reduced base.",
  },
  {
    domain: "Aptitude",
    topic: "Time and Work",
    difficulty: "intermediate",
    kind: "aptitude",
    prompt: "A can finish a task in 10 days, B in 15. Working together, how long do they take?",
    options: ["6 days", "5 days", "12.5 days", "25 days"],
    correctIndex: 0,
    hint: "Add their one-day work fractions.",
    explanation:
      "A does 1/10 per day, B does 1/15. Together: 1/10 + 1/15 = 3/30 + 2/30 = 5/30 = 1/6, so 6 days.",
  },
  {
    domain: "Aptitude",
    topic: "Ratio",
    difficulty: "beginner",
    kind: "aptitude",
    prompt: "The ratio of two numbers is 3:5 and their sum is 64. What is the smaller number?",
    options: ["24", "40", "18", "32"],
    correctIndex: 0,
    hint: "The total is 8 parts.",
    explanation:
      "3x + 5x = 64 → 8x = 64 → x = 8. The smaller number is 3 × 8 = 24.",
  },
  {
    domain: "Aptitude",
    topic: "Speed and Distance",
    difficulty: "intermediate",
    kind: "aptitude",
    prompt: "A train covers 180 km in 2.5 hours. What is its average speed?",
    options: ["72 km/h", "90 km/h", "60 km/h", "45 km/h"],
    correctIndex: 0,
    hint: "Speed = distance ÷ time.",
    explanation: "180 ÷ 2.5 = 72 km/h.",
  },
  {
    domain: "Aptitude",
    topic: "Probability",
    difficulty: "intermediate",
    kind: "aptitude",
    prompt: "Two fair dice are rolled. What is the probability the sum is 7?",
    options: ["1/6", "1/12", "7/36", "1/9"],
    correctIndex: 0,
    hint: "Count the pairs that sum to 7.",
    explanation:
      "Pairs summing to 7: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) = 6 of 36 outcomes = 1/6.",
  },
  {
    domain: "Aptitude",
    topic: "Averages",
    difficulty: "beginner",
    kind: "aptitude",
    prompt: "The average of five numbers is 20. If one number is removed and the average of the rest is 18, what was removed?",
    options: ["28", "24", "20", "32"],
    correctIndex: 0,
    hint: "Compare the two totals.",
    explanation: "Total of five = 100. Total of four = 72. Removed value = 100 − 72 = 28.",
  },

  // -------------------------------------------------------------------------
  // Logical Reasoning
  // -------------------------------------------------------------------------
  {
    domain: "Logical Reasoning",
    topic: "Series",
    difficulty: "beginner",
    kind: "reasoning",
    prompt: "What comes next: 2, 6, 12, 20, 30, ?",
    options: ["42", "40", "36", "44"],
    correctIndex: 0,
    hint: "Look at the differences between consecutive terms.",
    explanation:
      "Differences are 4, 6, 8, 10 — increasing by 2. The next difference is 12, so 30 + 12 = 42. (Equivalently n(n+1).)",
  },
  {
    domain: "Logical Reasoning",
    topic: "Syllogism",
    difficulty: "intermediate",
    kind: "reasoning",
    prompt: "All engineers are graduates. Some graduates are artists. Which conclusion follows?",
    options: [
      "Some artists may be engineers — nothing definite about engineers and artists",
      "All artists are engineers",
      "No engineer is an artist",
      "All graduates are engineers",
    ],
    correctIndex: 0,
    hint: "Draw the sets. Does 'some graduates are artists' force an overlap with engineers?",
    explanation:
      "The artist-graduates overlap may fall entirely outside the engineer set, so neither a positive nor a negative claim about engineers and artists is guaranteed.",
  },
  {
    domain: "Logical Reasoning",
    topic: "Blood Relations",
    difficulty: "beginner",
    kind: "reasoning",
    prompt: "Pointing to a photo, Ravi says: 'She is the daughter of my grandfather's only son.' Who is she?",
    options: ["His sister", "His cousin", "His aunt", "His niece"],
    correctIndex: 0,
    hint: "Grandfather's only son is someone specific.",
    explanation:
      "Grandfather's only son is Ravi's father. The daughter of Ravi's father is Ravi's sister.",
  },
  {
    domain: "Logical Reasoning",
    topic: "Seating Arrangement",
    difficulty: "intermediate",
    kind: "reasoning",
    prompt:
      "Five friends A, B, C, D and E sit in a row. A is at the extreme left and E at the extreme right. B sits immediately to the right of A, and C sits in the middle. Who sits immediately to the left of E?",
    options: ["D", "C", "B", "A"],
    correctIndex: 0,
    hint: "Fix A at position 1, E at position 5, then place B and C.",
    explanation:
      "Positions: 1 = A, 2 = B (immediately right of A), 3 = C (middle), 5 = E. The only person left is D, so D occupies position 4 — immediately to the left of E.",
  },
  {
    domain: "Logical Reasoning",
    topic: "Coding-Decoding",
    difficulty: "beginner",
    kind: "reasoning",
    prompt: "If CAT is coded as 3-1-20, how is DOG coded?",
    options: ["4-15-7", "4-14-7", "3-15-7", "4-15-8"],
    correctIndex: 0,
    hint: "Map each letter to its alphabet position.",
    explanation: "D = 4, O = 15, G = 7, so 4-15-7.",
  },
  {
    domain: "Logical Reasoning",
    topic: "Direction Sense",
    difficulty: "intermediate",
    kind: "reasoning",
    prompt: "You walk 5 km north, turn right and walk 3 km, turn right and walk 5 km. Where are you relative to the start?",
    options: ["3 km east of the start", "3 km west of the start", "5 km south", "At the start"],
    correctIndex: 0,
    hint: "The two 5 km legs are opposite.",
    explanation:
      "The north and south legs cancel out. The net displacement is the 3 km eastward leg, so you are 3 km east of where you began.",
  },

  // -------------------------------------------------------------------------
  // Technical Interview
  // -------------------------------------------------------------------------
  {
    domain: "Technical Interview",
    topic: "Behavioural",
    difficulty: "beginner",
    kind: "interview",
    prompt: "An interviewer asks about a failure. What makes the strongest answer?",
    options: [
      "A specific situation, what you changed, and what you do differently now",
      "Claiming you have never failed",
      "Blaming a teammate",
      "Describing a failure with no follow-up",
    ],
    correctIndex: 0,
    hint: "Interviewers are testing reflection, not perfection.",
    explanation:
      "STAR structure (Situation, Task, Action, Result) plus a concrete change in your behaviour shows self-awareness — the actual signal being measured.",
  },
  {
    domain: "Technical Interview",
    topic: "System Design",
    difficulty: "advanced",
    kind: "interview",
    prompt: "How should you start a system design question you have never seen?",
    options: [
      "Clarify requirements and scale, then sketch components before optimising",
      "Immediately draw a full microservice diagram",
      "Ask the interviewer for the answer",
      "Start with database indexes",
    ],
    correctIndex: 0,
    hint: "You cannot design without knowing the constraints.",
    explanation:
      "Requirements (users, read/write ratio, consistency, budget) determine the design. Clarify, size the problem, sketch a simple solution, then optimise bottlenecks you identified.",
  },
  {
    domain: "Technical Interview",
    topic: "Python",
    difficulty: "intermediate",
    kind: "interview",
    prompt: "Why are mutable default arguments like `def f(items=[])` dangerous in Python?",
    options: [
      "The default list is created once and shared across every call",
      "Lists cannot be default values",
      "It makes the function slower",
      "It raises a SyntaxError",
    ],
    correctIndex: 0,
    hint: "When is that default expression evaluated?",
    explanation:
      "Defaults are evaluated once at definition time, so mutations persist between calls. Use `items=None` and create a new list inside the function.",
  },
  {
    domain: "Technical Interview",
    topic: "Databases",
    difficulty: "intermediate",
    kind: "interview",
    prompt: "What does a database index cost you?",
    options: [
      "Extra storage and slower writes, in exchange for faster reads",
      "Nothing at all",
      "Slower reads",
      "It removes the need for transactions",
    ],
    correctIndex: 0,
    hint: "An index is a second structure that must be kept in sync.",
    explanation:
      "Indexes speed up lookups but consume space and must be updated on every insert/update. Index the columns you filter and join on, not everything.",
  },
  {
    domain: "Technical Interview",
    topic: "JavaScript",
    difficulty: "intermediate",
    kind: "interview",
    prompt: "Explain the event loop in one sentence.",
    options: [
      "Synchronous code runs to completion, then queued callbacks run as the stack empties",
      "All JavaScript runs on multiple threads",
      "Promises run before synchronous code",
      "setTimeout always runs immediately",
    ],
    correctIndex: 0,
    hint: "Single-threaded, but not blocked by waiting.",
    explanation:
      "JavaScript has one call stack. Async callbacks (microtasks first, then macrotasks) run when the stack is empty, which is why long synchronous work freezes the UI.",
  },
  {
    domain: "Technical Interview",
    topic: "Git",
    difficulty: "beginner",
    kind: "interview",
    prompt: "What is the difference between `git merge` and `git rebase`?",
    options: [
      "Merge preserves history with a merge commit; rebase rewrites commits onto a new base",
      "They are identical",
      "Rebase is only for deleting branches",
      "Merge rewrites commit hashes",
    ],
    correctIndex: 0,
    hint: "One of them changes commit identity.",
    explanation:
      "Merge keeps both histories and adds a merge commit. Rebase replays your commits on a new base, producing new hashes — clean history, but never rebase a shared branch.",
  },
  {
    domain: "Technical Interview",
    topic: "Projects",
    difficulty: "beginner",
    kind: "interview",
    prompt: "You are asked to walk through a project. What should you emphasise?",
    options: [
      "The problem, your decisions and trade-offs, and a measurable outcome",
      "The full list of every library you installed",
      "That you copied a tutorial",
      "Only the UI screenshots",
    ],
    correctIndex: 0,
    hint: "Interviewers care about your reasoning.",
    explanation:
      "Problem → approach → key decisions and alternatives → result. Trade-offs are what show engineering judgement; a library list shows none.",
  },
  {
    domain: "Technical Interview",
    topic: "Salary & Fit",
    difficulty: "beginner",
    kind: "interview",
    prompt: "How should you answer 'Do you have any questions for us?'",
    options: [
      "Ask about the team's work, how success is measured, and the learning path",
      "Say no to keep it short",
      "Ask only about salary and leave",
      "Ask what the company does",
    ],
    correctIndex: 0,
    hint: "This question is part of the interview.",
    explanation:
      "Specific questions about the work and how performance is measured signal genuine interest and help you judge the role. 'No questions' reads as indifference.",
  },

  // -------------------------------------------------------------------------
  // Cybersecurity
  // -------------------------------------------------------------------------
  {
    domain: "Cybersecurity",
    topic: "Web Security",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "Which practice prevents SQL injection?",
    options: [
      "Parameterised queries / prepared statements",
      "Escaping quotes in the client",
      "Hiding the database error messages",
      "Using a longer table prefix",
    ],
    correctIndex: 0,
    hint: "Keep data and SQL separate.",
    explanation:
      "Parameterised queries send the query structure and the data separately, so input can never become SQL. String concatenation is what makes injection possible.",
  },
  {
    domain: "Cybersecurity",
    topic: "Authentication",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "Why must passwords be stored with a slow salted hash rather than plain SHA-256?",
    options: [
      "Salted slow hashes resist rainbow tables and make brute force expensive",
      "SHA-256 is not a real hash",
      "Hashing twice is required by law",
      "Slow hashes use less storage",
    ],
    correctIndex: 0,
    hint: "Think about how fast an attacker can try candidates.",
    explanation:
      "Salts stop precomputed rainbow tables and ensure identical passwords hash differently. Deliberately slow algorithms (bcrypt, argon2) make offline guessing far more expensive.",
  },
  {
    domain: "Cybersecurity",
    topic: "Browser Security",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "What does the HttpOnly cookie flag protect against?",
    options: [
      "Reading the cookie from JavaScript, reducing XSS session theft",
      "Cookie theft via network sniffing",
      "CSRF entirely",
      "Cookie expiry",
    ],
    correctIndex: 0,
    hint: "It restricts a script's access.",
    explanation:
      "HttpOnly hides the cookie from `document.cookie`, so injected script cannot read the session token. Pair it with Secure, SameSite, and HTTPS.",
  },
  {
    domain: "Cybersecurity",
    topic: "CSRF",
    difficulty: "advanced",
    kind: "mcq",
    prompt: "Which combination best mitigates CSRF on a state-changing endpoint?",
    options: [
      "SameSite cookies plus a CSRF token or strict origin check",
      "A longer session timeout",
      "Base64-encoding the request body",
      "Hiding the endpoint URL",
    ],
    correctIndex: 0,
    hint: "The attack sends a request the user did not intend.",
    explanation:
      "SameSite stops the browser attaching cookies to cross-site requests; a CSRF token or origin check proves the request came from your own page.",
  },
  {
    domain: "Cybersecurity",
    topic: "Hashing",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "What is the main difference between hashing and encryption?",
    options: [
      "Hashing is one-way; encryption is reversible with a key",
      "Hashing is reversible; encryption is not",
      "They are the same",
      "Encryption produces fixed-length output",
    ],
    correctIndex: 0,
    hint: "Can you get the original back?",
    explanation:
      "A hash cannot be reversed (verify by re-hashing). Encryption is reversible with the right key, which is why it is used for data you must read later.",
  },

  // -------------------------------------------------------------------------
  // Biotechnology
  // -------------------------------------------------------------------------
  {
    domain: "Biotechnology",
    topic: "Molecular Biology",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "What does PCR amplify?",
    options: [
      "A specific DNA sequence using primers and thermal cycling",
      "Proteins using antibodies",
      "Lipids using solvents",
      "Whole cells using centrifugation",
    ],
    correctIndex: 0,
    hint: "Denature, anneal, extend.",
    explanation:
      "PCR repeatedly denatures DNA, anneals sequence-specific primers, and extends them with a polymerase, doubling the target region each cycle.",
  },
  {
    domain: "Biotechnology",
    topic: "Genetics",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "In a recessive genetic disorder, what genotype must an affected individual have?",
    options: [
      "Two copies of the recessive allele",
      "One copy of the recessive allele",
      "Two dominant alleles",
      "Any single mutated allele",
    ],
    correctIndex: 0,
    hint: "Recessive means the dominant allele masks it.",
    explanation:
      "A recessive phenotype appears only when both alleles are recessive; with one dominant allele the person is typically a carrier without the disorder.",
  },
  {
    domain: "Biotechnology",
    topic: "Bioinformatics",
    difficulty: "intermediate",
    kind: "mcq",
    prompt: "In sequence alignment, what does a high E-value (e.g. 10) suggest?",
    options: [
      "The match is likely to have occurred by chance",
      "The match is highly significant",
      "The sequences are identical",
      "The alignment failed to run",
    ],
    correctIndex: 0,
    hint: "Lower is better for E-values.",
    explanation:
      "An E-value estimates how many hits of that score you would expect by chance. Values near zero indicate significance; a value of 10 means the hit is not meaningful.",
  },
  {
    domain: "Biotechnology",
    topic: "Experimental Design",
    difficulty: "beginner",
    kind: "mcq",
    prompt: "Why does an experiment need a control group?",
    options: [
      "To separate the effect of the treatment from everything else that changed",
      "To increase the sample size",
      "To make the results look better",
      "To reduce reagent costs",
    ],
    correctIndex: 0,
    hint: "What else could explain a change?",
    explanation:
      "Controls isolate the treatment as the cause. Without one, any observed difference could come from time, handling, or environment.",
  },
];
