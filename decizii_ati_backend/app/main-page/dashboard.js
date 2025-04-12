// dashboard.js
document.addEventListener("DOMContentLoaded", function () {
  // Încărcăm datele pacientului din localStorage, dacă există; altfel, patientData este inițial gol.
  let patientData = {};
  const storedData = localStorage.getItem("patientData");
  if (storedData) {
    patientData = JSON.parse(storedData);
  } else {
    patientData = {};
  }

  // Funcție pentru salvarea datelor în localStorage.
  function savePatientData() {
    localStorage.setItem("patientData", JSON.stringify(patientData));
  }

  // Variabilă pentru datele EKG în modul de adăugare.
  let tempEkg = {};

  // Funcție care populează dropdown-ul cu paturile libere.
  function populateFreeBedsDropdown() {
    const freeBedsSelect = document.getElementById("selectFreeBed");
    freeBedsSelect.innerHTML = ""; // resetăm opțiunile
    // Presupunem 3 saloane cu 10 paturi fiecare.
    for (let ward = 1; ward <= 3; ward++) {
      for (let bed = 1; bed <= 10; bed++) {
        if (!patientData[ward] || !patientData[ward][bed]) {
          const option = document.createElement("option");
          option.value = ward + "-" + bed; // format exemplu: "1-2"
          option.innerText = "Salon " + ward + " - Pat " + bed;
          freeBedsSelect.appendChild(option);
        }
      }
    }
  }

  // Funcție pentru deschiderea modalului (mod editare sau adăugare).
  function openEditModal(ward, bed) {
    const modal = document.getElementById("editModal");
    const patient = ward && bed ? (patientData[ward] && patientData[ward][bed]) : null;
    // Setăm titlul în funcție de mod.
    document.getElementById("modalTitle").innerText =
      ward && bed ? "Editare Date Pacient" : "Adaugare Pacient";

    // Dacă edităm, nu afișăm dropdown-ul; dacă adăugăm, afișăm și populăm dropdown-ul.
    if (ward && bed) {
      document.getElementById("freeBedsContainer").style.display = "none";
    } else {
      document.getElementById("freeBedsContainer").style.display = "block";
      populateFreeBedsDropdown();
    }

    // Dacă este editare, populăm formularul cu datele existente; altfel, resetăm câmpurile.
    if (patient) {
      document.getElementById("editPatientName").value = patient.name || "";
      document.getElementById("editPatientDOB").value = patient.dob || "";
      document.getElementById("editPatientSex").value = patient.sex || "Masculin";
      document.getElementById("editPatientWeight").value = patient.weight || "";
      // Datele EKG pot fi re-generate; aici se poate adăuga o logică suplimentară.
    } else {
      document.getElementById("editPatientName").value = "";
      document.getElementById("editPatientDOB").value = "";
      document.getElementById("editPatientSex").value = "Masculin";
      document.getElementById("editPatientWeight").value = "";
      tempEkg = {};
      document.getElementById("ekgPulse").innerText = "-";
      document.getElementById("ekgSpo2").innerText = "-";
      document.getElementById("ekgBP").innerText = "-";
    }

    // Resetează toate radio button-urile.
    document.querySelectorAll('input[type="radio"]').forEach(el => el.checked = false);
    
    // Setăm atributele modalului (dacă editare) sau le eliminăm (dacă adăugare).
    if (ward && bed) {
      modal.setAttribute("data-ward", ward);
      modal.setAttribute("data-bed", bed);
    } else {
      modal.removeAttribute("data-ward");
      modal.removeAttribute("data-bed");
    }
    modal.style.display = "block";
  }

  // Funcție pentru închiderea modalului.
  function closeModal() {
    document.getElementById("editModal").style.display = "none";
  }

  // Generare date EKG random.
  document.getElementById("btnEKG").addEventListener("click", function () {
    const pulse = Math.floor(Math.random() * (160 - 40 + 1)) + 40;
    const spo2 = Math.floor(Math.random() * (100 - 60 + 1)) + 60;
    const bp = Math.floor(Math.random() * (160 - 70 + 1)) + 70;
    document.getElementById("ekgPulse").innerText = pulse + " BPM";
    document.getElementById("ekgSpo2").innerText = spo2 + " %";
    document.getElementById("ekgBP").innerText = bp + " mmHg";

    const modal = document.getElementById("editModal");
    const ward = modal.getAttribute("data-ward");
    const bed = modal.getAttribute("data-bed");
    if (ward && bed) {
      if (!patientData[ward][bed].ekg) {
        patientData[ward][bed].ekg = {};
      }
      patientData[ward][bed].ekg = { pulse, spo2, bp };
    } else {
      tempEkg = { pulse, spo2, bp };
    }
    // Salvăm datele EKG imediat în cazul modului editare.
    savePatientData();
  });

  // Afișarea opțiunilor suplimentare pentru respirator și infectios.
  Array.from(document.getElementsByName("respirator")).forEach(function (radio) {
    radio.addEventListener("change", function () {
      document.getElementById("respiratorStabilityContainer").style.display = "block";
    });
  });
  Array.from(document.getElementsByName("infectios")).forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.value === "da" || radio.value === "suspect") {
        document.getElementById("infectiosTypeContainer").style.display = "block";
      } else {
        document.getElementById("infectiosTypeContainer").style.display = "none";
      }
    });
  });

  // Butonul de salvare din modal.
  document.getElementById("savePatientBtn").addEventListener("click", function () {
    const modal = document.getElementById("editModal");
    const wardAttr = modal.getAttribute("data-ward");
    const bedAttr = modal.getAttribute("data-bed");

    const name = document.getElementById("editPatientName").value;
    const dob = document.getElementById("editPatientDOB").value;
    const sex = document.getElementById("editPatientSex").value;
    const weight = document.getElementById("editPatientWeight").value;

    // Preluăm opțiunile pentru Glasgow.
    const eye = parseInt(document.querySelector('input[name="glasgowEye"]:checked')?.value || 0);
    const verbal = parseInt(document.querySelector('input[name="glasgowVerbal"]:checked')?.value || 0);
    const motor = parseInt(document.querySelector('input[name="glasgowMotor"]:checked')?.value || 0);
    const glasgow = eye + verbal + motor;

    // Preluăm opțiunile pentru respirator, cardio și infectios.
    const respirator = document.querySelector('input[name="respirator"]:checked')?.value || "";
    const respiratorStability = document.querySelector('input[name="respiratorStability"]:checked')?.value || "";
    const cardio = document.querySelector('input[name="cardio"]:checked')?.value || "";
    const infectios = document.querySelector('input[name="infectios"]:checked')?.value || "";
    let infectiosType = "";
    if (infectios === "da" || infectios === "suspect") {
      infectiosType = document.querySelector('input[name="infectiosType"]:checked')?.value || "";
    }

    if (wardAttr && bedAttr) {
      // Mod editare: actualizăm pacientul existent.
      patientData[wardAttr][bedAttr] = {
        ...patientData[wardAttr][bedAttr],
        name,
        dob,
        sex,
        weight,
        glasgow,
        respirator,
        respiratorStability,
        cardio,
        infectios,
        infectiosType
        // Datele EKG rămân dacă există.
      };
    } else {
      // Mod adăugare: preluăm valoarea din dropdown.
      const freeBedVal = document.getElementById("selectFreeBed").value;
      if (!freeBedVal) {
        alert("Selectați un pat liber!");
        return;
      }
      const [newWard, newBed] = freeBedVal.split("-");
      if (!patientData[newWard]) {
        patientData[newWard] = {};
      }
      patientData[newWard][newBed] = {
        name,
        dob,
        sex,
        weight,
        glasgow,
        respirator,
        respiratorStability,
        cardio,
        infectios,
        infectiosType,
        ekg: Object.keys(tempEkg).length > 0 ? { ...tempEkg } : {}
      };
      // Marcăm vizual patul ca ocupat.
      const bedElement = document.querySelector(`.pat[data-ward="${newWard}"][data-bed="${newBed}"]`);
      if (bedElement) {
        bedElement.classList.remove("libere");
        bedElement.classList.add("occupied");
      }
    }
    savePatientData();
    closeModal();
  });

  // Actualizarea panoului de detalii când se face click pe un pat ocupat.
  document.querySelectorAll('.pat').forEach(function (pat) {
    const ward = pat.getAttribute('data-ward');
    const bed = pat.getAttribute('data-bed');
    pat.addEventListener('click', function () {
      if (patientData[ward] && patientData[ward][bed]) {
        const patient = patientData[ward][bed];
        document.getElementById("patient-details").innerHTML =
          `<p><strong>Nume:</strong> ${patient.name}</p>
           <p><strong>Data nașterii:</strong> ${patient.dob}</p>
           <p><strong>Sex:</strong> ${patient.sex}</p>
           <p><strong>Greutate:</strong> ${patient.weight} kg</p>
           <p><strong>Glasgow Coma Score:</strong> ${patient.glasgow}</p>
           <p><strong>Respirator:</strong> ${patient.respirator} (${patient.respiratorStability})</p>
           <p><strong>Cardio:</strong> ${patient.cardio}</p>
           <p><strong>Infectios:</strong> ${patient.infectios}${patient.infectiosType ? " (" + patient.infectiosType + ")" : ""}</p>
           <button onclick="editPatient('${ward}', '${bed}')">Editează datele</button>`;
      } else {
        document.getElementById("patient-details").innerHTML = "<p>Patul este liber.</p>";
      }
    });
  });

  // Permitem deschiderea modalului în mod editare.
  window.editPatient = openEditModal;
  document.getElementById("addPatientBtn").addEventListener("click", function () {
    openEditModal(null, null);
  });

  // Închiderea modalului când se face click pe fundal.
  window.onclick = function (event) {
    const modal = document.getElementById("editModal");
    if (event.target === modal) {
      closeModal();
    }
  };

  // Funcție pentru schimbarea vizibilității saloanelor.
  window.showSalon = function (salonNum) {
    document.querySelectorAll('.salon').forEach(function (salon) {
      salon.style.display = 'none';
    });
    document.getElementById('salon' + salonNum).style.display = 'flex';
  };

  // La încărcare, marcăm paturile ocupate pe baza datelor din patientData.
  for (let ward in patientData) {
    for (let bed in patientData[ward]) {
      let bedElement = document.querySelector(`.pat[data-ward="${ward}"][data-bed="${bed}"]`);
      if (bedElement) {
        bedElement.classList.remove("libere");
        bedElement.classList.add("occupied");
      }
    }
  }
});
