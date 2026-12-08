const validateParcel = (req, res, next) => {
  const errors = [];
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    errors.push('destinationCity is required');
  }

  const weightIsNumeric =
    (typeof weightKg === 'number' && Number.isFinite(weightKg)) ||
    (typeof weightKg === 'string' && weightKg.trim() !== '' && Number.isFinite(Number(weightKg)));

  if (!weightIsNumeric) {
    errors.push('weightKg must be a number');
  }

  if (serviceType !== 'standard' && serviceType !== 'express') {
    errors.push('serviceType must be standard or express');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join(', '),
    });
  }

  req.body.destinationCity = destinationCity.trim();
  req.body.weightKg = Number(weightKg);
  next();
};

module.exports = validateParcel;
