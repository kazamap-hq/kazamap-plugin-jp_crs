# kazamap-plugin-jp_crs

The Japanese coordinate systems pack for [kazamap](https://github.com/kazamap-hq/kazamap), part of the bundle `kazamap-plugin-jp` (`plugins/all_jp/jp_crs`).

| What | File |
|---|---|
| SRIDs: JGD2011, JGD2000 and the old Tokyo datum, each as lon/lat, the plane rectangular coordinate systems 1–19 and UTM 51N–55N | `shared/srid.ts` |
| Hints: zone numbers and datum names in file names and text; the three datums are offered as variants of the same candidate (they differ by about 400 m) | `shared/srid.ts` |

Which prefectures a plane rectangular zone covers, and finding the municipality a point falls in, are in the region pack `jp` (`jp/shared/srid.ts`). The candidates are offered in import only while the region `jp` is chosen in setup (`regions` in `app.yaml`).

Check from kazamap's `api` folder:

```bash
npx tsx ../plugin-api/check.ts ../plugins/all_jp/jp_crs --official && npx tsx ../plugin-api/harness/run.ts ../plugins/all_jp/jp_crs
```

License: Apache-2.0. The SRID definitions come from the EPSG dataset.
