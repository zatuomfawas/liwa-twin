"""Check, in about a minute, that every outside service Liwa Twin needs answers from YOUR network.
Run it before you build anything, and again on the demo-day laptop and Wi-Fi.

    python tools/preflight.py

Needs only Python itself (no pip installs). It downloads a few small pieces, nothing big.
"""
import json
import math
import os
import ssl
import sys
import urllib.error
import urllib.request

# Some macOS Python installations ship without the default CA symlinks.
# Keep explicit trust settings intact and never disable certificate checks.
CONTEXT = ssl.create_default_context()
if not CONTEXT.get_ca_certs() and not (os.getenv("SSL_CERT_FILE") or os.getenv("SSL_CERT_DIR")):
    try:
        import certifi
    except ImportError:
        if os.path.isfile("/etc/ssl/cert.pem"):
            CONTEXT.load_verify_locations("/etc/ssl/cert.pem")
    else:
        CONTEXT.load_verify_locations(certifi.where())

LON, LAT = 53.79, 23.125          # the middle of the default Liwa box
ORIGIN = "http://localhost:8000"  # where the site runs while you build


def quadkey(lon, lat, zoom):
    n = 2 ** zoom
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return "".join(str((1 if x & (1 << (z - 1)) else 0) + (2 if y & (1 << (z - 1)) else 0)) for z in range(zoom, 0, -1))


def tile_xy(lon, lat, z):
    n = 2 ** z
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return x, y


X13, Y13 = tile_xy(LON, LAT, 13)
CHECKS = [
    ("Palm map: CHMv2 tile over Liwa", "needed for Step 2",
     f"https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/{quadkey(LON, LAT, 10)}.tif", "tiff", False),
    ("Palm map, older backup: CHMv1", "used only if CHMv2 fails",
     f"https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{quadkey(LON, LAT, 9)}.tif", "tiff", False),
    ("Terrain heights: AWS Terrain Tiles", "needed for the 3D land",
     f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{X13}/{Y13}.png", "png", True),
    ("Satellite picture: EOX Sentinel-2 cloudless", "the land's picture",
     f"https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/13/{Y13}/{X13}.jpg", "jpeg", True),
    ("Backup picture: Esri World Imagery", "only if EOX fails",
     f"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/{Y13}/{X13}", "jpeg", True),
    ("3D library: deck.gl on unpkg", "primary 3D library",
     "https://unpkg.com/deck.gl@9.4.2/dist.min.js", "js", True),
    ("3D library: deck.gl on jsDelivr", "backup 3D library",
     "https://cdn.jsdelivr.net/npm/deck.gl@9.4.2/dist.min.js", "js", True),
    ("Weekly water: Open-Meteo forecast", "optional, hidden if unavailable",
     f"https://api.open-meteo.com/v1/forecast?latitude={LAT}&longitude={LON}&daily=et0_fao_evapotranspiration&forecast_days=7&timezone=Asia%2FDubai", "json", True),
]
MAGIC = {"tiff": (b"II*\x00", b"MM\x00*", b"II+\x00", b"MM\x00+"), "png": (b"\x89PNG",), "jpeg": (b"\xff\xd8",)}


def check(url, kind, needs_cors):
    req = urllib.request.Request(url, headers={"Origin": ORIGIN, "User-Agent": "Mozilla/5.0 LiwaTwin-preflight",
                                               "Range": "bytes=0-16383" if kind == "tiff" else "bytes=0-"})
    try:
        with urllib.request.urlopen(req, timeout=20, context=CONTEXT) as r:
            body = r.read(16384)
            status, cors = r.status, r.headers.get("Access-Control-Allow-Origin")
    except urllib.error.HTTPError as e:
        return False, f"the server answered {e.code}" + (" (file not found)" if e.code == 404 else "")
    except Exception as e:
        return False, f"no answer ({type(e).__name__}: {str(e)[:80]})"
    if kind == "js" and (not body or body.lstrip().startswith(b"<")):
        return False, "not a JavaScript bundle"
    if kind in MAGIC and not body.startswith(MAGIC[kind]):
        return False, f"answered {status}, but not with a {kind.upper()} file"
    if kind == "json":
        try:
            vals = json.loads(body)["daily"]["et0_fao_evapotranspiration"]
            extra = f", this week's reference evaporation {sum(vals) / len(vals):.1f} mm a day"
        except Exception:
            return False, "answered, but not with a forecast"
    else:
        extra = ""
    if needs_cors and cors not in ("*", ORIGIN):
        return False, "answered, but the browser will block it (no CORS permission)"
    return True, f"answered {status}{extra}"


def main():
    print(f"Checking the services Liwa Twin uses, from this computer and network:\n")
    problems = 0
    library_ok = False
    for name, why, url, kind, cors in CHECKS:
        ok, detail = check(url, kind, cors)
        if kind == "js":
            library_ok |= ok
        else:
            problems += not ok and "optional" not in why and "only if" not in why
        print(f"{'OK     ' if ok else 'PROBLEM'}  {name} ({why})\n         {detail}")
    print("\nEarth Engine (Step 4) needs you to sign in, so it cannot be checked here: open code.earthengine.google.com.")
    problems += not library_ok
    if problems:
        print(f"\n{problems} needed service(s) did not answer. Read the build guide's troubleshooting section, "
              "or try another network (a school or office network may block some of them; a phone hotspot usually works).")
        sys.exit(1)
    print("\nEverything the twin needs answered. You can build.")


if __name__ == "__main__":
    main()
