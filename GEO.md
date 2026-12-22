# OncoSync public expression panel

[NCBI GEO GSE62452](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE62452) is the source. This release uses the public series directly. No values from the legacy P-series table are carried forward.

- [RMA-normalized series matrix](https://ftp.ncbi.nlm.nih.gov/geo/series/GSE62nnn/GSE62452/matrix/GSE62452_series_matrix.txt.gz)
- [GPL6244 gene annotations](https://ftp.ncbi.nlm.nih.gov/geo/platforms/GPL6nnn/GPL6244/annot/GPL6244.annot.gz)

Run `python3 scripts/geo.py` from the repository root. The script checks both SHA-256 hashes, matches exact symbols to unique probes, confirms GSM order and preserves the source values for the 10 selected genes across all 130 arrays. It writes `src/data/geo.json`. Raw months and status are null when blank or unknown. Age and sex are unavailable. The release date records ingestion.

Of 69 tumour arrays, GSM1527113, GSM1527119 and GSM1527121 have unknown outcomes. GSM1527153 (E138-Tp1) has no follow-up. The E138-Tn record GSM1527154 has follow-up but is adjacent tissue. Never transfer outcomes between records. Exclude all 61 adjacent arrays from survival. Count status 1 as death and 0 as censored. Convert reported months to the nearest day using 365.25/12. Omit ambiguous stage >IIB from stage-adjusted models.

Run `python3 scripts/check_geo.py` for a second implementation of the median split, product-limit medians, log-rank test and Breslow Cox group comparison. Run `npm test` for regression checks. The high group includes the median. Compare the entire survival curves before interpreting a difference between medians.

Correlations describe all tissues, including paired samples. The exploratory 500-day benchmark excludes records censored by day 500. Its scores are computed proxies. The GEO data contain no vaccine response, dose, batch or safety measurements. Simulations and demo modules have separate provenance.

## Second group: TCGA-PAAD

`python3 scripts/tcga.py` rebuilds `src/data/tcga.json` from the public [cBioPortal study](https://www.cbioportal.org/study/summary?id=paad_tcga_pan_can_atlas_2018). `scripts/tcga_pdac_ids.txt` holds the 151 samples marked PDAC with RNA data in Table S1 of [Nicolle et al. 2019](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6357157/). The paper's text counts 150.

The cohort, median split and tests were fixed before the survival result was computed. Run `python3 scripts/check_geo.py tcga` for the independent check. Never pool the two groups. Their expression scales differ.
