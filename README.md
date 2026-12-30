# Deck Lab

Real matches between Commander decks, turned into short films.

**Watch them here: https://evan64.github.io/deck-lab/**

## How it works

Each game is played in [Forge](https://github.com/Card-Forge/forge) with AI pilots. A small recorder writes down every change on the table, and the website replays that recording as a 3D film in your browser.

Several games were played for each matchup, and the closest or swingiest one became the film. So the films are for fun and don't show which deck is stronger.

**Pod Night** is the scripted show: one real 4-player game told with invented pilots, interviews, board checks and a narrator. Each line in `episodes/` is tied to an exact moment in the recording.

- `docs/` is the website (GitHub Pages). `docs/films/` holds the recordings and their commentary.
- `src/` is the readable source for the website's code.
- `recorder/` is the program that runs inside Forge.

## Building

    npm install three esbuild
    npx esbuild src/main.js --bundle --minify --format=iife --outfile=docs/cinema.js

## Credits

Matches are played by Forge 2.0.16 (GPL-3.0). `recorder/Recorder.java` runs inside Forge and is also GPL-3.0. three.js is MIT.
Commentary is generated with [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0), an open speech model.
Card data and images: Scryfall. Deck Lab is unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards.
Portions of the materials used are property of Wizards of the Coast. (c) Wizards of the Coast LLC.
