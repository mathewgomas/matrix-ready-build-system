export default {
  branches: [
    "main",
    { name: "develop", prerelease: "beta" },
    { name: "next", prerelease: "alpha" }
  ],

  plugins: [
    /**
     * 1. Decide version bump
     */
    [
      "@semantic-release/commit-analyzer",
      {
        preset: "conventionalcommits",
        releaseRules: [
          { type: "feat", release: "minor" },
          { type: "fix", release: "patch" },
          { type: "perf", release: "patch" },

          { type: "refactor", release: false },
          { type: "chore", release: false },
          { type: "docs", release: false },
          { type: "test", release: false },
          { type: "ci", release: false },
          { type: "style", release: false }
        ]
      }
    ],

    /**
     * 2. Generate release notes
     */
    [
      "@semantic-release/release-notes-generator",
      {
        preset: "conventionalcommits"
      }
    ],

    /**
     * 3. Update CHANGELOG.md
     */
    [
      "@semantic-release/changelog",
      {
        changelogFile: "CHANGELOG.md"
      }
    ],

    /**
     * 4. Commit release artifacts
     */
    [
      "@semantic-release/git",
      {
        assets: [
          "CHANGELOG.md",
          "package.json",
          "package-lock.json"
        ],
        message:
          "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
      }
    ],

    /**
     * 5. Create GitHub Release
     */
    "@semantic-release/github"
  ]
};

