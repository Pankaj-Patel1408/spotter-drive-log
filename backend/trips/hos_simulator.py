from datetime import datetime, timedelta

MAX_DRIVING_HOURS = 11.0
MAX_WINDOW_HOURS = 14.0
REQUIRED_BREAK_AFTER = 8.0
REQUIRED_BREAK_DURATION = 0.5
REQUIRED_REST_HOURS = 10.0
MAX_CYCLE_HOURS = 70.0
FUEL_EVERY_MILES = 1000.0
PICKUP_DURATION = 1.0
DROPOFF_DURATION = 1.0
FUEL_STOP_DURATION = 0.5
AVG_SPEED_MPH = 55.0


class DriverState:
    def __init__(self, cycle_used_hours: float, departure_time: datetime):
        self.current_time = departure_time
        self.hours_driven_today = 0.0
        self.window_start = None
        self.hours_since_last_break = 0.0
        self.cycle_hours_used = cycle_used_hours
        self.miles_since_fuel = 0.0
        self.total_miles = 0.0
        self.events = []


def simulate_trip(
    current_location: str,
    pickup_location: str,
    dropoff_location: str,
    cycle_used_hours: float,
    route_data: dict,
    departure_time: datetime = None,
) -> list:
    if departure_time is None:
        departure_time = datetime.now().replace(second=0, microsecond=0)
    state = DriverState(cycle_used_hours, departure_time)

    leg1_miles = route_data["leg1"]["distance_miles"]
    leg1_hours = route_data["leg1"]["duration_hours"]
    leg2_miles = route_data["leg2"]["distance_miles"]
    leg2_hours = route_data["leg2"]["duration_hours"]

    state.window_start = state.current_time

    _drive_segment(state, leg1_miles, leg1_hours, current_location, pickup_location)

    _add_event(state, "on_duty", PICKUP_DURATION, pickup_location, "Pickup stop")

    _drive_segment(state, leg2_miles, leg2_hours, pickup_location, dropoff_location)

    _add_event(state, "on_duty", DROPOFF_DURATION, dropoff_location, "Dropoff stop")
    _add_event(state, "off_duty", 0.25, dropoff_location, "End of trip")

    return state.events


def _drive_segment(state, distance_miles, duration_hours, from_location, to_location):
    if duration_hours <= 0:
        return

    miles_remaining = distance_miles
    hours_remaining = duration_hours
    miles_per_hour = distance_miles / duration_hours

    iteration_cap = 200
    iterations = 0

    while hours_remaining > 0.001 and iterations < iteration_cap:
        iterations += 1

        if state.miles_since_fuel >= FUEL_EVERY_MILES:
            loc = _interpolate_location(from_location, to_location, miles_remaining, distance_miles)
            _add_event(state, "on_duty", FUEL_STOP_DURATION, loc, "Fuel stop")
            state.miles_since_fuel = 0.0

        hours_until_break = max(0, REQUIRED_BREAK_AFTER - state.hours_since_last_break)
        hours_until_11hr = max(0, MAX_DRIVING_HOURS - state.hours_driven_today)
        hours_until_14hr = max(0, MAX_WINDOW_HOURS - _hours_since_window_start(state))
        hours_until_cycle = max(0, MAX_CYCLE_HOURS - state.cycle_hours_used)

        limits = [hours_remaining, hours_until_11hr, hours_until_14hr, hours_until_cycle]
        if hours_until_break > 0:
            limits.append(hours_until_break)

        drivable = min(limits)

        if drivable <= 0:
            _do_required_rest(state, to_location)
            continue

        miles_driven = drivable * miles_per_hour
        loc = _interpolate_location(from_location, to_location, miles_remaining, distance_miles)
        _add_event(state, "driving", drivable, loc, f"Driving toward {to_location}")

        state.hours_driven_today += drivable
        state.hours_since_last_break += drivable
        state.miles_since_fuel += miles_driven
        state.total_miles += miles_driven
        hours_remaining -= drivable
        miles_remaining -= miles_driven

        if hours_remaining <= 0.001:
            break

        if state.hours_since_last_break >= REQUIRED_BREAK_AFTER:
            loc = _interpolate_location(from_location, to_location, miles_remaining, distance_miles)
            _add_event(state, "off_duty", REQUIRED_BREAK_DURATION, loc, "Required 30-min break")
            state.hours_since_last_break = 0.0

        elif state.hours_driven_today >= MAX_DRIVING_HOURS:
            _do_required_rest(state, to_location)

        elif _hours_since_window_start(state) >= MAX_WINDOW_HOURS:
            _do_required_rest(state, to_location)

        elif state.cycle_hours_used >= MAX_CYCLE_HOURS:
            loc = _interpolate_location(from_location, to_location, miles_remaining, distance_miles)
            _add_event(state, "off_duty", 34.0, loc, "34-hour restart (70-hr cycle reached)")
            _reset_daily_limits(state)
            state.cycle_hours_used = 0.0


def _do_required_rest(state, location):
    _add_event(state, "off_duty", REQUIRED_REST_HOURS, location, "10-hour rest period")
    _reset_daily_limits(state)


def _reset_daily_limits(state):
    state.hours_driven_today = 0.0
    state.hours_since_last_break = 0.0
    state.window_start = state.current_time


def _add_event(state, event_type, duration_hours, location, notes):
    start = state.current_time
    end = start + timedelta(hours=duration_hours)

    state.events.append({
        "type": event_type,
        "start_time": start.isoformat(),
        "end_time": end.isoformat(),
        "duration_hours": round(duration_hours, 2),
        "location": location,
        "notes": notes,
    })

    if event_type in ("driving", "on_duty"):
        state.cycle_hours_used += duration_hours

    state.current_time = end


def _hours_since_window_start(state) -> float:
    if state.window_start is None:
        return 0.0
    diff = state.current_time - state.window_start
    return diff.total_seconds() / 3600


def _interpolate_location(from_loc, to_loc, miles_remaining, total_miles) -> str:
    progress = 1 - (miles_remaining / total_miles) if total_miles > 0 else 0
    if progress < 0.3:
        return f"Near {from_loc}"
    elif progress > 0.7:
        return f"Near {to_loc}"
    else:
        return f"En route ({from_loc} → {to_loc})"


def group_events_by_day(events: list) -> list:
    if not events:
        return []

    days = {}

    for event in events:
        start = datetime.fromisoformat(event["start_time"])
        end = datetime.fromisoformat(event["end_time"])

        current = start
        while current < end:
            day_key = current.date().isoformat()
            day_end = datetime(current.year, current.month, current.day, 23, 59, 59)
            segment_end = min(end, day_end)

            if day_key not in days:
                days[day_key] = []

            days[day_key].append({
                **event,
                "start_time": current.isoformat(),
                "end_time": segment_end.isoformat(),
                "duration_hours": round((segment_end - current).total_seconds() / 3600, 2),
            })

            current = segment_end + timedelta(seconds=1)

    result = []
    for i, (date_key, day_events) in enumerate(sorted(days.items())):
        totals = {"off_duty": 0.0, "driving": 0.0, "on_duty": 0.0, "sleeper": 0.0}

        log_segments = []
        for ev in day_events:
            start_dt = datetime.fromisoformat(ev["start_time"])
            end_dt = datetime.fromisoformat(ev["end_time"])

            start_min = start_dt.hour * 60 + start_dt.minute
            end_min = end_dt.hour * 60 + end_dt.minute
            if end_min == 0 and start_min > 0:
                end_min = 1440

            log_segments.append({
                "type": ev["type"],
                "start_minute": start_min,
                "end_minute": end_min,
                "location": ev["location"],
                "notes": ev["notes"],
            })

            status_key = ev["type"] if ev["type"] != "rest" else "off_duty"
            totals[status_key] = round(totals.get(status_key, 0) + ev["duration_hours"], 2)

        result.append({
            "date": date_key,
            "day_number": i + 1,
            "events": day_events,
            "log_segments": log_segments,
            "totals": totals,
        })

    return result
