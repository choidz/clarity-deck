export interface ProjectStatus {
  scannedAt?: string;
  gitBranch?: string;
  gitDirty?: boolean;
  lastCommitDate?: string;
  dependencyOutdated?: boolean;
  dependencyTool?: string;
  dependencyDetails?: string;
}

export interface ProjectScript {
  id: string;
  name: string;
  command: string;
  workingDirectory?: string;
  favorite?: boolean;
}

import type { IdeKey } from "@/constants/ides";

export interface Project {
  id: string;
  name: string;
  description: string;
  tags: string[];
  path: string;
  pinned: boolean;
  createdAt: Date;
  status?: ProjectStatus;
  preferredIde?: IdeKey;
  note?: string;
  devScript?: string;
  scripts?: ProjectScript[];
  groupId?: string | null;
  sortOrder?: number;
}
