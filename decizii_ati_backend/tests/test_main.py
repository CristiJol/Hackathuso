"""Teste pentru logica de relocare și pentru hash-uirea parolelor.

Rulare:  pip install -r requirements-dev.txt && pytest
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ.setdefault("DATABASE_URL", "sqlite://")

from app.main import Pacient, calculeaza_relocabilitate, hash_password, verify_password


def pacient(**overrides):
    data = dict(
        nume="Pacient Test",
        gcs=14,
        respirator="spontan_oxigen_stabil",
        cardiac="fara_vasopresoare",
        infectios="controlat",
    )
    data.update(overrides)
    return Pacient(**data)


def test_pacient_stabil_este_relocabil():
    assert calculeaza_relocabilitate(pacient()) == "Relocabil"


def test_gcs_mic_nu_este_relocabil():
    assert calculeaza_relocabilitate(pacient(gcs=7)) == "Nu relocabil"


def test_contagios_nu_este_relocabil():
    assert calculeaza_relocabilitate(pacient(infectios="contagios")) == "Nu relocabil"


def test_caz_intermediar_este_posibil_relocabil():
    assert calculeaza_relocabilitate(pacient(gcs=11)) == "Posibil relocabil"


def test_parola_este_hash_uita_si_verificata():
    stored = hash_password("parola-secreta")
    assert "parola-secreta" not in stored
    assert verify_password("parola-secreta", stored)
    assert not verify_password("parola-gresita", stored)


def test_acelasi_parola_produce_hash_uri_diferite():
    # Saltul aleator face ca două hash-uri ale aceleiași parole să difere.
    assert hash_password("parola-secreta") != hash_password("parola-secreta")
