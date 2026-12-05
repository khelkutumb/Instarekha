import "@testing-library/jest-dom/vitest";

if (typeof File !== "undefined" && !File.prototype.text) {
  Object.defineProperty(File.prototype, "text", {
    configurable: true,
    value: function(this: File): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    },
  });
}
