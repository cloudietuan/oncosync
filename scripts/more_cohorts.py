"""Build the extra APOC1 cohorts with Python 3, from the repository root.

    python3 scripts/more_cohorts.py [folder with files already downloaded]

Rules, fixed before any survival result was computed:
  1. Public pancreatic ductal adenocarcinoma cohorts with APOC1, survival time and survival status for each patient.
  2. Primary tumour only, one sample per patient, survival time above zero.
  3. If a platform has several APOC1 probes, use the one with the highest average signal.
  4. Same test as the first two groups: median split, high group includes the median. Every cohort is reported, whatever it shows.
  5. No patient twice. Left out for that reason:
       GSE28735: same lab and patients as GSE62452.
       GSE21501: its patients are in GSE71729 again (98 of 102 survival records match, and so do the expression profiles).
       GSE85916: all 79 of its patients are in E-MTAB-6134 again (same follow-up time and status, same type of array).
"""
import csv, gzip, io, json, math, sys, urllib.request
from pathlib import Path

GEO = "https://ftp.ncbi.nlm.nih.gov/geo/series/"
EBI = "https://ftp.ebi.ac.uk/biostudies/fire/E-MTAB-/134/E-MTAB-6134/Files/"
HGU219 = "11717986_a_at 11757373_x_at 11763647_at 11763648_x_at 11763649_x_at 11763789_at".split()  # every APOC1 probe set on GPL13667
FILES = {
    "GSE71729": GEO + "GSE71nnn/GSE71729/matrix/GSE71729_series_matrix.txt.gz",
    "GSE57495": GEO + "GSE57nnn/GSE57495/matrix/GSE57495_series_matrix.txt.gz",
    "GSE79668": GEO + "GSE79nnn/GSE79668/matrix/GSE79668_series_matrix.txt.gz",
    "GSE79668_counts": GEO + "GSE79nnn/GSE79668/suppl/GSE79668_51_tumors_sharedgenecounts.txt.gz",
    "E-MTAB-6134_sdrf": EBI + "E-MTAB-6134.sdrf.txt",
    "E-MTAB-6134_expr": EBI + "ProcessedExpression.tsv",  # 258 MB, read line by line
}
def lines(key):
    local = Path(sys.argv[1]) / key if len(sys.argv) > 1 else None
    raw = open(local, "rb") if local and local.exists() else urllib.request.urlopen(FILES[key])
    if raw.peek(2)[:2] == b"\x1f\x8b" if hasattr(raw, "peek") else FILES[key].endswith(".gz"):
        raw = gzip.GzipFile(fileobj=io.BytesIO(raw.read()))
    return io.TextIOWrapper(raw, encoding="latin1")
def tsv(key): return csv.reader(lines(key), delimiter="\t")

def geo(key, probes):
    """Sample ids, titles, one dict of characteristics per sample, and the wanted expression rows."""
    chars, rows, ids, titles, table = [], {}, [], [], False
    for r in tsv(key):
        if not r: continue
        if r[0] == "!series_matrix_table_begin": table = True
        elif r[0] == "!Sample_geo_accession": ids = r[1:]
        elif r[0] == "!Sample_title": titles = r[1:]
        elif r[0].startswith("!Sample_characteristics"): chars.append(r[1:])
        elif table and r[0] == "ID_REF": assert r[1:] == ids
        elif table and r[0] in probes: rows[r[0]] = list(map(float, r[1:]))
    people = [dict(c[i].split(": ", 1) for c in chars if ": " in c[i]) for i in range(len(ids))]
    assert len(set(ids)) == len(ids)
    return ids, titles, people, rows

def pick(rows, keep):
    """Rule 3. `keep` is the list of columns that are in the study."""
    assert rows and all(math.isfinite(v[i]) for v in rows.values() for i in keep)
    return max(rows, key=lambda p: sum(rows[p][i] for i in keep))

def build(name, ids, times, events, rows):
    keep = [i for i in range(len(ids)) if times[i] is not None and times[i] > 0 and events[i] in (0, 1)]
    probe = pick(rows, keep)
    samples = [dict(id=ids[i], months=round(times[i], 4), status=events[i], apoc1=round(rows[probe][i], 5)) for i in keep]
    print(name, len(samples), "patients", sum(s["status"] for s in samples), "deaths, probe", probe, "of", len(rows), "| left out", len(ids) - len(keep))
    return dict(id=name, probe=probe, samples=samples)

num = lambda v: float(v) if v not in (None, "", "NA", "not available") else None
event = lambda v: {"0": 0, "1": 1, "ALIVE": 0, "DEAD": 1}.get((v or "").upper())
out = []

ids, _, p, x = geo("GSE71729", ["APOC1"])
tumour = [c.get("tissue type") == "Primary" for c in p]
out.append(build("GSE71729", ids, [num(c.get("survival_months")) if t else None for c, t in zip(p, tumour)], [event(c.get("death_event_1death_0censor")) for c in p], x))

ids, _, p, x = geo("GSE57495", ["merck-NM_001645_x_at"])
out.append(build("GSE57495", ids, [num(c["overall survival (month)"]) for c in p], [event(c["vital.status"]) for c in p], x))

ids, titles, p, _ = geo("GSE79668", [])
rows = tsv("GSE79668_counts"); head = next(rows)[1:]; total = [0.0] * len(head); apoc1 = None
for r in rows:
    v = list(map(float, r[1:])); total = [a + b for a, b in zip(total, v)]
    if r[0].startswith("APOC1_"): assert apoc1 is None; apoc1 = v
cpm = {h: math.log2(a / t * 1e6 + 1) for h, a, t in zip(head, apoc1, total)}
match = [[h for h in head if t.startswith(h + "_") or t == h] for t in titles]
assert all(len(m) == 1 for m in match) and len({m[0] for m in match}) == len(head), [t for t, m in zip(titles, match) if len(m) != 1]
days = [num(c["survival time (days)"]) for c in p]
out.append(build("GSE79668", ids, [d * 12 / 365.25 if d is not None else None for d in days], [event(c["patient survival status"]) for c in p], {"APOC1 (log2 CPM)": [cpm[m[0]] for m in match]}))

rows = tsv("E-MTAB-6134_sdrf"); head = next(rows); col = lambda k: head.index(f"Characteristics[{k}]")
clin = {}
for r in rows:
    assert r[0] not in clin and r[col("disease")] == "pancreatic ductal adenocarcinoma" and r[col("sampling site")] == "neoplasm", r[:12]
    clin[r[0]] = (num(r[col("os.delay")]), event(r[col("os.event")]))
rows = tsv("E-MTAB-6134_expr"); ids = next(rows); x = {}
for r in rows:
    if r[0] in HGU219: x[r[0]] = list(map(float, r[1:]))
    if len(x) == len(HGU219): break
ids = ids[-len(next(iter(x.values()))):]
assert set(ids) == set(clin) and len(x) == len(HGU219)
out.append(build("E-MTAB-6134", ids, [clin[i][0] for i in ids], [clin[i][1] for i in ids], x))

Path("src/data/cohorts.json").write_text(json.dumps(out, indent=1) + "\n")
