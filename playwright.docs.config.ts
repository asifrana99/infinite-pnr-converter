import base from "./playwright.config";

/** Generates documentation screenshots (not a test suite). */
const docsConfig = { ...base, testDir: "docs-screenshots", projects: [{ name: "docs" }] };
export default docsConfig;
