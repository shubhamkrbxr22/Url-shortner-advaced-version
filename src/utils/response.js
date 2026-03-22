const success = (res, data, statusCode = 200, message = 'Success') => {
  return res.status(statusCode).json({
    status: 'success',
    message,
    data,
  });
};

const error = (res, message = 'Internal Server Error', statusCode = 500, details = null) => {
  const payload = { status: 'error', message };
  if (details && process.env.NODE_ENV === 'development') {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
};

const paginated = (res, data, total, page, limit) => {
  return res.status(200).json({
    status: 'success',
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
};

module.exports = { success, error, paginated };
