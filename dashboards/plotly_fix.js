if (typeof globalThis !== "undefined" && globalThis.process && globalThis.process.versions && !globalThis.process.versions.node) {
  delete globalThis.process.versions;
}
