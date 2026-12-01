import { readPackage, writePackage } from "./archive.mjs?v=48ab14477475";

self.addEventListener("message", async ({ data }) => {
  try {
    if (data.action === "open") {
      self.postMessage({ result: await readPackage(data.input) });
    } else {
      const result = await writePackage(data.input);
      self.postMessage({ result }, [result.buffer]);
    }
  } catch (error) {
    self.postMessage({ error: error.message || "无法处理模板文件。" });
  }
});
