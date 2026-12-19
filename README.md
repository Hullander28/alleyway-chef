# Alleyway Chef

A joyful, mobile-first portrait street-food rush game. Cook glossy alley dishes, serve quirky regulars, spend cash in the upgrade shop, and tour seven regional carts forever.

Play on GitHub Pages: [https://hullander28.github.io/alleyway-chef/](https://hullander28.github.io/alleyway-chef/)

## Play

Open `index.html` from GitHub Pages or any static host. No server or build step is required.

1. Tap a food to start cooking on the matching station.
2. When the ring hits **READY**, tap the station to plate the dish.
3. Tap a waiting regular whose order matches. Fast serves build combos and tips.
4. Burnt food goes to **TRASH**.
5. After every 60–75 second shift, spend cash on equipment, cart flair, and new regional foods.

Progress saves automatically in `localStorage`. Reset lives in Settings.

## Regions

1. American Alley
2. Mexican Street Cart
3. Smoothie & Juice Cart
4. Vegetarian Street Stand
5. Tokyo Night Market
6. Italian Backstreet
7. Southern BBQ Alley

Clear all seven to begin World Tour 2, 3, 4… with faster shifts, richer payouts, and higher upgrade tiers.

## Local check

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. Add `?qa=1` for a shortened QA shift.
