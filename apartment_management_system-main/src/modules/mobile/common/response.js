function mobileSuccessResponse(data, message = 'Success') {
  return {
    success: true,
    message,
    data,
  };
}

module.exports = { mobileSuccessResponse };
