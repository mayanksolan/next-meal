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
- [x] Google sign-in and shared family lists with Firebase, project `next-meal-94381` (24 December). Privacy rules tested with Google's emulator; the user has signed in for real. Changes to `firestore.rules` must also be pasted into the Firebase console
- [x] The mic works on the user's phone; a box to type in when it does not (24 December)
- [x] Hindi, Hinglish or English, chosen on each phone (24 December). Hinglish is the Hindi text in English letters (`src/logic/hinglish.js` holds the spellings) and is spoken as Hindi. Texts are pairs, `tr('English', 'हिन्दी')`; Hindi speech is understood in `src/logic/hindi.js`, mixed Hindi and English too
- [x] Adding a dish asks if it is a full meal on its own (24 December)
- [x] "Add a new dish" on Today. Adding a dish starts with typing and never speaks; a mic beside the name fills the form from one sentence (25 December; mic tested with a pretend one only)
- [x] A gear icon for Settings, on Today and Dishes, and "Add family" on Today, which opens the family list by itself (25 December). "Send the link" adds the email that is typed first
- [x] Today shows three days before and after today in bigger boxes, instead of two full weeks (25 December)
- [x] Today moves on to tomorrow at 5 pm, not when lunch is saved; breakfast can be said, typed or picked (25 December)
- [x] Code checks like Clutchwork's: formatter, linter and tests before every release, a crash page, smaller files (26 December)
- [x] Settings can save a copy of the dishes and meals and put one back; the person who started a family can delete it (26 December). Deleting needs the new `firestore.rules` pasted in the Firebase console

## Next

- [ ] Try the Hindi voice and Hindi listening on a real phone, and have a Hindi speaker read the wording
- [ ] Test with real voices in Chrome; note dish names it mishears (24 December, on a phone: "lobia and tomato aloo" was not picked up; fixed, to be tried again. Then the mic flashed without hearing: tapping it while it was already listening made the phone drop both; fixed in a pretend phone, to be tried on the real one)
- [ ] Add last week's meals
- [ ] Test on an Android phone in Chrome: voice, icon, offline
- [ ] Try family sharing on two phones, and offline

## Later

- [ ] Screen for changing the household routine (cook days, Saturday turn, winter months)
- [ ] Setup for other households
- [ ] Discuss paid features

## To confirm with the user

- Shahi paneer once a week; jawein means vermicelli; new sabjis weekly; winter dishes about every 2 weeks
- Parathas every 2 weeks
- Quick dishes: moong masoor, shimla mirch aloo, paneer bhurji, avocado toast, upma, poha
