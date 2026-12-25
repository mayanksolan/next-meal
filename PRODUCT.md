# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

The user chose a website with an icon on the Android home screen, instead of an Android app. It is an installable website (PWA), designed for a phone, used mainly in Chrome on Android. Built with React and Vite, in JavaScript (converted from plain JavaScript on 24 December 2026, for easier maintenance). It builds to plain files, so any static host can serve it; no server is needed. `src/logic` holds the rules with no screen code, `src/state` the saved data and the conversation, and `src/screens`, `src/components` and `src/sheets` what is drawn. Hosted free on GitHub Pages from a public repo. Firebase handles Google sign-in, the shared family list and offline sync (chosen by the user on 24 December 2026 over a Google Sheet, so other families can use it too). Until `src/firebase.js` names a project, there is no sign-in and meals stay in the browser on one device. `firestore.rules` decides who sees what; `src/logic/shared.js` explains how a family is stored. The suggestion rules are kept separate from the screens, so they could be reused if an Android app is wanted later.

## Users

One North Indian household deciding together, usually out loud in the living room, what to cook. Any family member may ask. A cook comes Monday to Saturday, makes lunch, and sometimes makes breakfast (today's or the next day's).

## Product Purpose

Families forget dishes they love and repeat the usual ones. The app remembers what was cooked and when, and answers one question: what is due? Success: loved dishes come back regularly, and deciding takes seconds.

## Positioning

It works only from this family's own dishes and what they actually cooked. It is not a recipe app.

## Operating Context

- Opened by tapping the home screen icon. One tap on the microphone starts listening at once; the suggestion is shown, not read out (the user's choice, 24 December). Answers after that are spoken.
- A website cannot speak before the first tap. Opening it with "Hey Google" is not promised.
- Voice needs the microphone permission (asked once) and, in Chrome, normally an internet connection. Without either, everything still works by touch.
- Lunch is one dal and one sabji, Monday to Saturday, including on lauki chana dal days. A dish marked "Full lunch", such as saag with makke ki roti, comes on its own. Dinner is leftovers or something special.
- Sunday is unplanned. The app stays quiet unless asked.
- The cook gets a short spoken summary: today's dishes, tomorrow's breakfast, what to soak.

## Capabilities and Constraints

Rules decide what is suggested, never what may be logged. Any dish can be logged on any day and for any meal. Parathas are suggested for breakfast only; for lunch or dinner a person chooses them, and at lunch they need no dal or sabji.

- Each dish has: meal, role, rhythm, season, soak need, main ingredient, can-be-made-ahead, other names.
- Rank by days since last cooked against rhythm. Overdue first.
- Saturday turn: rajma, chole, kaale chane, dal makhani, kadhi. Longest ago first. Suggested only on Saturdays; making one on a weekday moves it to the back.
- Similar dishes are not suggested on consecutive days (aloo sabjis, baingan, paneer, moong/masoor).
- Bought vegetables lift their dishes until cooked or marked finished. Faster-spoiling ones first.
- Any meal can be marked as eaten out or food delivered, before or after it. Nothing is suggested for it, and dishes that were due stay due.
- Leftover day: skip the lunch suggestion, keep those dishes due, offer a make-ahead breakfast.
- After lunch is logged, talk about the next day.
- If a dish needs soaking and was not soaked, offer it for tomorrow.
- Winter dishes run November to February and rise near the end of the season.
- Removed dishes are hidden, not deleted.
- The household routine is stored as settings, not fixed in the logic.

Anyone in a family can add people; only the person who started it can remove others. Nobody outside a family can see it. Later: settings for the household routine. Left out: Android app, home screen widget (a website cannot provide one), speaker integration, push notifications, voting, recipes, shopping list.

## Screens agreed with the user

Mockups: "Your mix" on the Next Meal mockups canvas.

- Today: tear-off page with lunch, a breakfast line that can be accepted, swapped, or said or typed. Everything is about today until 5 pm, saved or not, and about the next day after that (the family does not discuss tomorrow earlier), buttons to add a dish and add family, and the days around today below (three before, today across the middle, three after).
- Week: Monday to Sunday in large text, with buttons for the week before and after. Future weeks are forecasts that rearrange, except dishes a person pinned to a day.
- Month (called Cooked in the mockups): full month calendar with breakfast below a line in each day, also opened from Today and Week. Tapping a day opens its week in large text.
- Dishes: all dishes, longest wait first, overdue ones marked.
- Talking: the spoken suggestion, and what can be said back.
- Settings: the family (who is in it, add someone by Google email, send the link, sign out) and the colour theme.
- Welcome: sign in with Google, then open a family that added you or start a new one. A new family begins with the meals on that phone.

## Colour themes

- Default, chosen by the user: green and turmeric. Turmeric means "tap here"; terracotta means overdue.
- Each person picks a theme for their own phone. It is not shared with the family.
- Themes offered: green and turmeric, green and red, navy and turmeric, maroon and marigold. No free colour picker, so text always stays readable.
- Every theme sets the same named colours (main, accent, overdue, light, line, text), so screens never fix a colour directly.

## Dishes (35)

| Group | Dishes |
|---|---|
| Dal, weekly | arhar dal, kali masoor, lauki chana dal, green moong dal, moong masoor dal, sab dal (mixed dal) |
| Dal, every 2 weeks | lobiya |
| Dal, Saturday turn | rajma, chole, kaale chane, dal makhani, kadhi |
| Sabji, weekly | shimla mirch aloo, gobi aloo, baingan aloo, beans aloo, baingan bharta |
| Sabji, alternating | kadhai paneer, paneer bhurji |
| Breakfast, sometimes lunch or dinner, every 2 weeks (rhythm assumed) | aloo pyaaz paratha, gobi paratha, aloo gobi paratha |
| Special | shahi paneer (weekly) |
| Winter | saag with makke ki roti (full lunch), gajar ka halwa (sweet) |
| Breakfast | moong dal chilla, avocado toast, upma, poha, jawein veg, jawein aloo pyaaz, aloo or aloo gobi sandwich, bread pakoda |
| Breakfast, weekend | sooji halwa, poori aloo |

Assumptions to confirm: shahi paneer is once a week; jawein is vermicelli; new sabjis are weekly; winter dishes about every 2 weeks.

## Brand Commitments

Name: Next Meal. Tagline: Aaj kya banega? Both chosen by the user. The tagline can also be the spoken greeting. Dish names stay in the family's own words (sab dal, not mixed dal).

## Evidence on Hand

The dish list above. No cooking history exists yet, so any dates in mockups are samples.

## Accessibility & Inclusion

Used by all ages. Text must be readable at arm's length and every voice action must also work by touch.
