"""Refreshes site/league.json from the public FPL data. Needs only Python, no extra packages.

Run by hand:  python3 update.py
GitHub runs it every hour through .github/workflows/update.yml
"""
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

# ---- Settings: change these two numbers at the start of a new season ----
CLASSIC_LEAGUE = 10044   # "My men", the overall table
H2H_LEAGUE = 489514      # "MyMen H2H", the weekly battles

API = os.environ.get("FPL_API", "https://fantasy.premierleague.com/api/")
FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site", "league.json")
CHIPS = {"wildcard": "W", "freehit": "F", "bboost": "B", "3xc": "T"}
MONTHS = ["August", "September", "October", "November", "December",
          "January", "February", "March", "April", "May"]


def get(path, missing_ok=False):
    """Download one FPL address, trying again if the site is busy."""
    for attempt in range(5):
        try:
            req = urllib.request.Request(API + path, headers={"User-Agent": "Mozilla/5.0 (MyMen league page)"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404 and missing_ok:
                return None      # this manager had not joined FPL yet
            error = e
        except (urllib.error.URLError, TimeoutError, ValueError) as e:
            error = e
        time.sleep(2 ** attempt)
    raise SystemExit(f"FPL did not answer for {path}: {error}")


def all_pages(path):
    """Collect every page of a league list."""
    rows, page = [], 1
    while True:
        d = get(path.format(page=page))
        part = d.get("standings", d)
        rows += part["results"]
        if not part["has_next"]:
            return rows
        page += 1


def waiting_for_bonus(fixtures):
    """Count the matches where FPL has not added bonus points yet. They are never guessed, only waited for."""
    stats = [{s["identifier"]: s["h"] + s["a"] for s in f["stats"]} for f in fixtures]
    return sum(not s.get("bonus") for s in stats)


def expected_team(picks, chip, live):
    """Work out who will count once FPL makes its automatic substitutions.

    A starter who did not play is replaced by the first bench player who did, as long as the team keeps
    1 goalkeeper, at least 3 defenders, 2 midfielders and 1 forward. Tested on gameweeks 1 to 17 of 2026/27:
    it gave the right points for all 612 squads.
    """
    played = lambda p: live.get(p["element"], (0, 0))[1] > 0
    squad = sorted(picks, key=lambda p: p["position"])
    team = squad[:11]
    if chip == "bboost":
        team = squad[:]
    else:
        bench = squad[11:]
        for out in squad[:11]:
            if played(out):
                continue
            for sub in bench:
                if not played(sub) or (sub["element_type"] == 1) != (out["element_type"] == 1):
                    continue
                new = [p for p in team if p is not out] + [sub]
                count = Counter(p["element_type"] for p in new)
                if count[1] == 1 and count[2] >= 3 and count[3] >= 2 and count[4] >= 1:
                    team = new
                    bench.remove(sub)
                    break
    captain = next(p for p in squad if p["is_captain"])
    vice = next(p for p in squad if p["is_vice_captain"])
    armband = vice if not played(captain) and played(vice) else captain
    counting = {p["element"] for p in team}
    double = 3 if chip == "3xc" else 2
    return [dict(p, multiplier=(double if p is armband else 1) if p["element"] in counting else 0) for p in squad]


def manager_week(manager, gw, live, final, over, players):
    """One manager's gameweek: [gross, hit cost, captain, vice, chip, players played,
    captain's name, points left on the bench], and the picks."""
    d = get(f"entry/{manager}/event/{gw}/picks/", missing_ok=True)
    if d is None:
        return [0, 0, 0, 0, "", 0, "", 0], []
    total = captain = vice = played = bench = 0
    captain_name = ""
    picks = d["picks"]
    if over and not final:
        picks = expected_team(picks, d["active_chip"], live)
    for p in picks:
        points, minutes = live.get(p["element"], (0, 0))
        # "multiplier" is 0 on the bench, 1 in the team, 2 for captain, 3 for Triple Captain.
        # The live points are raw, so this is the only place anything is doubled.
        counted = points * p["multiplier"]
        total += counted
        if p["multiplier"] == 0:
            bench += points
        if p["multiplier"] > 0 and minutes > 0:
            played += 1
        if p["multiplier"] > 1:
            captain += counted
        if p["is_captain"]:
            captain_name = players[p["element"]]["web_name"]
        if p["is_vice_captain"]:
            vice = points
    # While games are on, FPL is slow to update each manager's own total, but the players' points are live.
    # So a gameweek in progress uses our own sum. A final one uses FPL's total and must match it.
    gross = d["entry_history"]["points"] if final else total
    if final:
        bench = d["entry_history"]["points_on_bench"]
    # Safety check: our sum must equal the score FPL shows
    if final and total != gross:
        raise SystemExit(f"Gameweek {gw}, manager {manager}: worked out {total}, FPL says {gross}")
    chip = d["active_chip"]
    return [gross, d["entry_history"]["event_transfers_cost"], captain, vice, CHIPS.get(chip, chip or ""), played,
            captain_name, bench], d["picks"]


def squad_report(squads, players):
    """Who the league captained and owned, for the Squad report update."""
    owned = Counter(p["element"] for s in squads for p in s)
    captains = Counter(p["element"] for s in squads for p in s if p["is_captain"])
    name = lambda e: players[e]["web_name"]
    share = lambda e: float(players[e]["selected_by_percent"])   # share of all FPL managers
    rare = [(e, n) for e, n in owned.most_common() if share(e) < 10]
    return {"cap": [[name(e), n] for e, n in captains.most_common()],
            "own": [[name(e), n] for e, n in owned.most_common(10)],
            "mav": [[name(e), n, share(e)] for e, n in rare[:5]]}


def now_in_lagos():
    lagos = datetime.now(timezone(timedelta(hours=1)))
    return f"{lagos.day} {lagos:%B %Y}, {lagos:%H:%M} Lagos time"


def main():
    with open(FILE, encoding="utf-8") as f:
        old = json.load(f)
    boot = get("bootstrap-static/")
    names = {m["entry"]: m for m in all_pages(f"leagues-classic/{CLASSIC_LEAGUE}/standings/?page_standings={{page}}")}
    if not names:
        raise SystemExit("The league came back empty, so nothing was changed")

    # Keep managers in their stored order, because every score is stored by position
    ids = [m["id"] for m in old["managers"]]
    # Finished gameweeks are kept as they are. Ones saved before captain names were added are collected once more
    kept = {g["id"]: g for g in old["gws"] if g["finished"] and len(g["r"][0]) >= 8}
    reports = {g["id"]: g["s"] for g in old["gws"] if g["finished"] and "s" in g}
    first_results = {g["id"]: g["first"] for g in old["gws"] if "first" in g}
    if set(ids) != set(names):
        first_results = {}
        ids, kept = list(names), {}      # someone joined or left: collect everything again
    position = {m: i for i, m in enumerate(ids)}

    players = {e["id"]: e for e in boot["elements"]}
    gws = []
    for e in boot["events"]:
        if not (e["finished"] or e["is_current"]):
            continue
        gw = e["id"]
        final = bool(e["finished"] and e["data_checked"])   # bonus points confirmed
        if gw in kept:
            gws.append(kept[gw])
            continue
        live = {x["id"]: (x["stats"]["total_points"], x["stats"]["minutes"])
                for x in get(f"event/{gw}/live/")["elements"]}
        # Once every match has ended, make the substitutions FPL's rules require. Points are always FPL's own
        fixtures = [] if final else get(f"fixtures/?event={gw}")
        over = bool(fixtures) and all(f["finished"] or f["finished_provisional"] for f in fixtures)
        wait = waiting_for_bonus(fixtures) if over else 0
        with ThreadPoolExecutor(4) as pool:
            weeks = list(pool.map(lambda m: manager_week(m, gw, live, final, over, players), ids))
        rows = [w[0] for w in weeks]
        matches = all_pages(f"leagues-h2h-matches/league/{H2H_LEAGUE}/?page={{page}}&event={gw}")
        battles = [[position[m["entry_1_entry"]], position[m["entry_2_entry"]]] for m in matches]
        report = reports.get(gw)
        if report is None:
            report = squad_report([w[1] for w in weeks], players)
            if not e["is_current"]:
                report["mav"] = []      # FPL only gives today's ownership, so it would be wrong for an old week
        week = {"id": gw, "finished": final, "over": over, "wait": wait, "battles": battles, "r": rows, "s": report}
        # Keep a copy of the first full provisional result, so the site can show what FPL changed afterwards
        first = first_results.get(gw)
        if over and (first is None or first["wait"]):
            first = {"at": now_in_lagos(), "wait": wait, "r": rows}
        if first:
            week["first"] = first
        gws.append(week)
        print(f"Gameweek {gw}: {'final' if final else 'all matches over, provisional' if over else 'in progress'}")

    # Safety check: never replace a full season with less (FPL resets every summer)
    if len(gws) < len(old["gws"]):
        raise SystemExit("FPL shows fewer gameweeks than we have, so nothing was changed")

    # Safety check: season totals must equal the official table
    if gws and all(g["finished"] for g in gws):
        for m, i in position.items():
            ours = sum(g["r"][i][0] - g["r"][i][1] for g in gws)
            if ours != names[m]["total"]:
                raise SystemExit(f"{names[m]['entry_name']}: worked out {ours}, FPL says {names[m]['total']}")

    phases = {p["name"]: p for p in boot["phases"]}
    new = {
        "updated": now_in_lagos(),
        "managers": [{"id": m, "name": names[m]["player_name"], "team": names[m]["entry_name"].replace("\ufffd", "").replace("\ufe0f", "").strip()} for m in ids],
        "months": [[n, phases[n]["start_event"], phases[n]["stop_event"]] for n in MONTHS],
        "gws": gws,
    }
    text = json.dumps(new, ensure_ascii=False, separators=(",", ":")).replace('{"id":', '\n{"id":')
    with open(FILE, "w", encoding="utf-8") as f:
        f.write(text)
    print("Saved", len(gws), "gameweeks for", len(ids), "managers")


if __name__ == "__main__":
    try:
        main()
    finally:
        # Make the winnings file for the private Google Sheet, even if FPL was down this time
        subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_csv.js")])
