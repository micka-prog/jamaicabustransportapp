const loginBtn = document.querySelector("#login-btn");
const signupBtn = document.querySelector("#sign-up-btn");
const loginOverlay = document.querySelector("#login-overlay");
const signupOverlay = document.querySelector("#signup-overlay");
const createAccLink = document.querySelector("#prompt-make-acc");

// ── Show / hide popups ──
function revealLogin() {
  loginOverlay.classList.add("active");
  signupOverlay.classList.remove("active");
  clearErrors();
}

function revealSignup() {
  signupOverlay.classList.add("active");
  loginOverlay.classList.remove("active");
  clearErrors();
}

function closePopups() {
  loginOverlay.classList.remove("active");
  signupOverlay.classList.remove("active");
  clearErrors();
}

function clearErrors() {
  document.querySelectorAll('.popup-error').forEach(el => el.remove());
}

function showError(container, message) {
  clearErrors();
  const err = document.createElement('p');
  err.className = 'popup-error';
  err.style.cssText = 'color:red;font-size:0.85rem;margin:8px 0 0;text-align:center;width:100%;';
  err.textContent = message;
  container.appendChild(err);
}

// Format card number with spaces every 4 digits
const cardInput = document.getElementById("card-input");
if (cardInput) {
  cardInput.addEventListener("input", function () {
    let val = this.value.replace(/\D/g, '').substring(0, 16);
    this.value = val.match(/.{1,4}/g)?.join(' ') || val;
  });
}

loginBtn.addEventListener("click", revealLogin);
signupBtn.addEventListener("click", revealSignup);

createAccLink.addEventListener("click", function (e) {
  e.preventDefault();
  revealSignup();
});

loginOverlay.addEventListener("click", function (e) {
  if (e.target === loginOverlay) closePopups();
});

signupOverlay.addEventListener("click", function (e) {
  if (e.target === signupOverlay) closePopups();
});

// ── Sign Up ──
document.getElementById("signup-popup-btn").addEventListener("click", async function () {
  const firstName = document.getElementById("firstname-input").value.trim();
  const lastName = document.getElementById("lastname-input").value.trim();
  const email = document.getElementById("email-input-signup").value.trim();
  const password = document.getElementById("password-input-signup").value.trim();
  const confirmPassword = document.getElementById("confirm-password-input").value.trim();
  const cardNumber = document.getElementById("card-input").value.replace(/\s/g, '');
  const popup = document.getElementById("sign-up-popup");

  if (!firstName || !lastName || !email || !password || !confirmPassword || !cardNumber) {
    showError(popup, "Please fill in all fields.");
    return;
  }

  if (password !== confirmPassword) {
    showError(popup, "Passwords do not match.");
    return;
  }

  if (cardNumber.length !== 16) {
    showError(popup, "Bus card number must be 16 digits.");
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, email, password, cardNumber }),
    });

    const data = await res.json();

    if (res.ok) {
      sessionStorage.setItem("loggedInUser", firstName + " " + lastName);
      window.location.href = "dashboard.html";
    } else {
      showError(popup, data.error || "Signup failed.");
    }
  } catch (err) {
    showError(popup, "Could not connect to server. Is it running?");
  }
});

// ── Login ──
document.getElementById("login-popup-btn").addEventListener("click", async function () {
  const email = document.getElementById("username-input").value.trim();
  const password = document.getElementById("password-input").value.trim();
  const popup = document.getElementById("log-in-popup");

  if (!email || !password) {
    showError(popup, "Please fill in all fields.");
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (res.ok) {
      sessionStorage.setItem("loggedInUser", data.firstName + " " + data.lastName);
      window.location.href = "dashboard.html";
    } else {
      showError(popup, data.error || "Login failed.");
    }
  } catch (err) {
    showError(popup, "Could not connect to server. Is it running?");
  }
});