
import { Router } from "express";
import multer from "multer";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";
import {
  requireAuth,
  requireRole,
} from "../middlewares/auth.middleware.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(
        file.mimetype
      )
    ) {
      return callback(
        new Error("Only JPG, PNG, and WebP images are allowed.")
      );
    }

    callback(null, true);
  },
});

const uploadToImgBB = async (file: Express.Multer.File) => {
  const apiKey = process.env.IMGBB_API_KEY;

  if (!apiKey) {
    throw new Error("Image hosting configuration is missing.");
  }

  const formData = new FormData();

  formData.append(
    "image",
    new Blob([new Uint8Array(file.buffer)], {
      type: file.mimetype,
    }),
    file.originalname
  );

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success || !result.data?.url) {
    console.error("ImgBB upload failed:", result);
    throw new Error("Image upload failed.");
  }

  return result.data.url as string;
};

// ==========================================
// ADMIN: SERVICE IMAGE UPLOAD
// ==========================================

router.post(
  "/image",
  requireAuth,
  requireRole("admin"),
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      const imageUrl = await uploadToImgBB(req.file);

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully.",
        image: {
          url: imageUrl,
        },
      });
    } catch (error) {
      console.error("Admin image upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload image.",
      });
    }
  }
);

// ==========================================
// CUSTOMER: PROFILE IMAGE UPLOAD
// ==========================================

router.post(
  "/profile-image",
  requireAuth,
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      const userId = res.locals.user?.id;

      if (!userId || !ObjectId.isValid(userId)) {
        return res.status(401).json({
          success: false,
          message: "Invalid user session.",
        });
      }

      const imageUrl = await uploadToImgBB(req.file);

      const db = mongoose.connection
        .getClient()
        .db("salonbook");

      const result = await db.collection("user").updateOne(
        { _id: new ObjectId(userId) },
        {
          $set: {
            image: imageUrl,
            updatedAt: new Date(),
          },
        }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          message: "User account not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Profile image updated successfully.",
        image: {
          url: imageUrl,
        },
      });
    } catch (error) {
      console.error("Profile image upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update profile image.",
      });
    }
  }
);

export default router;
