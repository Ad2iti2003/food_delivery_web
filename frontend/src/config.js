const rawUrl = process.env.REACT_APP_API_URL;

// In development, default to the local Express server.
// In production (Netlify), use REACT_APP_API_URL if set, otherwise same-origin ("").
export const API_BASE_URL = (
  rawUrl !== undefined
    ? rawUrl
    : process.env.NODE_ENV === "development"
    ? "http://localhost:5000"
    : ""
).replace(/\/+$/, "");

export default API_BASE_URL;
