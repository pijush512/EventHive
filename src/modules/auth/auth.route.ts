import { Router } from "express";
import { loginController, signupController } from "./auth.controller.js";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";

const router = Router(); 

router.post("/signup", signupController);
router.post("/login", loginController);

export default router;
