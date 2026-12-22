"""Rebuild the second APOC1 cohort (TCGA-PAAD) with Python 3, from the repository root.

Rules were fixed before the survival result was computed:
  1. Tumours that Nicolle et al. 2019 (Cancers 11:126, Table S1) confirmed as ductal adenocarcinoma with RNA data.
  2. Primary tumour, one per patient, with APOC1, survival time and survival status.
  3. Same analysis as GSE62452: median split, high group includes the median.
"""
import json, math, sys, urllib.request
from pathlib import Path

study = "paad_tcga_pan_can_atlas_2018"
api = "https://www.cbioportal.org/api"
sources = {
    "expr": f"{api}/molecular-profiles/{study}_rna_seq_v2_mrna/molecular-data?sampleListId={study}_rna_seq_v2_mrna&entrezGeneId=341",
    "pat": f"{api}/studies/{study}/clinical-data?clinicalDataType=PATIENT&pageSize=100000",
}
def load(key):
    raw = ((Path(sys.argv[1]) / (key + ".json")).read_bytes() if len(sys.argv)>1 else
           urllib.request.urlopen(sources[key]).read())
    return json.loads(raw)

curated = Path("scripts/tcga_pdac_ids.txt").read_text().split()
assert len(curated)==len(set(curated))==151 and all(s.endswith("-01") for s in curated)
expr = {}
for r in load("expr"):
    assert r["entrezGeneId"]==341 and r["sampleId"] not in expr
    expr[r["sampleId"]] = r["value"]
clin = {}
for r in load("pat"):
    clin.setdefault(r["patientId"], {})[r["clinicalAttributeId"]] = r["value"]

samples, dropped = [], []
for s in curated:
    c, x = clin.get(s[:12], {}), expr.get(s)
    months, status = c.get("OS_MONTHS"), c.get("OS_STATUS")
    if x is None or months is None or status is None:
        dropped.append(s)
        continue
    assert status in ("0:LIVING","1:DECEASED") and float(months)>=0 and math.isfinite(x) and x>=0
    samples.append(dict(id=s, months=float(months), status=int(status[0]), apoc1=round(math.log2(x+1),5)))
assert len({s["id"][:12] for s in samples})==len(samples)
data = dict(curated=len(curated), profiled=len(expr), dropped=dropped, samples=samples)
Path("src/data/tcga.json").write_text(json.dumps(data,indent=1)+"\n")
print(len(samples),"patients",sum(s["status"] for s in samples),"deaths; dropped",dropped)
