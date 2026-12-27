"""Backend pentru suportul decizional privind relocarea pacienților ATI.

Proiect de hackathon, îmbunătățit ulterior:
- parole stocate ca hash PBKDF2-HMAC-SHA256 cu salt, niciodată în text clar;
- login prin corp JSON (parola nu mai ajunge în URL);
- validarea datelor pacienților (GCS 3-15, valori permise pentru statusuri);
- configurare prin variabile de mediu (DATABASE_URL, CORS_ORIGINS).
"""

import hashlib
import hmac
import os
import secrets
from contextlib import asynccontextmanager
from typing import List, Literal, Optional

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field as PydanticField
from sqlmodel import Field, Session, SQLModel, create_engine, select

@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(title="Decizii ATI API", lifespan=lifespan)

_cors_origins = os.getenv(
    "CORS_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500,null"
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in _cors_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Rol = Literal["medic", "asistenta"]
StatusRespirator = Literal["ventilat_instabil", "spontan_oxigen_stabil"]
StatusCardiac = Literal["instabil_vasopresoare", "fara_vasopresoare"]
StatusInfectios = Literal["contagios", "controlat"]


class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True)
    # Hash-ul parolei (pbkdf2_sha256$iteratii$salt$hash), niciodată text clar.
    password_hash: str
    rol: str  # 'medic' sau 'asistenta'


class Pacient(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nume: str
    gcs: int
    respirator: str
    cardiac: str
    infectios: str
    nivel_relocare: str = ""
    sugestie_asistenta: Optional[bool] = False


class UserCreate(BaseModel):
    username: str = PydanticField(min_length=3, max_length=50)
    password: str = PydanticField(min_length=8, max_length=128)
    rol: Rol


class LoginRequest(BaseModel):
    username: str
    password: str


class PacientCreate(BaseModel):
    nume: str = PydanticField(min_length=2, max_length=100)
    gcs: int = PydanticField(ge=3, le=15)  # Glasgow Coma Scale: 3-15
    respirator: StatusRespirator
    cardiac: StatusCardiac
    infectios: StatusInfectios
    sugestie_asistenta: bool = False


class PacientUpdate(BaseModel):
    nume: Optional[str] = PydanticField(default=None, min_length=2, max_length=100)
    gcs: Optional[int] = PydanticField(default=None, ge=3, le=15)
    respirator: Optional[StatusRespirator] = None
    cardiac: Optional[StatusCardiac] = None
    infectios: Optional[StatusInfectios] = None
    sugestie_asistenta: Optional[bool] = None


_PBKDF2_ITERATIONS = 210_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, _PBKDF2_ITERATIONS
    )
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, iterations, salt_hex, digest_hex = stored_hash.split("$")
        if algorithm != "pbkdf2_sha256":
            return False
        candidate = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations),
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(candidate.hex(), digest_hex)


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///db.sqlite3")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
    if DATABASE_URL.startswith("sqlite")
    else {},
)


def create_db_and_tables() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session


def calculeaza_relocabilitate(pacient) -> str:
    """Nivelul de relocabilitate, calculat din indicatorii clinici."""
    if (
        pacient.gcs <= 8
        or pacient.respirator == "ventilat_instabil"
        or pacient.cardiac == "instabil_vasopresoare"
        or pacient.infectios == "contagios"
    ):
        return "Nu relocabil"
    if (
        pacient.gcs >= 13
        and pacient.respirator == "spontan_oxigen_stabil"
        and pacient.cardiac == "fara_vasopresoare"
        and pacient.infectios == "controlat"
    ):
        return "Relocabil"
    return "Posibil relocabil"


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/users", status_code=201)
def create_user(data: UserCreate, session: Session = Depends(get_session)):
    existing = session.exec(
        select(User).where(User.username == data.username)
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Utilizatorul există deja")
    user = User(
        username=data.username,
        password_hash=hash_password(data.password),
        rol=data.rol,
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return {"id": user.id, "username": user.username, "rol": user.rol}


@app.post("/login")
def login(data: LoginRequest, session: Session = Depends(get_session)):
    user = session.exec(
        select(User).where(User.username == data.username)
    ).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Utilizator sau parolă greșită")
    return {"username": user.username, "rol": user.rol}


@app.get("/pacienti/", response_model=List[Pacient])
def lista_pacienti(session: Session = Depends(get_session)):
    return session.exec(select(Pacient)).all()


@app.post("/pacienti/adauga", response_model=Pacient, status_code=201)
def adauga_pacient(data: PacientCreate, session: Session = Depends(get_session)):
    pacient = Pacient(**data.model_dump())
    # Nivelul este calculat întotdeauna pe server, nu preluat de la client.
    pacient.nivel_relocare = calculeaza_relocabilitate(pacient)
    session.add(pacient)
    session.commit()
    session.refresh(pacient)
    return pacient


@app.put("/pacienti/{pacient_id}", response_model=Pacient)
def editeaza_pacient(
    pacient_id: int, data: PacientUpdate, session: Session = Depends(get_session)
):
    pacient = session.get(Pacient, pacient_id)
    if not pacient:
        raise HTTPException(status_code=404, detail="Pacient inexistent")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(pacient, key, value)
    pacient.nivel_relocare = calculeaza_relocabilitate(pacient)
    session.add(pacient)
    session.commit()
    session.refresh(pacient)
    return pacient


@app.delete("/pacienti/{pacient_id}", status_code=204)
def sterge_pacient(pacient_id: int, session: Session = Depends(get_session)):
    pacient = session.get(Pacient, pacient_id)
    if not pacient:
        raise HTTPException(status_code=404, detail="Pacient inexistent")
    session.delete(pacient)
    session.commit()
