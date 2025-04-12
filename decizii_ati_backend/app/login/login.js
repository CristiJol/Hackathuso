function CheckUser() {
  const username = document.getElementById('username').value;
  const userElement = document.getElementById('username');

  if (username.length === 0) {
    userElement.style.border = '1px solid red';
    return;
  }

  userElement.style.border = '1px solid #54d154';
}

function CheckPassword() {
  const password = document.getElementById('password').value;
  const passwordElement = document.getElementById('password');

  if (password.length === 0) {
    passwordElement.style.border = '1px solid red';
    return;
  }

  passwordElement.style.border = '1px solid #54d154';
}

function checkForm() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  const loginButton = document.getElementById("submit");

  const users = JSON.parse(localStorage.getItem("users") || "{}");
  const user = users[username];

  if (user && user.password === password) {
    loginButton.style.backgroundColor = "green";
  } else {
    loginButton.style.backgroundColor = "red";
  }
}

function validate() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  const users = JSON.parse(localStorage.getItem("users") || "{}");
  const user = users[username];

  if (user && user.password === password) {
    document.getElementById("loader").style.visibility = "visible";
    setTimeout(() => login(user.role), 2000);
  } else {
    attempt--;
    alert("Date incorecte. Încercări rămase: " + attempt);
    if (attempt === 0) {
      document.getElementById("username").disabled = true;
      document.getElementById("password").disabled = true;
      document.getElementById("submit").disabled = true;
    }
  }
}

function login(role) {
  if (role === 'medic') {
    window.location.href = "../main-page/dashboard-medic.html";
  } else if (role === 'asistenta') {
    window.location.href = "../main-page/dashboard-asistenta.html";
  } else {
    alert("Rol necunoscut. Verifică utilizatorul.");
  }
}

// Detectează apăsarea tastei Enter pe formular
document.getElementById("username").addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    validate();
  }
});

document.getElementById("password").addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    validate();
  }
});

document.getElementById("submit").addEventListener("click", validate);
