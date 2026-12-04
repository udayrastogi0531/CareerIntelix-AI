/**
 * Synthetic, anonymized ground-truth benchmark dataset created solely to evaluate
 * CareerIntelix AI's deterministic extraction, ATS scoring, Career Readiness,
 * and lexical RAG retrieval offline with zero PII or external API dependence.
 */
export const BENCHMARK_CASES = [
  {
    id: "backend-node-strong",
    jdTitle: "Backend Software Engineer",
    jdText: `Backend Software Engineer
Requirements:
- 2+ years of experience building scalable REST APIs with Node.js and Express.js
- Proficiency in MongoDB, Redis caching, and PostgreSQL schema design
- Experience deploying containerized microservices with Docker and CI/CD pipelines
- Strong unit testing and integration testing discipline
Preferred Qualifications:
- Exposure to AWS and System Design`,
    expectedRequiredSkills: ["Node.js", "Express", "MongoDB", "Redis", "PostgreSQL", "Docker", "CI/CD", "Unit Testing", "Integration Testing", "REST APIs"],
    expectedPreferredSkills: ["AWS", "System Design"],
    strongResume: {
      fullName: "Benchmark Candidate 1",
      email: "bench1@example.test",
      phone: "+1-555-0101",
      summary: "Backend Software Engineer experienced in Node.js, Express, MongoDB, Redis, PostgreSQL, Docker, and CI/CD.",
      skills: ["Node.js", "Express", "MongoDB", "Redis", "PostgreSQL", "Docker", "CI/CD", "REST APIs", "Unit Testing", "Integration Testing", "AWS"],
      experience: [
        {
          role: "Backend Software Engineer",
          company: "Synthetic Cloud Systems",
          duration: "2022 - 2025 (3 years)",
          description: "Built Node.js and Express REST APIs backed by PostgreSQL, MongoDB, and Redis caching, cutting p95 latency by 34%. Automated Docker builds in CI/CD with full Unit Testing and Integration Testing."
        }
      ],
      education: [{ degree: "B.Tech Computer Science", institution: "Benchmark Institute", year: "2022" }],
      projects: [{ name: "API Gateway", technologies: ["Node.js", "Redis", "Docker"], description: "Deployed rate-limited API gateway with automated tests." }]
    },
    weakResume: {
      fullName: "Benchmark Candidate Weak 1",
      summary: "Graphic illustrator focused on print layouts.",
      skills: ["HTML"],
      experience: [
        {
          role: "Design Intern",
          company: "Synthetic Print Shop",
          duration: "6 months",
          description: "Created flyers and brochures."
        }
      ],
      education: []
    }
  },
  {
    id: "fullstack-react-mid",
    jdTitle: "Full Stack Developer",
    jdText: `Full Stack Developer
Required Skills:
- React, TypeScript, Node.js, REST APIs, PostgreSQL, Tailwind CSS
Preferred Skills:
- GraphQL, Playwright`,
    expectedRequiredSkills: ["React", "TypeScript", "Node.js", "REST APIs", "PostgreSQL", "Tailwind CSS"],
    expectedPreferredSkills: ["GraphQL", "Playwright"],
    strongResume: {
      fullName: "Benchmark Candidate 2",
      email: "bench2@example.test",
      summary: "Full Stack Developer specializing in React, TypeScript, Node.js, Tailwind CSS, and PostgreSQL.",
      skills: ["React", "TypeScript", "Node.js", "REST APIs", "PostgreSQL", "Tailwind CSS", "GraphQL"],
      experience: [
        {
          role: "Full Stack Developer",
          company: "Synthetic Web Corp",
          duration: "2023 - Present (2 years)",
          description: "Delivered React and TypeScript dashboards backed by Node.js REST APIs, GraphQL endpoints, and PostgreSQL."
        }
      ],
      education: [{ degree: "B.E. Software Engineering", institution: "Benchmark University", year: "2023" }],
      projects: [{ name: "Task Portal", technologies: ["React", "TypeScript", "Tailwind CSS"], description: "Built responsive workspace portal with Playwright smoke tests." }]
    },
    weakResume: {
      fullName: "Benchmark Candidate Weak 2",
      summary: "Hardware technician assembling lab workstations.",
      skills: ["Linux"],
      experience: [{ role: "Lab Technician", company: "Bench Hardware", duration: "1 year", description: "Maintained BIOS and lab cabling." }],
      education: []
    }
  },
  {
    id: "cloud-devops-case",
    jdTitle: "Cloud & DevOps Engineer",
    jdText: `Cloud & DevOps Engineer
Minimum Qualifications:
- Kubernetes, Docker, Terraform, AWS, Linux, CI/CD
Nice to have:
- Python, Security`,
    expectedRequiredSkills: ["Kubernetes", "Docker", "Terraform", "AWS", "Linux", "CI/CD"],
    expectedPreferredSkills: ["Python", "Security"],
    strongResume: {
      fullName: "Benchmark Candidate 3",
      email: "bench3@example.test",
      summary: "Cloud Engineer automating AWS infrastructure with Terraform, Docker, Kubernetes, Linux, and CI/CD.",
      skills: ["Kubernetes", "Docker", "Terraform", "AWS", "Linux", "CI/CD", "Python", "Security"],
      experience: [
        {
          role: "Cloud Engineer",
          company: "Synthetic Infra",
          duration: "2021 - 2025 (4 years)",
          description: "Managed EKS Kubernetes clusters on AWS with Terraform modules, hardened Linux images, Docker workflows, and Python Security checks in CI/CD."
        }
      ],
      education: [{ degree: "B.S. Information Technology", institution: "Tech Univ", year: "2021" }],
      projects: []
    },
    weakResume: {
      fullName: "Benchmark Candidate Weak 3",
      summary: "Content writer drafting blog articles.",
      skills: [],
      experience: [{ role: "Copywriter", company: "Media Org", duration: "2 years", description: "Edited weekly newsletters." }],
      education: []
    }
  }
];

export const RAG_BENCHMARK_QUERIES = [
  { query: "How should I format behavioral interview stories using STAR metrics?", expectedDocId: "star-method" },
  { query: "How do applicant tracking systems parse two-column tables and headings?", expectedDocId: "ats-basics" },
  { query: "How to write stronger resume bullet points with action verbs and measurable results?", expectedDocId: "resume-bullets" },
  { query: "How do I close a missing skill gap with a small project?", expectedDocId: "skill-gap-planning" },
  { query: "Tips for negotiating a job offer base salary and equity", expectedDocId: "salary-negotiation" },
  { query: "How to prepare for coding and system design technical interviews", expectedDocId: "interview-technical" }
];
