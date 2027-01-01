"""Accounts models following docs/05-modelo-de-dados.md."""
import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserRole(models.TextChoices):
    PLAYER = "player", "Jogador"
    JURY = "jury", "Júri"
    ORGANIZER = "organizer", "Organizador"
    ADMIN = "admin", "Administrador"


class AppUserManager(BaseUserManager):
    def create_user(self, username: str, email: str, password: str | None = None, **extra_fields):
        if not username:
            raise ValueError("O nome de utilizador é obrigatório.")
        if not email:
            raise ValueError("O email é obrigatório.")
        email = self.normalize_email(email)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username: str, email: str, password: str, **extra_fields):
        extra_fields.setdefault("role", UserRole.ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(username, email, password, **extra_fields)


class AppUser(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=16, choices=UserRole.choices, default=UserRole.PLAYER)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = AppUserManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email"]

    class Meta:
        db_table = "app_user"

    def __str__(self) -> str:
        return self.username


class PlayerTier(models.TextChoices):
    BRONZE = "bronze", "Bronze"
    SILVER = "silver", "Prata"
    GOLD = "gold", "Ouro"
    PLATINUM = "platinum", "Platina"
    DIAMOND = "diamond", "Diamante"
    MASTER = "master", "Mestre"


class Profile(models.Model):
    user = models.OneToOneField(
        AppUser,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="profile",
    )
    display_name = models.CharField(max_length=150)
    avatar_url = models.URLField(max_length=500, null=True, blank=True)
    favorite_genres = models.JSONField(default=list, blank=True)
    rating = models.IntegerField(default=1000)
    tier = models.CharField(max_length=16, choices=PlayerTier.choices, default=PlayerTier.BRONZE)

    class Meta:
        db_table = "profile"

    def __str__(self) -> str:
        return f"{self.display_name} ({self.tier} · {self.rating})"


class CollectionCard(models.Model):
    user = models.ForeignKey(AppUser, on_delete=models.CASCADE, related_name="collection_cards")
    entity = models.ForeignKey(
        "catalog.Entity",
        on_delete=models.PROTECT,
        related_name="owners",
    )
    acquired_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "collection_card"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "entity"],
                name="uniq_collection_card_user_entity",
            ),
        ]
        ordering = ["-acquired_at"]

    def __str__(self) -> str:
        return f"{self.user.username} -> {self.entity.name}"
