from alembic import context
from app.core.db import Base, engine, load_models

load_models()


def migrate():
    with engine.connect() as conn:
        context.configure(
            connection=conn, target_metadata=Base.metadata, compare_type=True
        )
        with context.begin_transaction():
            context.run_migrations()


migrate()
