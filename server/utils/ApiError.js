// An error that carries an HTTP status code. The central error handler uses it.
export default class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}