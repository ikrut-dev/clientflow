from sqlalchemy import create_engine

from alembic import context
from app import models  # noqa: F401
from app.config import get_settings
from app.database import Base


def run_migrations():
    with create_engine(get_settings().database_url).connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata, compare_type=True)
        with context.begin_transaction():
            context.run_migrations()


run_migrations()
