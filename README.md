# Core Workout

A small web app that builds a random core workout of about 5 minutes. It is designed for an iPhone home screen, with no account and no tracking.

**[Open the app](https://roundangle.github.io/workout_core_public/)**

![Illustration of the dead bug exercise](images/08_dead_bug.jpg)

## How it works

- Each session has 7 exercises, drawn from a set of 50 and mixed across six groups: foundations, front, planks, sides and rotation, back and glutes, and standing.
- You get 10 seconds to get ready, then 30 seconds of work per exercise with 10 seconds of rest between them.
- One-sided moves signal a switch halfway through.
- The next exercise is announced out loud during the rest, so you have time to set up.
- Don't like the mix? Tap **Reshuffle** before you start.
- Two exercises need a resistance band. They are left out unless you tick the box.

## Using it on an iPhone

1. Open [the app](https://roundangle.github.io/workout_core_public/) in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Turn silent mode off, or you won't hear the tones or voice.

The sound is set to mix with other apps, so a podcast can keep playing.

The app needs an internet connection. It does not work offline yet.

## Running it yourself

It is plain HTML, CSS and JavaScript, with nothing to install or build. From this folder, run:

```sh
python3 -m http.server
```

Then open <http://localhost:8000>. To put it online, use any static web host, such as GitHub Pages. An `https` address is needed for the app to keep the phone's screen awake.

## Changing the workout

Edit the times (in seconds) and the number of exercises in `settings.js`:

```js
const SETTINGS = { exercises: 7, ready: 10, work: 30, rest: 10 };
```

The exercises themselves are in `exercises.js`.

## A note on safety

This is general exercise information, not medical advice. Stop if something hurts, and check with a professional first if you have an injury or health condition.

## License

[MIT](LICENSE), except for the voice clips in `audio/`. Those were made with a macOS system voice and are not covered by the license.
