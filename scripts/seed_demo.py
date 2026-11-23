#!/usr/bin/env python3
"""Popula a API com uma conta e missões de demonstração (somente stdlib).

Uso:
    python3 scripts/seed_demo.py                       # API em http://localhost:3000
    python3 scripts/seed_demo.py --api http://localhost:3001 --force

A conta criada é  demo@guilda.dev / questboard123  (se já existir, apenas faz login).
Sem --force, o script não cria nada se a conta já tiver missões.
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from datetime import UTC, datetime, timedelta
from http.cookiejar import CookieJar

EMAIL = "demo@guilda.dev"
PASSWORD = "questboard123"


class Api:
    def __init__(self, base: str) -> None:
        self.base = base.rstrip("/") + "/api/v1"
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))

    def call(self, method: str, path: str, body: dict | None = None, ok: tuple[int, ...] = (200, 201, 204)) -> dict:
        data = json.dumps(body).encode() if body is not None else None
        request = urllib.request.Request(
            self.base + path, data=data, method=method, headers={"Content-Type": "application/json"}
        )
        try:
            with self.opener.open(request) as response:
                raw = response.read()
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as error:
            if error.code in ok:
                return {}
            raise SystemExit(f"{method} {path} -> HTTP {error.code}: {error.read().decode()[:200]}") from error
        except urllib.error.URLError as error:
            raise SystemExit(f"Não consegui falar com a API ({self.base}): {error.reason}") from error


def iso(days: float, hour: int | None = None) -> str:
    moment = datetime.now(UTC) + timedelta(days=days)
    if hour is not None:
        moment = moment.replace(hour=hour, minute=30, second=0, microsecond=0)
    else:
        moment = moment.replace(hour=23, minute=59, second=59, microsecond=0)
    return moment.isoformat().replace("+00:00", "Z")


QUESTS = [
    # título, descrição, dificuldade, tags, prazo, etapas, status final
    ("Derrotar o Dragão de Obsidiana", "Limpar a caverna **100%** e voltar com a escama.", "high", ["boss", "dungeon"], iso(3, 14), ["Afiar a espada", "Comprar poções", "Reunir aliados"], "open"),
    ("Escoltar a caravana real", "Levar a caravana até o *Vale Dourado*.", "normal", ["escolta"], iso(6), ["Mapear a rota", "Contratar guardas"], "in_progress"),
    ("Reunir ervas raras", "- Sálvia\n- Raiz-de-fogo\n- Orvalho lunar", "easy", ["coleta"], None, [], "open"),
    ("Consertar a ponte do moinho", "Madeira de carvalho, **urgente**!", "normal", ["obra", "urgente"], iso(-2), [], "in_progress"),
    ("Entregar a carta ao mago", "Ele mora no topo da torre.", "easy", ["entrega"], iso(-5), [], "resolved"),
    ("Caçar o lobo da floresta", "Os aldeões estão com medo.", "high", ["caça"], None, ["Seguir as pegadas"], "resolved"),
    ("Organizar o festival da colheita", "Música, comida e muita cerveja.", "normal", ["festa"], iso(12), ["Contratar bardo", "Encomendar barris", "Decorar a praça"], "open"),
    ("Mapear as ruínas do norte", "Anotar armadilhas e passagens secretas.", "high", ["exploração", "dungeon"], iso(20, 9), [], "open"),
]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--api", default="http://localhost:3000", help="URL base da API")
    parser.add_argument("--force", action="store_true", help="cria as missões mesmo se a conta já tiver algumas")
    args = parser.parse_args()

    api = Api(args.api)
    api.call("GET", "/health")
    api.call(
        "POST",
        "/auth/register",
        {"email": EMAIL, "password": PASSWORD, "displayName": "Aldric, o Valente", "avatarIcon": "sword"},
        ok=(409,),
    )
    api.call("POST", "/auth/login", {"email": EMAIL, "password": PASSWORD})

    existing = api.call("GET", "/quests?limit=1").get("count", 0)
    if existing and not args.force:
        print(f"Conta demo já tem {existing} missão(ões). Use --force para criar mais. Login: {EMAIL} / {PASSWORD}")
        return

    for title, description, difficulty, tags, due, steps, status in QUESTS:
        body: dict = {"title": title, "description": description, "difficulty": difficulty, "tags": tags}
        if due:
            body["dueDate"] = due
        quest = api.call("POST", "/quests", body)
        for step in steps:
            api.call("POST", f"/quests/{quest['id']}/steps", {"title": step})
        if status != "open":
            api.call("PATCH", f"/quests/{quest['id']}", {"status": status})

    api.call("POST", "/pomodoro/sessions", {"mode": "work", "durationSeconds": 1500})
    progress = api.call("GET", "/player/progress")
    print(f"Pronto! {len(QUESTS)} missões criadas. XP: {progress['totalXp']} · nível {progress['level']}")
    print(f"Login: {EMAIL} / {PASSWORD}")


if __name__ == "__main__":
    sys.exit(main())
