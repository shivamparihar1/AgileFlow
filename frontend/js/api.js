// Base URL for all backend API requests (matches frontend hostname for SameSite=Lax cookies)
const API_HOST =
  typeof window !== "undefined" &&
  window.location &&
  window.location.hostname === "127.0.0.1"
    ? "127.0.0.1"
    : "localhost";
const BASE_URL = `http://${API_HOST}:5000/api`;

// Endpoints still awaiting backend integration remain mocked until their phase
const MOCK_ENDPOINTS = new Set();

/**
 * Simulates backend responses for endpoints listed in MOCK_ENDPOINTS.
 */
async function getMockResponse(path, method, body) {
  // Small delay so button loading spinners are visible during testing
  await new Promise((resolve) => setTimeout(resolve, 300));

  return {
    mock: true,
    path,
    method,
    data: body,
    message: "Mock response returned successfully",
  };
}

/**
 * Sends a JSON request to the WorkPilot backend (or returns mock data for pending endpoints).
 * Uses HTTP-only cookie credentials and throws an Error with status and server message on failure.
 */
async function apiRequest(path, method = "GET", body = null) {
  if (MOCK_ENDPOINTS.has(path)) {
    return getMockResponse(path, method, body);
  }

  const headers = {};

  const options = {
    method,
    headers,
    credentials: "include",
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
    const error = new Error(
      data.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}
