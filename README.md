# MyMen FPL league page

A league page that refreshes itself every hour from the public FPL data. It runs on GitHub, free, with no Claude account.

## What each file does

- `site/index.html`: the page people see
- `site/engine.js`: your rules, tie-breakers and prizes
- `site/updates.js`: the update images and WhatsApp text
- `site/league.json`: the scores. The updater rewrites this file, so do not edit it by hand
- `update.py`: collects new scores from FPL and checks them
- `.github/workflows/update.yml`: tells GitHub to run the updater every hour

## Set it up once

1. Sign in to github.com and create a new **public** repository called `mymen-fpl`. Leave it empty.
2. On the empty repository, choose **uploading an existing file**. Drag in the `site` folder, `update.py` and `README.md`, then choose **Commit changes**.
3. Open **Settings > Pages**. Under **Source**, choose **GitHub Actions**.
4. Go back to **Code** and choose **Add file > Create new file**. For the name, type `.github/workflows/update.yml`. Paste in everything from `workflow-to-paste.txt` and commit. Saving this file starts the first run.
5. Open the **Actions** tab and wait for a green tick. Your page address is shown inside that run, and under **Settings > Pages**.

## Good to know

- To refresh at any time: **Actions > Update league page > Run workflow**.
- A red cross means the refresh failed. The last good page stays online. Open the run to read the reason.
- A public repository and its page can be seen by anyone, including managers' names and winnings.
- For a new season: change the two league numbers at the top of `update.py`, set `"managers":[]` and `"gws":[]` in `site/league.json`, and check the prizes in `site/engine.js`.
