export type IdeKey =
  | "vscode"
  | "intellij"
  | "webstorm"
  | "androidstudio"
  | "xcode"
  | "visualstudio"
  | "eclipse"
  | "rider"
  | "pycharm";

export interface IdeMeta {
  id: IdeKey;
  label: string;
  icon: string; // lucide icon name or fallback text
  description: string;
  command: string; // identifier for IPC handling
  color: string; // Brand color for IDE (tailwind class or hex)
  colorHex: string; // Hex color for gradients
}

export const IDE_LIST: IdeMeta[] = [
  {
    id: "vscode",
    label: "VS Code",
    icon: "code",
    description: "code <path> / open -a \"Visual Studio Code\"",
    command: "vscode",
    color: "sky",
    colorHex: "#007ACC",
  },
  {
    id: "intellij",
    label: "IntelliJ",
    icon: "book",
    description: "idea command line launcher",
    command: "intellij",
    color: "orange",
    colorHex: "#FE315D",
  },
  {
    id: "webstorm",
    label: "WebStorm",
    icon: "sparkles",
    description: "webstorm command line launcher",
    command: "webstorm",
    color: "cyan",
    colorHex: "#00CDD7",
  },
  {
    id: "androidstudio",
    label: "Android Studio",
    icon: "smartphone",
    description: "studio command line launcher",
    command: "androidstudio",
    color: "green",
    colorHex: "#3DDC84",
  },
  {
    id: "xcode",
    label: "Xcode",
    icon: "apple",
    description: "xed <path>",
    command: "xcode",
    color: "blue",
    colorHex: "#147EFB",
  },
  {
    id: "visualstudio",
    label: "Visual Studio",
    icon: "square",
    description: "devenv /command",
    command: "visualstudio",
    color: "violet",
    colorHex: "#8661C5",
  },
  {
    id: "eclipse",
    label: "Eclipse",
    icon: "layers",
    description: "eclipse -data <workspace>",
    command: "eclipse",
    color: "indigo",
    colorHex: "#2C2255",
  },
  {
    id: "rider",
    label: "Rider",
    icon: "cpu",
    description: "rider <path>",
    command: "rider",
    color: "rose",
    colorHex: "#C21325",
  },
  {
    id: "pycharm",
    label: "PyCharm",
    icon: "book-open",
    description: "pycharm <path>",
    command: "pycharm",
    color: "lime",
    colorHex: "#21D789",
  },
];

export const IDE_LABELS = IDE_LIST.reduce(
  (acc, ide) => {
    acc[ide.id] = ide.label;
    return acc;
  },
  {} as Record<IdeKey, string>
);

export const IDE_COLORS = IDE_LIST.reduce(
  (acc, ide) => {
    acc[ide.id] = { color: ide.color, hex: ide.colorHex };
    return acc;
  },
  {} as Record<IdeKey, { color: string; hex: string }>
);

export const getIdeColor = (ideKey: IdeKey | string | undefined): { color: string; hex: string } => {
  const key = (ideKey || "vscode") as IdeKey;
  return IDE_COLORS[key] || { color: "sky", hex: "#007ACC" };
};
