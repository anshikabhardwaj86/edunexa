// Turns an Axios error into a friendly message
export default function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) return "Cannot reach the server. Is the backend running?";
  return "Something went wrong. Please try again.";
}