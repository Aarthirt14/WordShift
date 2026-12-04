# WordShift

A daily Reddit word ladder. Change exactly one letter, keeping every intermediate word in the curated English vocabulary. Invalid words, repeated words, changes in length and multi-letter jumps are rejected in both client and ranked server validation.

## Windows setup
Register the Bare app named wordshift and complete its authentication command if not already done. Then clone this repository to a new directory (not the generated template directory):

```powershell
cd $HOME
git clone https://github.com/Aarthirt14/WordShift.git WordShift-Game
cd WordShift-Game
npm install
npm test
npm run build
npm run playtest
```

Use the URL printed by Devvit. Use Node 24 or later as required by the CLI. If you already have a designated test subreddit, add its name under dev.subreddit in devvit.json.

## Moderator controls
Use the subreddit menu to publish today's challenge manually. It creates one game post and four comments with the same daily puzzles, one per difficulty. Once tested, enable daily posts using the menu; the cron runs at midnight UTC. Disable it from the corresponding menu. Disabled by default. No unsolicited comments, automated voting or activity outside the installation.

## Release checklist
The dictionary is a limited curated list, not a comprehensive dictionary; valid English words may be absent. Expand and editorially review it before launch. Verify dependency install, actual build, ranked gameplay and score persistence, moderator menu, comment permissions and scheduler execution. Duplicate publishing is blocked per community/day; partial publishing failures require moderator review. Concurrent best-score writes are not atomic. Server validation prevents illegal paths but cannot distinguish a human from a solver. No paid features, streaks, achievements or multiplayer yet.

## Privacy draft
Ranked runs store temporary Reddit user IDs and challenge metadata for up to one hour. Leaderboards display Reddit usernames and scores; automated retention and deletion are not implemented. Before public release, establish a retention/deletion policy and support process. No camera, advertising or external analytics.

Do not publish before testing in Reddit.