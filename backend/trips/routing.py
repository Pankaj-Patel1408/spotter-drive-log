import requests

OSRM_BASE = "https://router.project-osrm.org/route/v1/driving"


def get_route(origin: dict, destination: dict) -> dict:
    coords = f"{origin['lng']},{origin['lat']};{destination['lng']},{destination['lat']}"
    url = f"{OSRM_BASE}/{coords}"
    params = {
        "overview": "full",
        "geometries": "geojson",
        "steps": "false",
    }

    try:
        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()
        data = response.json()

        route = data["routes"][0]
        return {
            "distance_miles": round(route["distance"] * 0.000621371, 1),
            "duration_hours": round(route["duration"] / 3600, 2),
            "geometry": route["geometry"],
        }
    except Exception:
        raise


def get_full_route(current: dict, pickup: dict, dropoff: dict) -> dict:
    leg1 = get_route(current, pickup)
    leg2 = get_route(pickup, dropoff)

    if not leg1 or not leg2:
        return None

    return {
        "leg1": leg1,
        "leg2": leg2,
        "total_distance_miles": round(leg1["distance_miles"] + leg2["distance_miles"], 1),
        "total_duration_hours": round(leg1["duration_hours"] + leg2["duration_hours"], 2),
    }
