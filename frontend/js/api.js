// Base URL for all backend API requests
const BASE_URL = "http://localhost:5000/api";

// Toggle mock mode: true returns fake data, false calls the real backend
const USE_MOCK = true;

/**
 * Simulates backend responses while USE_MOCK is true.
 * Note: This mock code will be removed when the real backend is connected.
 */
async function getMockResponse(path, method, body) {
  // Small delay so button loading spinners are visible during testing
  await new Promise((resolve) => setTimeout(resolve, 300));

  // Mock registration endpoint
  if (path === "/auth/register" && method === "POST") {
    const users = JSON.parse(localStorage.getItem("mockUsers") || "[]");
    const emailLower = (body?.email || "").trim().toLowerCase();

    // Check if an account with this email already exists
    const exists = users.some((user) => user.email.toLowerCase() === emailLower);
    if (exists) {
      throw new Error("Email already registered");
    }

    // Save the new mock user with a generated id
    const newUser = {
      id: Date.now(),
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role,
    };
    users.push(newUser);
    localStorage.setItem("mockUsers", JSON.stringify(users));

    return { message: "Registered successfully" };
  }

  // Mock login endpoint (does not fake a real authenticated session)
  if (path === "/auth/login" && method === "POST") {
    return {
      mock: true,
      authenticated: false,
      message: "Backend authentication is not connected yet. Sign-in details validated.",
    };
  }

  // Keep /health (and any other mock endpoint) working
  return {
    mock: true,
    path,
    method,
    data: body,
    message: "Mock response returned successfully",
  };
}

/**
 * Sends a JSON request to the WorkPilot backend (or returns mock data if USE_MOCK is true).
 * Reads the auth token from localStorage and throws an Error with the server message on failure.
 */
async function apiRequest(path, method = "GET", body = null) {
  // Return fake data immediately when mock mode is enabled
  if (USE_MOCK) {
    return getMockResponse(path, method, body);
  }

  const headers = {};
  const token = localStorage.getItem("token");

  // Attach the JWT token if one is saved in localStorage
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  // Send request body as JSON when provided
  if (body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(BASE_URL + path, options);

  // Safely parse JSON (handles empty or non-JSON error responses)
  const data = await response.json().catch(() => ({}));

  // Throw the server's error message if the HTTP status is not 2xx
  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}
