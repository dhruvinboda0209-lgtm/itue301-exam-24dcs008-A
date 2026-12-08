const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

// Allowed forward-only status transition map
const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Generates a unique appointment number: MS + timestamp + 3 random digits.
 */
const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

/**
 * POST /api/v1/appointments
 * Patient only: Books a new appointment, enforces slot uniqueness & server-side fee calculation,
 * and emits 'appointment-booked' without blocking the 201 response.
 */
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, timeSlot } = req.body;
      const date = req.normalizedDate;
      const visitType = req.resolvedVisitType;

      // (a) Check doctor exists and is available
      const doctor = await Doctor.findById(doctorId);
      if (!doctor) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist.',
        });
      }
      if (!doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor is currently unavailable for appointments.',
        });
      }

      // (b) Check for double-booking (non-cancelled appointment on same doctor, date, timeSlot)
      const existingAppointment = await Appointment.findOne({
        doctorId,
        date,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existingAppointment) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor.',
        });
      }

      // (c) Compute fee on server (ignore any fee sent by client)
      const fee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      // (d) Generate unique appointmentNo and save
      const appointmentNo = generateAppointmentNo();
      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId: doctor._id,
        date,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      // (e) Emit background reminder event asynchronously without awaiting
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date.toISOString().split('T')[0],
        timeSlot: appointment.timeSlot,
      });

      return res.status(201).json({
        success: true,
        appointment: {
          _id: appointment._id,
          appointmentNo: appointment.appointmentNo,
          patientId: appointment.patientId,
          doctorId: {
            _id: doctor._id,
            name: doctor.name,
            specialization: doctor.specialization,
          },
          date: appointment.date,
          timeSlot: appointment.timeSlot,
          visitType: appointment.visitType,
          fee: appointment.fee,
          status: appointment.status,
          createdAt: appointment.createdAt,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * GET /api/v1/appointments/my
 * Patient only: Lists the logged-in patient's appointments sorted newest date first.
 */
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner only: Cancels an appointment if owned by the logged-in user and currently 'booked'.
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked appointments can be cancelled (current status: ${appointment.status}).`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor only: Advances appointment status strictly forward:
 * booked -> checked-in -> in-consultation -> completed.
 */
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const { status: requestedStatus } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNextStatus = NEXT_STATUS_MAP[appointment.status];
    if (!expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Appointment in status '${appointment.status}' cannot be advanced further.`,
      });
    }

    // If client specifies a status, it must match the exact next forward step
    if (requestedStatus && requestedStatus !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Expected next status: '${expectedNextStatus}'.`,
      });
    }

    appointment.status = expectedNextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
