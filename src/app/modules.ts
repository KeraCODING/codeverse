import type { ComponentType } from "react";
import type { IconName } from "../ui/Icon";

export type ModuleStatus = "done" | "inProgress" | "notStarted";

export interface ModuleDef {
  id: string;
  icon: IconName;
  group: "overview" | "learn" | "labs" | "practice" | "tools" | "workspace" | "system";
  phase: number;
  status: ModuleStatus;
  /** Present only for implemented modules. Each is a separate lazy chunk. */
  load?: () => Promise<{ default: ComponentType }>;
  hidden?: boolean; // reachable by route, not listed in the sidebar
}

// Single source of truth for navigation and the status overview.
// Adding a module = one entry here + a folder under src/modules.
export const MODULES: ModuleDef[] = [
  { id: "dashboard", icon: "home", group: "overview", phase: 1, status: "done", load: () => import("../modules/dashboard/Dashboard") },
  { id: "progress", icon: "chart", group: "overview", phase: 2, status: "done", load: () => import("../modules/progress/ProgressPage") },
  { id: "roadmap", icon: "route", group: "overview", phase: 5, status: "done", load: () => import("../modules/roadmap/RoadmapPage") },

  { id: "lessons", icon: "book", group: "learn", phase: 2, status: "done", load: () => import("../modules/lessons/LessonsPage") },
  { id: "languages", icon: "code", group: "learn", phase: 2, status: "done", load: () => import("../modules/languages/LanguagesPage") },
  { id: "fields", icon: "layers", group: "learn", phase: 2, status: "done", load: () => import("../modules/fields/FieldsPage") },
  { id: "frameworks", icon: "box", group: "learn", phase: 2, status: "done", load: () => import("../modules/frameworks/FrameworksPage") },
  { id: "interactive", icon: "play", group: "learn", phase: 4, status: "done", load: () => import("../modules/interactive/InteractivePage") },
  { id: "visual", icon: "eye", group: "learn", phase: 4, status: "done", load: () => import("../modules/visual/VisualPage") },
  { id: "flashcards", icon: "cards", group: "learn", phase: 5, status: "done", load: () => import("../modules/flashcards/FlashcardsPage") },
  { id: "cheatsheets", icon: "doc", group: "learn", phase: 5, status: "done", load: () => import("../modules/cheatsheets/CheatSheetsPage") },
  { id: "security", icon: "shield", group: "learn", phase: 8, status: "done", load: () => import("../modules/security/SecurityPage") },

  // ---- visual labs ----
  { id: "algoviz", icon: "chart", group: "labs", phase: 9, status: "done", load: () => import("../modules/algoviz/AlgoVizPage") },
  { id: "animations", icon: "play", group: "labs", phase: 9, status: "done", load: () => import("../modules/animations/AnimationsPage") },
  { id: "compiler", icon: "code", group: "labs", phase: 9, status: "done", load: () => import("../modules/compiler/CompilerPage") },
  { id: "browser", icon: "globe", group: "labs", phase: 9, status: "done", load: () => import("../modules/browser/BrowserPage") },
  { id: "knowledge", icon: "graph", group: "labs", phase: 9, status: "done", load: () => import("../modules/knowledge/KnowledgePage") },
  { id: "galaxy", icon: "spark", group: "labs", phase: 9, status: "done", load: () => import("../modules/knowledge/GalaxyPage") },
  { id: "archviz", icon: "folder", group: "labs", phase: 9, status: "done", load: () => import("../modules/archviz/ArchVizPage") },
  { id: "archbuilder", icon: "box", group: "labs", phase: 9, status: "done", load: () => import("../modules/archbuilder/ArchBuilderPage") },
  { id: "mathphys", icon: "bolt", group: "labs", phase: 9, status: "done", load: () => import("../modules/mathphys/MathPhysPage") },
  { id: "netsim", icon: "globe", group: "labs", phase: 12, status: "done", load: () => import("../modules/netsim/NetSimPage") },
  // LABS_PLACEHOLDER
  // ---- practice & simulation ----
  { id: "codereading", icon: "eye", group: "practice", phase: 9, status: "done", load: () => import("../modules/training/CodeReadingPage") },
  { id: "breakcode", icon: "alert", group: "practice", phase: 9, status: "done", load: () => import("../modules/training/BreakCodePage") },
  { id: "whatif", icon: "columns", group: "practice", phase: 9, status: "done", load: () => import("../modules/training/WhatIfPage") },
  { id: "dbstudio", icon: "layers", group: "practice", phase: 9, status: "done", load: () => import("../modules/dbstudio/DbStudioPage") },
  { id: "apistudio", icon: "bolt", group: "practice", phase: 9, status: "done", load: () => import("../modules/apistudio/ApiStudioPage") },
  { id: "company", icon: "users", group: "practice", phase: 9, status: "done", load: () => import("../modules/company/CompanyPage") },
  { id: "incidents", icon: "alert", group: "practice", phase: 9, status: "done", load: () => import("../modules/incidents/IncidentsPage") },
  // PRACTICE_PLACEHOLDER

  { id: "studio", icon: "code", group: "tools", phase: 11, status: "done", load: () => import("../modules/studio/StudioPage") },
  { id: "factory", icon: "box", group: "tools", phase: 11, status: "done", load: () => import("../modules/factory/FactoryPage") },
  { id: "devtools", icon: "terminal", group: "tools", phase: 10, status: "done", load: () => import("../modules/devtools/DevToolsPage") },
  { id: "utilities", icon: "tool", group: "tools", phase: 11, status: "done", load: () => import("../modules/utilities/UtilitiesPage") },
  { id: "ghostlab", icon: "shield", group: "tools", phase: 11, status: "done", load: () => import("../modules/ghostlab/GhostLabPage") },
  { id: "craft", icon: "layers", group: "tools", phase: 11, status: "done", load: () => import("../modules/craft/CraftPage") },
  { id: "agents", icon: "users", group: "tools", phase: 12, status: "done", load: () => import("../modules/agents/AgentsPage") },
  { id: "observatory", icon: "eye", group: "tools", phase: 12, status: "done", load: () => import("../modules/agents/ObservatoryPage") },
  { id: "contracts", icon: "columns", group: "tools", phase: 12, status: "done", load: () => import("../modules/contracts/ContractRadarPage") },
  { id: "journey", icon: "route", group: "tools", phase: 12, status: "done", load: () => import("../modules/journey/DataJourneyPage") },
  { id: "upgrades", icon: "arrow", group: "tools", phase: 12, status: "done", load: () => import("../modules/upgrades/UpgradeTheaterPage") },
  { id: "docsvault", icon: "book", group: "workspace", phase: 12, status: "done", load: () => import("../modules/docsvault/DocsVaultPage") },
  { id: "timeline", icon: "clock", group: "workspace", phase: 11, status: "done", load: () => import("../modules/timeline/TimelinePage") },
  { id: "aicenter", icon: "gauge", group: "tools", phase: 10, status: "done", load: () => import("../modules/aicenter/AiCenterPage") },
  { id: "explain", icon: "spark", group: "tools", phase: 3, status: "done", load: () => import("../modules/explain/ExplainPage") },
  { id: "search", icon: "search", group: "tools", phase: 3, status: "done", load: () => import("../modules/search/SearchPage") },
  { id: "errors", icon: "alert", group: "tools", phase: 3, status: "done", load: () => import("../modules/errors/ErrorsPage") },
  { id: "compare", icon: "columns", group: "tools", phase: 3, status: "done", load: () => import("../modules/compare/ComparePage") },
  { id: "codelab", icon: "terminal", group: "tools", phase: 4, status: "done", load: () => import("../modules/codelab/CodeLabPage") },
  { id: "git", icon: "branch", group: "tools", phase: 6, status: "done", load: () => import("../modules/git/GitPage") },
  { id: "gitviz", icon: "graph", group: "tools", phase: 6, status: "done", load: () => import("../modules/gitviz/GitVizPage") },

  { id: "projects", icon: "folder", group: "workspace", phase: 6, status: "done", load: () => import("../modules/projects/ProjectsPage") },
  { id: "workspace", icon: "users", group: "workspace", phase: 7, status: "done", load: () => import("../modules/team/TeamPage") },
  { id: "notes", icon: "note", group: "workspace", phase: 5, status: "done", load: () => import("../modules/notes/NotesPage") },
  { id: "library", icon: "bookmark", group: "workspace", phase: 5, status: "done", load: () => import("../modules/library/LibraryPage") },

  { id: "themes", icon: "palette", group: "system", phase: 11, status: "done", load: () => import("../modules/themes/ThemesPage") },
  { id: "settings", icon: "gear", group: "system", phase: 1, status: "done", load: () => import("../modules/settings/SettingsPage") },
  { id: "statematrix", icon: "gauge", group: "system", phase: 12, status: "done", load: () => import("../modules/statematrix/StateMatrixPage") },
  { id: "blackbox", icon: "box", group: "system", phase: 12, status: "done", load: () => import("../modules/blackbox/BlackboxPage") },
  { id: "diagnostics", icon: "gauge", group: "system", phase: 1, status: "done", load: () => import("../modules/diagnostics/DiagnosticsPage") },
];

export const GROUPS = ["overview", "learn", "labs", "practice", "tools", "workspace", "system"] as const;

export const findModule = (id: string) => MODULES.find((m) => m.id === id);
