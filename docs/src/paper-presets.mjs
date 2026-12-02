import { StudioError } from "./localization.mjs?v=1419425949dd";

export const PAPER_PRESETS = new Map([
  ["paper-dot-grid.png", {
    labelKey: "paper.dotGrid",
    digest: "f6102bc49bd0d36a55ecb66cc8d21ee9c2629b2960aed319e3579bc0b0ae82bc"
  }],
  ["paper-fine-grain.png", {
    labelKey: "paper.fineGrain",
    digest: "fd02d5af7a84a36fd6dcad549c3be55d353812334999a27a74f5d57ed7c05609"
  }],
  ["paper-xuan-fibers.png", {
    labelKey: "paper.xuanFibers",
    digest: "45f26664052c5c9d91a24cb95d4acbb4017615434fb8bed281867b0f2a01a86e"
  }],
  ["paper-kraft.png", {
    labelKey: "paper.kraft",
    digest: "d894d61a0c3fad8fc7ae48e581d901623ffa23d910abb656595da41242870441"
  }]
]);

export async function fetchPaperPreset(filename) {
  const url = new URL("../assets/paper/" + filename, import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw new StudioError("error.paperPreset");
  return new File([await response.blob()], filename, { type: "image/png" });
}

// Match the bundled bytes so a custom image with the same name stays a custom image.
export async function identifyPaperPreset(file) {
  const preset = PAPER_PRESETS.get(file.name);
  if (!preset) return null;
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  const digest = Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
  return digest === preset.digest ? file.name : null;
}
