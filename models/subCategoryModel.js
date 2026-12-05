const mongoose = require("mongoose");

const subCategoryModel = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      unique: [true, "SubCategory Must Be Unique"],
      minlength: [2, "To Short SubCategory name"],
      maxlength: [32, "To Long SubCategory name"],
    },
    slug: {
      type: String,
      lowercase: true,
    },
    category: {
      type: mongoose.Schema.ObjectId,
      ref: "Category",
      required: [true, "SubCategory Must Be Belong To Parent Category"],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SubCategory", subCategoryModel);
