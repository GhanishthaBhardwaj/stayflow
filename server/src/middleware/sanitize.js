const mongoSanitize = require('express-mongo-sanitize');

const sanitizeBody = (req, res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body, { replaceWith: '_' });
  next();
};

module.exports = sanitizeBody;
