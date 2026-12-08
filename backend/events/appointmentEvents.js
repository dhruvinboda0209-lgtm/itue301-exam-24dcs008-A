const EventEmitter = require('events');

/**
 * Custom EventEmitter class for MediSlot appointment domain events.
 * Exported as a single shared singleton instance across the backend process.
 */
class AppointmentEmitter extends EventEmitter {}

const appointmentEvents = new AppointmentEmitter();

module.exports = appointmentEvents;
