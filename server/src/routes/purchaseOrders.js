import path from "path";
import { Router } from "express";
import config from "../config.js";
import PurchaseOrder, { CURRENCIES } from "../models/PurchaseOrder.js";
import Application, { serializeApplication } from "../models/Application.js";
import { protect, requireRole } from "../middleware/auth.js";
import { upload, removeFile, looksLikePdf } from "../middleware/upload.js";
import { HttpError, asyncHandler } from "../utils.js";

const router = Router();
router.use(protect);

// Create a PO (multipart/form-data with a "document" PDF). If requestedAmount is sent,
// the financing request is created in the same call.
router.post("/", requireRole("SUPPLIER"), upload.single("document"), asyncHandler(async (req, res) => {
  const file = req.file?.filename;
  try {
    if (!file) throw new HttpError(400, "Please attach the purchase order PDF in the \"document\" field.");
    if (!looksLikePdf(file)) throw new HttpError(400, "That file is not a valid PDF.");

    const { poNumber, buyerName, currency = "USD", requestedAmount } = req.body;
    const totalValue = Number(req.body.totalValue);
    if (!poNumber?.trim() || !buyerName?.trim()) throw new HttpError(400, "PO number and buyer name are required.");
    if (!(totalValue > 0)) throw new HttpError(400, "Total value must be greater than zero.");
    if (!CURRENCIES.includes(currency)) throw new HttpError(400, `Currency must be one of ${CURRENCIES.join(", ")}.`);

    const po = await PurchaseOrder.create({
      supplier: req.user._id,
      poNumber,
      buyerName,
      totalValue,
      currency,
      documentFile: file,
      documentName: req.file.originalname.slice(0, 200),
    });

    let application = null;
    if (requestedAmount !== undefined && requestedAmount !== "") {
      try {
        application = await Application.requestFinancing(po, Number(requestedAmount));
      } catch (err) {
        await po.deleteOne(); // do not leave a half-created PO behind
        throw err;
      }
    }
    res.status(201).json({ purchaseOrder: po, application: application && { id: application._id, status: application.status } });
  } catch (err) {
    removeFile(file); // any failure above means the uploaded file is not needed
    throw err;
  }
}));

// Suppliers see their own POs; admins see all.
router.get("/", asyncHandler(async (req, res) => {
  const filter = req.user.role === "SUPPLIER" ? { supplier: req.user._id } : {};
  res.json(await PurchaseOrder.find(filter).sort({ createdAt: -1 }));
}));

async function loadPO(req) {
  const po = await PurchaseOrder.findById(req.params.id);
  if (!po) throw new HttpError(404, "Purchase order not found.");
  if (req.user.role === "SUPPLIER" && !po.supplier.equals(req.user._id)) {
    throw new HttpError(403, "You can only access your own purchase orders.");
  }
  return po;
}

// Request financing on an existing PO.
router.post("/:id/finance", requireRole("SUPPLIER"), asyncHandler(async (req, res) => {
  const po = await loadPO(req);
  const application = await Application.requestFinancing(po, Number(req.body.requestedAmount));
  const full = await Application.findById(application._id).populate("purchaseOrder").populate("supplier", "companyName email");
  res.status(201).json(serializeApplication(full));
}));

// Streams the private PDF only to the owner or an admin. The frontend fetches it with the auth header.
router.get("/:id/document", asyncHandler(async (req, res) => {
  const po = await loadPO(req);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline");
  res.sendFile(path.join(config.uploadDir, po.documentFile), (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: "Document file is missing on the server." });
  });
}));

export default router;
