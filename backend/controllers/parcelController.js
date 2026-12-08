const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const createTrackingId = () => {
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomPart}`;
};

const calculateCharge = (weightKg, serviceType) => {
  const standardCharge = 50 + 20 * weightKg;
  const charge = serviceType === 'express' ? standardCharge * 1.5 : standardCharge;
  return Math.round(charge);
};

const createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required',
      });
    }

    const hub = await Hub.findById(originHubId);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Origin hub not found',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub is not operational',
      });
    }

    const customer = await Customer.findById(req.user.id).select('email');

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Customer not found',
      });
    }

    const parcel = await Parcel.create({
      trackingId: createTrackingId(),
      customerId: req.user.id,
      originHubId,
      destinationCity,
      weightKg,
      serviceType,
      charge: calculateCharge(weightKg, serviceType),
    });

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer.email,
    });

    res.status(201).json({
      success: true,
      data: parcel,
    });
  } catch (error) {
    next(error);
  }
};

const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    res.status(200).json({
      success: true,
      count: parcels.length,
      data: parcels,
    });
  } catch (error) {
    next(error);
  }
};

const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can cancel only your own parcel',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only a booked parcel can be cancelled',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (error) {
    next(error);
  }
};

const updateParcelStatus = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const allowedNext = NEXT_STATUS[parcel.status];

    if (!allowedNext || req.body.status !== allowedNext) {
      return res.status(400).json({
        success: false,
        message: allowedNext
          ? `Next status must be ${allowedNext}`
          : 'This parcel status cannot be moved forward',
      });
    }

    parcel.status = allowedNext;
    await parcel.save();

    res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
