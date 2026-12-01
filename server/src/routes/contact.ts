import { Router, Request, Response } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import ContactMessage from "../models/ContactMessage";

const router = Router();

const contactSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  message: z.string().min(1).max(5000),
});

// ---------------------------------------------------------------------------
// POST / - save a contact message
// ---------------------------------------------------------------------------

router.post(
  "/",
  validate(contactSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, email, message } = req.body;

      const contact = await ContactMessage.create({ name, email, message });

      // Optional: send email notification
      // If a mail transport is configured, trigger it here.
      // e.g. await sendContactNotification({ name, email, message });

      res.status(201).json({ code: "CONTACT_MESSAGE_SAVED", id: contact._id });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[contact] Save error:", msg);
      res.status(500).json({ code: "INTERNAL_ERROR" });
    }
  }
);

export default router;
