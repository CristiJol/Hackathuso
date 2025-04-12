from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Field, Session, SQLModel, create_engine, select
from typing import Optional, List

app = FastAPI()

# Permite accesul din orice origine (pentru demo local)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MODELE

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str
    password: str
    rol: str  # 'medic' sau 'asistenta'

class Pacient(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nume: str
    gcs: int
    respirator: str
    cardiac: str
    infectios: str
    nivel_relocare: str
    sugestie_asistenta: Optional[bool] = False

# DB
sqlite_file_name = "db.sqlite3"
sqlite_url = f"sqlite:///{sqlite_file_name}"
engine = create_engine(sqlite_url, echo=True)

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

# LOGICĂ RELOCARE
def calculeaza_relocabilitate(p: Pacient) -> str:
    if p.gcs <= 8 or p.respirator == "ventilat_instabil" or        p.cardiac == "instabil_vasopresoare" or p.infectios == "contagios":
        return "Nu relocabil"
    elif p.gcs >= 13 and p.respirator == "spontan_oxigen_stabil" and          p.cardiac == "fara_vasopresoare" and p.infectios == "controlat":
        return "Relocabil"
    else:
        return "Posibil relocabil"

# DEPENDINȚĂ DB
def get_session():
    with Session(engine) as session:
        yield session

# ENDPOINTURI

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

@app.post("/login")
def login(username: str, password: str, session: Session = Depends(get_session)):
    statement = select(User).where(User.username == username, User.password == password)
    user = session.exec(statement).first()
    if not user:
        raise HTTPException(status_code=401, detail="Utilizator sau parolă greșită")
    return {"username": user.username, "rol": user.rol}

@app.get("/pacienti/", response_model=List[Pacient])
def lista_pacienti(session: Session = Depends(get_session)):
    return session.exec(select(Pacient)).all()

@app.post("/pacienti/adauga", response_model=Pacient)
def adauga_pacient(p: Pacient, session: Session = Depends(get_session)):
    p.nivel_relocare = calculeaza_relocabilitate(p)
    session.add(p)
    session.commit()
    session.refresh(p)
    return p

@app.put("/pacienti/{pacient_id}", response_model=Pacient)
def editeaza_pacient(pacient_id: int, p: Pacient, session: Session = Depends(get_session)):
    pacient = session.get(Pacient, pacient_id)
    if not pacient:
        raise HTTPException(status_code=404, detail="Pacient inexistent")
    update_data = p.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(pacient, key, value)
    pacient.nivel_relocare = calculeaza_relocabilitate(pacient)
    session.add(pacient)
    session.commit()
    session.refresh(pacient)
    return pacient
