const Hub = require('../models/Hub');
const { cache, HUBS_CACHE_KEY } = require('../config/cache');

const getHubs = async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);

    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json(cachedHubs);
    }

    const hubs = await Hub.find().sort({ city: 1, name: 1 }).lean();
    const payload = {
      success: true,
      count: hubs.length,
      data: hubs,
    };

    cache.set(HUBS_CACHE_KEY, payload);
    res.set('X-Cache', 'MISS');
    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
};

const toggleHub = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    res.status(200).json({
      success: true,
      data: hub,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getHubs, toggleHub };
