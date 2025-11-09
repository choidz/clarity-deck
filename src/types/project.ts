export interface Project {
  id: string;
  name: string;
  description: string;
  tags: string[];
  path: string;
  pinned: boolean;
  createdAt: Date;
}
