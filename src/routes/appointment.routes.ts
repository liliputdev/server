
import { Router } from "express";
import mongoose from "mongoose";
import Appointment from "../models/appointment.model.js";
import Service from "../models/service.model.js";
import {
  requireAuth,
  requireRole
} from "../middlewares/auth.middleware.js";

const router = Router();

const TIME_SLOTS = [
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM"
];

const getDhakaToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// Customer: Book an appointment
router.post(
  "/",
  requireAuth,
  requireRole("customer"),
  async (req, res) => {
    try {
      const {
        serviceId,
        appointmentDate,
        timeSlot,
        notes
      } = req.body;

      const customerId = res.locals.user.id;

      // Validate required fields
      if (
        !mongoose.isValidObjectId(serviceId) ||
        typeof appointmentDate !== "string" ||
        typeof timeSlot !== "string" ||
        !appointmentDate.trim() ||
        !timeSlot.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment details"
        });
      }

      // Validate date format
      if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment date format"
        });
      }

      // Parse date as a UTC calendar date
      const date = new Date(
        `${appointmentDate}T00:00:00.000Z`
      );

      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== appointmentDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid appointment date"
        });
      }

      // Only future dates are accepted (Bangladesh time)
      if (appointmentDate <= getDhakaToday()) {
        return res.status(400).json({
          success: false,
          message: "Choose an appointment date starting tomorrow"
        });
      }

      // Sunday is closed
      if (date.getUTCDay() === 0) {
        return res.status(400).json({
          success: false,
          message: "The salon is closed on Sundays"
        });
      }

      // Validate predefined office-hour slots
      const selectedTimeSlot = timeSlot.trim();

      if (!TIME_SLOTS.includes(selectedTimeSlot)) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid appointment time slot"
        });
      }

      // Validate optional customer message
      if (
        notes !== undefined &&
        (typeof notes !== "string" || notes.length > 500)
      ) {
        return res.status(400).json({
          success: false,
          message: "Notes must be a maximum of 500 characters"
        });
      }

      // Find an active service
      const service = await Service.findOne({
        _id: serviceId,
        isActive: true
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          message: "Service not found or unavailable"
        });
      }

      // Normalize the selected date to a UTC calendar day
      const startOfDay = new Date(date);

      const endOfDay = new Date(startOfDay);
      endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

      // Check existing pending or confirmed appointments
      const existing = await Appointment.findOne({
        appointmentDate: {
          $gte: startOfDay,
          $lt: endOfDay
        },
        timeSlot: selectedTimeSlot,
        status: {
          $in: ["pending", "confirmed"]
        }
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "This time slot is already booked. Please choose another time."
        });
      }

      // Unique booking key prevents simultaneous duplicate bookings
      const bookingKey = `${appointmentDate}_${selectedTimeSlot}`;

      const appointment = await Appointment.create({
        customerId,
        serviceId,
        appointmentDate: date,
        timeSlot: selectedTimeSlot,
        bookingKey,
        notes: notes?.trim() || "",
        totalAmount: service.price
      });

      return res.status(201).json({
        success: true,
        message: "Appointment requested successfully",
        appointment
      });

    } catch (error) {
      // Handle duplicate booking conflicts
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        return res.status(409).json({
          success: false,
          message: "This time slot is already booked. Please choose another time."
        });
      }

      console.error("Appointment booking error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to create appointment"
      });
    }
  }
);


// Customer: View own appointments
router.get(
  "/my",
  requireAuth,
  requireRole("customer"),
  async (_req, res) => {
    try {
      const appointments = await Appointment.find({
        customerId: res.locals.user.id
      })
        .populate("serviceId")
        .sort({ createdAt: -1 });

      return res.json({
        success: true,
        appointments
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve appointments"
      });
    }
  }
);

// Customer: Cancel own pending appointment
router.patch(
  "/:id/cancel",
  requireAuth,
  requireRole("customer"),
  async (req, res) => {
    try {
      const appointment = await Appointment.findOneAndUpdate(
        {
          _id: req.params.id,
          customerId: res.locals.user.id,
          status: "pending"
        },
        {
          $set: { status: "cancelled" },
          $unset: { bookingKey: 1 }
        },
        { new: true }
      );

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: "Pending appointment not found"
        });
      }

      return res.json({
        success: true,
        appointment
      });
    } catch (error) {
      console.error(error);

      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID"
      });
    }
  }
);

// Admin: View all appointments
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  async (_req, res) => {
    try {
      const appointments = await Appointment.find()
        .populate("serviceId")
        .sort({ createdAt: -1 });

      return res.json({
        success: true,
        appointments
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve appointments"
      });
    }
  }
);

// Admin: Confirm or cancel appointment
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["confirmed", "cancelled"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid appointment status"
        });
      }

      const update =
        status === "cancelled"
          ? {
              $set: { status },
              $unset: { bookingKey: 1 }
            }
          : {
              $set: { status }
            };

      const appointment = await Appointment.findByIdAndUpdate(
        req.params.id,
        update,
        { new: true, runValidators: true }
      );

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: "Appointment not found"
        });
      }

      return res.json({
        success: true,
        appointment
      });
    } catch (error) {
      console.error(error);

      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID"
      });
    }
  }
);

export default router;


