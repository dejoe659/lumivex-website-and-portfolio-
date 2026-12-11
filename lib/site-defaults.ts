/**
 * Fallback content used when a value has not been saved from the admin dashboard yet.
 * Everything here is editable in Admin → Website Settings. Nothing below is a statistic,
 * award, client name or testimonial.
 */
export type SiteSettings = {
  company: {
    name: string;
    tagline: string;
    description: string;
    mission: string;
    vision: string;
    values: string[];
    logoUrl: string;
    foundedNote: string;
  };
  contact: { email: string; phone: string; whatsapp: string; location: string };
  social: { linkedin: string; github: string; twitter: string; facebook: string; instagram: string };
  footer: { blurb: string; copyright: string };
  seo: {
    siteTitle: string;
    titleTemplate: string;
    description: string;
    keywords: string;
    ogImageUrl: string;
    twitterHandle: string;
  };
  home: {
    heroHeadline: string;
    heroSubtext: string;
    primaryCta: string;
    secondaryCta: string;
    strengths: string[]; // "Title|Description"
    techStack: string[];
    industries: string[];
  };
  about: { story: string; approach: string };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  company: {
    name: "Lumivex Digital Solutions Ltd",
    tagline: "Innovation at the Peak of Light.",
    description:
      "Lumivex Digital Solutions Ltd is a technology company focused on designing, developing and delivering innovative digital products, intelligent software applications and technology-driven solutions that solve real-world problems.",
    mission:
      "To create innovative, accessible and reliable technology solutions that solve real-world problems and empower businesses, institutions and communities.",
    vision:
      "To become a leading technology company recognised for transforming ideas into impactful digital solutions through innovation, creativity and technological excellence.",
    values: [
      "Innovation",
      "Excellence",
      "Integrity",
      "Creativity",
      "Reliability",
      "Customer satisfaction",
      "Continuous improvement",
    ],
    logoUrl: "",
    foundedNote: "",
  },
  contact: {
    email: "lumivexdigitalsolutionltd@gmail.com",
    phone: "+2349033790211",
    whatsapp: "+2349033790211",
    location: "Nsukka, Enugu State, Nigeria",
  },
  social: {
    linkedin: "https://linkedin.com/in/joshua-eze-96a647288",
    github: "https://github.com/dejoe659",
    twitter: "",
    facebook: "",
    instagram: "",
  },
  footer: {
    blurb:
      "We design and build digital products, intelligent software and technology solutions for businesses, institutions and entrepreneurs.",
    copyright: "Lumivex Digital Solutions Ltd. All rights reserved.",
  },
  seo: {
    siteTitle: "Lumivex Digital Solutions Ltd | Software & Web Development in Nigeria",
    titleTemplate: "%s | Lumivex Digital Solutions",
    description:
      "Lumivex Digital Solutions Ltd builds custom software, web applications, AI solutions and educational technology for businesses and institutions from Nsukka, Enugu State, Nigeria.",
    keywords:
      "software development Nigeria, web development company Nigeria, custom software development, AI application development, educational technology solutions, business automation",
    ogImageUrl: "",
    twitterHandle: "",
  },
  home: {
    heroHeadline: "Building the Future Through Technology.",
    heroSubtext:
      "We transform ideas into intelligent digital products, powerful software and technology solutions that solve real-world problems.",
    primaryCta: "Start a Project",
    secondaryCta: "Explore Our Work",
    strengths: [
      "Product-minded engineering|We start from the problem your users face, then build only what moves the needle.",
      "Education and campus expertise|Hands-on experience building platforms for schools, universities and student communities.",
      "End-to-end delivery|Discovery, design, development, deployment and support from one accountable team.",
      "Secure by default|Validated inputs, role-based access and hardened authentication are standard, not extras.",
      "Built to be maintained|Clean architecture, documented code and content you can update without a developer.",
      "Honest communication|Clear scope, realistic timelines and regular progress updates throughout.",
    ],
    techStack: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Node.js",
      "PostgreSQL",
      "Drizzle ORM",
      "Python",
      "Cloudinary",
      "Vercel",
    ],
    industries: [
      "Education",
      "Small and medium businesses",
      "Startups",
      "Faith-based and student organisations",
      "Retail and e-commerce",
      "Government and public sector",
    ],
  },
  about: {
    story:
      "Lumivex Digital Solutions Ltd is a technology company based in Nsukka, Enugu State, Nigeria. It was founded by Eze Joshua Onyedika, whose background in Computer and Robotics Education at the University of Nigeria, Nsukka shapes the company's focus on practical software, intelligent systems and technology for learning.\n\nThe products we build, from examination and result platforms to campus services and business tools, start from everyday problems that institutions, student communities and small businesses face, and aim to replace paperwork and guesswork with simple, reliable digital workflows.",
    approach:
      "We treat technology as a means, not a goal. Every engagement begins with understanding the people who will use the product and the process it must improve. We then design, build and test in small, reviewable steps, favouring proven tools, clear architecture and security from the first line of code, so that what we deliver is dependable today and easy to extend tomorrow.",
  },
};

export const FOUNDER_DEFAULT = {
  name: "Eze Joshua Onyedika",
  position: "Founder & Product Developer",
  education: "Computer and Robotics Education, University of Nigeria, Nsukka",
  interests: [
    "Software Development",
    "Artificial Intelligence",
    "Machine Learning",
    "Educational Technology",
    "Digital Innovation",
    "Product Development",
  ],
};

export const PROCESS_STEPS = [
  {
    title: "Discovery",
    body: "We listen first. Through conversations and a review of your current workflow we define the problem, the users, the goals and what success should look like.",
    outputs: ["Goals and constraints", "User and stakeholder map", "Initial scope"],
  },
  {
    title: "Planning and Strategy",
    body: "We turn findings into a practical roadmap: features prioritised by value, technology choices, milestones and a realistic timeline.",
    outputs: ["Feature roadmap", "Technical architecture", "Timeline and milestones"],
  },
  {
    title: "UI/UX Design",
    body: "Wireframes and interactive prototypes let you see and test the product before code is written, so the experience is clear, accessible and on-brand.",
    outputs: ["Wireframes", "Visual design", "Clickable prototype"],
  },
  {
    title: "Development",
    body: "We build in short iterations with working software at each step, using version control, code review and secure engineering practices.",
    outputs: ["Working increments", "Clean, documented code", "Regular demos"],
  },
  {
    title: "Testing and Quality Assurance",
    body: "Functional, security, responsiveness and performance checks run before release so issues are found by us rather than your users.",
    outputs: ["Test coverage", "Security review", "Performance checks"],
  },
  {
    title: "Deployment",
    body: "We prepare the production environment, migrate data safely, configure domains and monitoring, and release with a rollback plan.",
    outputs: ["Production release", "Domain and SSL setup", "Handover documentation"],
  },
  {
    title: "Maintenance and Support",
    body: "After launch we fix issues, apply updates and help the product evolve as your needs change, with support arrangements agreed up front.",
    outputs: ["Bug fixes and updates", "Monitoring", "Ongoing improvements"],
  },
];

export const SERVICE_OPTIONS = [
  "Web Development",
  "Software Development",
  "Artificial Intelligence Solutions",
  "UI/UX Design",
  "Mobile Application Development",
  "Educational Technology",
  "Digital Transformation",
  "IT Consulting",
  "Not sure yet",
];

export const BUDGET_OPTIONS = [
  "Under ₦250,000",
  "₦250,000 – ₦500,000",
  "₦500,000 – ₦1,000,000",
  "₦1,000,000 – ₦3,000,000",
  "Above ₦3,000,000",
  "I need guidance on budget",
];

export const TIMELINE_OPTIONS = [
  "As soon as possible",
  "Within 1 month",
  "1 – 3 months",
  "3 – 6 months",
  "Flexible",
];

export const BLOG_CATEGORY_NAMES = [
  "Artificial Intelligence",
  "Web Development",
  "Software Engineering",
  "Educational Technology",
  "Digital Transformation",
  "Business Technology",
  "Technology Tutorials",
];

export const PROJECT_CATEGORY_NAMES = [
  "Web Development",
  "Software Development",
  "AI Solutions",
  "Educational Technology",
  "Business Solutions",
];
