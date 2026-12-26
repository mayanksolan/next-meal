# Next Meal

"Aaj kya banega?" A family's dishes and meals on every phone, with a suggestion for the next lunch and breakfast. It works by touch and by voice, in English, Hindi and Hinglish.

```bash
npm install
```

```bash
npm start
```

Then open http://127.0.0.1:8792.

## Checks

`npm run check` runs all of these. GitHub runs them on every push, and the site goes online only when they pass.

- `npm run lint`: ESLint, for mistakes in the code, in React and in accessibility.
- `npm run format:check`: Prettier, for one tidy layout. `npm run format` fixes it.
- `npm test`: the rules, the conversation, the languages and family sharing.
- `npm run build`: makes the version that goes online.

`npm run test:privacy` checks who can read and change a family's meals. It needs Java and the Firebase tools, so it is separate here, but GitHub always runs it.

## Going online, and going back

A push to `main` goes online by itself once every check passes. Watch it under Actions on GitHub.

To undo a release, take back its commit and push. The site returns to how it was in a few minutes:

```bash
git revert --no-edit HEAD
```

```bash
git push
```

`firestore.rules` is not part of a release. After changing it, paste it in the Firebase console, and paste the older one to go back.

## Backups

Firebase's free plan keeps no backups. In Settings, "Save a copy" downloads the family's dishes and meals as a file, and "Put a copy back" checks such a file and replaces what is there, for the whole family. Do not add these files to this repository: it is public.

## Where things are

- `src/logic/`: the rules, with no screens and no saving. `rules.js` picks the dishes, `understand.js` reads what someone said, and `lang.js` handles the three languages.
- `src/state/`: what is on this phone, and keeping it. `store.js` holds the meals, `family.js` handles sign-in and sharing, and `voice.js` speaks and listens.
- `src/state/talk/`: the conversation, one file for each job. `index.js` is where it starts.
- `src/screens/`, `src/sheets/` and `src/components/`: what people see.
- `firestore.rules`: who may read, change and delete a family's records.
- `public/sw.js`: the offline copy. The build fills in its version and files, so keep `'__VERSION__'` and `['__FILES__']` as they are.
