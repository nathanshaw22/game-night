# Everybody In

One lobby, one four-letter code. The host picks a game and everyone goes in together.

## Put it online

**Simplest: any static host** (Netlify, Cloudflare Pages, GitHub Pages, your own web space)
Upload everything inside `site/`. There is nothing to build. It must be served over https, not opened as a file.
Browsers find each other through the free public PeerJS service.

**Your own server** (Render, Railway, Fly, a VPS: anything that runs Node 18+)

    npm install
    npm start        # uses PORT if the host sets it, otherwise 3000

This serves the same site and runs its own connection service, so nothing depends on the public one.

## Update a game
Replace its file: `site/games/checkout/index.html` or `site/games/small-fortune/index.html`.
Small Fortune is your published version, unchanged. Checkout at Midnight has a small connector (`window.hubGame`).

## Add a game
1. Put it in `site/games/<name>/index.html` and a 960x540 picture in `site/assets/`.
2. Add a line to the list in `site/config.js`.
3. Give the game this, using whatever rooms it already has:

       window.hubGame = {
         async host({ name, seat, count }) { /* open a room */ return code; },
         async join({ code, name, seat }) { /* enter it */ },
       };

   If you would rather not touch the game, write a few lines in `site/adapters.js` instead, as done for Small Fortune.

The site's name and the lobby size are at the top of `site/config.js`.
