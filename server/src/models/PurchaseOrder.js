import mongoose from "mongoose";

export const CURRENCIES = ["USD", "EUR", "GBP", "INR"];

const poSchema = new mongoose.Schema(
  {
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    poNumber: { type: String, required: [true, "PO number is required."], trim: true, maxlength: 100 },
    buyerName: { type: String, required: [true, "Buyer name is required."], trim: true, maxlength: 255 },
    totalValue: { type: Number, required: true, min: [0.01, "Total value must be greater than zero."] },
    currency: { type: String, enum: CURRENCIES, default: "USD" },
    documentFile: { type: String, required: true }, // file name inside server/uploads (never exposed publicly)
    documentName: { type: String, default: "purchase-order.pdf" },
    status: { type: String, enum: ["UPLOADED", "FINANCING_REQUESTED", "CLOSED"], default: "UPLOADED" },
  },
  { timestamps: true }
);

poSchema.set("toJSON", {
  transform: (_d, r) => ({
    id: r._id,
    supplier: r.supplier,
    poNumber: r.poNumber,
    buyerName: r.buyerName,
    totalValue: r.totalValue,
    currency: r.currency,
    documentName: r.documentName,
    status: r.status,
    createdAt: r.createdAt,
  }),
});

export default mongoose.model("PurchaseOrder", poSchema);
