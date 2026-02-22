import time
from .models import SecurityEvent
from django.utils.deprecation import MiddlewareMixin

class RequestLogMiddleware(MiddlewareMixin):
    def process_response(self, request, response):
        # Skip static files, admin, or favicon to reduce noise
        if any(prefix in request.path for prefix in ['/static/', '/admin/', '/favicon.ico']):
            return response

        # Only log authenticated requests or specific paths like login
        # If user is not authenticated, user will be None or AnonymousUser
        user = request.user if request.user.is_authenticated else None

        # Determine Event Type based on Method
        method = request.method
        if method == 'GET':
            event_type = 'READ' # Or just don't log GETs if too noisy
        elif method == 'POST':
            event_type = 'CREATE'
            if '/login/' in request.path:
                event_type = 'LOGIN'
        elif method in ['PUT', 'PATCH']:
            event_type = 'UPDATE'
        elif method == 'DELETE':
            event_type = 'DELETE'
        else:
            event_type = 'UNKNOWN'

        # Get IP
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')

        # Log to DB
        # We wrap in try-except to prevent logging errors from breaking the app
        try:
            # Avoid logging OPTIONS or pure reads if desired, but user said "toda la web"
            if method != 'OPTIONS': 
                SecurityEvent.objects.create(
                    event_type=event_type,
                    description=f"Action: {method} on {request.path}",
                    user=user,
                    ip_address=ip,
                    request_method=method,
                    request_path=request.path,
                    response_status=response.status_code
                )
        except Exception as e:
            print(f"Error logging request: {e}")

        return response
