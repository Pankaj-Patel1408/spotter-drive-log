import logging
from datetime import datetime
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Trip
from .geocoding import geocode_address, autocomplete_address
from .routing import get_full_route
from .hos_simulator import simulate_trip, group_events_by_day

logger = logging.getLogger(__name__)


class PlanTripView(APIView):
    def post(self, request):
        data = request.data

        required = ['current_location', 'pickup_location', 'dropoff_location', 'current_cycle_used']
        for field in required:
            if data.get(field) is None or (isinstance(data.get(field), str) and not data[field].strip()):
                return Response({'error': f'{field} is required'}, status=400)

        try:
            current_cycle = float(data['current_cycle_used'])
        except (ValueError, TypeError) as e:
            logger.warning("Invalid current_cycle_used value=%r: %s", data['current_cycle_used'], e, exc_info=True)
            return Response({'error': 'current_cycle_used must be a number'}, status=400)

        if not (0 <= current_cycle <= 70):
            return Response({'error': 'current_cycle_used must be between 0 and 70'}, status=400)

        try:
            current_geo = geocode_address(data['current_location'])
        except Exception as e:
            logger.exception("Geocoding failed for current_location=%r: %s", data['current_location'], e)
            return Response({'error': f"Geocoding failed for current_location: {str(e)}"}, status=502)
        try:
            pickup_geo = geocode_address(data['pickup_location'])
        except Exception as e:
            logger.exception("Geocoding failed for pickup_location=%r: %s", data['pickup_location'], e)
            return Response({'error': f"Geocoding failed for pickup_location: {str(e)}"}, status=502)
        try:
            dropoff_geo = geocode_address(data['dropoff_location'])
        except Exception as e:
            logger.exception("Geocoding failed for dropoff_location=%r: %s", data['dropoff_location'], e)
            return Response({'error': f"Geocoding failed for dropoff_location: {str(e)}"}, status=502)

        if not current_geo:
            return Response({'error': f"Could not find: {data['current_location']}"}, status=400)
        if not pickup_geo:
            return Response({'error': f"Could not find: {data['pickup_location']}"}, status=400)
        if not dropoff_geo:
            return Response({'error': f"Could not find: {data['dropoff_location']}"}, status=400)

        try:
            route_data = get_full_route(current_geo, pickup_geo, dropoff_geo)
        except Exception as e:
            logger.exception("Route calculation failed: %s", e)
            return Response({'error': f"Could not calculate route: {str(e)}"}, status=502)
        if not route_data:
            return Response({'error': 'Could not calculate route'}, status=502)

        raw_dt = data.get('departure_time', '').strip()
        if raw_dt:
            try:
                departure_time = datetime.fromisoformat(raw_dt)
            except ValueError as e:
                logger.warning("Invalid departure_time value=%r: %s", raw_dt, e, exc_info=True)
                return Response({'error': 'Invalid departure_time format'}, status=400)
        else:
            departure_time = datetime.now().replace(second=0, microsecond=0)

        events = simulate_trip(
            current_location=data['current_location'],
            pickup_location=data['pickup_location'],
            dropoff_location=data['dropoff_location'],
            cycle_used_hours=current_cycle,
            route_data=route_data,
            departure_time=departure_time,
        )

        daily_logs = group_events_by_day(events)

        result = {
            'locations': {
                'current': {**current_geo, 'label': data['current_location']},
                'pickup': {**pickup_geo, 'label': data['pickup_location']},
                'dropoff': {**dropoff_geo, 'label': data['dropoff_location']},
            },
            'route': {
                'leg1_geometry': route_data['leg1']['geometry'],
                'leg2_geometry': route_data['leg2']['geometry'],
                'total_distance_miles': route_data['total_distance_miles'],
                'total_duration_hours': route_data['total_duration_hours'],
            },
            'summary': {
                'total_days': len(daily_logs),
                'total_drive_hours': round(
                    sum(e['duration_hours'] for e in events if e['type'] == 'driving'), 1
                ),
                'total_on_duty_hours': round(
                    sum(e['duration_hours'] for e in events if e['type'] in ('driving', 'on_duty')), 1
                ),
                'cycle_hours_remaining': round(
                    70 - current_cycle - sum(
                        e['duration_hours'] for e in events if e['type'] in ('driving', 'on_duty')
                    ), 1
                ),
            },
            'daily_logs': daily_logs,
        }

        try:
            trip = Trip.objects.create(
                current_location=data['current_location'],
                pickup_location=data['pickup_location'],
                dropoff_location=data['dropoff_location'],
                current_cycle_used=current_cycle,
                result=result,
            )
        except Exception as e:
            logger.exception("Failed to save trip to database: %s", e)
            return Response({'error': 'Failed to save trip. Database may be unavailable.'}, status=503)

        return Response({'trip_id': str(trip.id), **result}, status=201)


class GetTripView(APIView):
    def get(self, request, trip_id):
        try:
            trip = Trip.objects.get(id=trip_id)
            return Response({'trip_id': str(trip.id), **trip.result})
        except Trip.DoesNotExist:
            return Response({'error': 'Trip not found'}, status=404)


class AutocompleteView(APIView):
    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if len(query) < 2:
            return Response([])
        try:
            results = autocomplete_address(query)
        except Exception as e:
            logger.exception("Autocomplete failed for query=%r", query)
            return Response({'error': f"Autocomplete failed: {str(e)}"}, status=502)
        return Response(results)
