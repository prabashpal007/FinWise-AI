"""Install the initial schema and block direct access from browser roles."""

from pathlib import Path
from alembic import op
from sqlalchemy import text

revision = "0001_finwise"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    db = op.get_bind()
    dialect = db.dialect.name
    if dialect not in ("sqlite", "postgresql"):
        raise RuntimeError("Unsupported database")
    source = Path(__file__).parent.parent / ("schema_" + dialect + ".sql")
    for statement in source.read_text(encoding="utf-8").split(";"):
        if statement.strip():
            db.execute(text(statement))


def downgrade():
    raise RuntimeError("Restore a verified backup to reverse the initial schema")
