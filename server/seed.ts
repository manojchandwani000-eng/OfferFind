import { db } from "./db";
import { categories, banks, offers, bannerOffers, merchants, merchantLocations, users, userCards } from "@shared/schema";

const seedData = async () => {
  console.log("🌱 Starting database seeding...");

  try {
    // Seed Categories
    const categoriesData = [
      { name: "Food", icon: "fas fa-utensils", color: "from-red-500 to-red-600" },
      { name: "Travel", icon: "fas fa-plane", color: "from-blue-500 to-blue-600" },
      { name: "Shopping", icon: "fas fa-shopping-bag", color: "from-purple-500 to-purple-600" },
      { name: "Recharge", icon: "fas fa-mobile-alt", color: "from-green-500 to-green-600" },
      { name: "Fuel", icon: "fas fa-gas-pump", color: "from-yellow-500 to-yellow-600" },
      { name: "Entertainment", icon: "fas fa-film", color: "from-pink-500 to-pink-600" },
    ];

    const insertedCategories = await db.insert(categories).values(categoriesData).returning();
    console.log(`✅ Seeded ${insertedCategories.length} categories`);

    // Seed Banks
    const banksData = [
      { name: "HDFC Bank", logo: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
      { name: "ICICI Bank", logo: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
      { name: "SBI Bank", logo: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
      { name: "Axis Bank", logo: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=25" },
    ];

    const insertedBanks = await db.insert(banks).values(banksData).returning();
    console.log(`✅ Seeded ${insertedBanks.length} banks`);

    // Seed Merchants
    const merchantsData = [
      {
        name: "Domino's Pizza",
        category: "Food",
        logo: "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
        website: "https://dominos.co.in",
      },
      {
        name: "McDonald's",
        category: "Food", 
        logo: "https://images.unsplash.com/photo-1551782450-17144efb9c50?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
        website: "https://mcdonalds.co.in",
      },
      {
        name: "Reliance Digital",
        category: "Shopping",
        logo: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100",
        website: "https://reliancedigital.in",
      },
    ];

    const insertedMerchants = await db.insert(merchants).values(merchantsData).returning();
    console.log(`✅ Seeded ${insertedMerchants.length} merchants`);

    // Seed Merchant Locations (Mumbai locations for demo)
    const locationData = [
      {
        merchantId: insertedMerchants[0].id, // Domino's
        name: "Domino's Bandra West",
        address: "Shop 15, Linking Road, Bandra West, Mumbai",
        latitude: "19.0544",
        longitude: "72.8294",
        city: "Mumbai",
        state: "Maharashtra", 
        pincode: "400050",
      },
      {
        merchantId: insertedMerchants[0].id, // Domino's
        name: "Domino's Andheri East",
        address: "Chakala Industrial Estate, Andheri East, Mumbai",
        latitude: "19.1136",
        longitude: "72.8697",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400099",
      },
      {
        merchantId: insertedMerchants[1].id, // McDonald's
        name: "McDonald's Phoenix Mills",
        address: "Phoenix Mills, Lower Parel, Mumbai",
        latitude: "19.0176",
        longitude: "72.8378",
        city: "Mumbai", 
        state: "Maharashtra",
        pincode: "400013",
      },
      {
        merchantId: insertedMerchants[2].id, // Reliance Digital
        name: "Reliance Digital R-City Mall",
        address: "R-City Mall, Ghatkopar West, Mumbai",
        latitude: "19.0896",
        longitude: "72.9081",
        city: "Mumbai",
        state: "Maharashtra", 
        pincode: "400086",
      },
    ];

    const insertedLocations = await db.insert(merchantLocations).values(locationData).returning();
    console.log(`✅ Seeded ${insertedLocations.length} merchant locations`);

    // Seed Offers
    const offersData = [
      {
        title: "Domino's Pizza",
        description: "Get 50% off on orders above ₹299 with HDFC Credit Cards",
        fullDescription: "Get 50% off on all pizzas when you order above ₹299 using your HDFC Credit Card. Valid for both online and in-store purchases.",
        bankId: insertedBanks[0].id, // HDFC
        categoryId: insertedCategories[0].id, // Food
        merchantId: insertedMerchants[0].id, // Domino's
        cardType: "Credit Card",
        discountType: "percentage",
        discountValue: "50% OFF",
        minOrderValue: 299,
        maxDiscount: 200,
        validUntil: "Dec 31, 2024",
        image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum order value: ₹299",
          "Maximum discount: ₹200",
          "Valid once per customer per month",
          "Cannot be combined with other offers",
          "Applicable on HDFC Credit Cards only"
        ],
        isTrending: true,
        isFeatured: true,
        isLocationBased: true,
      },
      {
        title: "MakeMyTrip",
        description: "Flat ₹2000 off on domestic flights with ICICI Debit Cards",
        fullDescription: "Get flat ₹2000 off on domestic flight bookings when you pay using ICICI Debit Cards. Valid on all domestic routes.",
        bankId: insertedBanks[1].id, // ICICI
        categoryId: insertedCategories[1].id, // Travel
        cardType: "Debit Card",
        discountType: "flat",
        discountValue: "₹2000 OFF",
        minOrderValue: 5000,
        maxDiscount: 2000,
        validUntil: "Jan 15, 2025",
        image: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum booking value: ₹5000",
          "Maximum discount: ₹2000",
          "Valid on domestic flights only",
          "One time use per customer",
          "Applicable on ICICI Debit Cards only"
        ],
        isTrending: true,
        isFeatured: false,
        isLocationBased: false,
      },
      {
        title: "Amazon",
        description: "10% cashback up to ₹500 on shopping with SBI Cards",
        fullDescription: "Get 10% cashback up to ₹500 on all shopping transactions when you use SBI Credit or Debit Cards on Amazon.",
        bankId: insertedBanks[2].id, // SBI
        categoryId: insertedCategories[2].id, // Shopping
        cardType: "UPI",
        discountType: "cashback",
        discountValue: "10% CB",
        minOrderValue: 1000,
        maxDiscount: 500,
        validUntil: "Dec 25, 2024",
        image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum order value: ₹1000",
          "Maximum cashback: ₹500",
          "Valid twice per customer per month",
          "Cashback credited within 7 days",
          "Applicable on SBI Cards only"
        ],
        isTrending: true,
        isFeatured: false,
        isLocationBased: false,
      },
      {
        title: "Paytm Recharge",
        description: "Get 20% cashback on mobile recharges with Axis Bank",
        fullDescription: "Get 20% instant cashback on mobile and DTH recharges using Axis Bank Credit Cards via Paytm.",
        bankId: insertedBanks[3].id, // Axis
        categoryId: insertedCategories[3].id, // Recharge
        cardType: "Credit Card",
        discountType: "cashback",
        discountValue: "20% CB",
        minOrderValue: 100,
        maxDiscount: 50,
        validUntil: "Jan 31, 2025",
        image: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=150",
        termsAndConditions: [
          "Minimum recharge value: ₹100",
          "Maximum cashback: ₹50",
          "Valid 5 times per month",
          "Instant cashback to Paytm wallet",
          "Applicable on Axis Credit Cards only"
        ],
        isTrending: false,
        isFeatured: false,
        isLocationBased: false,
      },
    ];

    const insertedOffers = await db.insert(offers).values(offersData).returning();
    console.log(`✅ Seeded ${insertedOffers.length} offers`);

    // Seed Banner Offers
    const bannerOffersData = [
      {
        title: "🎉 Festival Special",
        subtitle: "Up to 50% cashback on all categories",
        image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200",
        gradientFrom: "purple-900/80",
        gradientTo: "pink-900/80",
        buttonText: "Explore Now",
        offerId: null,
      },
      {
        title: "💳 Premium Cards",
        subtitle: "Exclusive offers for premium cardholders",
        image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200",
        gradientFrom: "blue-900/80",
        gradientTo: "cyan-900/80",
        buttonText: "View Offers",
        offerId: null,
      },
    ];

    const insertedBannerOffers = await db.insert(bannerOffers).values(bannerOffersData).returning();
    console.log(`✅ Seeded ${insertedBannerOffers.length} banner offers`);

    // Seed Demo User and Cards
    const demoUser = {
      email: "demo@badaoffer.com",
      name: "Demo User",
      phone: "+91-9999999999",
      password: "demo123",
      userType: "customer",
      isVerified: true,
    };

    const insertedUser = await db.insert(users).values(demoUser).returning();
    console.log(`✅ Seeded demo user`);

    // Seed Demo User Cards
    const demoUserCards = [
      {
        userId: insertedUser[0].id,
        bankId: insertedBanks[0].id, // HDFC
        cardType: "Credit Card",
        cardNumber: "****-****-****-1234",
      },
      {
        userId: insertedUser[0].id,
        bankId: insertedBanks[1].id, // ICICI
        cardType: "Debit Card", 
        cardNumber: "****-****-****-5678",
      },
    ];

    const insertedUserCards = await db.insert(userCards).values(demoUserCards).returning();
    console.log(`✅ Seeded ${insertedUserCards.length} demo user cards`);

    console.log("🎉 Database seeding completed successfully!");
    console.log(`Demo User ID: ${insertedUser[0].id}`);
    
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
};

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedData()
    .then(() => {
      console.log("Seeding completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}

export { seedData };