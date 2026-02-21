# What should we watch?

A Chrome extension that compares [Letterboxd](https://letterboxd.com) watchlists across up to 4 people and shows which films everyone wants to see.

---

## Installing the extension

The extension isn't on the Chrome Web Store yet, so installation takes a few extra steps. You only have to do this once.

### Step 1 — Download the extension

1. Go to this page on GitHub
2. Click the green **Code** button near the top right
3. Click **Download ZIP**
4. Unzip the downloaded file somewhere you'll be able to find it (your Desktop is fine)

### Step 2 — Open Chrome extensions settings

1. Open Chrome
2. In the address bar, type `chrome://extensions` and press Enter
3. In the top right corner of that page, turn on **Developer mode** (there's a toggle switch)

### Step 3 — Load the extension

1. Click the **Load unpacked** button that appears in the top left
2. Select the folder you unzipped in Step 1 — it should be called `letterboxd-ext-main` or similar
3. The extension will appear in your list with a green icon

### Step 4 — Pin it to your toolbar (optional but recommended)

1. Click the puzzle piece icon (🧩) in the top right of Chrome
2. Find **Letterboxd Watchlist Comparator** and click the pin icon next to it
3. The green icon will now appear in your toolbar for easy access

---

## Using the extension

1. Click the green icon in your toolbar
2. Enter two (or more) Letterboxd usernames — these are the usernames from people's profile URLs, e.g. `letterboxd.com/penelope` → username is `penelope`
3. Click **Compare**
4. The extension will show all the films that appear on everyone's watchlist

**Tips:**
- You can compare up to 4 people at once
- With 3 or 4 people it also shows pairwise results (e.g. what just two of you share)
- Results are cached for 15 minutes — use **Refresh watchlists** if someone just updated theirs
- Watchlists must be public on Letterboxd

---

## Troubleshooting

**"User not found"** — double-check the spelling of the username. Go to `letterboxd.com/USERNAME` in your browser to confirm it exists.

**No films in common** — it really might be none! Everyone's taste is different.

**The extension won't load** — make sure you selected the right folder in Step 3. It should contain files named `popup.html`, `popup.js`, and `manifest.json`.

**Chrome says "This extension is not from the Chrome Web Store"** — that's expected. Click **Keep** or dismiss the warning. The extension only reads public Letterboxd pages and stores nothing outside your own browser.
