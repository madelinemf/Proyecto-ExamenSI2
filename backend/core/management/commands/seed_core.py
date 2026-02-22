from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from accounts.models import Unit, CommonArea, Visitor, Vehicle, VehiclePlate
from datetime import time, timedelta
import random

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds the database with initial data for testing'

    def handle(self, *args, **options):
        self.stdout.write('Seeding data...')
        
        # 1. Crear Usuarios
        self.create_users()
        
        # 2. Crear Unidades
        self.create_units()
        
        # 3. Asignar Residentes a Unidades
        self.assign_residents()
        
        # 4. Crear Áreas Comunes
        self.create_common_areas()

        # 5. Crear Vehículos (Opcional, para pruebas de OCR)
        self.create_vehicles()

        self.stdout.write(self.style.SUCCESS('Successfully seeded database'))

    def create_users(self):
        # Admin
        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser('admin', 'admin@example.com', 'admin123', user_type='admin', dni='00000001')
            self.stdout.write('Created admin user')

        # Security
        if not User.objects.filter(username='security').exists():
            User.objects.create_user('security', 'security@example.com', 'security123', user_type='security', dni='00000002')
            self.stdout.write('Created security user')
        
        # Residents
        for i in range(1, 6):
            username = f'resident{i}'
            if not User.objects.filter(username=username).exists():
                User.objects.create_user(username, f'{username}@example.com', 'res123', user_type='resident', dni=f'1000000{i}')
                self.stdout.write(f'Created {username}')

    def create_units(self):
        floors = [1, 2, 3]
        apts = ['A', 'B', 'C']
        
        for floor in floors:
            for apt in apts:
                number = f"{floor}{apt}"
                if not Unit.objects.filter(number=number).exists():
                    Unit.objects.create(number=number, floor=floor)
                    self.stdout.write(f'Created Unit {number}')

    def assign_residents(self):
        units = list(Unit.objects.all())
        residents = User.objects.filter(user_type='resident')
        
        for i, resident in enumerate(residents):
            if i < len(units):
                units[i].residents.add(resident)
                self.stdout.write(f'Assigned {resident.username} to unit {units[i].number}')

    def create_common_areas(self):
        areas = [
            {
                'name': 'Piscina',
                'description': 'Piscina semi-olímpica climatizada',
                'available_from': time(8, 0),
                'available_to': time(22, 0),
                'capacity': 20
            },
            {
                'name': 'Quincho',
                'description': 'Zona de parrillas para eventos',
                'available_from': time(10, 0),
                'available_to': time(23, 59),
                'capacity': 30
            },
            {
                'name': 'Gimnasio',
                'description': 'Gimnasio completamente equipado',
                'available_from': time(6, 0),
                'available_to': time(23, 0),
                'capacity': 10
            }
        ]

        for area_data in areas:
            if not CommonArea.objects.filter(name=area_data['name']).exists():
                CommonArea.objects.create(**area_data)
                self.stdout.write(f"Created Common Area: {area_data['name']}")

    def create_vehicles(self):
        # Crear vehículo para resident1
        resident1 = User.objects.filter(username='resident1').first()
        if resident1:
            plate = 'ABC123'
            if not Vehicle.objects.filter(plate_number=plate).exists():
                vehicle = Vehicle.objects.create(
                    owner=resident1,
                    plate_number=plate,
                    brand='Toyota',
                    model='Corolla'
                )
                
                # Crear VehiclePlate también (del modelo nuevo)
                unit = resident1.units.first()
                if unit:
                    VehiclePlate.objects.create(
                        plate_number=plate,
                        vehicle=vehicle,
                        unit=unit,
                        owner=resident1,
                        status='AUTHORIZED'
                    )
                    self.stdout.write(f'Created Vehicle {plate} for resident1')
