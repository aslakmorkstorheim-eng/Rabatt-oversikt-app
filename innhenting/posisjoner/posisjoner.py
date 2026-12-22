"""Finner posisjonen til butikkene i data/butikker.json i Overture Maps, og skriver data/posisjoner.json."""

import functools
import json
import math
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data"
BØTTE = "overturemaps-us-west-2"
NORGE = {"xmin": 4.0, "ymin": 57.8, "xmax": 31.6, "ymax": 71.4}
MIN_SIKKERHET = 0.6
SAMME_STED_M = 100


@functools.lru_cache(maxsize=None)
def normaliser(tekst):
    """Samme regler som i src/kobling.ts, så navn som «Kitch’n» og «XL-BYGG» gjenkjennes likt."""
    tekst = re.sub(r"[’'`´]", "", tekst.lower())
    tekst = re.sub(r"\s*&\s*", "&", tekst)
    return f" {re.sub(r'[^a-z0-9æøåäöü&]+', ' ', tekst).strip()} "


def finn_butikk(navn, butikker):
    """Butikken et sted tilhører. Stedsnavnet må begynne med butikknavnet: «Vianor Bergen»."""
    normalt = normaliser(navn)
    best = None
    for butikk in butikker:
        if any(normaliser(ord_) in normalt for ord_ in butikk.get("ikke", [])):
            continue
        for alias in map(normaliser, [butikk["navn"], *butikk.get("alias", [])]):
            if normalt.startswith(alias) and (best is None or len(alias) > best[1]):
                best = (butikk["id"], len(alias))
    return best and best[0]


def meter(a, b):
    lengde = (a[1] - b[1]) * math.cos(math.radians(a[0]))
    return math.hypot(a[0] - b[0], lengde) * 111_195


def samle(steder, butikker):
    funnet = {}
    for sted in steder:
        navn = (sted["names"] or {}).get("primary")
        land = {(a or {}).get("country") for a in sted["addresses"] or []}
        if not navn or "NO" not in land or (sted["confidence"] or 0) < MIN_SIKKERHET:
            continue
        if sted["operating_status"] not in (None, "open"):
            continue
        if butikk := finn_butikk(navn, butikker):
            boks = sted["bbox"]
            punkt = [round((boks["ymin"] + boks["ymax"]) / 2, 5), round((boks["xmin"] + boks["xmax"]) / 2, 5)]
            funnet.setdefault(butikk, []).append((-sted["confidence"], punkt))
    for butikk in butikker:
        for punkt in butikk.get("fast", []):
            funnet.setdefault(butikk["id"], []).append((-1, punkt))
    return {id_: slå_sammen(treff) for id_, treff in sorted(funnet.items())}


def slå_sammen(treff):
    """Samme butikk er ofte registrert flere ganger. Den sikreste registreringen beholdes."""
    punkter = []
    for _, punkt in sorted(treff):
        if all(meter(punkt, p) > SAMME_STED_M for p in punkter):
            punkter.append(punkt)
    return sorted(punkter)


def hent_steder():
    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.fs as fs

    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"))
    utgaver = s3.get_file_info(fs.FileSelector(f"{BØTTE}/release"))
    nyeste = max(u.path for u in utgaver if u.type == fs.FileType.Directory)
    print(f"Leser {nyeste}")
    steder = ds.dataset(f"{nyeste}/theme=places/type=place", filesystem=s3, format="parquet")
    boks = {k: pc.field("bbox", k) for k in NORGE}
    innenfor = (
        (boks["xmin"] > NORGE["xmin"])
        & (boks["xmax"] < NORGE["xmax"])
        & (boks["ymin"] > NORGE["ymin"])
        & (boks["ymax"] < NORGE["ymax"])
    )
    kolonner = ["names", "addresses", "bbox", "confidence", "operating_status"]
    for bunke in steder.to_batches(columns=kolonner, filter=innenfor):
        yield from bunke.to_pylist()


def main():
    butikker = json.loads((DATA / "butikker.json").read_text("utf-8"))
    posisjoner = samle(hent_steder(), butikker)
    for butikk in butikker:
        print(f"{butikk['navn']}: {len(posisjoner.get(butikk['id'], []))}")
    if len(posisjoner) < len(butikker) * 0.8:
        sys.exit("For mange butikker mangler posisjon. Beholder forrige fil.")
    fil = DATA / "posisjoner.json"
    if fil.exists() and json.loads(fil.read_text("utf-8"))["posisjoner"] == posisjoner:
        return print("Ingen endringer.")
    ut = {"oppdatert": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "posisjoner": posisjoner}
    fil.write_text(json.dumps(ut, separators=(",", ":")) + "\n", "utf-8")


if __name__ == "__main__":
    main()
