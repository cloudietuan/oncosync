"""Independent default survival check using only Python's standard library. Add "tcga" or a cohort name like GSE71729 to check another one."""
import json, math, statistics, sys
from pathlib import Path

days = lambda months: math.floor(months * 365.25/12 + .5)
if "tcga" in sys.argv:
    rows = [(days(s["months"]), s["status"], s["apoc1"]) for s in json.loads(Path("src/data/tcga.json").read_text())["samples"]]
elif len(sys.argv) > 1:
    rows = [(days(s["months"]), s["status"], s["apoc1"]) for c in json.loads(Path("src/data/cohorts.json").read_text()) if c["id"]==sys.argv[1] for s in c["samples"]]
else:
    raw = json.loads(Path("src/data/geo.json").read_text())
    xs = next(g["values"] for g in raw["genes"] if g["symbol"] == "APOC1")
    rows = [(days(s["months"]), s["status"], x)
            for s, x in zip(raw["samples"], xs)
            if s["tissue"] == "Pancreatic tumor" and s["months"] is not None and s["status"] is not None]
cut = statistics.median(x for _, _, x in rows)
risk = []
survival = [1., 1.]
medians = [None, None]
score = variance = 0.
for day in sorted(set(t for t, e, _ in rows if e)):
    n, d = [[sum(cond(t, e) and (x >= cut) == group for t, e, x in rows) for group in (0, 1)]
            for cond in (lambda t, e: t >= day, lambda t, e: t == day and e)]
    for group in (0, 1):
        if n[group]:
            survival[group] *= 1 - d[group] / n[group]
            if survival[group] <= .5 and medians[group] is None:
                medians[group] = day
    risk.append((n, d))
    score += d[1] - sum(d)*n[1]/sum(n)
    if sum(n)>1:
        variance += math.prod(n)*sum(d)*(sum(n)-sum(d))/(sum(n)**2*(sum(n)-1))
lo, hi = -20., 20.
for _ in range(80):
    b = (lo+hi)/2
    hr = math.exp(b)
    if sum(d[1]-sum(d)*n[1]*hr/(n[0]+n[1]*hr) for n,d in risk)>0:
        lo = b
    else:
        hi = b
se = sum(sum(d)*math.prod(n)*hr/(n[0]+n[1]*hr)**2 for n,d in risk)**-.5
print("Low/high median days",medians,"log-rank p",math.erfc(abs(score)/math.sqrt(2*variance)),
      "HR",hr,"95% CI",math.exp(b-1.96*se),math.exp(b+1.96*se))
