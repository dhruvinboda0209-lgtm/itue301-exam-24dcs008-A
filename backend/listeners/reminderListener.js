const appointmentEvents = require('../events/appointmentEvents');

/**
 * Registers the 'appointment-booked' listener once at server startup.
 * Simulates an asynchronous 2-second SMS reminder without blocking the HTTP response.
 */
appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    const startTs = new Date().toISOString();
    console.log(
      `[REMINDER] start | ${startTs} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${date} | slot=${timeSlot}`
    );

    // Simulate 2-second asynchronous SMS gateway call
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const doneTs = new Date().toISOString();
    console.log(
      `[REMINDER] done  | ${doneTs} | appointmentNo=${appointmentNo} | SMS reminder sent`
    );
  } catch (error) {
    // Catch and log listener errors so background work never crashes the server
    console.error(`[REMINDER] error | ${new Date().toISOString()} | ${error.message}`);
  }
});
