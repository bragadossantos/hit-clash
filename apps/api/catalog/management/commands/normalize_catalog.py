"""Management command to normalize raw stats into CardValue rows."""
from django.core.management.base import BaseCommand, CommandError
from catalog.models import CatalogVersion
from catalog.services.normalization import normalize_catalog_version


class Command(BaseCommand):
    help = "Calcula percentis (0–100) em card_value para uma versão do catálogo."

    def add_arguments(self, parser):
        parser.add_argument("version_id", type=str, help="UUID da versão do catálogo.")
        parser.add_argument(
            "--publish",
            action="store_true",
            help="Publica a versão após normalizar (arquivando a anterior).",
        )

    def handle(self, *args, **options):
        version_id = options["version_id"]
        publish = options["publish"]
        try:
            version = CatalogVersion.objects.get(id=version_id)
        except CatalogVersion.DoesNotExist as exc:
            raise CommandError(f"Versão do catálogo '{version_id}' não encontrada.") from exc

        count = normalize_catalog_version(version, publish=publish)
        status_note = " e publicada" if publish else ""
        self.stdout.write(
            self.style.SUCCESS(f"Normalizados {count} valores para a versão {version.id}{status_note}.")
        )
