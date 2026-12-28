from django.contrib import admin
from .models import AppUser, CollectionCard, Profile

admin.site.register(AppUser)
admin.site.register(Profile)
admin.site.register(CollectionCard)
