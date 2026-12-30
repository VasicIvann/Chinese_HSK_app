"""SQLAlchemy ORM models.

The Alembic baseline (`0001_baseline`) describes exactly these tables. On a
fresh database run `alembic upgrade head`; on a database that already has the
schema run `alembic stamp head` so the baseline is recorded without re-running
the DDL.
"""

from app.models.content_report import ContentReport
from app.models.drawing import WordDrawing
from app.models.example import WordExample
from app.models.exercise import ExerciseResult, GeneratedExercise
from app.models.expression import ExpressionAttempt, UserDailyUsage
from app.models.game import Gift, UserCard, UserChest, UserClaim, UserWallet
from app.models.mastery import UserVocabMastery
from app.models.progress import UserAchievement, UserAvatar, UserDailyActivity, UserProgress
from app.models.quiz import Entry, Quiz, QuizEntry
from app.models.referral import Referral, ReferralCode
from app.models.reminder import PushDevice, UserReminder
from app.models.review import ReviewLog
from app.models.saved_word import SavedWord
from app.models.site import Feedback, SiteCounter
from app.models.user import User, UserSetting

__all__ = [
    "ContentReport",
    "Entry",
    "ExerciseResult",
    "ExpressionAttempt",
    "Feedback",
    "GeneratedExercise",
    "Gift",
    "PushDevice",
    "Quiz",
    "QuizEntry",
    "Referral",
    "ReferralCode",
    "ReviewLog",
    "SavedWord",
    "SiteCounter",
    "User",
    "UserAchievement",
    "UserAvatar",
    "UserCard",
    "UserChest",
    "UserClaim",
    "UserDailyActivity",
    "UserDailyUsage",
    "UserSetting",
    "UserProgress",
    "UserReminder",
    "UserVocabMastery",
    "UserWallet",
    "WordDrawing",
    "WordExample",
]
