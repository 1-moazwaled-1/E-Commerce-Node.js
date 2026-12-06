const StoreSetting = require("../models/storeSettingModel");

const calcOrderPrices = async (cart, city = "") => {
  const settings = (await StoreSetting.findOne()) || {
    taxRate: 0,
    taxIncluded: false,
    defaultShippingPrice: 0,
    freeShippingThreshold: 0,
    shippingZones: [],
  };

  // 1) سعر المنتجات (بعد الكوبون لو موجود)
  const itemsPrice = Number(
    (cart.totalCartPriceAfterDiscount ?? cart.totalCartPrice ?? 0).toFixed(2),
  );

  // 2) حساب الضريبة
  let taxPrice = 0;
  if (!settings.taxIncluded && settings.taxRate > 0) {
    taxPrice = Number(((itemsPrice * settings.taxRate) / 100).toFixed(2));
  }

  // 3) حساب الشحن (مجاني لو تخطى الحد، أو حسب المدينة، أو السعر الافتراضي)
  let shippingPrice = 0;
  const qualifiesForFreeShipping =
    settings.freeShippingThreshold > 0 &&
    itemsPrice >= settings.freeShippingThreshold;

  if (!qualifiesForFreeShipping) {
    const normalizedCity = city.trim().toLowerCase();
    const matchedZone = settings.shippingZones?.find(
      (z) => z.city === normalizedCity,
    );
    shippingPrice = matchedZone
      ? matchedZone.price
      : settings.defaultShippingPrice;
  }

  // 4) الإجمالي النهائي
  const totalOrderPrice = Number(
    (itemsPrice + taxPrice + shippingPrice).toFixed(2),
  );

  return {
    itemsPrice,
    taxPrice,
    shippingPrice,
    totalOrderPrice,
    isFreeShipping: qualifiesForFreeShipping,
  };
};

module.exports = calcOrderPrices;
