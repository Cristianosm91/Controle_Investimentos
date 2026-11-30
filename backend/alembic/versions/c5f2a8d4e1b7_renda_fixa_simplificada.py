"""Renda fixa simplificada: título do Tesouro Direto e liquidez diária no ativo.

Só adiciona colunas anuláveis: ativos existentes continuam com o comportamento anterior.
"""

import sqlalchemy as sa

from alembic import op

revision = "c5f2a8d4e1b7"
down_revision = "b3e5f7a9c1d2"
branch_labels = None
depends_on = None

_COLUNAS = {"tesouro_tipo": sa.String(60), "liquidez_diaria": sa.Boolean()}


def upgrade() -> None:
    with op.batch_alter_table("ativo") as batch:
        for coluna, tipo in _COLUNAS.items():
            batch.add_column(sa.Column(coluna, tipo, nullable=True))


def downgrade() -> None:
    count = op.get_bind().execute(
        sa.text(f"SELECT COUNT(*) FROM ativo WHERE {' OR '.join(f'{c} IS NOT NULL' for c in _COLUNAS)}")
    ).scalar_one()
    if count:
        raise RuntimeError(
            "Downgrade indisponível: há títulos do Tesouro ou liquidez de renda fixa cadastrados que seriam "
            "perdidos; faça backup e limpe-os antes de reverter."
        )
    with op.batch_alter_table("ativo") as batch:
        for coluna in reversed(tuple(_COLUNAS)):
            batch.drop_column(coluna)
