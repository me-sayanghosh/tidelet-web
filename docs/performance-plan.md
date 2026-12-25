# Making the site light

The aim: smooth on a modest phone, a tablet and a desktop, with the same look.

## What was measured

Chrome, first page, processor slowed down 6 times as a phone (390 by 844) and 4 times as a desktop (1440 by 900).

| What | Finding | Cause |
|---|---|---|
| Scrolling | 1.7 s of an 11 s scroll went into one function | `howFar` in `src/isle.js` asks for the height of the page at every scroll event, so the browser lays it out again each time |
| Colours | more than half of all styling was for one fade | the island faded colours that all of its 370 elements inherit, so all were styled anew in every picture |
| At rest | the page is never idle | 17 endless CSS animations run where nobody sees them, and the sky asks for 60 frames a second to draw 30 |
| Graphics card | up to 56 million pixels a second at the small desktop | the sea is drawn at 1.25 times the density, over the sky that is drawn as well |
| Glass | stalls of 40 to 60 ms when a card opens | the lens of `src/lens.js` is worked out pixel by pixel, and blurs lie over pictures that always change |
| Memory | five layers of stars stay for good, about 60 MB on a dense desktop screen | `src/stars.js` never lets go of them |
| Loading | 20 modules, found one after the other, on every page | no page says what it needs, and all pages load what only the first one uses |
| Second visit | every file is asked for again | `/src` and the styles have no lasting address, so they cannot be kept |

The first load is small already (144 KB). The app itself (1.1 MB packed) comes only when it is near.

## Steps, one commit each

1. **Scrolling without layouts.** Measure the height of the page once, until it changes. The ring follows with everything else, in one frame. Only the surfaces of the island fade, not everything on it.
2. **Nothing moves unseen.** Animations rest in closed cards and outside the window.
3. **A cheaper sky, sea and stars.** Timers instead of empty frames, fewer pictures at rest, a ceiling on pixels, and density that gives way when frames come late. Stars let go of their memory.
4. **A light mode.** Touch screens, weak computers and those who save data get no bending lens and no blur over moving pictures. A device that turns out to be slow is moved there while the page runs.
5. **Each page loads what it needs.** The story, the desktop and the studio come only where they are used, and the page names its modules so that they load together.
6. **Packing when publishing.** `npm run deploy` joins and shrinks scripts and styles and gives them lasting names, so a second visit loads nothing again. Working on the site stays without a build.

After every step: `npm test`, and the same measurement again.
