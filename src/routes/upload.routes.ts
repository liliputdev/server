
import { Router } from "express";
import multer from "multer";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Only JPG, PNG, and WebP images are allowed."));
    }

    callback(null, true);
  },
});

router.post(
  "/image",
  requireAuth,
  requireRole("admin"),
  upload.single("image"),
  async (req, res) => {
    try {
      const apiKey = process.env.IMGBB_API_KEY;

      if (!apiKey) {
        return res.status(500).json({
          success: false,
          message: "Image hosting configuration is missing.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      const formData = new FormData();

      formData.append(
        "image",
        new Blob([new Uint8Array(req.file.buffer)], {
          type: req.file.mimetype,
        }),
        req.file.originalname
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

        return res.status(502).json({
          success: false,
          message: "Image upload failed. Please try again.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully.",
        image: {
          url: result.data.url,
          displayUrl: result.data.display_url,
          deleteUrl: result.data.delete_url,
        },
      });
    } catch (error) {
      console.error("Image upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload image.",
      });
    }
  }
);

export default router;
