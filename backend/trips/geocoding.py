import requests

PHOTON_URL = "https://photon.komoot.io/api/"
HEADERS = {"User-Agent": "spotter-driving-log/1.0 (contact: suraj@mindpathtech.com)"}


def autocomplete_address(query: str, limit: int = 5) -> list:
    params = {"q": query, "limit": limit, "lang": "en"}
    try:
        response = requests.get(PHOTON_URL, params=params, headers=HEADERS, timeout=5)
        response.raise_for_status()
        features = response.json().get("features", [])
        results = []
        for f in features:
            props = f.get("properties", {})
            if props.get("countrycode", "").upper() != "US":
                continue
            results.append({
                "display_name": _build_display_name(props),
                "short_name": _build_short_name(props),
            })
        return results[:limit]
    except Exception:
        raise


def geocode_address(address: str) -> dict:
    params = {"q": address, "limit": 5, "lang": "en"}
    try:
        response = requests.get(PHOTON_URL, params=params, headers=HEADERS, timeout=10)
        response.raise_for_status()
        features = response.json().get("features", [])

        for f in features:
            props = f.get("properties", {})
            if props.get("countrycode", "").upper() != "US":
                continue
            coords = f["geometry"]["coordinates"]  # [lon, lat]
            return {
                "lat": float(coords[1]),
                "lng": float(coords[0]),
                "display_name": _build_display_name(props),
            }

        return None
    except Exception:
        raise


def _build_display_name(props: dict) -> str:
    parts = []
    for key in ("name", "street", "city", "state", "postcode"):
        if props.get(key):
            parts.append(props[key])
    parts.append("USA")
    return ", ".join(parts)


def _build_short_name(props: dict) -> str:
    parts = []
    for key in ("city", "town", "village", "county"):
        if props.get(key):
            parts.append(props[key])
            break
    if props.get("state"):
        parts.append(props["state"])
    if not parts and props.get("name"):
        parts.append(props["name"])
    return ", ".join(parts)
