const parcelEvents = require('../events/parcelEvents');

const delay = (milliseconds) => {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
};

const handleParcelBooked = async (payload) => {
  try {
    const trackingId = payload && payload.trackingId;
    const destinationCity = payload && payload.destinationCity;
    const email = payload && payload.email;

    if (!trackingId || !destinationCity || !email) {
      throw new Error('parcel-booked event is missing trackingId, destinationCity, or email');
    }

    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId} ${destinationCity} ${email}`);
    await delay(2000);
    console.log(`[NOTIFY] done ${new Date().toISOString()} ${trackingId} ${destinationCity} ${email}`);
  } catch (error) {
    console.error(`[NOTIFY] failed ${new Date().toISOString()} ${error.message}`);
  }
};

let isRegistered = false;

const registerNotificationListener = () => {
  if (isRegistered) {
    return;
  }

  parcelEvents.on('parcel-booked', (payload) => {
    setImmediate(() => {
      handleParcelBooked(payload).catch((error) => {
        console.error(`[NOTIFY] failed ${new Date().toISOString()} ${error.message}`);
      });
    });
  });

  isRegistered = true;
};

module.exports = registerNotificationListener;
