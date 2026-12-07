"""Conta as palavras mais frequentes de um texto."""

import re
from collections import Counter

TEXTO = """
Um sistema distribuído é uma coleção de computadores independentes
que se apresenta aos seus usuários como um sistema único e coerente.
Em um sistema distribuído, os computadores se comunicam por mensagens.
"""

STOPWORDS = {"um", "uma", "é", "de", "que", "se", "aos", "seus", "como", "e", "em", "os", "por"}


def palavras(texto: str) -> list[str]:
    """Extrai as palavras em minúsculas, ignorando pontuação e stopwords."""
    tokens = re.findall(r"\w+", texto.lower())
    return [token for token in tokens if token not in STOPWORDS]


def mais_frequentes(texto: str, quantidade: int = 5) -> list[tuple[str, int]]:
    return Counter(palavras(texto)).most_common(quantidade)


if __name__ == "__main__":
    for posicao, (palavra, total) in enumerate(mais_frequentes(TEXTO), start=1):
        print(f"{posicao}. {palavra:<15} {total}")
