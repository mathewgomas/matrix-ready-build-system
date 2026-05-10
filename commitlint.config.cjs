module.exports = {
  extends: ["@commitlint/config-conventional"],

  rules: {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "docs", "ci", "chore", "build", "release"]
    ],

    "scope-enum": [
      2,
      "always",
      [
        "auth",
        "rbac",
        "audits",
        "core",
        "backend",
        "workflows",
        "control-api",
        "accounts",
        "ci",
        "build",
        "release",
        "docs"
      ]
    ],

    "subject-empty": [2, "never"],
    "type-case": [2, "always", "lower-case"]
  }
};
