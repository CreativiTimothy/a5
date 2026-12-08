# A5
## Authors
Names: Timothy Nguyen

Emails: timotn14@uci.edu

Note: the README template uses the word "app" to mean the "website" OR "mobile app" you build for this project.

## Project Basics
__1. What framework(s) did you use?__

- Ionic (v9)
- Angular (v21)
- Capacitor (v9)
- Capacitor plugins:
- `@capacitor/preferences` (device storage) 
- `@capacitor/haptics` (vibration)

__2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.__

Requirements: Node.js 20 or newer (includes npm).

Browser:
Run these commands in a terminal at "a5\roulette-ruse"
1) `npm install` (one-time only)
2) `npm start`
3) Open http://localhost:4200
4) Use browser developer tools to test responsiveness.

Browser (alternative):
1) `npm install` (one-time only)
2) `npm install -g @ionic/cli` (one-time only)
3) `ionic serve` (opens http://localhost:8100 automatically)
4) Use browser developer tools to test responsiveness.

Native (Android, via Android Studio):
Run these commands in a terminal at "a5\roulette-ruse"

1) `npm install` (one-time only)
2) `npm install -g @ionic/cli` (one-time only)
3) `ionic build` (one-time only)
4) `npx cap add android` (one-time only)
5) `npx cap sync` (one-time only)
6) `npx cap open android`
7) Android Studio > "Run" (green arrow).

__3. How long, in hours, did it take you to complete this assignment?__

Total: ~29.5 hours
Planning rules/items: 2 hours
Setup/Learning: 6 hours
Implementation: 17 hours
Testing: 2 hours
Browser test: 30 minutes
Android emulator test: 30 minutes
Readme: 1 hour
Demo video: 30 minutes

__4. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.__

- IN4MATX 133 Slides (design principles, accessibility principles)
- Example project: https://travislindenreid.github.io/recentBirds (example project)

- Ionic documentation: https://ionicframework.com/docs
- Angular documentation:  https://angular.dev/guide
- Capacitor documentation: https://capacitorjs.com/docs

- Google Fonts: https://fonts.google.com/specimen/Rye
- Web Audio API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- Mozilla accessibility: https://developer.mozilla.org/en-US/docs/Web/Accessibility
- W3 WAI (Web Accessibility Initiative): https://www.w3.org/WAI
- Apple accessibility: https://developer.apple.com/design/human-interface-guidelines/
- Android accessibility: https://m3.material.io/get-started
- Color blind palette: https://jfly.uni-koeln.de/color/

- Generative AI: I asked conceptual queries such as "How do I do [this]", "Explain [this]", "Why is [this] not working?", "Why do I get this error, [error]?", and "Is this [output] reasonable?".

- Troubleshooting, StackOverflow: https://stackoverflow.com/

__5. What classmates or other individuals did you consult as part of this assignment? What did you discuss?__

I did not consult any other classmates or individuals.

## Requirements
### Overall
__6. How many assignment points do you believe you completed (replace the *'s with your numbers)?__

11.5/10
- 1/1 Styling
- 1/1 Re-used Component
- 1/1 Multiple pages
- 2/2 Interactivity
- 3/3 Advanced feature
- 2/1 Use of design/ accessibility principle (1 base + 1 bonus)
- 1.5/1 Overall compelling submission (1 base + 1 bonus)

### Part 1: Styling
__7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.__

**Color scheme:** custom casino-themed color combination of felt green (#14402c), burgundy (#8e1b2e) and brass gold (#c9a24a / #e0bb5f).

Bullets are red (live) or white (blank), with striped live bullets for color-blind accessibility mode.

There are also three themes (dark, light, high contrast)

**Font:** "Rye", a Google Fonts font that gives a western vibe. It is used on every heading, page title, tab label, button and pop-up title. Body text uses a readable system font.

**Other CSS:**
- 2px brass borders with rounded corners on every card, panel, pop-up, and button.
- `box-shadow` glows: on bullets, on the current player, and as raised button edges.
- Bullets drawn purely in CSS (a capsule plus a brass tip).
- `@keyframes` animations: a recoil shake on the player who gets shot, a full-screen muzzle flash, a pulsing border on the current player, and pop-in banners.

### Part 2: Basic features
In a couple of sentences each, describe your app's ...

__8. re-usable components.__

Six custom components are each used in many places:
- `app-page-header`: the header on all 6 pages, with an optional back button and extra buttons through `<ng-content>`.
- `app-player-card`: shown 2-4 times at the table, with HP hearts, status badges, and the player's items.
- `app-item-card`: one item, shown in three modes. "Chip" mode lists items on every player card. "Action" mode is the tappable item button in your hand. "Info" mode is the full description on the Rules page.
- `app-bullet-chip`: one bullet. Used for the gun, the revealed bullets, the Play page logo, and the Rules page examples.
- `app-dealer-log`: the dealer's comments.
- `app-setting-stepper`: the "− value +" control, used for all 7 number settings.

__9. pages.__

Four pages are in a bottom tab bar, and two are full-screen:
- **Play**: start Singleplayer or Multiplayer, or resume a saved game.
- **Rules**: how to play, with a jump-to-section menu and a glossary of all 12 items.
- **Records**: leaderboard, most-used items chart, and match history.
- **Settings**: all game, item, name, sound/vibration and display options.
- **Setup** (`/setup/:mode`): choose 2-4 seats, each human or bot, with names.
- **Game table** (`/game`): where the game is played.

__10. interactive feature(s).__

The whole game is interactive. Each round the dealer loads a random mix of live and blank bullets and announces the counts. On their turn, a player can use any of their items and then choose to shoot themselves or another player.

Items with choices open a picker: Handcuffs asks who to arrest, and Lasso asks who to steal from and what item to steal from them.

Bots take their turns automatically, with pauses between actions so you can follow the sequence of actions. Extra turns, "you start the next round", handcuff skips, and sudden death are announced with banners.

Setup page: Add or remove seats (human or bot). Gives an error if there are duplicate player names.

Settings: Change the rules (e.g., max HP, items per round, etc.).

Records: Can delete records.

### Part 3: Advanced feature
__11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.__

The app uses both device storage and a native device resource.

**Device storage (Capacitor Preferences):** the app saves the settings, the saved game state, and records.

- **Settings**: Saving settings helps maintain user preferences. If the user really likes certain items or likes fast games with low max HP, then the app saves that. Most importantly, accessibility modes like color-blind mode (striped live bullets) can be saved.
- **Saved game state**: Games can be resumed since they are saved. This prevents game loss from closing the app / app crashes, and users do not feel the need that once they start a game, they have to finish it.
- **Records**: Records keep track of win/loss/favorite item stats and previous matches, which are fun and helpful indicators of gameplay performance.

**Native device resource (Capacitor Haptics):**
- A live bullet gives a heavy buzz (longer for a lit bullet).
- A blank gives a light tick.

Because one phone is passed around, everyone holding it physically feels the vibration of the shot (vibration can be turned off). Sounds and vibration help give better cues in addition to just visual information so that the user does not need to rely on visuals as much.

### Part 4: Design & accessibility
__12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.__

**Principle 1: Accessibility (color-blind and non-visual cues).**

*Why it matters here:* 

The whole game depends on telling live (red) from blank (white) bullets. But red color blindness occurs in about 10% of men. Without accessibility features, a large portion of players may struggle to use the app.

*How it's shown in the app:*

- The words "LIVE", "BLANK", and "?" with an `aria-label` are used in addition to color.
- Color-blind mode makes the live bullets striped.
- Numbers are also shown next to the hearts remaining.
- High contrast is an available theme.
- Different sounds for events such as live bullet shot and blank bullet shot gives audio cues.
- Vibration gives haptic cues.

**Principle 2: Mobile Design principles:**

*Why it matters here:* 

The game is meant to be played by passing one phone around a group. It has to be quick to use with a thumb, easy to see previous events, and must not show secret information to the wrong person ("Magnifying Glass" and "Metal Sensor" items should reveal the bullet only to the player who used it).

*How it's shown in the app:*
- **A useful initial view:** the default tab opens Play, allowing instant play (or resume a game). The 4 navigation tabs at the bottom make it easy to switch to rules or back to Play.
- **The "uh-oh" button:** every pop-up and picker has a Cancel button, Setup has a back button, and leaving a game asks if a user wants to save the game. The game also automatically saves after every action, so it can be resumed if closed on accident.
- **Error prevention:** Setup checks that every seat has a different name and that at least one seat is human. Items that can't be used right now are disabled and show the reason (for example "Already at full HP" for the "Bandage" item). Confirmation pop-ups appear before destructive actions: starting a new game over a saved one, quitting, deleting a record, clearing data, and restoring defaults.
- **Following platform conventions (HIGs):** the bottom tab bar is used only for the four top-level sections (Play, Rules, Records, Settings), not for actions, as the HIGs recommend. Pop-ups (modals) are kept for short, single tasks that need attention, such as confirmations, choosing a target, and the "Eyes off the screen!" privacy prompt shown before secret items when two or more humans share the device. Ionic helps the app adapt to each platform like on Android.

__13. Additional Info__

- `a5-demo-browser.mp4`: Main functionality.
- `a5-demo-android.mp4`: Brief demonstration on Android Studio emulator.