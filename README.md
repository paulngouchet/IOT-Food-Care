# IOT-Food-Care

Monitoring the humidity, the temperature and the light of a room where food is stored, and alerting when a value reaches an unsafe level for the vegetables, so that the employees can make adjustments.

The page looks like a phone: each measure arrives as a message, and an alert is one more message. Hackathon project.

## What is in the folders
| Path | What |
|---|---|
| `communication.js` | server: reads the sensors of the Wio board in the Wio cloud |
| `login.js`, `login.html` | password of the page |
| `index.html`, `src/style.css` | the page |
| `tests/` | tests with a fake Wio cloud |
| `index_original.html`, `index.pug`, `js/`, `stylus/` | original CodePen demo, not used |
| `index2.html`, `less/` | page of another project, not used |

## What you need
- Node 20 or newer
- a Seeed Wio board with a Grove temperature and humidity sensor on D0, and a Grove luminance sensor on A0

## Install and run
```
npm install
cp .env.example .env
node --env-file=.env communication.js
```
Fill `.env` before the last line, then open http://localhost:3000. It was tried with a fake Wio cloud, not with a real board.

| Setting | For | Example |
|---|---|---|
| `WIO_ACCESS_TOKEN` | token of your board, required | `the-token-of-your-board` |
| `APP_PASSWORD` | password of the page, required | `a-long-password` |
| `HUMIDITY_LIMIT` | alert above this percent, 40 when empty | `40` |
| `TEMPERATURE_LIMIT` | alert above this value in fahrenheit, no alert when empty | `45` |
| `HOST` | `0.0.0.0` to open the page from another computer, only this one when empty | `0.0.0.0` |
| `PORT` | 3000 when empty | `3000` |

## Tests
```
npm test
```

## How it works
The page asks for the values every 2 to 4 seconds. The server reads the 3 sensors and answers `[humidity, temperature, light]`. The pages opened at the same time share one reading.

## Known limits
- The alerts are only on the page. Sending text messages was planned and is not written.
- Nothing is measured when no page is open.
- When one sensor does not answer, the page shows nothing for this turn.

## State
Hackathon project of 2018, not in use.

## Credits
The style of the page comes from a CodePen by Eric Sakmar (https://codepen.io/ericsakmar/pen/KxOxqR), MIT, see `license.txt`.
