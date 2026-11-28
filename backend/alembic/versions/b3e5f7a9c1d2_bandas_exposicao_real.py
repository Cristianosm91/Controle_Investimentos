"""Bandas de rebalanceamento (books e metas) e exposição real dos ativos (classe de exposição e tipo de FII).

Só adiciona colunas anuláveis: dados existentes não mudam e o comportamento sem preenchimento é o anterior.
"""

import sqlalchemy as sa

from alembic import op

revision = "b3e5f7a9c1d2"
down_revision = "a8f4c2d6e910"
branch_labels = None
depends_on = None

_BANDAS = ("banda_inferior", "banda_superior")
_ATIVO = {"classe_exposicao": sa.String(20), "tipo_fii": sa.String(20)}


def upgrade() -> None:
    for tabela in ("book", "meta_metodologia"):
        with op.batch_alter_table(tabela) as batch:
            for coluna in _BANDAS:
                batch.add_column(sa.Column(coluna, sa.Numeric(20, 8), nullable=True))
    with op.batch_alter_table("ativo") as batch:
        for coluna, tipo in _ATIVO.items():
            batch.add_column(sa.Column(coluna, tipo, nullable=True))


def downgrade() -> None:
    conexao = op.get_bind()
    count = sum(
        conexao.execute(
            sa.text(f"SELECT COUNT(*) FROM {tabela} WHERE {' OR '.join(f'{c} IS NOT NULL' for c in colunas)}")
        ).scalar_one()
        for tabela, colunas in (("book", _BANDAS), ("meta_metodologia", _BANDAS), ("ativo", tuple(_ATIVO)))
    )
    if count:
        raise RuntimeError(
            "Downgrade indisponível: há bandas de rebalanceamento ou classificações de exposição preenchidas "
            "que seriam perdidas; limpe-as ou faça backup antes de reverter."
        )
    with op.batch_alter_table("ativo") as batch:
        for coluna in reversed(tuple(_ATIVO)):
            batch.drop_column(coluna)
    for tabela in ("meta_metodologia", "book"):
        with op.batch_alter_table(tabela) as batch:
            for coluna in reversed(_BANDAS):
                batch.drop_column(coluna)
