import { Router } from "express";
import { validate } from "../middlewares/validate.middleware.js";
import { updateUserSchema } from "../schema/test.schema.js";
import { UserController } from "../controllers/test.controller.js";

const router = Router();

router.put("/update", validate(updateUserSchema), UserController.update);

export default router;
