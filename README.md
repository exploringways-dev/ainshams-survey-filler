# ASU Survey Filler

A small Chrome/Edge extension that fills in the 1-5 rating questions on Ain Shams University (ASU) course and instructor questionnaires, so you don't have to click through each one by hand.

It **never submits anything for you**. It only selects the rating buttons. You review the answers and press **Send** yourself.

> **Not affiliated with Ain Shams University.** This is an unofficial, community-made tool.

## Features

- Six buttons: **1, 2, 3, 4, 5**, or **Random 4 / 5** (each question randomly gets a 4 or a 5).
- Works with the instructor and teaching-assistant (TA) sections.
- Highlights every answer it selects with a green outline so you can check them.
- Skips anything that isn't a rating scale, and tells you how many questions it filled or skipped.
- No account, no tracking, no network requests. Everything runs locally in your browser.

## Install

The extension isn't on the Chrome Web Store, so you load it manually (takes about a minute):

1. Download this repository (green **Code** button, then **Download ZIP**) and **unzip** it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the folder that directly contains `manifest.json`.
5. Pin **ASU Survey Helper** from the puzzle-piece menu so it's easy to reach.

Chrome may show a "developer mode extensions" warning when it restarts. That's normal for extensions loaded this way.

## Use

1. Open your questionnaire page.
2. **If there is a Teaching Assistant dropdown, choose the TA first.** The page records the selected TA when you click an answer, so answers filled before choosing would be saved without one. If you click before choosing, the extension leaves the TA questions blank and tells you.
3. Click the extension icon and pick a rating (or Random 4 / 5).
4. Look over the answers. Some questions may be worded so that a high rating isn't what you mean.
5. Click **Send** yourself.

If you change the TA after filling, click the extension again so the answers are saved against the new TA.

## Privacy

The extension collects nothing, stores nothing, and sends nothing anywhere. It has no server and makes no network requests.

## Contributing

Bug reports and pull requests are welcome. If a questionnaire layout doesn't work, open an issue and include the HTML of one question (the **outerHTML** of the question block from DevTools). **Remove your name, IDs and any tokens first.**

## License

This project is open-source under the MIT License.
