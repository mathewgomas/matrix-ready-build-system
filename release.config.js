export default {
  branches: [
    'main',
    { name: 'develop', prerelease: 'beta' },
    { name: 'next', prerelease: 'alpha' }
  ],

  plugins: [
    /**
     * 1. Decide version bump
     */
    [
      '@semantic-release/commit-analyzer',
      {
        preset: 'conventionalcommits',
        releaseRules: [
          { type: 'feat', release: 'minor' },
          { type: 'fix', release: 'patch' },
          { type: 'perf', release: 'patch' },

          { type: 'refactor', release: false },
          { type: 'chore', release: false },
          { type: 'docs', release: false },
          { type: 'test', release: false },
          { type: 'ci', release: false },
          { type: 'style', release: false }
        ]
      }
    ],

    /**
     * 2. Generate release notes sections
     */
    [
      '@semantic-release/release-notes-generator',
      {
        preset: 'conventionalcommits',
        presetConfig: {
          types: [
            { type: 'feat', section: '🚀 Features' },
            { type: 'fix', section: '🐛 Bug Fixes' },
            { type: 'perf', section: '⚡ Performance' },

            { type: 'refactor', section: '🧰 Maintenance' },
            { type: 'chore', section: '🧰 Maintenance' },
            { type: 'ci', section: '🧰 Maintenance' },

            { type: 'docs', hidden: true },
            { type: 'test', hidden: true },
            { type: 'style', hidden: true }
          ]
        }
      }
    ],

    /**
     * 3. Write CHANGELOG.md
     */
    '@semantic-release/changelog',

    /**
     * 4. Commit CHANGELOG.md back to the repo
     */
    [
      '@semantic-release/git',
      {
        assets: ['CHANGELOG.md'],
        message:
          'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}'
      }
    ],

    /**
     * 5. Publish GitHub Release
     */
    '@semantic-release/github'
  ]
};
