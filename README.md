# Deck Lab

Paste 2 to 4 Commander decks and watch them battle it out as a short film.

**Watch it here: https://evan64.github.io/deck-lab/**

## How it works

- `docs/` is the website (GitHub Pages). It plays the films in the browser with three.js and loads card art from Scryfall.
- `server/` is the match server (Google Cloud Run). It plays each game in [Forge](https://github.com/Card-Forge/forge) with AI pilots and sends back a recording. It keeps no decklists.
- `src/` is the readable source for the website's code.

## Limits

One match at a time per visitor, 12 an hour, about 60 a day in total, and a monthly time cap meant to stay inside Cloud Run's free allowance. Change them in `server/deploy.sh`.

## Putting the server online

In [Google Cloud Shell](https://shell.cloud.google.com), with a project that has billing turned on:

    git clone https://github.com/evan64/deck-lab && bash deck-lab/server/deploy.sh

Put the address it prints into `docs/index.html`, where it says `window.CLASH`.

## Building the website code

    npm install three esbuild
    npx esbuild src/main.js --bundle --minify --format=iife --outfile=docs/cinema.js

## Credits

Forge is GPL-3.0 and is downloaded from its own release when the server is built. `server/src/Recorder.java` runs inside Forge and is also GPL-3.0. three.js is MIT.
Card data and images: Scryfall. Deck Lab is unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards.
Portions of the materials used are property of Wizards of the Coast. (c) Wizards of the Coast LLC.
