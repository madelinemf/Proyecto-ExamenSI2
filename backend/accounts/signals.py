from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.contrib.auth import get_user_model
from .models import Unit, CommonArea, Reservation, MaintenanceRequest, SecurityEvent

User = get_user_model()

# List of models to track
TRACKED_MODELS = [
    (User, 'Usuario'),
    (Unit, 'Unidad'),
    (CommonArea, 'Área Común'),
    (Reservation, 'Reserva'),
    (MaintenanceRequest, 'Solicitud de Mantenimiento'),
]

@receiver(post_save)
def log_create_update(sender, instance, created, **kwargs):
    model_info = next((name for model, name in TRACKED_MODELS if sender == model), None)
    
    if model_info:
        action = 'CREATE' if created else 'UPDATE'
        action_verb = 'Creado' if created else 'Actualizado'
        
        # Try to identify who made the change (this is limited in signals, usually handled in views/middleware)
        # For now, we log the system event. 
        # Ideally, we would need a middleware to capture the current user, or simple pass 'system' logic.
        
        description = f"{model_info} {action_verb}: {str(instance)}"
        
        SecurityEvent.objects.create(
            event_type=action,
            description=description,
            # user=... we don't have request.user here easily without middleware
        )

@receiver(post_delete)
def log_delete(sender, instance, **kwargs):
    model_info = next((name for model, name in TRACKED_MODELS if sender == model), None)
    
    if model_info:
        description = f"{model_info} Eliminado: {str(instance)}"
        
        SecurityEvent.objects.create(
            event_type='DELETE',
            description=description,
        )
