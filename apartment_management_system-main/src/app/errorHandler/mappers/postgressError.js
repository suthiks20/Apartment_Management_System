const CustomError = require("../CustomError");
const { POSTGRES_DB_ERRORS } = require("../constants");

function humanisePostgresError(err) {
  const constraint = err.constraint || '';
  const msg = err.message || '';

  if (err.code === '23505') {
    if (constraint.includes('resident')) return 'A resident with this information already exists.';
    if (constraint.includes('lease'))    return 'An active lease already exists for this unit.';
    if (constraint.includes('parking'))  return 'This parking slot is already assigned.';
    if (constraint.includes('vehicle'))  return 'A vehicle with this registration number already exists.';
    if (constraint.includes('unit'))     return 'A unit with this number already exists in the block.';
    return 'This record already exists.';
  }

  if (err.code === '23503') {
    return 'Referenced record does not exist. Please check unit, block, or society selection.';
  }

  if (err.code === '23514') {
    if (msg.includes('Occupied parking requires vehicle')) {
      return 'Cannot mark parking as Occupied without assigning a vehicle.';
    }
    return 'Data validation failed. Please check your input.';
  }

  if (err.code === '23502') {
    const field = err.column ? ` (${err.column})` : '';
    return `A required field is missing${field}. Please fill in all required fields.`;
  }

  return err.detail || err.message || 'A database error occurred.';
}

module.exports = error => {
  if (error.code && POSTGRES_DB_ERRORS[error.code]) {
    const { statusCode, errorCode } = POSTGRES_DB_ERRORS[error.code];
    const fieldName = error.column;
    return CustomError.create({
      httpCode: statusCode,
      message: humanisePostgresError(error),
      property: fieldName,
      code: errorCode
    });
  }
  return undefined;
};
