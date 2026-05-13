import { Router } from "express";
import { validate } from "../middlewares/validate";
import { updateUserSchema } from "../schema/test.schema";
import { UserController } from "../controllers/test.controller";

const router = Router();

router.put("/update", validate(updateUserSchema), UserController.update);

export default router;
