const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  // La pile reste dans les journaux du serveur, jamais dans la réponse.
  if (statusCode >= 500) console.error(err);
  res.status(statusCode).json({ message: err.message });
};

export { notFound, errorHandler };
