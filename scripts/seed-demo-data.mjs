/**
 * Demo data seeder for MS Store screenshots
 * Run: node scripts/seed-demo-data.mjs
 */

import Database from "better-sqlite3";
import path from "node:path";
import os from "node:os";

// Windows: %APPDATA%\Electron\clarity-deck.db (dev mode uses "Electron" as app name)
const userDataPath = path.join(os.homedir(), "AppData", "Roaming", "Electron");
const dbPath = path.join(userDataPath, "clarity-deck.db");

console.log(`Database path: ${dbPath}`);

const db = new Database(dbPath);

// Clear existing data
console.log("Clearing existing projects...");
db.exec("DELETE FROM project_status");
db.exec("DELETE FROM projects");
db.exec("DELETE FROM project_groups");

// Demo projects
const demoProjects = [
  {
    id: crypto.randomUUID(),
    name: "E-Commerce Platform",
    description: "Full-stack online shopping platform with React & Node.js",
    tags: ["React", "Node.js", "MongoDB", "TypeScript"],
    path: "C:\\Projects\\ecommerce-platform",
    pinned: true,
    preferredIde: "vscode",
    scripts: [
      { id: crypto.randomUUID(), name: "Start Dev Server", command: "npm run dev", favorite: true },
      { id: crypto.randomUUID(), name: "Run Tests", command: "npm test", favorite: false },
      { id: crypto.randomUUID(), name: "Build Production", command: "npm run build", favorite: true },
    ],
    status: { gitBranch: "main", gitDirty: false },
  },
  {
    id: crypto.randomUUID(),
    name: "Mobile Banking App",
    description: "Cross-platform mobile app for banking services",
    tags: ["React Native", "TypeScript", "Redux"],
    path: "C:\\Projects\\mobile-banking",
    pinned: true,
    preferredIde: "vscode",
    scripts: [
      { id: crypto.randomUUID(), name: "iOS Simulator", command: "npm run ios", favorite: true },
      { id: crypto.randomUUID(), name: "Android Emulator", command: "npm run android", favorite: true },
      { id: crypto.randomUUID(), name: "Run Tests", command: "npm test", favorite: false },
    ],
    status: { gitBranch: "develop", gitDirty: true },
  },
  {
    id: crypto.randomUUID(),
    name: "API Gateway",
    description: "Microservices API gateway with authentication",
    tags: ["Go", "Docker", "Kubernetes", "gRPC"],
    path: "C:\\Projects\\api-gateway",
    pinned: false,
    preferredIde: "vscode",
    scripts: [
      { id: crypto.randomUUID(), name: "Start Server", command: "go run main.go", favorite: true },
      { id: crypto.randomUUID(), name: "Run Tests", command: "go test ./...", favorite: false },
      { id: crypto.randomUUID(), name: "Build Docker", command: "docker build -t api-gateway .", favorite: false },
    ],
    status: { gitBranch: "feature/auth", gitDirty: true },
  },
  {
    id: crypto.randomUUID(),
    name: "Dashboard Analytics",
    description: "Real-time analytics dashboard with charts",
    tags: ["Vue.js", "D3.js", "Python", "FastAPI"],
    path: "C:\\Projects\\dashboard-analytics",
    pinned: false,
    preferredIde: "webstorm",
    scripts: [
      { id: crypto.randomUUID(), name: "Frontend Dev", command: "npm run dev", favorite: true },
      { id: crypto.randomUUID(), name: "Backend Server", command: "uvicorn main:app --reload", favorite: true },
    ],
    status: { gitBranch: "main", gitDirty: false },
  },
  {
    id: crypto.randomUUID(),
    name: "ML Pipeline",
    description: "Machine learning data processing pipeline",
    tags: ["Python", "TensorFlow", "Jupyter", "AWS"],
    path: "C:\\Projects\\ml-pipeline",
    pinned: false,
    preferredIde: "pycharm",
    scripts: [
      { id: crypto.randomUUID(), name: "Train Model", command: "python train.py", favorite: true },
      { id: crypto.randomUUID(), name: "Jupyter Lab", command: "jupyter lab", favorite: true },
      { id: crypto.randomUUID(), name: "Run Tests", command: "pytest", favorite: false },
    ],
    status: { gitBranch: "experiment/v2", gitDirty: false },
  },
];

// Insert projects
const insertProject = db.prepare(`
  INSERT INTO projects (id, name, description, tags, path, pinned, created_at, preferred_ide, scripts)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertStatus = db.prepare(`
  INSERT INTO project_status (project_id, scanned_at, git_branch, git_dirty)
  VALUES (?, ?, ?, ?)
`);

console.log("Inserting demo projects...");

for (const project of demoProjects) {
  const createdAt = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString();

  insertProject.run(
    project.id,
    project.name,
    project.description,
    JSON.stringify(project.tags),
    project.path,
    project.pinned ? 1 : 0,
    createdAt,
    project.preferredIde,
    JSON.stringify(project.scripts)
  );

  if (project.status) {
    insertStatus.run(
      project.id,
      new Date().toISOString(),
      project.status.gitBranch,
      project.status.gitDirty ? 1 : 0
    );
  }

  console.log(`  + ${project.name}`);
}

db.close();

console.log("\nDone! Restart Clarity Deck to see the demo projects.");
