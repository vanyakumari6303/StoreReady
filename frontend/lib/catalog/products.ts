import { STORE_TEMPLATES } from "./templates";
import { getProductImage } from "./product-images";

export interface CatalogProduct {
  name: string;
  description: string;
  price: number;
  stock_quantity: number;
  category: string;
  image_url?: string;
}

// Predefined raw item definitions for each of the 50+ categories
const CATEGORY_ITEMS: Record<string, { name: string; desc: string; basePrice: number }[]> = {
  Grocery: [
    { name: "Basmati Rice", desc: "Long-grain aromatic rice, premium aged quality.", basePrice: 120 },
    { name: "Wheat Flour (Atta)", desc: "100% whole wheat flour for soft rotis.", basePrice: 45 },
    { name: "Refined Sugar", desc: "Pure white sulfur-free sugar crystals.", basePrice: 40 },
    { name: "Iodized Salt", desc: "Table salt fortified with essential iodine.", basePrice: 20 },
    { name: "Sunflower Oil", desc: "Refined sunflower oil, low absorb formula.", basePrice: 150 },
    { name: "Yellow Toor Dal", desc: "Split pigeon peas, high protein organic.", basePrice: 130 },
    { name: "Turmeric Powder", desc: "Pure golden spice with high curcumin.", basePrice: 35 },
    { name: "Red Chili Powder", desc: "Spicy and bright red ground pepper.", basePrice: 40 }
  ],
  Dairy: [
    { name: "Full Cream Milk", desc: "Fresh pasteurized whole milk.", basePrice: 60 },
    { name: "Greek Yogurt", desc: "Thick and creamy unsweetened plain yogurt.", basePrice: 80 },
    { name: "Salted Butter", desc: "Creamy salted table butter.", basePrice: 55 },
    { name: "Fresh Paneer", desc: "Soft cottage cheese blocks.", basePrice: 110 },
    { name: "Cheddar Cheese", desc: "Processed cheese slices for sandwiches.", basePrice: 140 },
    { name: "Pure Ghee", desc: "Clarified butter, rich aroma home-style.", basePrice: 650 }
  ],
  Beverages: [
    { name: "Green Tea Bags", desc: "Organic antioxidant rich tea leaves.", basePrice: 180 },
    { name: "Filter Coffee Powder", desc: "Roasted chicory blend fresh coffee.", basePrice: 210 },
    { name: "Orange Juice", desc: "100% pure squeezed orange fruit juice.", basePrice: 99 },
    { name: "Apple Juice", desc: "Natural sweet apple nectar juice.", basePrice: 90 },
    { name: "Sparkling Water", desc: "Zero calorie carbonated water.", basePrice: 50 },
    { name: "Coconut Water", desc: "Refreshing natural isotonic drink.", basePrice: 40 }
  ],
  Snacks: [
    { name: "Potato Chips", desc: "Crispy salted potato wafers.", basePrice: 20 },
    { name: "Chocolate Cookies", desc: "Rich double chocolate chip biscuits.", basePrice: 40 },
    { name: "Roasted Cashews", desc: "Salted premium crunchy cashews.", basePrice: 250 },
    { name: "Spicy Peanuts", desc: "Chili coated deep fried peanuts.", basePrice: 50 },
    { name: "Microwave Popcorn", desc: "Butter flavored popping corn kernels.", basePrice: 60 },
    { name: "Dark Chocolate Bar", desc: "70% cocoa rich dark Belgian chocolate.", basePrice: 120 }
  ],
  "Frozen Foods": [
    { name: "Frozen French Fries", desc: "Crispy potato fries, ready to fry.", basePrice: 110 },
    { name: "Frozen Green Peas", desc: "Sweet green peas, IQF preserved.", basePrice: 80 },
    { name: "Frozen Veg Nuggets", desc: "Breaded seasoned vegetable snacks.", basePrice: 130 },
    { name: "Frozen Pizza", desc: "Cheese and tomato thin crust pizza.", basePrice: 220 }
  ],
  Vegetables: [
    { name: "Fresh Potatoes", desc: "Local farm fresh baking potatoes.", basePrice: 30 },
    { name: "Red Onions", desc: "Crisp red cooking onions.", basePrice: 45 },
    { name: "Tomatoes", desc: "Ripe red slicing tomatoes.", basePrice: 50 },
    { name: "Garlic Bulbs", desc: "Pungent white garlic cloves.", basePrice: 150 },
    { name: "Fresh Ginger", desc: "Spicy aromatic ginger root.", basePrice: 120 }
  ],
  Fruits: [
    { name: "Fresh Gala Apples", desc: "Crisp and sweet red apples.", basePrice: 180 },
    { name: "Ripe Bananas", desc: "Sweet yellow local bananas.", basePrice: 60 },
    { name: "Sweet Oranges", desc: "Juicy citrus oranges.", basePrice: 120 },
    { name: "Pomegranates", desc: "Ruby red sweet pomegranate seeds.", basePrice: 200 }
  ],
  Bakery: [
    { name: "White Sandwich Bread", desc: "Soft sliced white sandwich loaf.", basePrice: 35 },
    { name: "Whole Wheat Bread", desc: "Healthy high fiber brown bread.", basePrice: 45 },
    { name: "Chocolate Muffins", desc: "Freshly baked cake muffins with chocolate chips.", basePrice: 60 },
    { name: "Butter Croissants", desc: "Flaky golden layered puff pastry.", basePrice: 90 }
  ],
  Medicines: [
    { name: "Paracetamol 500mg", desc: "Fever reducer and mild pain reliever.", basePrice: 15 },
    { name: "Ibuprofen 400mg", desc: "Anti-inflammatory pain reliever pills.", basePrice: 25 },
    { name: "Cough Lozenges", desc: "Sore throat soothing mint tablets.", basePrice: 40 },
    { name: "First Aid Bandages", desc: "Adhesive waterproof strip band-aids.", basePrice: 30 },
    { name: "Pain Relief Gel", desc: "Fast acting topical muscle rub.", basePrice: 95 }
  ],
  "Personal Care": [
    { name: "Moisturizing Soap", desc: "Gentle soap with aloe vera extract.", basePrice: 45 },
    { name: "Antiseptic Handwash", desc: "Liquid hand soap, kills 99.9% germs.", basePrice: 85 },
    { name: "Aloe Vera Gel", desc: "Pure hydrating soothing skin gel.", basePrice: 110 },
    { name: "Hand Sanitizer", desc: "70% alcohol instant dry hand rub.", basePrice: 50 }
  ],
  Cosmetics: [
    { name: "Matte Lipstick", desc: "Long lasting pigmented red lipstick.", basePrice: 350 },
    { name: "Liquid Foundation", desc: "Full coverage blending face cream.", basePrice: 450 },
    { name: "Black Mascara", desc: "Volumizing lash defining gel.", basePrice: 299 },
    { name: "Kajal Eye Pencil", desc: "Smudge-proof black eyeliner stick.", basePrice: 150 }
  ],
  Electronics: [
    { name: "Electric Kettle", desc: "1.5L fast boiling cordless heater.", basePrice: 1200 },
    { name: "Smart LED Bulb", desc: "9W RGB color changing smart bulb.", basePrice: 399 },
    { name: "Personal Blender", desc: "Nutrient extractor smoothie maker.", basePrice: 2499 },
    { name: "LED Smart TV", desc: "32-inch HD ready Android smart television.", basePrice: 14999 }
  ],
  "Mobile Phones": [
    { name: "SmartPhone X1", desc: "6.5-inch screen, 128GB storage smartphone.", basePrice: 12999 },
    { name: "ProPhone Z2", desc: "Flagship 5G phone with quad cameras.", basePrice: 29999 },
    { name: "LitePhone Neo", desc: "Budget friendly Android dual SIM.", basePrice: 7999 },
    { name: "MaxPhone Ultra", desc: "Enterprise phone with stylus support.", basePrice: 49999 }
  ],
  "Laptop Accessories": [
    { name: "Wireless Mouse", desc: "2.4GHz optical silent click mouse.", basePrice: 499 },
    { name: "USB-C Hub", desc: "5-in-1 multi port adapter accessory.", basePrice: 1199 },
    { name: "Laptop Sleeve", desc: "Waterproof padded neoprene cover.", basePrice: 599 },
    { name: "Laptop Stand", desc: "Adjustable aluminum cooling riser.", basePrice: 999 }
  ],
  Chargers: [
    { name: "Fast Charger 20W", desc: "PD type-C quick adapter wall plug.", basePrice: 699 },
    { name: "Dual USB Charger", desc: "Travel wall block, dual port charging.", basePrice: 499 },
    { name: "Wireless Charging Pad", desc: "15W qi-compatible wireless dock.", basePrice: 1299 }
  ],
  "Power Banks": [
    { name: "Power Bank 10000mAh", desc: "Dual output quick charge battery bank.", basePrice: 1199 },
    { name: "Power Bank 20000mAh", desc: "Ultra capacity laptop charging bank.", basePrice: 2299 }
  ],
  Fashion: [
    { name: "Casual Denim Jacket", desc: "Classic blue washed jean jacket.", basePrice: 1999 },
    { name: "Woolen Sweater", desc: "Cozy knit winter pullover wear.", basePrice: 1499 },
    { name: "Leather Waist Belt", desc: "Genuine brown leather formal belt.", basePrice: 799 }
  ],
  "Men Clothing": [
    { name: "Casual Cotton T-Shirt", desc: "Crewneck short sleeve plain tee.", basePrice: 499 },
    { name: "Slim Fit Denim Jeans", desc: "Stretchable rugged blue jeans.", basePrice: 1299 },
    { name: "Cotton Linen Shirt", desc: "Breathable button-down casual shirt.", basePrice: 999 },
    { name: "Athletic Running Shorts", desc: "Quick-dry workout shorts with liner.", basePrice: 599 }
  ],
  "Women Clothing": [
    { name: "Floral Print Maxi Dress", desc: "Elegant summer styling flared dress.", basePrice: 1499 },
    { name: "High Rise Denim Jeans", desc: "Skinny fit stretchable ankle length.", basePrice: 1399 },
    { name: "Knit Casual Cardigan", desc: "Button front layering sweet shrug.", basePrice: 1199 },
    { name: "High Waist Workout Leggings", desc: "Squat proof athletic gym tights.", basePrice: 799 }
  ],
  "Kids Clothing": [
    { name: "Kids Cotton Onesie Pack", desc: "Soft cotton newborn bodysuit onesies.", basePrice: 499 },
    { name: "Toddler Graphic Tee", desc: "Cute cartoon print crew neck shirt.", basePrice: 299 },
    { name: "Kids Jogger Pants", desc: "Elastic waist comfy play trousers.", basePrice: 399 }
  ],
  Footwear: [
    { name: "Athletic Running Shoes", desc: "Breathable mesh lightweight gym sneakers.", basePrice: 2499 },
    { name: "Formal Leather Shoes", desc: "Oxford style tan brown derby shoes.", basePrice: 2999 },
    { name: "Casual Canvas Sneakers", desc: "Low-top retro lace-up flat shoes.", basePrice: 1299 },
    { name: "Comfort Slides", desc: "Cushioned open-toe beach slippers.", basePrice: 499 }
  ],
  "Sports Equipment": [
    { name: "Anti-Burst Yoga Mat", desc: "6mm thick TPE anti-slip fitness mat.", basePrice: 799 },
    { name: "Adjustable Dumbbells Set", desc: "10kg solid iron weight training dumbbells.", basePrice: 1999 },
    { name: "Match Football Size 5", desc: "TPU stitched durable training ball.", basePrice: 899 },
    { name: "Badminton Racket Twin Set", desc: "Graphite shafts with carrying cover bag.", basePrice: 1499 }
  ],
  Furniture: [
    { name: "Ergonomic Desk Chair", desc: "Mesh high-back computer chair with lumbar support.", basePrice: 5999 },
    { name: "Compact Study Desk", desc: "Modern wooden top writing table.", basePrice: 3499 },
    { name: "Bookshelf Organizer", desc: "4-tier vertical shelving storage frame.", basePrice: 1999 },
    { name: "Wooden Side Table", desc: "Retro round bedside corner shelf.", basePrice: 1199 }
  ],
  "Home Decor": [
    { name: "Minimalist Wall Clock", desc: "Silent non-ticking wood dial clock.", basePrice: 699 },
    { name: "Ceramic Flower Vase", desc: "Nordic dry flower table vase accessory.", basePrice: 499 },
    { name: "Scented Candle Set", desc: "Soy wax aroma therapy jar candles.", basePrice: 399 },
    { name: "LED Strip Lighting", desc: "5m smart app RGB ambient wall strip.", basePrice: 599 }
  ],
  "Kitchen Essentials": [
    { name: "Non-Stick Frying Pan", desc: "24cm aluminum induction frying skillet.", basePrice: 899 },
    { name: "Kitchen Chef Knife Set", desc: "3-piece stainless steel slicing knives.", basePrice: 1199 },
    { name: "Bamboo Cutting Board", desc: "Eco-friendly thick wood chopping slab.", basePrice: 399 },
    { name: "Airtight Storage Containers", desc: "Set of 6 plastic food pantry canisters.", basePrice: 599 }
  ],
  "Pet Food": [
    { name: "Premium Dog Kibble", desc: "Chicken and brown rice formula dry dog food.", basePrice: 890 },
    { name: "Wet Cat Food Pouch", desc: "Gravy meat salmon flavor wet meal.", basePrice: 45 },
    { name: "Wild Bird Seed Mix", desc: "Grains, nuts, and sunflower seed mix.", basePrice: 199 }
  ],
  Books: [
    { name: "The Adventure Mystery", desc: "Fictional thrilling drama detective novel.", basePrice: 299 },
    { name: "Space Voyage Sci-Fi", desc: "Futuristic interstellar space travel story.", basePrice: 350 },
    { name: "Mindset Goal Setting", desc: "Self-help book on business habits and success.", basePrice: 399 },
    { name: "Gourmet Chef Recipes", desc: "Hardcover recipe book for home cooking.", basePrice: 899 }
  ],
  Stationery: [
    { name: "Fine Ballpoint Pens Pack", desc: "Black ink smooth writing pens set.", basePrice: 99 },
    { name: "A5 Hardcover Journal", desc: "Ruled premium thick pages notebook.", basePrice: 249 },
    { name: "Highlighter Markers Pack", desc: "Neon colored chisel tip marker pens.", basePrice: 149 },
    { name: "Sticky Notes Memo Pack", desc: "Colorful self-adhesive notes pad.", basePrice: 79 }
  ],
  Toys: [
    { name: "Creative Blocks Set", desc: "Colorful plastic building bricks toy.", basePrice: 799 },
    { name: "Remote Control Racing Car", desc: "1:18 scale rechargeable radio toy.", basePrice: 1199 },
    { name: "Plush Cuddle Teddy Bear", desc: "Soft fluffy stuffed animal doll.", basePrice: 499 }
  ],
  Gaming: [
    { name: "RGB Gaming Mouse", desc: "High DPI programmable optical gaming mouse.", basePrice: 999 },
    { name: "Mechanical Keyboard", desc: "Tactile blue switch backlit keyboard.", basePrice: 2499 },
    { name: "Console Analog Gamepad", desc: "Wireless dual-vibration triggers controller.", basePrice: 1999 }
  ],
  Automotive: [
    { name: "Engine Oil 5W-30", desc: "Fully synthetic premium motor grease.", basePrice: 950 },
    { name: "Car Cabin Air Freshener", desc: "Lemon scent hanging diffuser gel.", basePrice: 199 },
    { name: "Microfiber Towels Set", desc: "Lint-free absorbent washing towels.", basePrice: 249 }
  ],
  Hardware: [
    { name: "Duct Tape Heavy Duty", desc: "Waterproof industrial strength gray adhesive.", basePrice: 149 },
    { name: "Brass Padlock Core", desc: "Security door lock with 3 keys.", basePrice: 299 },
    { name: "Metal Screws Assortment", desc: "Box of 200 wood/drywall steel screws.", basePrice: 199 }
  ],
  Tools: [
    { name: "Magnetic Screwdriver Set", desc: "6-piece flat/phillips precision tools.", basePrice: 399 },
    { name: "Steel Claw Hammer", desc: "Fiberglass shock absorbing handle hammer.", basePrice: 450 },
    { name: "Adjustable Pipe Wrench", desc: "Chrome vanadium steel plumbing wrench.", basePrice: 599 },
    { name: "Steel Tape Measure 5m", desc: "Retractable locking measurement tape.", basePrice: 199 }
  ],
  Gardening: [
    { name: "Organic Potting Soil", desc: "Nutrient-rich natural compost mix.", basePrice: 249 },
    { name: "Flowering Seeds Pack", desc: "Set of 5 seasonal flower seeds pods.", basePrice: 149 },
    { name: "Gardening Hand Trowel", desc: "Rustproof steel shovel scoop blade.", basePrice: 199 }
  ],
  Jewelry: [
    { name: "Silver Chain Necklace", desc: "Sterling silver link unisex necklace.", basePrice: 1499 },
    { name: "Gold Plated Solitaire Ring", desc: "Classic cz diamond gold band ring.", basePrice: 1199 },
    { name: "Pearl Drop Earrings", desc: "Elegant freshwater white pearl sets.", basePrice: 999 }
  ],
  Watches: [
    { name: "Fitness Smart Watch", desc: "OLED tracker, heart rate & steps monitor.", basePrice: 2999 },
    { name: "Analog Chronograph Watch", desc: "Classic leather strap business wrist watch.", basePrice: 4999 },
    { name: "Digital Sports Watch", desc: "Waterproof stopwatch army styled dial.", basePrice: 1299 }
  ],
  "Gift Items": [
    { name: "Custom Ceramic Coffee Mug", desc: "Glossy white heat-resistant clay mug.", basePrice: 199 },
    { name: "Premium Greeting Card", desc: "Handcrafted card with envelope.", basePrice: 99 },
    { name: "Gourmet Chocolates Box", desc: "Assorted dark/milk chocolate truffles.", basePrice: 499 }
  ],
  "Party Supplies": [
    { name: "Metallic Balloons Pack", desc: "50-pack colorful latex birthday balloons.", basePrice: 149 },
    { name: "Biodegradable Party Plates", desc: "Eco-friendly bagasse paper tableware.", basePrice: 249 },
    { name: "Party Popper Cylinder", desc: "Compressed air confetti shooter.", basePrice: 99 }
  ],
  "Health Supplements": [
    { name: "Whey Protein Isolate", desc: "Premium chocolate whey protein powder.", basePrice: 3499 },
    { name: "Daily Multivitamins", desc: "60-capsule immune support supplements.", basePrice: 499 },
    { name: "Omega-3 Fish Oil", desc: "1000mg softgels for heart & brain health.", basePrice: 799 }
  ],
  "Baby Care": [
    { name: "Baby Gentle Wipes", desc: "Fragrance-free sensitive water wipes.", basePrice: 149 },
    { name: "Premium Diapers Pack", desc: "Leak-lock comfort fit baby diapers.", basePrice: 599 },
    { name: "No-Tears Baby Shampoo", desc: "Mild extracts scalp cleanser shampoo.", basePrice: 180 }
  ],
  "Cleaning Supplies": [
    { name: "Floor Cleaner Disinfectant", desc: "Citrus scent floor wash liquid.", basePrice: 110 },
    { name: "Liquid Dishwash Gel", desc: "Lemon scent grease-cutting soap.", basePrice: 90 },
    { name: "Toilet Cleaning Liquid", desc: "Deep bleach toilet disinfectant gel.", basePrice: 85 }
  ],
  "Office Supplies": [
    { name: "Electric Paper Shredder", desc: "Cross-cut safety office shredding machine.", basePrice: 2999 },
    { name: "Desktop Mesh Organizer", desc: "Multicompartment pen & paper tray.", basePrice: 399 },
    { name: "PU Leather Desk Mat", desc: "Waterproof large mouse pad desk blotter.", basePrice: 599 }
  ],
  "Travel Accessories": [
    { name: "Memory Foam Neck Pillow", desc: "Ergonomic 360 comfort flight pillow.", basePrice: 699 },
    { name: "Silicone Luggage Tags Set", desc: "Identifiable baggage labels tags.", basePrice: 199 }
  ],
  Luggage: [
    { name: "Hardshell Cabin Suitcase", desc: "Polycarbonate spinner rolling carry-on.", basePrice: 3499 },
    { name: "Sporty Gym Duffel Bag", desc: "Waterproof sports bag with shoe cabinet.", basePrice: 999 },
    { name: "Anti-Theft Backpack", desc: "USB charger port business travel pack.", basePrice: 1499 }
  ],
  "Cafe Products": [
    { name: "Roasted Arabica Coffee Beans", desc: "Medium roast single origin beans.", basePrice: 790 },
    { name: "Hot Chocolate Powder", desc: "Premium rich dark cocoa drinking chocolate.", basePrice: 290 },
    { name: "Vanilla Syrup Bottle", desc: "Specialty cafe flavoring liquid.", basePrice: 399 }
  ],
  "Restaurant Ingredients": [
    { name: "All Purpose Flour Bulk", desc: "High gluten baking flour bag.", basePrice: 250 },
    { name: "Refined Soy Oil Can", desc: "Bulk cooking fat liquid canister.", basePrice: 1100 },
    { name: "Organic Basmati Bulk", desc: "25kg hotel pack long grain rice.", basePrice: 2999 }
  ],
  "Cold Drinks": [
    { name: "Classic Cola Soda", desc: "Chilled carbonated soft drink can.", basePrice: 35 },
    { name: "Lemon Lime Sparkler", desc: "Tangy refreshing soda can.", basePrice: 35 },
    { name: "Ginger Ale Can", desc: "Spiced ginger tonic mixer drink.", basePrice: 45 }
  ],
  "Energy Drinks": [
    { name: "Red Energy Can", desc: "Taurine caffeinated focus booster.", basePrice: 110 },
    { name: "Sugar-Free Energy Drink", desc: "Zero carb energy booster drink.", basePrice: 110 }
  ],
  "Organic Products": [
    { name: "Organic Quinoa Grains", desc: "Raw high-protein superfood grain.", basePrice: 299 },
    { name: "Organic Honey Jar", desc: "Pure raw unpasteurized forest honey.", basePrice: 350 },
    { name: "Organic Chia Seeds", desc: "Fiber rich dietary super seeds.", basePrice: 180 }
  ],
  "Premium Products": [
    { name: "White Truffle Oil", desc: "Italian extra virgin olive oil with white truffles.", basePrice: 1200 },
    { name: "Premium Saffron Strands", desc: "Handpicked red saffron filaments.", basePrice: 399 },
    { name: "Gourmet Caviar Jar", desc: "Traditional cured sturgeon black roe.", basePrice: 2499 }
  ],
  "Audio Devices": [
    { name: "Noise Cancelling Headphones", desc: "ANC Bluetooth over-ear headphones.", basePrice: 4999 },
    { name: "True Wireless Earbuds", desc: "Sweatproof bluetooth in-ear earbuds.", basePrice: 1999 },
    { name: "Portable Bluetooth Speaker", desc: "IPX7 waterproof mini travel speaker.", basePrice: 1499 }
  ],
  "Network Devices": [
    { name: "Gigabit Ethernet Switch", desc: "5-port high speed plug-and-play network hub.", basePrice: 999 },
    { name: "Dual-Band Wi-Fi Extender", desc: "300Mbps repeater signal booster plug.", basePrice: 1299 }
  ]
};

/**
 * Programmatically generates a list of 50-200 realistic, unique starter products
 * for the selected store template based on its category mappings.
 * It applies variant scaling to multiply items and guarantees the correct range.
 */
export function generateProductsForTemplate(templateId: string): CatalogProduct[] {
  const template = STORE_TEMPLATES.find((t) => t.id === templateId);
  if (!template) return [];

  const list: CatalogProduct[] = [];
  const categories = template.categories;

  // We want to generate between 50 and 120 products.
  // To achieve this, we can take the items from the template's categories,
  // and for each item, generate 2 variants (e.g. "Standard" and "Family / Bulk Pack")
  // with scaled pricing and descriptions.
  
  // Example: 5 categories * 6 items * 2 variants = 60 products.
  // Example: 9 categories * 6 items * 2 variants = 108 products.
  categories.forEach((catName) => {
    const items = CATEGORY_ITEMS[catName] || [];
    items.forEach((item) => {
      // Variant 1: Standard Pack
      list.push({
        name: `${item.name} - Regular`,
        description: `${item.desc} Standard retail packing.`,
        price: item.basePrice,
        stock_quantity: Math.floor(Math.random() * 41) + 20, // 20 to 60 units
        category: catName,
        image_url: getProductImage(item.name, catName)
      });

      // Variant 2: Value/Family Pack
      const isLiquidOrFlour = item.name.includes("Milk") || item.name.includes("Flour") || item.name.includes("Oil") || item.name.includes("Rice") || item.name.includes("Sugar");
      const unitLabel = isLiquidOrFlour ? "Value Pack" : "Twin Pack";
      const scaleMultiplier = isLiquidOrFlour ? 2.5 : 1.8;
      const priceScaled = Math.round(item.basePrice * scaleMultiplier);
      
      list.push({
        name: `${item.name} - ${unitLabel}`,
        description: `${item.desc} Large quantity savings package.`,
        price: priceScaled,
        stock_quantity: Math.floor(Math.random() * 21) + 10, // 10 to 30 units
        category: catName,
        image_url: getProductImage(item.name, catName)
      });
    });
  });

  // Safe fallback constraint checking:
  // If the list is still < 50 items (rare, but possible if a template has very few categories),
  // generate a third variant ("Bulk / Wholesale Pack") for each item.
  if (list.length < 50) {
    categories.forEach((catName) => {
      const items = CATEGORY_ITEMS[catName] || [];
      items.forEach((item) => {
        list.push({
          name: `${item.name} - Bulk Pack`,
          description: `${item.desc} Bulk wholesale package. Perfect for retail restocking.`,
          price: Math.round(item.basePrice * 4.5),
          stock_quantity: Math.floor(Math.random() * 11) + 5, // 5 to 15 units
          category: catName,
          image_url: getProductImage(item.name, catName)
        });
      });
    });
  }

  // Slice to a maximum of 150 items to keep imports clean and fast
  return list.slice(0, 150);
}
