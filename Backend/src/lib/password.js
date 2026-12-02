const MIN_PASSWORD_LENGTH = 6;

function passwordError(password) {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
  }
  return null;
}

function passwordsMatch(password, confirmation) {
  return typeof password === "string" && typeof confirmation === "string" && password === confirmation;
}

module.exports = { MIN_PASSWORD_LENGTH, passwordError, passwordsMatch };
