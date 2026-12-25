# Portfolio

The source of [techdima.github.io](https://techdima.github.io/). Plain HTML, CSS and JavaScript, with nothing to build.

## Add a screenshot

1. **Preview the site on your computer.** Run the command below and open `http://localhost:8094`. Empty slots show what goes there and the file name to use.
2. **Save your screenshot under that name.** For example, `assets/shots/unite/01-meetings-tab.png`. PNG, JPG and WebP all work.
3. **Reload the page.** The screenshot replaces the slot. The first one also floats up when you point at the project on the home page.

```bash
python3 -m http.server 8094
```

Visitors never see an empty slot: the live site hides them. Add `?live` to a local address to see a page the way visitors do.

## Before you add a work screenshot

- **Client data:** blur or replace names, phone numbers, emails and call transcripts.
- **Permission:** for a current employer, check you're allowed to show the screen.
- **Size:** phone screenshots look best at about 800 px wide, desktop ones at 1,600 to 2,400 px.

## Where things are

- `index.html`: the home page.
- `work/`: one page per project.
- `assets/shots/`: screenshots, one folder per project.
- `assets/portrait.webp`: the cut-out portrait in the hero.
- `assets/hero.js`: the glass sound wave that appears when you move the mouse. Its settings are at the top.
- `assets/type.js`: the letters that stretch.
- `assets/shots.js`: finds screenshots and shows empty slots.
- `assets/call.js`: the call you can read on the Speech Analytics page. The words are in `work/speech-analytics.html`.
