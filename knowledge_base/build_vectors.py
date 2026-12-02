"""Generate the reviewed pgvector seed file. Run from the repository root."""

import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from app.services.educational_rag import CARDS, embedding  # noqa: E402


def build():
    statements = [
        "CREATE EXTENSION IF NOT EXISTS vector;",
        "CREATE TABLE IF NOT EXISTS educational_vectors (card_id text PRIMARY KEY, embedding vector(256) NOT NULL);",
        "ALTER TABLE educational_vectors ENABLE ROW LEVEL SECURITY;",
        "REVOKE ALL ON educational_vectors FROM PUBLIC;",
        "DROP POLICY IF EXISTS education_read ON educational_vectors;",
        "CREATE POLICY education_read ON educational_vectors FOR SELECT USING (true);",
    ]
    for key, card in CARDS.items():
        vector = json.dumps(embedding(card["keywords"]))
        statements.append(
            f"INSERT INTO educational_vectors VALUES ('{key}', '{vector}') "
            "ON CONFLICT(card_id) DO UPDATE SET embedding=excluded.embedding;"
        )
    (ROOT / "supabase/education_vectors.sql").write_text(
        "\n".join(statements) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    build()
