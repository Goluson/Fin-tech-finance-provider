import { Router } from "express";
import Application, { serializeApplication, STATUSES, TRANSITIONS } from "../models/Application.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import { protect, requireRole } from "../middleware/auth.js";
import { HttpError, asyncHandler } from "../utils.js";

const router = Router();
router.use(protect);

const withRelations = (q) => q.populate("purchaseOrder").populate("supplier", "companyName email");

// Suppliers see their own applications; admins see all. Optional ?status=PENDING filter.
router.get("/", asyncHandler(async (req, res) => {
  const filter = req.user.role === "SUPPLIER" ? { supplier: req.user._id } : {};
  if (req.query.status) {
    if (!STATUSES.includes(req.query.status)) throw new HttpError(400, "Unknown status filter.");
    filter.status = req.query.status;
  }
  const apps = await withRelations(Application.find(filter).sort({ createdAt: -1 }));
  res.json(apps.map(serializeApplication));
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const app = await withRelations(Application.findById(req.params.id));
  if (!app) throw new HttpError(404, "Application not found.");
  if (req.user.role === "SUPPLIER" && !app.supplier._id.equals(req.user._id)) {
    throw new HttpError(403, "You do not have access to this application.");
  }
  res.json(serializeApplication(app));
}));

// Admin decision. All underwriting is manual: this only records what the admin chooses.
router.patch("/:id/status", requireRole("ADMIN"), asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  if (!STATUSES.includes(status)) throw new HttpError(400, `Status must be one of ${STATUSES.join(", ")}.`);

  const app = await withRelations(Application.findById(req.params.id));
  if (!app) throw new HttpError(404, "Application not found.");
  if (!TRANSITIONS[app.status].includes(status)) {
    throw new HttpError(400, `Cannot move an application from ${app.status} to ${status}.`);
  }

  app.status = status;
  if (typeof adminNotes === "string") app.adminNotes = adminNotes.slice(0, 5000);
  app.reviewedBy = req.user._id;
  app.reviewedAt = new Date();
  await app.save();

  const poStatus = status === "FUNDED" ? "CLOSED" : "FINANCING_REQUESTED";
  await PurchaseOrder.findByIdAndUpdate(app.purchaseOrder._id, { status: poStatus });

  res.json(serializeApplication(app));
}));

export default router;
