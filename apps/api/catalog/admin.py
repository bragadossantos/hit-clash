from django.contrib import admin
from .models import CardValue, CatalogVersion, Entity, RawStat

admin.site.register(Entity)
admin.site.register(CatalogVersion)
admin.site.register(RawStat)
admin.site.register(CardValue)
