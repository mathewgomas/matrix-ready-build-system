export default {
  branches: [
    'main',
    { name: 'develop', prerelease: 'beta' },
    { name: 'next', prerelease: 'alpha' }
  ],
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',

    // ✅ Generate / update CHANGELOG.md
    '@semantic-release/changelog',

    // ✅ Commit CHANGELOG.md back to repo
    [
      '@semantic-release/git',
      {
        assets: ['CHANGELOG.md'],
        message: 'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}'
      }
    ],

    // ✅ Publish GitHub Release
    '@semantic-release/github'
  ]
};
