# Next Meal: tasks

The agreed plan, rules, dishes and colours are in PRODUCT.md. Approved mockups are in `mockups/` (open `all-screens.html`), with every option we looked at here: https://claude.ai/artifact/AvNvVcec8FqQ9ot9fhHw3X

Run `npm install` once, then `npm start`, and open http://localhost:8792. Run the checks with `npm test`. The privacy tests (`npm run test:privacy`) need Java, so GitHub runs them on every push. `npm run build` makes the files to put online, in `dist/`.

## Done (23 December 2026)

- [x] Plan, design, colours, name and tagline
- [x] Suggestion rules, with tests
- [x] Understanding spoken requests, tested with typed sentences only
- [x] Screens: Today, Week, Cooked, Dishes, Colours, Talking
- [x] Home screen icon and offline use (offline checked on the Mac)
- [x] Calendar fills the screen; tab icons line up (24 December)
- [x] Add a dish by voice: name, kind, how often, soaking (24 December; tested with typed sentences only)
- [x] Month tab, full lunches (saag with makke ki roti), parathas for breakfast, lunch or dinner (24 December)
- [x] Project on GitHub (24 December)
- [x] Breakfast suggestion on Today and in the calendar (24 December)
- [x] Eating out and food delivered, for any meal (24 December)
- [x] Converted to React; same screens and behaviour (24 December)
- [x] Online at https://mayanksolan.github.io/next-meal/ with GitHub Pages; the repo is public (24 December). Every push to main that passes the tests goes live

## Next

- [ ] Test with real voices in Chrome; note dish names it mishears
- [ ] Add last week's meals
- [ ] Test on an Android phone in Chrome: voice, icon, offline
- [ ] Family sharing (branch `feat/family-sharing`): built and tested with Google's Firestore emulator. Left:
  - [ ] The user creates the Firebase project: Google sign-in on, Firestore on (Mumbai, `asia-south1`), web app added, `firestore.rules` pasted in and published, `mayanksolan.github.io` and `localhost` allowed for sign-in
  - [ ] Put the project's settings in `src/firebase.js`
  - [ ] Try real sign-in, two phones and offline, then merge into main

## Later

- [ ] Screen for changing the household routine (cook days, Saturday turn, winter months)
- [ ] Setup for other households
- [ ] Discuss paid features

## To confirm with the user

- Shahi paneer once a week; jawein means vermicelli; new sabjis weekly; winter dishes about every 2 weeks
- Parathas every 2 weeks
- Quick dishes: moong masoor, shimla mirch aloo, paneer bhurji, avocado toast, upma, poha
