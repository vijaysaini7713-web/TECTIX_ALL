import type { Store } from "./types";

async function call(method: string, args: unknown[]) {
  const res = await fetch("/api/" + method, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args)
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error);
  return result;
}

export const localStore = new Proxy({} as Store, {
  get(_, method: string) {
    if (method === "access") return undefined;
    if (method === "uploadLogo") return (file: File) => new Promise((resolve, reject) => {
      if (file.size > 1500000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
        reject(new Error("Choose a PNG, JPEG or WebP under 1.5 MB."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    return (...args: unknown[]) => call(method, args);
  }
});
