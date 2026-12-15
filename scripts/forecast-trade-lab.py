"""Replay the December 13, 2026 forecast with Python 3 and pinned public data.

Run python3 scripts/forecast-trade-lab.py from the checkout. Optionally pass a
directory containing the named CSVs for offline replay. Prints the prediction
ledger to stdout and verifies the published player file. No packages required.
Data © 2026 Court Share LLC, LUMA Basketball Research, CC BY 4.0.
https://lumahoops.github.io/hapm/ and https://github.com/lumahoops/hoop-impact-bench
"""
import csv
import hashlib
import io
import json
import math
import sys
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean

HAPM = 'https://raw.githubusercontent.com/lumahoops/hapm/bf40127d1d0993fb12c3e600a8b166c0e6b43f4d/data/'
HIB = 'https://raw.githubusercontent.com/lumahoops/hoop-impact-bench/8ea6675b551906991aa5e9b6b0e424944412ee1a/'
SHA = {
    "2019-20.csv": "3d6cafc32f0d0cb04e857b0abc58544965839b97d2f9729dfb8e5d9de49d2431",
    "2020-21.csv": "b6a9b24025ad0079406726aea49188240b0ec867dd316ac32b850889f461b4d2",
    "2021-22.csv": "54cd2feedf6b92a5418346e81d5e8e1acc13d935601a8af47ca291954fa70ebe",
    "2022-23.csv": "86bea2450ebd30b2417cb2c1a431e33f97ef49ea2efacf19ab3cc7d53c0fbbe5",
    "2023-24.csv": "ee2eb6f0debd3f5548c3e967437a5b2715733d2890c374e32870ab3848530fef",
    "2024-25.csv": "2f8266e93d128e2f1887de3d7373b94bc2d45c07b53131efa922a4c0ec90faca",
    "2025-26.csv": "10dbec80f40f15265613b7ad1dec0c68623a4bf7e04bdff6cd275180a9847e1e",
    "2026-27.csv": "17940d5b9bb9bcc2412820a810a25b5c10462c8bd29bef8db597864d39ccacae",
    "bench-games.csv": "e773eafb2993913e15ba8c7e859b7c745843606c5f83187847f5cd31601905bd",
    "bench-minutes.csv": "df2e29749a258653f44d209232261ceb758387220586cec4e87bb3e2de3a1058",
    "bench-players.csv": "e6f45ca663fef898bab7ba64768bd07f46197083a170dde4b5d15e743c87d09b",
    "games_2026-27.csv": "cb65f51c7c6dc62926e2def7a4665c8604f8134e89f6296b6eb3c3a2e1081f82",
    "minutes_2026-27.csv": "9c1a881205c366552d9463c4c8fba91d6865323148ca3d24786b41525908fd68",
    "players_2026-27.csv": "9c4cd96591f28510a719c24083c2469b3738cc9b4c061381b3a3321f919bb84d"
}
YEARS = (2021, 2022, 2023, 2024)
MODELS = ('zero', 'early65', 'par', 'role', 'base', 'forecast')


def read(name):
    if name.startswith('bench-'):
        url = HIB + 'data/' + name[6:]
    elif '_' in name:
        url = HIB + 'live/data/' + name
    else:
        url = HAPM + name
    if len(sys.argv) > 1:
        raw = (Path(sys.argv[1]) / name).read_bytes()
    else:
        with urllib.request.urlopen(url, timeout=40) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != SHA[name]:
        raise ValueError('Unexpected revision of ' + name)
    return csv.DictReader(io.StringIO(raw.decode('utf-8-sig')))


def season(y):
    return f'{y}-{(y+1)%100:02d}'


def board(y):
    ratings = {}
    for r in read(season(y) + '.csv'):
        if r['version'] != 'par':
            continue
        pid = int(r['pid'])
        assert r['season'] == season(y) and pid not in ratings
        n, net = int(r['poss']), float(r['net'])
        assert n > 0 and math.isfinite(net)
        ratings[pid] = (n, net)
    return ratings


def panel(name, live=False):
    if live:
        return list(read(name + '_2026-27.csv'))
    # Hold 2025–26 out of the historical comparison.
    return [r for r in read('bench-' + name + '.csv')
            if r['season'][:4] in {'2020', '2021', '2022', '2023', '2024'}]


def project(year, games, logs, previous, recent, older, extra=()):
    schedule = [r for r in games if r['season'] == season(year)]
    assert len(schedule) == len({r['game_id'] for r in schedule}) == (369 if year == 2026 else 1230)
    cutoff = sorted(r['date'] for r in schedule)[368]
    before = {r['game_id']: r for r in schedule if r['date'] <= cutoff}
    if year == 2026:
        assert cutoff == '2026-12-13' and len(before) == 369
    by_game = defaultdict(dict)
    minutes, gp, old_min, old_gp = (Counter() for _ in range(4))
    last = set()
    for r in previous:
        if r['season'] != season(year - 1):
            continue
        p = int(r['nba_id'])
        m = int(r['min'])
        if m > 0:
            old_min[p] += m
            old_gp[p] += 1
            last.add((r['team'], p))
    seen = set()
    for r in logs:
        g = r['game_id']
        if r['season'] != season(year) or g not in before:
            continue
        p, t, m = int(r['nba_id']), r['team'], int(r['min'])
        assert t in (before[g]['home'], before[g]['away'])
        assert (g, p) not in seen and p > 0 and 0 < m <= 70
        seen.add((g, p))
        by_game[g, t][p] = m
        minutes[p] += m
        gp[p] += 1
    prior, role, base = {}, {}, {}
    ids = sorted(set(minutes) | set(extra))
    for p in ids:
        n, value = recent.get(p, (0, 0))
        n2, value2 = older.get(p, (0, 0))
        prior[p] = .6 * (n * value + .5 * n2 * value2) / (2000 + n + .5 * n2)
        old = old_min[p] / old_gp[p] if old_gp[p] else 10
        role[p] = .1 * ((minutes[p] + 10 * old) / (gp[p] + 10) - 20)
        base[p] = prior[p] + role[p]
    rotation = defaultdict(Counter)
    margin = defaultdict(list)
    update, exposure = Counter(), Counter()
    for g, r in before.items():
        diff = int(r['home_pts']) - int(r['away_pts'])
        shares = {}
        for t, sign in [(r['home'], 1), (r['away'], -1)]:
            line = by_game[g, t]
            total = sum(line.values())
            assert len(line) >= 5 and 235 <= total <= 325
            rotation[t].update(line)
            margin[t].append(sign * diff)
            for p, m in line.items():
                shares[p] = sign * 5 * m / total
        assert abs(sum(shares.values())) < 1e-8
        error = diff - sum(base[p] * x for p, x in shares.items())
        for p, x in shares.items():
            update[p] += x * max(-25, min(25, error))
            exposure[p] += x*x
    adj = {p: update[p] / (120 + exposure[p]) for p in ids}
    forecast = {p: base[p] + adj[p] for p in ids}
    raw, continuity = {}, {}
    assert len(rotation) == 30
    for t, line in rotation.items():
        total = sum(line.values())
        continuity[t] = sum(m for p, m in line.items() if (t, p) in last) / total
        raw[t] = [0, .65 * mean(margin[t])]
        for values in (prior, role, base, forecast):
            raw[t].append(5 * sum(m * values[p] for p, m in line.items()) / total)
    center = list(map(mean, zip(*raw.values())))
    low = sorted(rotation, key=lambda t: (continuity[t], t))[:10]
    rows = [dict(year=year, team=t, cutoff=cutoff, low=t in low,
                 **{k: v - c for k, v, c in zip(MODELS, raw[t], center)}) for t in sorted(rotation)]
    # Store the ingredients for the player scenario, never an invented missing rating.
    parts = {p: [gp[p], minutes[p], old_gp[p], old_min[p],
                 round(prior[p], 8), round(role[p], 8), round(adj[p], 8)] for p in ids}
    return rows, parts


def score(rows, games):
    future = defaultdict(list)
    y, cutoff = rows[0]['year'], rows[0]['cutoff']
    assert y in YEARS
    for r in games:
        if r['season'] == season(y) and r['date'] > cutoff:
            d = int(r['home_pts']) - int(r['away_pts'])
            future[r['home']].append(d)
            future[r['away']].append(-d)
    for row in rows:
        row['actual'] = mean(future[row['team']])


def summarize(rows):
    result = {}
    for model in MODELS:
        err = [r[model] - r['actual'] for r in rows]
        mse = mean(x*x for x in err)
        delta = mean((r['forecast'] - r['actual'])**2 for r in rows) - mse
        result[model] = [round(v, 6) for v in (math.sqrt(mse), mean(map(abs, err)), mean(err), delta)]
    return result


def replay():
    games, logs = panel('games'), panel('minutes')
    par = {y: board(y) for y in range(2019, 2024)}
    rows = []
    for year in YEARS:
        predictions, _ = project(year, games, logs, logs, par[year-1], par[year-2])
        score(predictions, games)
        rows.extend(predictions)
    assert len(rows) == 120
    metrics = {'all': summarize(rows), 'low': summarize([r for r in rows if r['low']])}
    for y in YEARS:
        metrics[str(y)] = summarize([r for r in rows if r['year'] == y])
        metrics['omit'+str(y)] = summarize([r for r in rows if r['year'] != y])
    return rows, metrics


def snapshot(keys):
    previous = [r for r in read('bench-minutes.csv') if r['season'] in ('2024-25','2025-26')]
    games, logs = panel('games', True), panel('minutes', True)
    names = {int(r['nba_id']) for r in panel('players', True)}
    assert names == {int(r['nba_id']) for r in logs} and len(names) == 495
    assert len(keys) == len(set(keys.values())) == 526
    rows, parts = project(2026, games, logs, previous, board(2025), board(2024), keys.values())
    current = board(2026)
    assert set(current) <= names
    older = Counter()
    for r in previous:
        if r['season'] == '2024-25':
            older[int(r['nba_id'])] += int(r['min'])
    players = {}
    for k, p in sorted(keys.items()):
        stats = parts[p]
        if not (stats[0] or stats[2] or older[p]):
            stats[4:] = [None]*3
        players[k] = [p, *stats, older[p], *current.get(p, (None, None))]
    return rows, players


if __name__ == '__main__':
    ledger, metrics = replay()
    # Read only the verified article-to-ID crosswalk from the browser artifact.
    artifact = (Path(__file__).resolve().parents[1] / 'public/nba-forecast.js').read_text()
    frozen = json.loads(artifact.split('export const players = ', 1)[1].strip().rstrip(';'))
    current, computed = snapshot({k: row[0] for k, row in frozen.items()})
    if computed != frozen:
        raise ValueError('Player evidence differs from the published forecast')
    print(json.dumps(dict(history=ledger, metrics=metrics, current=current), sort_keys=True))
