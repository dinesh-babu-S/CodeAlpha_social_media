import os
import django
import sys

# Setup Django Environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vyntra_proj.settings')
django.setup()

from django.contrib.auth.models import User
from core.models import Profile
from rest_framework.authtoken.models import Token

def create_account(username):
    if not User.objects.filter(username=username).exists():
        # Create user with a default password
        user = User.objects.create_user(username=username, password='password123', email=f"{username}@vyntra.local")
        Profile.objects.get_or_create(user=user)
        Token.objects.get_or_create(user=user)
        print(f"Successfully minted account for: {username}")
    else:
        print(f"Account for {username} already exists.")

if __name__ == '__main__':
    create_account('narendra_dev')
    create_account('naveen')
    print("\nAll accounts provisioned with password: password123")
