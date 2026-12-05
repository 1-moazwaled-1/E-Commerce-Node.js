const mongoose = require("mongoose");

// 1-Create Schema
const BrandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "brand required"],
      unique: [true, "brand must be unique"],
      minlength: [3, "Too Short brand name"],
      maxlength: [32, "Too long brand name"],
    },
    slug: {
      type: String,
      lowercase: true,
    },
    image: String,
  },
  { timestamps: true },
  // Image:{String},
);

const setImageURL = (doc) => {
  if (doc.image) {
    const imageUrl = `${process.env.BASE_URL}/brands/${doc.image}`;
    doc.image = imageUrl;
  }
};

BrandSchema.post("init", (doc) => {
  setImageURL(doc);
});
BrandSchema.post("save", (doc) => {
  setImageURL(doc);
});

// 2-Create Model
const BrandModel = mongoose.model("Brand", BrandSchema);

module.exports = BrandModel;
