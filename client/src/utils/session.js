// Login data is stored in the browser's localStorage
export const saveSession = (token, userData) => {
  localStorage.setItem("token", token);
  localStorage.setItem("userData", JSON.stringify(userData));
};

export const clearSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("userData");
};

export const getUserData = () => {
  try {
    return localStorage.getItem("token") ? JSON.parse(localStorage.getItem("userData")) : null;
  } catch {
    return null;
  }
};

export const homePath = (user) => (user?.type === "admin" ? "/adminhome" : "/userhome");
