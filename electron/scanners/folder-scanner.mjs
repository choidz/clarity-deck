import fs from "node:fs/promises";
import path from "node:path";
import log from "electron-log";

/**
 * Project detection markers - if any of these exist, it's likely a project
 */
const PROJECT_MARKERS = [
  // JavaScript/Node.js
  { file: "package.json", type: "node", priority: 10 },
  // Rust
  { file: "Cargo.toml", type: "rust", priority: 10 },
  // Go
  { file: "go.mod", type: "go", priority: 10 },
  // Python
  { file: "pyproject.toml", type: "python", priority: 10 },
  { file: "setup.py", type: "python", priority: 8 },
  { file: "requirements.txt", type: "python", priority: 5 },
  // Java
  { file: "pom.xml", type: "java", priority: 10 },
  { file: "build.gradle", type: "java", priority: 10 },
  { file: "build.gradle.kts", type: "kotlin", priority: 10 },
  // .NET
  { file: "*.csproj", type: "csharp", priority: 10, glob: true },
  { file: "*.sln", type: "csharp", priority: 8, glob: true },
  { file: "*.fsproj", type: "fsharp", priority: 10, glob: true },
  // PHP
  { file: "composer.json", type: "php", priority: 10 },
  // Ruby
  { file: "Gemfile", type: "ruby", priority: 10 },
  // Dart/Flutter
  { file: "pubspec.yaml", type: "dart", priority: 10 },
  // Git (lower priority, many folders have .git)
  { file: ".git", type: "git", priority: 3, isDir: true },
];

/**
 * Folders to skip during scanning
 */
const SKIP_FOLDERS = new Set([
  "node_modules",
  ".git",
  ".svn",
  ".hg",
  "vendor",
  "dist",
  "build",
  "out",
  "target",
  ".idea",
  ".vscode",
  "__pycache__",
  ".cache",
  ".next",
  ".nuxt",
  "coverage",
  ".turbo",
]);

/**
 * Check if a file/folder exists
 */
async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if path is a directory
 */
async function isDirectory(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Check for glob patterns (e.g., *.csproj)
 */
async function matchesGlob(dirPath, pattern) {
  try {
    const ext = pattern.replace("*", "");
    const entries = await fs.readdir(dirPath);
    return entries.some((entry) => entry.endsWith(ext));
  } catch {
    return false;
  }
}

/**
 * Check if directory contains TypeScript files (shallow check)
 */
async function hasTsFilesInDir(dirPath) {
  try {
    // Check root and src folder for .ts/.tsx files
    const checkDirs = [dirPath, path.join(dirPath, "src")];

    for (const dir of checkDirs) {
      if (!(await exists(dir))) continue;

      const entries = await fs.readdir(dir);
      const hasTsFile = entries.some(
        (e) => e.endsWith(".ts") || e.endsWith(".tsx")
      );
      if (hasTsFile) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Detect project type and info from a directory
 */
async function detectProject(dirPath) {
  const detectedTypes = [];

  for (const marker of PROJECT_MARKERS) {
    const targetPath = path.join(dirPath, marker.file);

    let found = false;
    if (marker.glob) {
      found = await matchesGlob(dirPath, marker.file);
    } else if (marker.isDir) {
      found = await isDirectory(targetPath);
    } else {
      found = await exists(targetPath);
    }

    if (found) {
      detectedTypes.push({
        type: marker.type,
        priority: marker.priority,
        marker: marker.file,
      });
    }
  }

  if (detectedTypes.length === 0) {
    return null;
  }

  // Sort by priority and get the highest
  detectedTypes.sort((a, b) => b.priority - a.priority);
  const primary = detectedTypes[0];

  // Extract info from ALL detected types (not just the primary one)
  const combinedInfo = {
    name: undefined,
    description: undefined,
    frameworks: [],
    techStack: [],
  };

  // Get unique types to analyze
  const typesToAnalyze = [...new Set(detectedTypes.map((d) => d.type))];

  for (const type of typesToAnalyze) {
    const info = await extractProjectInfo(dirPath, type);

    // Use first found name/description
    if (!combinedInfo.name && info.name) combinedInfo.name = info.name;
    if (!combinedInfo.description && info.description) combinedInfo.description = info.description;

    // Merge frameworks and techStack
    if (Array.isArray(info.frameworks)) {
      combinedInfo.frameworks.push(...info.frameworks);
    }
    if (Array.isArray(info.techStack)) {
      combinedInfo.techStack.push(...info.techStack);
    }
  }

  // Deduplicate
  combinedInfo.frameworks = [...new Set(combinedInfo.frameworks)];
  combinedInfo.techStack = [...new Set(combinedInfo.techStack)];

  const baseTags = generateTags(detectedTypes);

  // Combine base tags with frameworks and tech stack
  const allTags = new Set(baseTags);

  // Add all frameworks as tags
  combinedInfo.frameworks.forEach((f) => allTags.add(f));

  // Add key tech stack items as tags (most recognizable/important ones)
  const importantTech = [
    // Languages & Core
    "typescript", "javascript",
    // Build tools
    "vite", "webpack", "turbo",
    // Styling
    "tailwind", "sass", "shadcn", "mui", "chakra", "antd", "bootstrap",
    // State & Data
    "redux", "zustand", "react-query", "graphql", "trpc",
    // Database
    "prisma", "drizzle", "mongoose", "ef-core", "dapper",
    // Auth & Backend
    "firebase", "supabase", "nextauth",
    // .NET versions
    ".net8", ".net7", ".net6", ".netcore",
    // Testing
    "jest", "vitest", "cypress", "playwright",
    // Flutter/Dart
    "bloc", "riverpod", "provider", "getx", "go_router", "freezed",
  ];
  combinedInfo.techStack
    .filter((t) => importantTech.includes(t))
    .forEach((t) => allTags.add(t));

  // Set primary framework
  const primaryFramework = combinedInfo.frameworks[0];

  // Determine project name
  let projectName = combinedInfo.name || path.basename(dirPath);

  // If the folder name is a generic source folder name, use parent folder name instead
  const genericFolderNames = new Set(["src", "source", "code", "app", "lib", "packages"]);
  if (genericFolderNames.has(projectName.toLowerCase())) {
    const parentDir = path.dirname(dirPath);
    const parentName = path.basename(parentDir);
    // Only use parent name if it's not also generic and not empty
    if (parentName && !genericFolderNames.has(parentName.toLowerCase())) {
      projectName = parentName;
    }
  }

  const finalTags = Array.from(allTags);

  return {
    path: dirPath,
    name: projectName,
    description: combinedInfo.description || "",
    type: primary.type || "unknown",
    markers: detectedTypes.map((d) => d.marker),
    tags: finalTags,
    framework: primaryFramework || undefined,
    frameworks: combinedInfo.frameworks,
    techStack: combinedInfo.techStack,
    recommendedIde: recommendIde(primary.type, combinedInfo.frameworks, finalTags),
  };
}

/**
 * Extract project info from config files
 */
async function extractProjectInfo(dirPath, type) {
  const info = {
    frameworks: [], // Can have multiple (e.g., React + TypeScript)
    techStack: [],  // Additional tech stack info
  };

  try {
    if (type === "node") {
      await extractNodeInfo(dirPath, info);
    } else if (type === "csharp") {
      await extractCSharpInfo(dirPath, info);
    } else if (type === "java") {
      await extractJavaInfo(dirPath, info);
    } else if (type === "rust") {
      await extractRustInfo(dirPath, info);
    } else if (type === "go") {
      await extractGoInfo(dirPath, info);
    } else if (type === "python") {
      await extractPythonInfo(dirPath, info);
    } else if (type === "php") {
      await extractPhpInfo(dirPath, info);
    } else if (type === "dart") {
      await extractDartInfo(dirPath, info);
    }

    // Set primary framework
    if (info.frameworks.length > 0) {
      info.framework = info.frameworks[0];
    }
  } catch (error) {
    log.debug(`[FolderScanner] Could not parse project info: ${error.message}`);
  }

  return info;
}

/**
 * Extract Node.js/JavaScript/TypeScript project info
 */
async function extractNodeInfo(dirPath, info) {
  const pkgPath = path.join(dirPath, "package.json");
  const content = await fs.readFile(pkgPath, "utf8");
  const pkg = JSON.parse(content);

  info.name = pkg.name;
  info.description = pkg.description;
  info.version = pkg.version;

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const depNames = Object.keys(deps);

  // TypeScript detection (multiple signals)
  const hasTypescript = deps.typescript;
  const hasTsConfig = await exists(path.join(dirPath, "tsconfig.json"));
  const hasTypesPackages = depNames.some((d) => d.startsWith("@types/"));
  const hasTsFiles = await hasTsFilesInDir(dirPath);

  if (hasTypescript || hasTsConfig || hasTypesPackages || hasTsFiles) {
    info.techStack.push("typescript");
  }

  // Frontend frameworks (priority order)
  if (deps.next) {
    info.frameworks.push("nextjs");
    if (deps.react) info.techStack.push("react");
  } else if (deps.nuxt) {
    info.frameworks.push("nuxt");
    if (deps.vue) info.techStack.push("vue");
  } else if (deps["@angular/core"] || deps.angular) {
    info.frameworks.push("angular");
  } else if (deps.svelte || deps["@sveltejs/kit"]) {
    info.frameworks.push(deps["@sveltejs/kit"] ? "sveltekit" : "svelte");
  } else if (deps.react) {
    // Check for React meta-frameworks
    if (deps.gatsby) info.frameworks.push("gatsby");
    else if (deps.remix || deps["@remix-run/react"]) info.frameworks.push("remix");
    else if (deps["react-native"]) info.frameworks.push("react-native");
    else info.frameworks.push("react");
  } else if (deps.vue) {
    info.frameworks.push("vue");
  } else if (deps.solid || deps["solid-js"]) {
    info.frameworks.push("solidjs");
  } else if (deps.preact) {
    info.frameworks.push("preact");
  }

  // Backend frameworks
  if (deps["@nestjs/core"] || deps.nestjs) {
    info.frameworks.push("nestjs");
  } else if (deps.express) {
    info.frameworks.push("express");
  } else if (deps.fastify) {
    info.frameworks.push("fastify");
  } else if (deps.koa) {
    info.frameworks.push("koa");
  } else if (deps.hono) {
    info.frameworks.push("hono");
  }

  // Desktop/Mobile
  if (deps.electron) {
    info.frameworks.push("electron");
  } else if (deps.tauri || deps["@tauri-apps/api"]) {
    info.frameworks.push("tauri");
  }

  // Build tools & bundlers
  if (deps.vite) info.techStack.push("vite");
  if (deps.webpack) info.techStack.push("webpack");
  if (deps.esbuild) info.techStack.push("esbuild");
  if (deps.turbo || deps.turbopack) info.techStack.push("turbo");
  if (deps.parcel) info.techStack.push("parcel");
  if (deps.rollup) info.techStack.push("rollup");

  // Testing
  if (deps.jest) info.techStack.push("jest");
  if (deps.vitest) info.techStack.push("vitest");
  if (deps.mocha) info.techStack.push("mocha");
  if (deps.cypress) info.techStack.push("cypress");
  if (deps.playwright || deps["@playwright/test"]) info.techStack.push("playwright");

  // State management
  if (deps.redux || deps["@reduxjs/toolkit"]) info.techStack.push("redux");
  if (deps.zustand) info.techStack.push("zustand");
  if (deps.mobx || deps["mobx-react"]) info.techStack.push("mobx");
  if (deps.pinia) info.techStack.push("pinia");
  if (deps.recoil) info.techStack.push("recoil");
  if (deps.jotai) info.techStack.push("jotai");
  if (deps.valtio) info.techStack.push("valtio");
  if (deps["@tanstack/react-query"] || deps["react-query"]) info.techStack.push("react-query");
  if (deps.swr) info.techStack.push("swr");

  // Styling - check multiple signals
  const hasTailwind = deps.tailwindcss ||
    deps["tailwind-merge"] ||
    deps["tailwindcss-animate"] ||
    await exists(path.join(dirPath, "tailwind.config.js")) ||
    await exists(path.join(dirPath, "tailwind.config.ts")) ||
    await exists(path.join(dirPath, "tailwind.config.mjs"));
  if (hasTailwind) info.techStack.push("tailwind");

  if (deps["styled-components"]) info.techStack.push("styled-components");
  if (deps["@emotion/react"] || deps["@emotion/styled"]) info.techStack.push("emotion");
  if (deps.sass || deps["node-sass"]) info.techStack.push("sass");
  if (deps.less) info.techStack.push("less");
  if (deps["@mui/material"] || deps["@material-ui/core"]) info.techStack.push("mui");
  if (deps["@chakra-ui/react"]) info.techStack.push("chakra");
  if (deps["antd"]) info.techStack.push("antd");
  if (deps["bootstrap"] || deps["react-bootstrap"]) info.techStack.push("bootstrap");

  // UI Component Libraries - shadcn detection
  const radixPackages = depNames.filter((d) => d.startsWith("@radix-ui/"));
  if (radixPackages.length >= 3 && (deps["tailwind-merge"] || deps["class-variance-authority"])) {
    info.techStack.push("shadcn");
  }

  // Forms
  if (deps["react-hook-form"]) info.techStack.push("react-hook-form");
  if (deps.formik) info.techStack.push("formik");
  if (deps.zod) info.techStack.push("zod");
  if (deps.yup) info.techStack.push("yup");

  // Animation
  if (deps["framer-motion"]) info.techStack.push("framer-motion");
  if (deps.gsap) info.techStack.push("gsap");
  if (deps["react-spring"]) info.techStack.push("react-spring");

  // Data visualization
  if (deps.recharts) info.techStack.push("recharts");
  if (deps["chart.js"] || deps["react-chartjs-2"]) info.techStack.push("chartjs");
  if (deps.d3) info.techStack.push("d3");
  if (deps["@nivo/core"]) info.techStack.push("nivo");

  // API/Data fetching
  if (deps.axios) info.techStack.push("axios");
  if (deps.graphql || deps["@apollo/client"]) info.techStack.push("graphql");
  if (deps.trpc || deps["@trpc/client"]) info.techStack.push("trpc");

  // Database/ORM
  if (deps.prisma || deps["@prisma/client"]) info.techStack.push("prisma");
  if (deps["drizzle-orm"]) info.techStack.push("drizzle");
  if (deps.typeorm) info.techStack.push("typeorm");
  if (deps.mongoose) info.techStack.push("mongoose");
  if (deps.knex) info.techStack.push("knex");
  if (deps.sequelize) info.techStack.push("sequelize");

  // Auth
  if (deps["next-auth"] || deps["@auth/core"]) info.techStack.push("nextauth");
  if (deps["@clerk/nextjs"] || deps["@clerk/clerk-react"]) info.techStack.push("clerk");
  if (deps.firebase || deps["firebase-admin"]) info.techStack.push("firebase");
  if (deps.supabase || deps["@supabase/supabase-js"]) info.techStack.push("supabase");

  // i18n
  if (deps["react-i18next"] || deps["next-i18next"]) info.techStack.push("i18next");
  if (deps["react-intl"]) info.techStack.push("react-intl");

  // Monorepo tools
  if (deps.lerna) info.techStack.push("lerna");
  if (deps.nx || deps["@nx/workspace"]) info.techStack.push("nx");
}

/**
 * Extract C#/.NET project info from .csproj files
 */
async function extractCSharpInfo(dirPath, info) {
  // Find .csproj or .sln file
  const entries = await fs.readdir(dirPath);
  const csprojFile = entries.find((e) => e.endsWith(".csproj"));
  const slnFile = entries.find((e) => e.endsWith(".sln"));

  // If no .csproj, try to get name from .sln file
  if (!csprojFile) {
    if (slnFile) {
      info.name = slnFile.replace(".sln", "");
    }
    return;
  }

  const csprojPath = path.join(dirPath, csprojFile);
  const content = await fs.readFile(csprojPath, "utf8");

  info.name = csprojFile.replace(".csproj", "");

  // Detect SDK type
  const sdkMatch = content.match(/<Project\s+Sdk="([^"]+)"/i);
  const sdk = sdkMatch ? sdkMatch[1] : "";

  // Detect target framework
  const tfmMatch = content.match(/<TargetFramework>([^<]+)<\/TargetFramework>/i);
  const tfm = tfmMatch ? tfmMatch[1] : "";

  // .NET MAUI
  if (sdk.includes("Microsoft.NET.Sdk.Maui") || content.includes("Microsoft.Maui")) {
    info.frameworks.push("maui");
  }
  // Blazor
  else if (sdk.includes("BlazorWebAssembly") || content.includes("Microsoft.AspNetCore.Components.WebAssembly")) {
    info.frameworks.push("blazor-wasm");
  } else if (content.includes("Microsoft.AspNetCore.Components.Server") || content.includes("Blazor.Server")) {
    info.frameworks.push("blazor-server");
  }
  // ASP.NET Core
  else if (sdk.includes("Microsoft.NET.Sdk.Web") || content.includes("Microsoft.AspNetCore")) {
    // Check for specific ASP.NET types
    if (content.includes("Microsoft.AspNetCore.Mvc") || content.includes("AddControllers")) {
      info.frameworks.push("aspnet-mvc");
    } else if (content.includes("MinimalApi") || content.includes("MapGet")) {
      info.frameworks.push("aspnet-minimal");
    } else {
      info.frameworks.push("aspnet-core");
    }
  }
  // WPF
  else if (sdk.includes("Microsoft.NET.Sdk.WindowsDesktop") && content.includes("UseWPF")) {
    info.frameworks.push("wpf");
  }
  // WinForms
  else if (sdk.includes("Microsoft.NET.Sdk.WindowsDesktop") && content.includes("UseWindowsForms")) {
    info.frameworks.push("winforms");
  }
  // Unity
  else if (content.includes("Unity") || await exists(path.join(dirPath, "Assets"))) {
    info.frameworks.push("unity");
  }
  // Console/Library
  else if (sdk === "Microsoft.NET.Sdk") {
    const outputType = content.match(/<OutputType>([^<]+)<\/OutputType>/i);
    if (outputType && outputType[1].toLowerCase() === "exe") {
      info.frameworks.push("console");
    } else {
      info.frameworks.push("classlib");
    }
  }

  // Detect .NET version
  if (tfm) {
    if (tfm.startsWith("net8")) info.techStack.push(".net8");
    else if (tfm.startsWith("net7")) info.techStack.push(".net7");
    else if (tfm.startsWith("net6")) info.techStack.push(".net6");
    else if (tfm.startsWith("net5")) info.techStack.push(".net5");
    else if (tfm.startsWith("netcoreapp3")) info.techStack.push(".netcore3");
    else if (tfm.startsWith("netcoreapp")) info.techStack.push(".netcore");
    else if (tfm.startsWith("netstandard")) info.techStack.push(".netstandard");
    else if (tfm.startsWith("net4")) info.techStack.push(".netframework");
  }

  // Common packages
  if (content.includes("EntityFrameworkCore") || content.includes("Microsoft.EntityFrameworkCore")) {
    info.techStack.push("ef-core");
  }
  if (content.includes("Dapper")) {
    info.techStack.push("dapper");
  }
  if (content.includes("MediatR")) {
    info.techStack.push("mediatr");
  }
  if (content.includes("AutoMapper")) {
    info.techStack.push("automapper");
  }
  if (content.includes("xunit") || content.includes("XUnit")) {
    info.techStack.push("xunit");
  } else if (content.includes("NUnit")) {
    info.techStack.push("nunit");
  } else if (content.includes("MSTest")) {
    info.techStack.push("mstest");
  }
}

/**
 * Extract Java project info
 */
async function extractJavaInfo(dirPath, info) {
  // Try pom.xml first (Maven)
  const pomPath = path.join(dirPath, "pom.xml");
  if (await exists(pomPath)) {
    const content = await fs.readFile(pomPath, "utf8");

    const artifactMatch = content.match(/<artifactId>([^<]+)<\/artifactId>/);
    if (artifactMatch) info.name = artifactMatch[1];

    const descMatch = content.match(/<description>([^<]+)<\/description>/);
    if (descMatch) info.description = descMatch[1];

    // Spring Boot
    if (content.includes("spring-boot")) {
      info.frameworks.push("spring-boot");
      if (content.includes("spring-webflux")) info.techStack.push("webflux");
      else if (content.includes("spring-web")) info.techStack.push("spring-mvc");
    }
    // Android
    else if (content.includes("android")) {
      info.frameworks.push("android");
    }
    // Quarkus
    else if (content.includes("quarkus")) {
      info.frameworks.push("quarkus");
    }
    // Micronaut
    else if (content.includes("micronaut")) {
      info.frameworks.push("micronaut");
    }

    info.techStack.push("maven");
    return;
  }

  // Try build.gradle (Gradle)
  const gradlePath = path.join(dirPath, "build.gradle");
  const gradleKtsPath = path.join(dirPath, "build.gradle.kts");

  let gradleContent = "";
  if (await exists(gradlePath)) {
    gradleContent = await fs.readFile(gradlePath, "utf8");
  } else if (await exists(gradleKtsPath)) {
    gradleContent = await fs.readFile(gradleKtsPath, "utf8");
  }

  if (gradleContent) {
    // Android
    if (gradleContent.includes("com.android.application") || gradleContent.includes("android {")) {
      info.frameworks.push("android");
      if (gradleContent.includes("kotlin")) info.techStack.push("kotlin");
      if (gradleContent.includes("compose")) info.techStack.push("jetpack-compose");
    }
    // Spring Boot
    else if (gradleContent.includes("spring-boot")) {
      info.frameworks.push("spring-boot");
    }

    info.techStack.push("gradle");
  }
}

/**
 * Extract Rust project info
 */
async function extractRustInfo(dirPath, info) {
  const cargoPath = path.join(dirPath, "Cargo.toml");
  const content = await fs.readFile(cargoPath, "utf8");

  const nameMatch = content.match(/name\s*=\s*"([^"]+)"/);
  const descMatch = content.match(/description\s*=\s*"([^"]+)"/);
  if (nameMatch) info.name = nameMatch[1];
  if (descMatch) info.description = descMatch[1];

  // Detect frameworks
  if (content.includes("tauri")) {
    info.frameworks.push("tauri");
  } else if (content.includes("actix-web")) {
    info.frameworks.push("actix");
  } else if (content.includes("axum")) {
    info.frameworks.push("axum");
  } else if (content.includes("rocket")) {
    info.frameworks.push("rocket");
  } else if (content.includes("warp")) {
    info.frameworks.push("warp");
  } else if (content.includes("yew")) {
    info.frameworks.push("yew");
  } else if (content.includes("leptos")) {
    info.frameworks.push("leptos");
  } else if (content.includes("dioxus")) {
    info.frameworks.push("dioxus");
  } else if (content.includes("bevy")) {
    info.frameworks.push("bevy");
  }

  // Async runtime
  if (content.includes("tokio")) info.techStack.push("tokio");
  else if (content.includes("async-std")) info.techStack.push("async-std");

  // Database
  if (content.includes("diesel")) info.techStack.push("diesel");
  else if (content.includes("sqlx")) info.techStack.push("sqlx");
  else if (content.includes("sea-orm")) info.techStack.push("sea-orm");
}

/**
 * Extract Go project info
 */
async function extractGoInfo(dirPath, info) {
  const modPath = path.join(dirPath, "go.mod");
  const content = await fs.readFile(modPath, "utf8");

  const moduleMatch = content.match(/module\s+(\S+)/);
  if (moduleMatch) {
    info.name = moduleMatch[1].split("/").pop();
  }

  // Detect frameworks
  if (content.includes("github.com/gin-gonic/gin")) {
    info.frameworks.push("gin");
  } else if (content.includes("github.com/gofiber/fiber")) {
    info.frameworks.push("fiber");
  } else if (content.includes("github.com/labstack/echo")) {
    info.frameworks.push("echo");
  } else if (content.includes("github.com/gorilla/mux")) {
    info.frameworks.push("gorilla");
  } else if (content.includes("github.com/beego/beego")) {
    info.frameworks.push("beego");
  }

  // Database
  if (content.includes("gorm.io/gorm")) info.techStack.push("gorm");
  else if (content.includes("github.com/jmoiron/sqlx")) info.techStack.push("sqlx");
  else if (content.includes("entgo.io/ent")) info.techStack.push("ent");
}

/**
 * Extract Python project info
 */
async function extractPythonInfo(dirPath, info) {
  // Try pyproject.toml first
  const pyprojectPath = path.join(dirPath, "pyproject.toml");
  let content = "";

  if (await exists(pyprojectPath)) {
    content = await fs.readFile(pyprojectPath, "utf8");
    const nameMatch = content.match(/name\s*=\s*"([^"]+)"/);
    const descMatch = content.match(/description\s*=\s*"([^"]+)"/);
    if (nameMatch) info.name = nameMatch[1];
    if (descMatch) info.description = descMatch[1];
  }

  // Also check requirements.txt
  const reqPath = path.join(dirPath, "requirements.txt");
  if (await exists(reqPath)) {
    const reqContent = await fs.readFile(reqPath, "utf8");
    content += "\n" + reqContent;
  }

  // Detect frameworks
  if (content.includes("django")) {
    info.frameworks.push("django");
    if (content.includes("django-rest-framework") || content.includes("djangorestframework")) {
      info.techStack.push("drf");
    }
  } else if (content.includes("fastapi")) {
    info.frameworks.push("fastapi");
  } else if (content.includes("flask")) {
    info.frameworks.push("flask");
  } else if (content.includes("streamlit")) {
    info.frameworks.push("streamlit");
  } else if (content.includes("gradio")) {
    info.frameworks.push("gradio");
  }

  // ML/AI
  if (content.includes("torch") || content.includes("pytorch")) {
    info.techStack.push("pytorch");
  } else if (content.includes("tensorflow")) {
    info.techStack.push("tensorflow");
  }
  if (content.includes("transformers")) info.techStack.push("huggingface");
  if (content.includes("langchain")) info.techStack.push("langchain");
  if (content.includes("pandas")) info.techStack.push("pandas");
  if (content.includes("numpy")) info.techStack.push("numpy");

  // Database
  if (content.includes("sqlalchemy")) info.techStack.push("sqlalchemy");
  else if (content.includes("tortoise")) info.techStack.push("tortoise-orm");
}

/**
 * Extract PHP project info
 */
async function extractPhpInfo(dirPath, info) {
  const composerPath = path.join(dirPath, "composer.json");
  const content = await fs.readFile(composerPath, "utf8");
  const composer = JSON.parse(content);

  info.name = composer.name;
  info.description = composer.description;

  const deps = { ...composer.require, ...composer["require-dev"] };

  if (deps["laravel/framework"]) {
    info.frameworks.push("laravel");
    if (deps["inertiajs/inertia-laravel"]) info.techStack.push("inertia");
    if (deps["livewire/livewire"]) info.techStack.push("livewire");
  } else if (deps["symfony/framework-bundle"]) {
    info.frameworks.push("symfony");
  } else if (deps["codeigniter4/framework"]) {
    info.frameworks.push("codeigniter");
  } else if (deps["slim/slim"]) {
    info.frameworks.push("slim");
  } else if (deps["wordpress"]) {
    info.frameworks.push("wordpress");
  }
}

/**
 * Extract Dart/Flutter project info
 */
async function extractDartInfo(dirPath, info) {
  const pubspecPath = path.join(dirPath, "pubspec.yaml");
  const content = await fs.readFile(pubspecPath, "utf8");

  // Parse name and description from YAML (simple parsing)
  const nameMatch = content.match(/^name:\s*(.+)$/m);
  const descMatch = content.match(/^description:\s*(.+)$/m);
  if (nameMatch) info.name = nameMatch[1].trim();
  if (descMatch) info.description = descMatch[1].trim().replace(/^['"]|['"]$/g, "");

  // Detect Flutter vs pure Dart
  if (content.includes("flutter:") || content.includes("flutter_test:")) {
    info.frameworks.push("flutter");

    // Flutter platforms
    const hasAndroid = await exists(path.join(dirPath, "android"));
    const hasIos = await exists(path.join(dirPath, "ios"));
    const hasWeb = await exists(path.join(dirPath, "web"));
    const hasWindows = await exists(path.join(dirPath, "windows"));
    const hasMacos = await exists(path.join(dirPath, "macos"));
    const hasLinux = await exists(path.join(dirPath, "linux"));

    if (hasAndroid) info.techStack.push("android");
    if (hasIos) info.techStack.push("ios");
    if (hasWeb) info.techStack.push("web");
    if (hasWindows) info.techStack.push("windows");
    if (hasMacos) info.techStack.push("macos");
    if (hasLinux) info.techStack.push("linux");
  } else {
    info.frameworks.push("dart");
  }

  // State management
  if (content.includes("flutter_bloc") || content.includes("bloc:")) {
    info.techStack.push("bloc");
  }
  if (content.includes("provider:")) {
    info.techStack.push("provider");
  }
  if (content.includes("riverpod") || content.includes("flutter_riverpod")) {
    info.techStack.push("riverpod");
  }
  if (content.includes("get:") || content.includes("getx")) {
    info.techStack.push("getx");
  }
  if (content.includes("mobx")) {
    info.techStack.push("mobx");
  }

  // Navigation
  if (content.includes("go_router")) {
    info.techStack.push("go_router");
  }
  if (content.includes("auto_route")) {
    info.techStack.push("auto_route");
  }

  // Firebase
  if (content.includes("firebase_core") || content.includes("firebase_")) {
    info.techStack.push("firebase");
  }

  // Database
  if (content.includes("sqflite")) {
    info.techStack.push("sqflite");
  }
  if (content.includes("hive:") || content.includes("hive_flutter")) {
    info.techStack.push("hive");
  }
  if (content.includes("drift") || content.includes("moor")) {
    info.techStack.push("drift");
  }
  if (content.includes("isar")) {
    info.techStack.push("isar");
  }

  // Networking
  if (content.includes("dio:")) {
    info.techStack.push("dio");
  }
  if (content.includes("http:")) {
    info.techStack.push("http");
  }

  // Code generation
  if (content.includes("freezed") || content.includes("freezed_annotation")) {
    info.techStack.push("freezed");
  }
  if (content.includes("json_serializable")) {
    info.techStack.push("json_serializable");
  }

  // Testing
  if (content.includes("mockito")) {
    info.techStack.push("mockito");
  }
  if (content.includes("integration_test")) {
    info.techStack.push("integration_test");
  }
}

/**
 * Recommend IDE based on project type, frameworks, and tags
 */
function recommendIde(type, frameworks = [], tags = []) {
  const allIndicators = [...frameworks, ...tags, type].map(s => s?.toLowerCase());

  // Android projects → Android Studio
  if (allIndicators.includes("android") || allIndicators.includes("flutter")) {
    return "android-studio";
  }

  // C#/.NET projects → Visual Studio (but Rider is also popular)
  if (type === "csharp" || type === "fsharp" || allIndicators.includes("dotnet")) {
    return "visual-studio";
  }

  // Java/Kotlin projects → IntelliJ IDEA
  if (type === "java" || type === "kotlin" || allIndicators.includes("spring-boot")) {
    return "intellij";
  }

  // Python projects → PyCharm
  if (type === "python" || allIndicators.includes("django") || allIndicators.includes("fastapi")) {
    return "pycharm";
  }

  // Everything else → VS Code (most versatile)
  return "vscode";
}

/**
 * Generate tags based on detected types
 */
function generateTags(detectedTypes) {
  const tags = new Set();

  for (const detected of detectedTypes) {
    switch (detected.type) {
      case "node":
        tags.add("javascript");
        break;
      case "rust":
        tags.add("rust");
        break;
      case "go":
        tags.add("go");
        break;
      case "python":
        tags.add("python");
        break;
      case "java":
        tags.add("java");
        break;
      case "kotlin":
        tags.add("kotlin");
        break;
      case "csharp":
        tags.add("csharp");
        break;
      case "fsharp":
        tags.add("fsharp");
        break;
      case "php":
        tags.add("php");
        break;
      case "ruby":
        tags.add("ruby");
        break;
      case "dart":
        tags.add("dart");
        break;
    }
  }

  return Array.from(tags);
}

/**
 * Scan a directory for projects
 * @param {string} rootPath - The root directory to scan
 * @param {object} options - Scan options
 * @param {number} options.maxDepth - Maximum depth to scan (default: 3)
 * @param {function} options.onProgress - Progress callback
 * @returns {Promise<Array>} - Array of detected projects
 */
export async function scanFolderForProjects(rootPath, options = {}) {
  const { maxDepth = 3, onProgress } = options;
  const projects = [];
  const scannedPaths = new Set();

  log.info(`[FolderScanner] Starting scan of: ${rootPath} (maxDepth: ${maxDepth})`);

  async function scanDirectory(dirPath, depth) {
    if (depth > maxDepth) return;
    if (scannedPaths.has(dirPath)) return;
    scannedPaths.add(dirPath);

    // Check if this directory is a project
    const project = await detectProject(dirPath);
    if (project && project.markers.some((m) => m !== ".git")) {
      // Found a project (with more than just .git)
      projects.push(project);
      log.debug(`[FolderScanner] Found project: ${project.name} at ${dirPath}`);

      if (onProgress) {
        onProgress({ type: "found", project, total: projects.length });
      }

      // Don't scan subdirectories of detected projects (they're usually not separate projects)
      return;
    }

    // Scan subdirectories
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (SKIP_FOLDERS.has(entry.name)) continue;
        if (entry.name.startsWith(".")) continue;

        const subPath = path.join(dirPath, entry.name);

        if (onProgress) {
          onProgress({ type: "scanning", path: subPath, total: projects.length });
        }

        await scanDirectory(subPath, depth + 1);
      }
    } catch (error) {
      // Permission denied or other errors
      log.debug(`[FolderScanner] Could not read directory: ${dirPath} - ${error.message}`);
    }
  }

  await scanDirectory(rootPath, 0);

  log.info(`[FolderScanner] Scan complete. Found ${projects.length} projects.`);
  return projects;
}

/**
 * Quick check if a single path is a project
 */
export async function isProject(dirPath) {
  const project = await detectProject(dirPath);
  return project !== null;
}

/**
 * Detect project info from a single path
 */
export async function detectProjectInfo(dirPath) {
  return await detectProject(dirPath);
}
