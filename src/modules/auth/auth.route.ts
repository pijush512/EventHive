import { Router } from "express";
import { loginController, signupController } from "./auth.controller.js";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";

const router = Router();

router.post("/signup", signupController);
router.post("/login", loginController);

router.get("/me", authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated user fetched successfully",
    data: {
      user: req.user,
    },
  });
});

// Role check যাচাই করার জন্য
router.get(
  "/organizer-check",
  authenticate,
  authorize("organizer"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Organizer access granted",
      data: {
        user: req.user,
      },
    });
  },
);

export default router;