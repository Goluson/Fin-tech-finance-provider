import mongoose from "mongoose";
import { HttpError, round2 } from "../utils.js";

export const MAX_ADVANCE_PCT = 0.6; // up to 60% upfront, rest after the order is placed

export const STATUSES = ["PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED", "PARTIALLY_FUNDED", "FUNDED"];

// Which status an admin may move to from each status.
export const TRANSITIONS = {
  PENDING: ["UNDER_REVIEW", "APPROVED", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: ["PARTIALLY_FUNDED", "FUNDED"],
  PARTIALLY_FUNDED: ["FUNDED"],
  REJECTED: [],
  FUNDED: [],
};

const appSchema = new mongoose.Schema(
  {
    purchaseOrder: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseOrder", required: true, index: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    requestedAmount: { type: Number, required: true, min: [0.01, "Requested amount must be greater than zero."] },
    status: { type: String, enum: STATUSES, default: "PENDING", index: true },
    adminNotes: { type: String, maxlength: 5000, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
  },
  { timestamps: true }
);

// Creates an application after checking the 60% rule. Used by two routes.
appSchema.statics.requestFinancing = async function (po, amount) {
  const requested = round2(amount);
  const max = round2(po.totalValue * MAX_ADVANCE_PCT);
  if (!Number.isFinite(requested) || requested <= 0) {
    throw new HttpError(400, "Requested amount must be greater than zero.");
  }
  if (requested > max) {
    throw new HttpError(400, `Initial advance cannot exceed 60% of the order value (${po.currency} ${max.toFixed(2)}).`);
  }
  const active = await this.findOne({ purchaseOrder: po._id, status: { $ne: "REJECTED" } });
  if (active) throw new HttpError(409, "This purchase order already has an active financing request.");

  const application = await this.create({ purchaseOrder: po._id, supplier: po.supplier, requestedAmount: requested });
  po.status = "FINANCING_REQUESTED";
  await po.save();
  return application;
};

// Flat shape for the frontend. Expects purchaseOrder and supplier to be populated.
export function serializeApplication(a) {
  const po = a.purchaseOrder;
  const total = po.totalValue;
  return {
    id: a._id,
    status: a.status,
    allowedNext: TRANSITIONS[a.status] || [],
    requestedAmount: a.requestedAmount,
    maxAdvance: round2(total * MAX_ADVANCE_PCT),
    remainingAvailable: round2(total - a.requestedAmount),
    disbursedAmount: a.status === "FUNDED" ? total : a.status === "PARTIALLY_FUNDED" ? a.requestedAmount : 0,
    adminNotes: a.adminNotes,
    reviewedAt: a.reviewedAt,
    createdAt: a.createdAt,
    poId: po._id,
    poNumber: po.poNumber,
    buyerName: po.buyerName,
    currency: po.currency,
    poTotalValue: total,
    supplierCompany: a.supplier?.companyName,
    supplierEmail: a.supplier?.email,
  };
}

export default mongoose.model("Application", appSchema);
