"""Rebuild the ten-gene panel with Python 3, from the repository root."""
import csv, gzip, hashlib, json, math, urllib.request
from pathlib import Path
import sys

sources = {
    "matrix": ("series/GSE62nnn/GSE62452/matrix/GSE62452_series_matrix.txt.gz",
               "8f41d5b3f11451e653fd6bfc0c6b216c219d46711a7676d1e453dee16a078cba"),
    "ann": ("platforms/GPL6nnn/GPL6244/annot/GPL6244.annot.gz",
            "99ee70f87e02c75ff1c8dc57b6c40c0482c7ef2760e004301315ac34344ac6dc")
}
def rows(key):
    path, digest = sources[key]
    raw = ((Path(sys.argv[1]) / (key + ".gz")).read_bytes() if len(sys.argv)>1 else
           urllib.request.urlopen("https://ftp.ncbi.nlm.nih.gov/geo/" + path).read())
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("Upstream file changed: " + key)
    return csv.reader(gzip.decompress(raw).decode("latin1").splitlines(), delimiter="\t", quoting=csv.QUOTE_NONE)

genes = "APOC1 CD8A PDCD1 CD274 PRF1 GZMA CTLA4 CXCL9 IL10 TGFB1".split()
probes = {}
for r in rows("ann"):
    if len(r)>2 and r[2] in genes:
        assert r[2] not in probes
        probes[r[2]] = r[0]
assert len(probes)==len(genes)
meta, values = {}, {}
for r in rows("matrix"):
    if not r: continue
    key = r[0].strip('"')
    if key in probes.values():
        values[key] = list(map(float,r[1:]))
    elif key in ("!Sample_title","!Sample_geo_accession","ID_REF","!Sample_platform_id","!Sample_characteristics_ch1"):
        cells = [v.strip('"') for v in r[1:]]
        if key == "!Sample_characteristics_ch1":
            key = cells[0].split(": ")[0]
            cells = [v.split(": ")[-1] for v in cells]
        meta[key] = cells
ids = meta["ID_REF"]
assert ids == meta["!Sample_geo_accession"] and len(ids)==len(set(ids))==130
assert set(meta["!Sample_platform_id"])=={"GPL6244"}
assert all(len(a)==130 for a in meta.values())
assert all(len(a)==130 and all(map(math.isfinite,a)) for a in values.values())
samples = []
for i, gsm in enumerate(ids):
    t = meta["tissue"][i]
    assert t in ("Pancreatic tumor","adjacent pancreatic non-tumor"),t
    months,status = meta["survival months"][i],meta["survival status"][i]
    assert (months,status) in [("",""),("?","?")] or (float(months)>=0 and status in ("0","1"))
    assert gsm.startswith("GSM")
    samples.append(dict(id=gsm,title=meta["!Sample_title"][i],tissue=t,stage=meta["Stage"][i] or None,
                        months=float(months) if status in ("0","1") else None,
                        status=int(status) if status in ("0","1") else None))
data = dict(samples=samples,genes=[dict(symbol=g,probe=probes[g],values=values[probes[g]]) for g in genes])
Path("src/data/geo.json").write_text(json.dumps(data,indent=2)+"\n")
