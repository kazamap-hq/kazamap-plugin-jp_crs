// SRIDs for Japan (SridProvider): lon/lat for JGD2011 / JGD2000 / Tokyo Datum, Japan Plane Rectangular Coordinate System (Heimen Chokkaku Zahyokei) zones 1-19, and UTM 51-55.
// Scoring itself (share of points in range, hints, ordering) is in the core shared/ingest/srid.ts. This file only holds the table and how to read hints such as file names.
// The zone-to-prefecture mapping (subdivisions) and the reference data that finds the municipality containing a point (locateReference) are in the jp region pack (jp/shared/srid.ts).
//
// Known limits:
// - Plane rectangular zones are all coordinates relative to each zone's origin, so "falls within Japan" cannot tell them apart. A prefecture in the address adds score,
//   but for Tokyo, zones 9, 14, 18 and 19 tie.
// - Swapping X / Y in zone 9 lands in Saitama Prefecture (plausible on land).
// - Datums (JGD2011 / JGD2000 / Tokyo Datum) differ by about 400 m, which a point range cannot show, so they are listed as separate candidates with the same score (datumVariants).
import type { SridEntry, SridProvider } from "kazamap-plugin-api"

type Datum = "jgd2011" | "jgd2000" | "tokyo"

const PLANE_ZONES = Array.from({ length: 19 }, (_v, i) => i + 1)
const UTM_ZONES = [51, 52, 53, 54, 55]

/** EPSG of lon/lat, per datum. */
const GEOGRAPHIC: Record<Datum, number> = { jgd2011: 6668, jgd2000: 4612, tokyo: 4301 }
/** Plane rectangular zone -> EPSG (per datum; base + zone). */
const PLANE_BASE: Record<Datum, number> = { jgd2011: 6668, jgd2000: 2442, tokyo: 30160 }
/** UTM (JGD2011 has five zones, 51 to 55; EPSG 6688 to 6692). */
const UTM_JGD2011_BASE = 6637

const DATUM_LABELS: Record<Datum, { ja_JP: string, en_US: string }> = {
    jgd2011: { ja_JP: "世界測地系 JGD2011", en_US: "JGD2011" },
    jgd2000: { ja_JP: "世界測地系 JGD2000", en_US: "JGD2000" },
    tokyo: { ja_JP: "日本測地系", en_US: "Tokyo Datum" },
}

/** Roman numerals of the plane rectangular zones (for display). */
const ZONE_ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX"]

const geographic = (datum: Datum): SridEntry => ({
    srid: GEOGRAPHIC[datum], kind: "geographic", datum, zone: null,
    label: { ja_JP: `${DATUM_LABELS[datum].ja_JP} 緯度経度`, en_US: `${DATUM_LABELS[datum].en_US} lon/lat` },
})
const plane = (datum: Datum, zone: number): SridEntry => ({
    srid: PLANE_BASE[datum] + zone, kind: "plane", datum, zone,
    label: { ja_JP: `${DATUM_LABELS[datum].ja_JP} 平面直角 ${zone} 系`, en_US: `${DATUM_LABELS[datum].en_US} Plane Rectangular CS ${ZONE_ROMAN[zone]}` },
})
const utm = (zone: number): SridEntry => ({
    srid: UTM_JGD2011_BASE + zone, kind: "utm", datum: "jgd2011", zone,
    label: { ja_JP: `${DATUM_LABELS.jgd2011.ja_JP} UTM ${zone}N`, en_US: `${DATUM_LABELS.jgd2011.en_US} UTM ${zone}N` },
})

const DATUMS: Datum[] = ["jgd2011", "jgd2000", "tokyo"]

const ROMAN: Record<string, number> = {
    i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10,
    xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16, xvii: 17, xviii: 18, xix: 19,
}

/**
 * Reads zones and datum from text (file name, contents of .prj). The core converts full-width digits and Roman numeral characters to half-width with NFKC before passing them.
 */
const hints = (s: string): { zones: number[], datum: string | null } => {
    const zones = new Set<number>()
    // Forms such as "zone 9" in Japanese, "Roman numeral + zone", "plane rectangular 9", Zone_9, JPRCS9 (.prj "Japan_Zone_9") and 9kei.
    for (const m of s.matchAll(/(?:第\s*)?(\d{1,2}|[IVX]{1,5})\s*系/gi)) {
        const z = /^\d+$/.test(m[1]) ? Number(m[1]) : ROMAN[m[1].toLowerCase()]
        if (z && PLANE_ZONES.includes(z)) { zones.add(z) }
    }
    for (const m of s.matchAll(/(?:zone|jprcs|平面直角(?:座標系?)?)[\s_-]*(\d{1,2})(?!\d)/gi)) {
        const z = Number(m[1])
        if (PLANE_ZONES.includes(z)) { zones.add(z) }
    }
    // Romanized "9kei" (tokyo_9kei.csv).
    for (const m of s.matchAll(/(?<![\d])(\d{1,2})[\s_-]*kei(?![a-z])/gi)) {
        const z = Number(m[1])
        if (PLANE_ZONES.includes(z)) { zones.add(z) }
    }
    // A year-suffixed name comes first because the Japanese name "Nihon Sokuchikei 2011" means JGD2011. The place name Tokyo (tokyo_9kei.csv) is not treated as a datum.
    // "World geodetic system" alone means WGS84 (it also fits JGD2011 lon/lat; the core's wgs84Equivalent).
    const datum =
        /JGD[\s_-]*2011|(?:測地成果|測地系)\s*2011/i.test(s) ? "jgd2011"
            : /JGD[\s_-]*2000|(?:測地成果|測地系)\s*2000/i.test(s) ? "jgd2000"
                : /Tokyo[\s_-]*(?:Datum|1918)|GCS_Tokyo|D_Tokyo|旧?日本測地系|旧測地系|Bessel/i.test(s) ? "tokyo"
                    : /世界測地系/.test(s) ? "wgs84"
                        : null
    return { zones: [...zones], datum }
}

export const JP_CRS_SRID: SridProvider = {
    srids: [
        ...DATUMS.map(geographic),
        ...DATUMS.flatMap(d => PLANE_ZONES.map(z => plane(d, z))),
        ...UTM_ZONES.map(utm),
    ],
    // Only the representative datum (JGD2011) is converted; the others are added later through datumVariants.
    candidates: [
        ...PLANE_ZONES.flatMap(zone => [false, true].map(swap => ({ srid: PLANE_BASE.jgd2011 + zone, swap }))),
        ...UTM_ZONES.map(zone => ({ srid: UTM_JGD2011_BASE + zone, swap: false })),
    ],
    datumVariants: {
        // Lon/lat: JGD2011 / JGD2000 / Tokyo Datum (added to the core's 4326 candidates).
        4326: DATUMS.map(d => GEOGRAPHIC[d]),
        // Plane rectangular: JGD2000 / Tokyo Datum.
        ...Object.fromEntries(PLANE_ZONES.map(z => [PLANE_BASE.jgd2011 + z, [PLANE_BASE.jgd2000 + z, PLANE_BASE.tokyo + z]])),
    },
    datums: [
        {
            id: "jgd2011", label: DATUM_LABELS.jgd2011, factor: 0.99, wgs84Equivalent: true, shortLabel: { ja_JP: "2011", en_US: "2011" },
            hint: { ja_JP: "東日本大震災の後（2011 年〜）の測量成果。今の公共のデータの多くはこれ。", en_US: "Survey results after the 2011 Tohoku earthquake. Most current public data." },
        },
        {
            id: "jgd2000", label: DATUM_LABELS.jgd2000, factor: 0.97, shortLabel: { ja_JP: "2000", en_US: "2000" },
            hint: { ja_JP: "2002〜2011 年ごろの測量成果。少し古いデータで .prj に JGD2000 とあればこれ。", en_US: "Survey results from about 2002 to 2011. Use this if the .prj says JGD2000." },
        },
        {
            id: "tokyo", label: DATUM_LABELS.tokyo, factor: 0.95,
            hint: { ja_JP: "2002 年より前の古い測地系（旧日本測地系・Tokyo Datum）。世界測地系とは 400 m ほどずれます。古い地図・台帳のデータで、地図で重ねて 400 m ずれていればこれ。", en_US: "The old Tokyo Datum used before 2002. About 400 m off from JGD/WGS84. Typical of old maps and registers." },
        },
    ],
    // JGD2011 and JGD2000 are both world geodetic systems (based on ITRF) and PROJ gives the same result (the only difference is the coordinate revision after the eastern Japan crustal deformation).
    // The difference is hard for users to see, so they are grouped as one and switched between 2011 and 2000 inside the group.
    datumGroups: [
        {
            id: "jgd", label: { ja_JP: "世界測地系（JGD）", en_US: "JGD" }, datums: ["jgd2011", "jgd2000"],
            hint: { ja_JP: "2011 と 2000 は、地図に出すと同じ位置になります（違うのは東日本の座標の改定だけ）。迷ったら 2011。", en_US: "2011 and 2000 land on the same position on the map (they differ only in the revised coordinates of eastern Japan). If unsure, use 2011." },
        },
    ],
    hints,
    ai: "Common in Japan: 6668 (JGD2011 lon/lat), 4612 (JGD2000 lon/lat), 4301 (Tokyo datum lon/lat), 6669-6687 (JGD2011 plane rectangular zones 1-19 / 平面直角座標系 1-19 系), 2443-2461 (JGD2000 zones 1-19), 30161-30179 (Tokyo datum zones 1-19), 6688-6692 (JGD2011 UTM 51N-55N). Note that in the plane rectangular systems X is northing and Y is easting",
}
