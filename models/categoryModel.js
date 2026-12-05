const mongoose = require("mongoose");

// 1-Create Schema
const CategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category required"],
      unique: [true, "Category must be unique"],
      minlength: [3, "Too Short Category name"],
      maxlength: [32, "Too long Category name"],
    },
    slug: {
      type: String,
      lowercase: true,
    },
    image: String,
  },
  { timestamps: true },
);

const setImageURL = (doc) => {
  if (doc.image) {
    const imageUrl = `${process.env.BASE_URL}/categories/${doc.image}`;
    doc.image = imageUrl;
  }
};

CategorySchema.post("init", (doc) => {
  setImageURL(doc);
});
CategorySchema.post("save", (doc) => {
  setImageURL(doc);
});

// 2-Create Model
const CategoryModel = mongoose.model("category", CategorySchema);

module.exports = CategoryModel;
