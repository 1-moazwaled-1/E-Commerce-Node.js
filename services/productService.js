const { v4: uuidv4 } = require("uuid");
const sharp = require("sharp");
const asyncHandler = require("express-async-handler");

const {
  uploadMixOfImages,
} = require("../middlewares/uploadSingleImageMiddleware");
const factory = require("./handlerFactors");
const ProductModel = require("../models/prodectModel");

exports.uploadProductImage = uploadMixOfImages([
  {
    name: "imageCover",
    maxCount: 1,
  },
  {
    name: "images",
    maxCount: 10,
  },
]);

exports.resizeProductImages = asyncHandler(async (req, res, next) => {
  if (!req.files) return next();

  if (req.files.imageCover) {
    const imageCoverFileName = `product-${uuidv4()}-${Date.now()}-cover.jpeg`;
    await sharp(req.files.imageCover[0].buffer)
      .resize(2000, 1333)
      .toFormat("jpeg")
      .jpeg({ quality: 90 })
      .toFile(`uploads/products/${imageCoverFileName}`);
    // Save Image Into Our Db
    req.body.imageCover = imageCoverFileName;
  }
  if (req.files.images) {
    req.body.images = [];
    await Promise.all(
      req.files.images.map(async (img, index) => {
        const imageName = `product-${uuidv4()}-${Date.now()}-${index + 1}.jpeg`;
        await sharp(img.buffer)
          .resize(2000, 1333)
          .toFormat("jpeg")
          .jpeg({ quality: 90 })
          .toFile(`uploads/products/${imageName}`);
        // Save Image Into Our Db
        req.body.images.push(imageName);
      }),
    );
    console.log(req.body.imageCover);
    console.log(req.body.images);
  }

  next();
});

exports.getProducts = factory.getAll(ProductModel, "Products");

// Get specific product
exports.getProduct = factory.getOne(ProductModel, "reviews");

// Update specific product
exports.updateProduct = factory.updateOne(ProductModel);

// delete specific product
exports.deleteProduct = factory.deleteOne(ProductModel);

// create  product
exports.createProduct = factory.createOne(ProductModel);
