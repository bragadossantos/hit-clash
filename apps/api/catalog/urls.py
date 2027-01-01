from django.urls import path
from .views import CurrentCatalogVersionView, EntityDetailView, EntityListView

urlpatterns = [
    path("entities", EntityListView.as_view(), name="catalog-entities"),
    path("entities/<uuid:id>", EntityDetailView.as_view(), name="catalog-entity-detail"),
    path("versions/current", CurrentCatalogVersionView.as_view(), name="catalog-version-current"),
]
