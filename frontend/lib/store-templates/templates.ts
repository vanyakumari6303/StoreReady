export interface StoreTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  categories: string[];
}

export const STORE_TEMPLATES: StoreTemplate[] = [
  {
    id: "grocery-store",
    name: "Grocery Store",
    description: "Standard daily essentials, packaged items, and grocery staples.",
    icon: "ShoppingBag",
    categories: ["Grocery", "Dairy", "Beverages", "Snacks", "Cleaning Supplies", "Organic Products"]
  },
  {
    id: "supermarket",
    name: "Supermarket",
    description: "Multi-department supermarket with foods, home supplies, and cosmetics.",
    icon: "Store",
    categories: ["Grocery", "Dairy", "Beverages", "Snacks", "Personal Care", "Cosmetics", "Cleaning Supplies", "Organic Products", "Premium Products"]
  },
  {
    id: "pharmacy",
    name: "Pharmacy",
    description: "OTC and prescription medicines, diagnostics, and personal healthcare products.",
    icon: "HeartPulse",
    categories: ["Medicines", "Personal Care", "Health Supplements", "Baby Care"]
  },
  {
    id: "electronics-store",
    name: "Electronics Store",
    description: "Laptops, computers, consumer appliances, and home audio devices.",
    icon: "Laptop",
    categories: ["Electronics", "Laptop Accessories", "Audio Devices", "Network Devices", "Gaming"]
  },
  {
    id: "mobile-shop",
    name: "Mobile Shop",
    description: "Smartphones, chargers, battery banks, cases, and phone gear.",
    icon: "Smartphone",
    categories: ["Mobile Phones", "Chargers", "Power Banks", "Audio Devices", "Laptop Accessories"]
  },
  {
    id: "fashion-store",
    name: "Fashion Store",
    description: "Latest apparel trends for men, women, and kids with accessories.",
    icon: "Shirt",
    categories: ["Fashion", "Men Clothing", "Women Clothing", "Kids Clothing", "Jewelry"]
  },
  {
    id: "footwear-store",
    name: "Footwear Store",
    description: "Athletic shoes, formal shoes, casual wear, and travel luggage.",
    icon: "Footprints",
    categories: ["Footwear", "Travel Accessories", "Luggage"]
  },
  {
    id: "restaurant",
    name: "Restaurant",
    description: "Bulk items, raw inputs, fresh vegetables, and finished cold beverages.",
    icon: "UtensilsCrossed",
    categories: ["Restaurant Ingredients", "Vegetables", "Fruits", "Beverages", "Cold Drinks"]
  },
  {
    id: "bakery",
    name: "Bakery",
    description: "Freshly baked breads, pastries, cookies, and local cafe items.",
    icon: "Cake",
    categories: ["Bakery", "Snacks", "Cafe Products", "Beverages"]
  },
  {
    id: "cafe",
    name: "Café",
    description: "Specialty coffee beans, beverages, sweet snacks, and premium juices.",
    icon: "Coffee",
    categories: ["Cafe Products", "Beverages", "Snacks", "Cold Drinks", "Energy Drinks"]
  },
  {
    id: "stationery-store",
    name: "Stationery Store",
    description: "Premium notebooks, writing instruments, craft tools, and office items.",
    icon: "PenTool",
    categories: ["Stationery", "Office Supplies", "Books"]
  },
  {
    id: "book-store",
    name: "Book Store",
    description: "Fiction, educational, children's books, and journals.",
    icon: "BookOpen",
    categories: ["Books", "Stationery", "Office Supplies"]
  },
  {
    id: "furniture-store",
    name: "Furniture Store",
    description: "Modern home furniture, study sets, cushions, and lighting accessories.",
    icon: "Armchair",
    categories: ["Furniture", "Home Decor"]
  },
  {
    id: "hardware-store",
    name: "Hardware Store",
    description: "Industrial tools, fasteners, paints, and home improvement equipment.",
    icon: "Wrench",
    categories: ["Hardware", "Tools", "Automotive"]
  },
  {
    id: "pet-store",
    name: "Pet Store",
    description: "Dog and cat foods, grooming kits, toys, and veterinary essentials.",
    icon: "Dog",
    categories: ["Pet Food", "Toys", "Baby Care"]
  },
  {
    id: "toy-store",
    name: "Toy Store",
    description: "Action figures, educational puzzles, board games, and kids accessories.",
    icon: "Gamepad2",
    categories: ["Toys", "Gaming", "Kids Clothing"]
  },
  {
    id: "sports-store",
    name: "Sports Store",
    description: "Fitness gear, balls, racket sports equipment, and sports footwear.",
    icon: "Trophy",
    categories: ["Sports Equipment", "Footwear", "Travel Accessories"]
  },
  {
    id: "cosmetics-store",
    name: "Cosmetics Store",
    description: "Skincare creams, makeup products, perfumes, and health accessories.",
    icon: "Sparkles",
    categories: ["Cosmetics", "Personal Care", "Jewelry"]
  },
  {
    id: "jewelry-store",
    name: "Jewelry Store",
    description: "Fine jewelry, precious necklaces, premium watches, and rings.",
    icon: "Gem",
    categories: ["Jewelry", "Watches", "Premium Products"]
  },
  {
    id: "gift-shop",
    name: "Gift Shop",
    description: "Art supplies, greetings, custom gifts, and party items.",
    icon: "Gift",
    categories: ["Gift Items", "Party Supplies", "Toys"]
  },
  {
    id: "organic-foods-store",
    name: "Organic Foods Store",
    description: "100% certified organic veggies, grains, and health products.",
    icon: "Leaf",
    categories: ["Organic Products", "Vegetables", "Fruits", "Beverages"]
  },
  {
    id: "seafood-market",
    name: "Seafood Market",
    description: "Fresh catch, frozen seafood, and cooking condiments.",
    icon: "Fish",
    categories: ["Frozen Foods", "Restaurant Ingredients", "Premium Products"]
  },
  {
    id: "meat-butcher-shop",
    name: "Meat & Butcher Shop",
    description: "Fresh meats, pre-cut items, and marinades.",
    icon: "Flame",
    categories: ["Restaurant Ingredients", "Frozen Foods", "Grocery"]
  },
  {
    id: "wine-liquor-store",
    name: "Wine & Liquor Store",
    description: "Fine wines, premium spirits, energy drinks, and glassware.",
    icon: "GlassWater",
    categories: ["Beverages", "Premium Products", "Cold Drinks", "Energy Drinks"]
  },
  {
    id: "ice-cream-parlor",
    name: "Ice Cream Parlor",
    description: "Assorted ice cream tubs, cones, toppings, and frozen treats.",
    icon: "IceCream",
    categories: ["Frozen Foods", "Dairy", "Beverages", "Snacks"]
  },
  {
    id: "smoothie-juice-bar",
    name: "Smoothie & Juice Bar",
    description: "Fresh fruit juices, health protein powders, and cups.",
    icon: "CupSoda",
    categories: ["Fruits", "Beverages", "Cold Drinks", "Energy Drinks", "Health Supplements"]
  },
  {
    id: "pizza-pasta-shop",
    name: "Pizza & Pasta Shop",
    description: "Gourmet pasta boxes, sauces, cheeses, and pizza bases.",
    icon: "Pizza",
    categories: ["Restaurant Ingredients", "Dairy", "Bakery", "Beverages"]
  },
  {
    id: "fast-food-joint",
    name: "Fast Food Joint",
    description: "Frozen patties, buns, cooking oils, and soft drinks.",
    icon: "Soup",
    categories: ["Restaurant Ingredients", "Frozen Foods", "Bakery", "Beverages", "Cold Drinks"]
  },
  {
    id: "home-appliances-store",
    name: "Home Appliances Store",
    description: "Kitchen blenders, kitchen tools, vacuum cleaners, and smart devices.",
    icon: "Tv",
    categories: ["Electronics", "Furniture", "Home Decor"]
  },
  {
    id: "audio-sound-shop",
    name: "Audio & Sound Shop",
    description: "Headphones, studio speakers, soundbars, and mics.",
    icon: "Volume2",
    categories: ["Audio Devices", "Laptop Accessories", "Electronics"]
  },
  {
    id: "gaming-center-shop",
    name: "Gaming Center Shop",
    description: "Gaming consoles, controllers, VR accessories, and keyboards.",
    icon: "Gamepad",
    categories: ["Gaming", "Electronics", "Laptop Accessories"]
  },
  {
    id: "camera-photo-store",
    name: "Camera & Photo Store",
    description: "DSLR cameras, lenses, tripods, and memory cards.",
    icon: "Camera",
    categories: ["Electronics", "Laptop Accessories", "Premium Products"]
  },
  {
    id: "auto-parts-store",
    name: "Auto Parts Store",
    description: "Car batteries, engine oils, wipers, and cleaning sprays.",
    icon: "Car",
    categories: ["Automotive", "Hardware", "Tools"]
  },
  {
    id: "bike-bicycle-shop",
    name: "Bike & Bicycle Shop",
    description: "Mountain bikes, city cycles, helmets, and repair pumps.",
    icon: "Bike",
    categories: ["Sports Equipment", "Hardware", "Tools"]
  },
  {
    id: "baby-kids-clothing-store",
    name: "Baby & Kids Clothing Store",
    description: "Soft clothes, diapers, and baby skincare sets.",
    icon: "Baby",
    categories: ["Kids Clothing", "Baby Care", "Personal Care"]
  },
  {
    id: "activewear-shop",
    name: "Activewear Shop",
    description: "Gym tracks, running shorts, and compression tees.",
    icon: "FlameKindling",
    categories: ["Fashion", "Men Clothing", "Women Clothing", "Sports Equipment"]
  },
  {
    id: "leather-goods-luggage-store",
    name: "Leather Goods & Luggage Store",
    description: "Premium leather wallets, laptop bags, and rolling suitcases.",
    icon: "Briefcase",
    categories: ["Luggage", "Travel Accessories", "Premium Products"]
  },
  {
    id: "watches-timepieces-store",
    name: "Watches & Timepieces Store",
    description: "Chronograph watches, smart bands, and watch straps.",
    icon: "Clock",
    categories: ["Watches", "Jewelry", "Premium Products"]
  },
  {
    id: "craft-hobby-supplies-store",
    name: "Craft & Hobby Supplies Store",
    description: "Canvas boards, acrylic paints, threads, and modeling clay.",
    icon: "Palette",
    categories: ["Stationery", "Office Supplies", "Toys"]
  },
  {
    id: "musical-instruments-store",
    name: "Musical Instruments Store",
    description: "Acoustic guitars, keyboards, violins, and drum sticks.",
    icon: "Music",
    categories: ["Electronics", "Premium Products", "Toys"]
  },
  {
    id: "office-furniture-store",
    name: "Office Furniture Store",
    description: "Ergonomic chairs, desks, file cabinets, and standing desks.",
    icon: "Printer",
    categories: ["Furniture", "Office Supplies"]
  },
  {
    id: "gardening-plant-nursery",
    name: "Gardening & Plant Nursery",
    description: "Flower seeds, organic soils, pots, and garden spades.",
    icon: "Flower2",
    categories: ["Gardening", "Tools", "Organic Products"]
  },
  {
    id: "mattress-bedding-store",
    name: "Mattress & Bedding Store",
    description: "Orthopedic mattresses, pillows, and soft bedsheets.",
    icon: "Bed",
    categories: ["Home Decor", "Furniture"]
  },
  {
    id: "lighting-lamps-shop",
    name: "Lighting & Lamps Shop",
    description: "Chandelier lights, LED desk lamps, and outdoor wall lanterns.",
    icon: "Lightbulb",
    categories: ["Home Decor", "Electronics"]
  },
  {
    id: "home-decor-gifts-store",
    name: "Home Decor & Gifts Store",
    description: "Wall paintings, clay flower vases, and premium candles.",
    icon: "Flower",
    categories: ["Home Decor", "Gift Items", "Furniture"]
  },
  {
    id: "medical-equipment-supply-shop",
    name: "Medical Equipment Supply Shop",
    description: "Wheelchairs, glucose monitors, support belts, and masks.",
    icon: "Stethoscope",
    categories: ["Medicines", "Personal Care", "Health Supplements"]
  },
  {
    id: "fitness-gym-gear-store",
    name: "Fitness & Gym Gear Store",
    description: "Adjustable dumbbells, yoga mats, resistance bands, and shakers.",
    icon: "Dumbbell",
    categories: ["Sports Equipment", "Health Supplements", "Travel Accessories"]
  },
  {
    id: "health-wellness-shop",
    name: "Health & Wellness Shop",
    description: "Protein supplements, daily vitamins, and wellness drinks.",
    icon: "ShieldPlus",
    categories: ["Health Supplements", "Personal Care", "Organic Products"]
  },
  {
    id: "cleaning-supplies-store",
    name: "Cleaning Supplies Store",
    description: "Disinfectant cleaners, garbage bags, and microfiber cloths.",
    icon: "Sparkle",
    categories: ["Cleaning Supplies", "Personal Care"]
  },
  {
    id: "safety-workwear-store",
    name: "Safety & Workwear Store",
    description: "Hi-vis safety vests, hard hats, safety goggles, and boots.",
    icon: "Construction",
    categories: ["Hardware", "Tools", "Footwear"]
  },
  {
    id: "gourmet-foods-spices-store",
    name: "Gourmet Foods & Spices Store",
    description: "Aromatic spices, exotic dry fruits, and olive oils.",
    icon: "ChefHat",
    categories: ["Organic Products", "Grocery", "Beverages", "Premium Products"]
  },
  {
    id: "hardware-tools-shop",
    name: "Hardware Tools Shop",
    description: "Power drills, screwdriver sets, hammers, and toolboxes.",
    icon: "Hammer",
    categories: ["Tools", "Hardware"]
  },
  {
    id: "nike-reseller",
    name: "Nike Store (Resell Authorized)",
    description: "Resell authentic Nike running shoes, athletic apparel, gym gear, and socks.",
    icon: "Footprints",
    categories: ["Footwear", "Men Clothing", "Women Clothing", "Sports Equipment"]
  },
  {
    id: "apple-reseller",
    name: "Apple Store (Resell Authorized)",
    description: "Resell original Apple iPhones, chargers, power banks, audio devices, and computer gear.",
    icon: "Smartphone",
    categories: ["Mobile Phones", "Chargers", "Power Banks", "Audio Devices", "Laptop Accessories"]
  }
];
