from django.contrib import admin
from .models import Match, MatchHand, MatchPlayer, Round, RoundPlay

admin.site.register(Match)
admin.site.register(MatchPlayer)
admin.site.register(MatchHand)
admin.site.register(Round)
admin.site.register(RoundPlay)
