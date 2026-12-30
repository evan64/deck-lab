# Deck Lab

Paste 2 to 4 Commander decks and watch them battle it out as a short film.

**Watch it here: https://evan64.github.io/deck-lab/**

## How it works

- `docs/` is the website (GitHub Pages). It plays the films in the browser with three.js and loads card art from Scryfall.
- `server/` is the match server. It runs on a home PC, plays each game in [Forge](https://github.com/Card-Forge/forge) with AI pilots, and sends back a recording. It keeps no decklists.
- `src/` is the readable source for the website's code.

The PC opens a free Cloudflare quick tunnel, then posts its temporary address to a notice board (ntfy.sh). Each note is signed with a key that only the PC has, and the website checks the signature. When the PC is off, the site says the arena is closed and the saved films still work.

## Limits

One match at a time and 12 an hour per visitor, 500 a day in total.

## Building

    npm install three esbuild
    npx esbuild src/main.js --bundle --minify --format=iife --outfile=docs/cinema.js

## Credits

Matches are played by Forge 2.0.16 (GPL-3.0). `server/src/Recorder.java` runs inside Forge and is also GPL-3.0. three.js is MIT.
Card data and images: Scryfall. Deck Lab is unofficial Fan Content permitted under the Fan Content Policy. Not approved or endorsed by Wizards.
Portions of the materials used are property of Wizards of the Coast. (c) Wizards of the Coast LLC.
