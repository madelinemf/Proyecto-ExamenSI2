import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model

User = get_user_model()
try:
    user = User.objects.get(username='admin123')
    user.user_type = 'admin'
    user.save()
    print(f"Successfully updated user {user.username} to role {user.user_type}")
except User.DoesNotExist:
    print("User admin123 not found")
except Exception as e:
    print(f"Error: {e}")
