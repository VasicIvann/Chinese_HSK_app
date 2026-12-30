from fastapi import APIRouter

from app.api.v1 import (
    account,
    admin,
    auth,
    classifiers,
    drawings,
    examples,
    exercises,
    expression,
    game,
    gifts,
    mastery,
    progress,
    quizzes,
    referral,
    reminders,
    reports,
    saved_words,
    site,
    srs,
    weak,
)

api_router = APIRouter(prefix="/v1")
api_router.include_router(auth.router)
api_router.include_router(quizzes.router)
api_router.include_router(srs.router)
api_router.include_router(mastery.router)
api_router.include_router(expression.router)
api_router.include_router(examples.router)
api_router.include_router(drawings.router)
api_router.include_router(exercises.router)
api_router.include_router(classifiers.router)
api_router.include_router(account.router)
api_router.include_router(admin.router)
api_router.include_router(saved_words.router)
api_router.include_router(reports.router)
api_router.include_router(progress.router)
api_router.include_router(game.router)
api_router.include_router(gifts.router)
api_router.include_router(referral.router)
api_router.include_router(site.router)
api_router.include_router(reminders.router)
api_router.include_router(weak.router)

__all__ = ["api_router"]
