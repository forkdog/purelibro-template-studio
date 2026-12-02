import { StudioError } from "./localization.mjs?v=1419425949dd";
import { readPackage, writePackage } from "./archive.mjs?v=24a450daff71";

self.addEventListener("message", async ({ data }) => {
  try {
    if (data.action === "open") {
      self.postMessage({ result: await readPackage(data.input) });
    } else {
      const result = await writePackage(data.input);
      self.postMessage({ result }, [result.buffer]);
    }
  } catch (error) {
    const message = error instanceof StudioError
      ? { key: error.key, fieldKey: error.fieldKey } : { key: "error.archiveOperation" };
    self.postMessage({ error: message });
  }
});
