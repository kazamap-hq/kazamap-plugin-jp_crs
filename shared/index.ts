// Japan CRS pack: SRID table, scoring candidates, datums and text hints for JGD2011 / JGD2000 / Tokyo Datum.
// Prefecture-to-zone mapping and the municipalities that contain a point stay in the jp region pack.
import type { RegionPack } from "kazamap-plugin-api"
import { JP_CRS_SRID } from "./srid"

const pack: RegionPack = {
    srid: JP_CRS_SRID,
}

export default pack
