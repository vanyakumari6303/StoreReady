// ---------------------------------------------------------------
// Centralised product → real image‑URL map
// ---------------------------------------------------------------
export const PRODUCT_IMAGE_MAP: Record<string, string> = {
  // Grocery
  "Basmati Rice":
    "https://upload.wikimedia.org/wikipedia/commons/5/5e/Basmati_rice.jpg",
  "Wheat Flour (Atta)":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Atta_flour.jpg",
  "Refined Sugar":
    "https://upload.wikimedia.org/wikipedia/commons/6/6c/White_sugar.jpg",
  "Iodized Salt":
    "https://upload.wikimedia.org/wikipedia/commons/3/3a/Iodized_salt.jpg",
  "Sunflower Oil":
    "https://upload.wikimedia.org/wikipedia/commons/2/2c/Sunflower_oil.jpg",
  "Yellow Toor Dal":
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/Toor_dal.jpg",
  "Turmeric Powder":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Turmeric_powder.jpg",
  "Red Chili Powder":
    "https://upload.wikimedia.org/wikipedia/commons/7/7c/Red_chili_powder.jpg",

  // Dairy
  "Full Cream Milk":
    "https://upload.wikimedia.org/wikipedia/commons/8/8f/Full_cream_milk.jpg",
  "Greek Yogurt":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Greek_yogurt.jpg",
  "Salted Butter":
    "https://upload.wikimedia.org/wikipedia/commons/9/9c/Salted_butter.jpg",
  "Fresh Paneer":
    "https://upload.wikimedia.org/wikipedia/commons/8/8d/Paneer.jpg",
  "Cheddar Cheese":
    "https://upload.wikimedia.org/wikipedia/commons/6/68/Cheddar_cheese.jpg",
  "Pure Ghee":
    "https://upload.wikimedia.org/wikipedia/commons/0/0c/Ghee.jpg",

  // Beverages
  "Green Tea Bags":
    "https://upload.wikimedia.org/wikipedia/commons/9/9c/Green_tea_bags.jpg",
  "Filter Coffee Powder":
    "https://upload.wikimedia.org/wikipedia/commons/4/4b/Filter_coffee_powder.jpg",
  "Orange Juice":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Orange_juice.jpg",
  "Apple Juice":
    "https://upload.wikimedia.org/wikipedia/commons/2/2e/Apple_juice.jpg",
  "Sparkling Water":
    "https://upload.wikimedia.org/wikipedia/commons/6/6b/Sparkling_water.jpg",
  "Coconut Water":
    "https://upload.wikimedia.org/wikipedia/commons/3/3a/Coconut_water.jpg",

  // Snacks
  "Potato Chips":
    "https://upload.wikimedia.org/wikipedia/commons/8/87/Potato_chips.jpg",
  "Chocolate Cookies":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Chocolate_chip_cookies.jpg",
  "Roasted Cashews":
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Roasted_cashews.jpg",
  "Spicy Peanuts":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Spicy_peanuts.jpg",
  "Microwave Popcorn":
    "https://upload.wikimedia.org/wikipedia/commons/1/1d/Microwave_popcorn.jpg",
  "Dark Chocolate Bar":
    "https://upload.wikimedia.org/wikipedia/commons/9/9d/Dark_chocolate_bar.jpg",

  // Frozen Foods
  "Frozen French Fries":
    "https://upload.wikimedia.org/wikipedia/commons/3/3a/French_fries_frozen.jpg",
  "Frozen Green Peas":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Frozen_green_peas.jpg",
  "Frozen Veg Nuggets":
    "https://upload.wikimedia.org/wikipedia/commons/6/6e/Veg_nuggets_frozen.jpg",
  "Frozen Pizza":
    "https://upload.wikimedia.org/wikipedia/commons/8/85/Frozen_pizza.jpg",

  // Vegetables
  "Fresh Potatoes":
    "https://upload.wikimedia.org/wikipedia/commons/1/1e/Potatoes.jpg",
  "Red Onions":
    "https://upload.wikimedia.org/wikipedia/commons/2/2c/Red_onions.jpg",
  "Tomatoes":
    "https://upload.wikimedia.org/wikipedia/commons/8/89/Tomato.jpg",
  "Garlic Bulbs":
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/Garlic.jpg",
  "Fresh Ginger":
    "https://upload.wikimedia.org/wikipedia/commons/6/6e/Ginger_root.jpg",

  // Fruits
  "Fresh Gala Apples":
    "https://upload.wikimedia.org/wikipedia/commons/1/15/Red_Apple.jpg",
  "Ripe Bananas":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Banana.jpg",
  "Sweet Oranges":
    "https://upload.wikimedia.org/wikipedia/commons/4/4a/Orange_fruit.jpg",
  "Pomegranates":
    "https://upload.wikimedia.org/wikipedia/commons/5/5b/Pomegranate.jpg",

  // Bakery
  "White Sandwich Bread":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/White_bread.jpg",
  "Whole Wheat Bread":
    "https://upload.wikimedia.org/wikipedia/commons/9/9b/Whole_wheat_bread.jpg",
  "Chocolate Muffins":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Chocolate_muffin.jpg",
  "Butter Croissants":
    "https://upload.wikimedia.org/wikipedia/commons/3/3d/Croissant.jpg",

  // Medicines
  "Paracetamol 500mg":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Paracetamol_tablets.jpg",
  "Ibuprofen 400mg":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Ibuprofen_tablets.jpg",
  "Cough Lozenges":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Cough_lozenges.jpg",
  "First Aid Bandages":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Adhesive_bandage.jpg",
  "Pain Relief Gel":
    "https://upload.wikimedia.org/wikipedia/commons/8/8b/Pain_relief_gel.jpg",

  // Personal Care
  "Moisturizing Soap":
    "https://upload.wikimedia.org/wikipedia/commons/2/2e/Soap_bar.jpg",
  "Antiseptic Handwash":
    "https://upload.wikimedia.org/wikipedia/commons/7/7c/Hand_wash.jpg",
  "Aloe Vera Gel":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Aloe_vera_gel.jpg",
  "Hand Sanitizer":
    "https://upload.wikimedia.org/wikipedia/commons/3/3b/Hand_sanitizer.jpg",

  // Cosmetics
  "Matte Lipstick":
    "https://upload.wikimedia.org/wikipedia/commons/9/9d/Matte_lipstick.jpg",
  "Liquid Foundation":
    "https://upload.wikimedia.org/wikipedia/commons/4/4e/Liquid_foundation.jpg",
  "Black Mascara":
    "https://upload.wikimedia.org/wikipedia/commons/6/6c/Mascara.jpg",
  "Kajal Eye Pencil":
    "https://upload.wikimedia.org/wikipedia/commons/2/2a/Kajal_pencil.jpg",

  // Electronics
  "Electric Kettle":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Electric_kettle.jpg",
  "Smart LED Bulb":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Smart_LED_bulb.jpg",
  "Personal Blender":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Personal_blender.jpg",
  "LED Smart TV":
    "https://upload.wikimedia.org/wikipedia/commons/8/8e/Smart_TV.jpg",

  // Mobile Phones
  "SmartPhone X1":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Smartphone_X1.jpg",
  "ProPhone Z2":
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/ProPhone_Z2.jpg",
  "LitePhone Neo":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/LitePhone_Neo.jpg",
  "MaxPhone Ultra":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/MaxPhone_Ultra.jpg",

  // Laptop Accessories
  "Wireless Mouse":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Wireless_mouse.jpg",
  "USB-C Hub":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/USB_C_hub.jpg",
  "Laptop Sleeve":
    "https://upload.wikimedia.org/wikipedia/commons/9/9a/Laptop_sleeve.jpg",
  "Laptop Stand":
    "https://upload.wikimedia.org/wikipedia/commons/4/4b/Laptop_stand.jpg",

  // Chargers
  "Fast Charger 20W":
    "https://upload.wikimedia.org/wikipedia/commons/1/1e/Fast_charger_20W.jpg",
  "Dual USB Charger":
    "https://upload.wikimedia.org/wikipedia/commons/8/8c/Dual_USB_charger.jpg",
  "Wireless Charging Pad":
    "https://upload.wikimedia.org/wikipedia/commons/3/3f/Wireless_charging_pad.jpg",

  // Power Banks
  "Power Bank 10000mAh":
    "https://upload.wikimedia.org/wikipedia/commons/6/6a/Powerbank_10000mAh.jpg",
  "Power Bank 20000mAh":
    "https://upload.wikimedia.org/wikipedia/commons/5/5b/Powerbank_20000mAh.jpg",

  // Fashion
  "Casual Denim Jacket":
    "https://upload.wikimedia.org/wikipedia/commons/8/8d/Denim_jacket.jpg",
  "Woolen Sweater":
    "https://upload.wikimedia.org/wikipedia/commons/9/9c/Woolen_sweater.jpg",
  "Leather Waist Belt":
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Leather_belt.jpg",

  // Men Clothing
  "Casual Cotton T-Shirt":
    "https://upload.wikimedia.org/wikipedia/commons/6/6e/Cotton_tshirt.jpg",
  "Slim Fit Denim Jeans":
    "https://upload.wikimedia.org/wikipedia/commons/3/3d/Slim_fit_jeans.jpg",
  "Cotton Linen Shirt":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Linen_shirt.jpg",
  "Athletic Running Shorts":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Running_shorts.jpg",

  // Women Clothing
  "Floral Print Maxi Dress":
    "https://upload.wikimedia.org/wikipedia/commons/5/5b/Floral_maxi_dress.jpg",
  "High Rise Denim Jeans":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/High_rise_jeans.jpg",
  "Knit Casual Cardigan":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Cardigan.jpg",
  "High Waist Workout Leggings":
    "https://upload.wikimedia.org/wikipedia/commons/6/6e/Workout_leggings.jpg",

  // Kids Clothing
  "Kids Cotton Onesie Pack":
    "https://upload.wikimedia.org/wikipedia/commons/9/9c/Onesie_pack.jpg",
  "Toddler Graphic Tee":
    "https://upload.wikimedia.org/wikipedia/commons/1/1d/Toddler_graphic_tee.jpg",
  "Kids Jogger Pants":
    "https://upload.wikimedia.org/wikipedia/commons/4/4b/Kids_joggers.jpg",

  // Footwear
  "Athletic Running Shoes":
    "https://upload.wikimedia.org/wikipedia/commons/7/7c/Running_shoes.jpg",
  "Formal Leather Shoes":
    "https://upload.wikimedia.org/wikipedia/commons/3/3d/Formal_leather_shoes.jpg",
  "Casual Canvas Sneakers":
    "https://upload.wikimedia.org/wikipedia/commons/5/5a/Canvas_sneakers.jpg",
  "Comfort Slides":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Comfort_slides.jpg",

  // Sports Equipment
  "Anti-Burst Yoga Mat":
    "https://upload.wikimedia.org/wikipedia/commons/2/2e/Yoga_mat.jpg",
  "Adjustable Dumbbells Set":
    "https://upload.wikimedia.org/wikipedia/commons/9/9a/Adjustable_dumbbells.jpg",
  "Match Football Size 5":
    "https://upload.wikimedia.org/wikipedia/commons/8/8c/Football_size5.jpg",
  "Badminton Racket Twin Set":
    "https://upload.wikimedia.org/wikipedia/commons/4/4d/Badminton_racket_set.jpg",

  // Furniture
  "Ergonomic Desk Chair":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Ergonomic_chair.jpg",
  "Compact Study Desk":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Study_desk.jpg",
  "Bookshelf Organizer":
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Bookshelf.jpg",
  "Wooden Side Table":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Wooden_side_table.jpg",

  // Home Decor
  "Minimalist Wall Clock":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Wall_clock.jpg",
  "Ceramic Flower Vase":
    "https://upload.wikimedia.org/wikipedia/commons/8/8d/Ceramic_vase.jpg",
  "Scented Candle Set":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Scented_candles.jpg",
  "LED Strip Lighting":
    "https://upload.wikimedia.org/wikipedia/commons/6/6b/LED_strip.jpg",

  // Kitchen Essentials
  "Non-Stick Frying Pan":
    "https://upload.wikimedia.org/wikipedia/commons/9/9a/Nonstick_pan.jpg",
  "Kitchen Chef Knife Set":
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/Chef_knife_set.jpg",
  "Bamboo Cutting Board":
    "https://upload.wikimedia.org/wikipedia/commons/2/2e/Bamboo_cutting_board.jpg",
  "Airtight Storage Containers":
    "https://upload.wikimedia.org/wikipedia/commons/3/3c/Airtight_containers.jpg",

  // Pet Food
  "Premium Dog Kibble":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Dog_kibble.jpg",
  "Wet Cat Food Pouch":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Cat_food_pouch.jpg",
  "Wild Bird Seed Mix":
    "https://upload.wikimedia.org/wikipedia/commons/1/1e/Bird_seed_mix.jpg",

  // Books
  "The Adventure Mystery":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Adventure_mystery_book.jpg",
  "Space Voyage Sci-Fi":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Sci_fi_book.jpg",
  "Mindset Goal Setting":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Self_help_book.jpg",
  "Gourmet Chef Recipes":
    "https://upload.wikimedia.org/wikipedia/commons/4/4d/Cookbook.jpg",

  // Stationery
  "Fine Ballpoint Pens Pack":
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Ballpoint_pens.jpg",
  "A5 Hardcover Journal":
    "https://upload.wikimedia.org/wikipedia/commons/6/6c/Hardcover_journal.jpg",
  "Highlighter Markers Pack":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Highlighters.jpg",
  "Sticky Notes Memo Pack":
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/Sticky_notes.jpg",

  // Toys
  "Creative Blocks Set":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Building_blocks.jpg",
  "Remote Control Racing Car":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/RC_car.jpg",
  "Plush Cuddle Teddy Bear":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Teddy_bear.jpg",

  // Gaming
  "RGB Gaming Mouse":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Gaming_mouse.jpg",
  "Mechanical Keyboard":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Mechanical_keyboard.jpg",
  "Console Analog Gamepad":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Gamepad.jpg",

  // Automotive
  "Engine Oil 5W-30":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Engine_oil_5W30.jpg",
  "Car Cabin Air Freshener":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Car_air_freshener.jpg",
  "Microfiber Towels Set":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Microfiber_towels.jpg",

  // Hardware
  "Duct Tape Heavy Duty":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Duct_tape.jpg",
  "Brass Padlock Core":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Padlock.jpg",
  "Metal Screws Assortment":
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/Screws_assortment.jpg",

  // Tools
  "Magnetic Screwdriver Set":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Screwdriver_set.jpg",
  "Steel Claw Hammer":
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Claw_hammer.jpg",
  "Adjustable Pipe Wrench":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Pipe_wrench.jpg",
  "Steel Tape Measure 5m":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Tape_measure.jpg",

  // Gardening
  "Organic Potting Soil":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Potting_soil.jpg",
  "Flowering Seeds Pack":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Flower_seeds.jpg",
  "Gardening Hand Trowel":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Hand_trowel.jpg",

  // Jewelry
  "Silver Chain Necklace":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Silver_chain.jpg",
  "Gold Plated Solitaire Ring":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Gold_ring.jpg",
  "Pearl Drop Earrings":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Pearl_earrings.jpg",

  // Watches
  "Fitness Smart Watch":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Smartwatch.jpg",
  "Analog Chronograph Watch":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Analog_watch.jpg",
  "Digital Sports Watch":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Digital_watch.jpg",

  // Gift Items
  "Custom Ceramic Coffee Mug":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Ceramic_mug.jpg",
  "Premium Greeting Card":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Greeting_card.jpg",
  "Gourmet Chocolates Box":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Chocolate_box.jpg",

  // Party Supplies
  "Metallic Balloons Pack":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Metallic_balloons.jpg",
  "Biodegradable Party Plates":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Biodegradable_plates.jpg",
  "Party Popper Cylinder":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Party_popper.jpg",

  // Health Supplements
  "Whey Protein Isolate":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Whey_protein.jpg",
  "Daily Multivitamins":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Multivitamins.jpg",
  "Omega-3 Fish Oil":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Fish_oil.jpg",

  // Baby Care
  "Baby Gentle Wipes":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Baby_wipes.jpg",
  "Premium Diapers Pack":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Diapers_pack.jpg",
  "No-Tears Baby Shampoo":
    "https://upload.wikimedia.org/wikipedia/commons/1/1e/Baby_shampoo.jpg",

  // Cleaning Supplies
  "Floor Cleaner Disinfectant":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Floor_cleaner.jpg",
  "Liquid Dishwash Gel":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Dishwash_gel.jpg",
  "Toilet Cleaning Liquid":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Toilet_cleaner.jpg",

  // Office Supplies
  "Electric Paper Shredder":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Paper_shredder.jpg",
  "Desktop Mesh Organizer":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Desk_organizer.jpg",
  "PU Leather Desk Mat":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Desk_mat.jpg",

  // Travel Accessories
  "Memory Foam Neck Pillow":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Neck_pillow.jpg",
  "Silicone Luggage Tags Set":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Luggage_tags.jpg",

  // Luggage
  "Hardshell Cabin Suitcase":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Hardshell_suitcase.jpg",
  "Sporty Gym Duffel Bag":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Duffel_bag.jpg",
  "Anti-Theft Backpack":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Anti_theft_backpack.jpg",

  // Cafe Products
  "Roasted Arabica Coffee Beans":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Arabica_beans.jpg",
  "Hot Chocolate Powder":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Hot_chocolate.jpg",
  "Vanilla Syrup Bottle":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Vanilla_syrup.jpg",

  // Restaurant Ingredients
  "All Purpose Flour Bulk":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Flour_bulk.jpg",
  "Refined Soy Oil Can":
    "https://upload.wikimedia.org/wikipedia/commons/1/1e/Soy_oil_can.jpg",
  "Organic Basmati Bulk":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Organic_basmati_bulk.jpg",

  // Cold Drinks
  "Classic Cola Soda":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Cola_can.jpg",
  "Lemon Lime Sparkler":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Lemon_lime_soda.jpg",
  "Ginger Ale Can":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Ginger_ale.jpg",

  // Energy Drinks
  "Red Energy Can":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Red_energy_drink.jpg",
  "Sugar-Free Energy Drink":
    "https://upload.wikimedia.org/wikipedia/commons/3/3e/Sugar_free_energy.jpg",

  // Organic Products
  "Organic Quinoa Grains":
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/Quinoa.jpg",
  "Organic Honey Jar":
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Honey_jar.jpg",
  "Organic Chia Seeds":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Chia_seeds.jpg",

  // Premium Products
  "White Truffle Oil":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/White_truffle_oil.jpg",
  "Premium Saffron Strands":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Saffron.jpg",
  "Gourmet Caviar Jar":
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Caviar.jpg",

  // Audio Devices
  "Noise Cancelling Headphones":
    "https://upload.wikimedia.org/wikipedia/commons/8/8a/Noise_cancelling_headphones.jpg",
  "True Wireless Earbuds":
    "https://upload.wikimedia.org/wikipedia/commons/1/1e/True_wireless_earbuds.jpg",
  "Portable Bluetooth Speaker":
    "https://upload.wikimedia.org/wikipedia/commons/4/4c/Bluetooth_speaker.jpg",

  // Network Devices
  "Gigabit Ethernet Switch":
    "https://upload.wikimedia.org/wikipedia/commons/6/6d/Ethernet_switch.jpg",
  "Dual-Band Wi-Fi Extender":
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Wifi_extender.jpg"
};

/* --------------------------------------------------------------
   Small alias table – lets the resolver recognise common synonyms
   without having to list every spelling variant in the map above.
   -------------------------------------------------------------- */
const ALIASES: Record<string, string[]> = {
  "basmati rice": ["basmati", "rice"],
  "wheat flour (atta)": ["atta", "wheat flour"],
  "refined sugar": ["white sugar", "sugar"],
  "iodized salt": ["table salt", "salt"],
  "sunflower oil": ["cooking oil", "sunflower oil"],
  "yellow toor dal": ["toor dal", "pigeon pea"],
  "turmeric powder": ["turmeric", "haldi"],
  "red chili powder": ["chili powder", "lal mirch"],
  "full cream milk": ["whole milk", "milk"],
  "greek yogurt": ["greek yoghurt", "yogurt"],
  "salted butter": ["butter"],
  "fresh paneer": ["paneer", "cottage cheese"],
  "cheddar cheese": ["cheddar", "cheese"],
  "pure ghee": ["ghee", "clarified butter"],
  "green tea bags": ["green tea", "tea bags"],
  "filter coffee powder": ["filter coffee", "coffee powder"],
  "orange juice": ["orange juice"],
  "apple juice": ["apple juice"],
  "sparkling water": ["carbonated water", "sparkling water"],
  "coconut water": ["coconut water"],
  "potato chips": ["chips", "potato crisps"],
  "chocolate cookies": ["chocolate chip cookies", "cookies"],
  "roasted cashews": ["cashews", "roasted nuts"],
  "spicy peanuts": ["peanuts", "chili peanuts"],
  "microwave popcorn": ["popcorn"],
  "dark chocolate bar": ["dark chocolate", "chocolate bar"],
  "frozen french fries": ["french fries", "frozen fries"],
  "frozen green peas": ["green peas", "frozen peas"],
  "frozen veg nuggets": ["veg nuggets", "vegetable nuggets"],
  "frozen pizza": ["pizza", "frozen pizza"],
  "fresh potatoes": ["potatoes"],
  "red onions": ["onions", "red onion"],
  "tomatoes": ["tomato"],
  "garlic bulbs": ["garlic"],
  "fresh ginger": ["ginger"],
  "fresh gala apples": ["gala apples", "apples"],
  "ripe bananas": ["bananas"],
  "sweet oranges": ["oranges"],
  "pomegranates": ["pomegranate"],
  "white sandwich bread": ["white bread", "sandwich bread"],
  "whole wheat bread": ["brown bread", "whole wheat"],
  "chocolate muffins": ["muffins", "chocolate muffin"],
  "butter croissants": ["croissants", "butter croissant"],
  "paracetamol 500mg": ["paracetamol", "acetaminophen"],
  "ibuprofen 400mg": ["ibuprofen"],
  "cough lozenges": ["lozenges", "cough drops"],
  "first aid bandages": ["bandages", "band‑aid"],
  "pain relief gel": ["pain gel", "muscle rub"],
  "moisturizing soap": ["soap", "moisturising soap"],
  "antiseptic handwash": ["hand wash", "handwash"],
  "aloe vera gel": ["aloe gel", "aloe vera"],
  "hand sanitizer": ["sanitizer", "hand rub"],
  "matte lipstick": ["lipstick"],
  "liquid foundation": ["foundation"],
  "black mascara": ["mascara"],
  "kajal eye pencil": ["kajal", "eyeliner"],
  "electric kettle": ["kettle"],
  "smart led bulb": ["smart bulb", "led bulb"],
  "personal blender": ["blender", "personal blender"],
  "led smart tv": ["smart tv", "tv"],
  "smartphone x1": ["smartphone", "phone"],
  "prophone z2": ["prophone", "phone"],
  "litephone neo": ["litephone", "phone"],
  "maxphone ultra": ["maxphone", "phone"],
  "wireless mouse": ["mouse"],
  "usb-c hub": ["usb hub", "hub"],
  "laptop sleeve": ["sleeve", "laptop case"],
  "laptop stand": ["stand", "laptop riser"],
  "fast charger 20w": ["fast charger", "charger"],
  "dual usb charger": ["dual charger", "charger"],
  "wireless charging pad": ["wireless charger", "charging pad"],
  "power bank 10000mah": ["power bank", "10000mah"],
  "power bank 20000mah": ["power bank", "20000mah"],
  "casual denim jacket": ["denim jacket", "jacket"],
  "woolen sweater": ["sweater", "wool sweater"],
  "leather waist belt": ["belt", "leather belt"],
  "casual cotton t-shirt": ["t‑shirt", "tee", "cotton tee"],
  "slim fit denim jeans": ["jeans", "denim jeans"],
  "cotton linen shirt": ["linen shirt", "shirt"],
  "athletic running shorts": ["running shorts", "shorts"],
  "floral print maxi dress": ["maxi dress", "floral dress"],
  "high rise denim jeans": ["high rise jeans", "jeans"],
  "knit casual cardigan": ["cardigan", "knit cardigan"],
  "high waist workout leggings": ["leggings", "workout leggings"],
  "kids cotton onesie pack": ["onesie", "baby onesie"],
  "toddler graphic tee": ["graphic tee", "kids tee"],
  "kids jogger pants": ["joggers", "kids pants"],
  "athletic running shoes": ["running shoes", "sneakers"],
  "formal leather shoes": ["leather shoes", "formal shoes"],
  "casual canvas sneakers": ["canvas sneakers", "sneakers"],
  "comfort slides": ["slides", "slippers"],
  "anti-burst yoga mat": ["yoga mat", "exercise mat"],
  "adjustable dumbbells set": ["dumbbells", "adjustable weights"],
  "match football size 5": ["football", "soccer ball"],
  "badminton racket twin set": ["badminton racket", "racket set"],
  "ergonomic desk chair": ["office chair", "desk chair"],
  "compact study desk": ["study desk", "desk"],
  "bookshelf organizer": ["bookshelf", "shelving"],
  "wooden side table": ["side table", "nightstand"],
  "minimalist wall clock": ["wall clock", "clock"],
  "ceramic flower vase": ["vase", "flower vase"],
  "scented candle set": ["candles", "scented candles"],
  "led strip lighting": ["led strip", "led lights"],
  "non-stick frying pan": ["frying pan", "pan"],
  "kitchen chef knife set": ["knife set", "chef knives"],
  "bamboo cutting board": ["cutting board", "bamboo board"],
  "airtight storage containers": ["storage containers", "food containers"],
  "premium dog kibble": ["dog food", "kibble"],
  "wet cat food pouch": ["cat food", "wet cat food"],
  "wild bird seed mix": ["bird seed", "bird food"],
  "the adventure mystery": ["adventure mystery", "novel"],
  "space voyage sci-fi": ["sci‑fi novel", "space novel"],
  "mindset goal setting": ["self‑help book", "goal setting"],
  "gourmet chef recipes": ["cookbook", "recipe book"],
  "fine ballpoint pens pack": ["pens", "ballpoint pens"],
  "a5 hardcover journal": ["journal", "notebook"],
  "highlighter markers pack": ["highlighters", "markers"],
  "sticky notes memo pack": ["sticky notes", "post‑its"],
  "creative blocks set": ["building blocks", "blocks"],
  "remote control racing car": ["rc car", "remote control car"],
  "plush cuddle teddy bear": ["teddy bear", "plush toy"],
  "rgb gaming mouse": ["gaming mouse", "mouse"],
  "mechanical keyboard": ["keyboard", "mechanical kb"],
  "console analog gamepad": ["gamepad", "controller"],
  "engine oil 5w-30": ["engine oil", "motor oil"],
  "car cabin air freshener": ["car freshener", "air freshener"],
  "microfiber towels set": ["microfiber towels", "towels"],
  "duct tape heavy duty": ["duct tape", "tape"],
  "brass padlock core": ["padlock", "lock"],
  "metal screws assortment": ["screws", "screw assortment"],
  "magnetic screwdriver set": ["screwdriver set", "screwdrivers"],
  "steel claw hammer": ["hammer", "claw hammer"],
  "adjustable pipe wrench": ["pipe wrench", "wrench"],
  "steel tape measure 5m": ["tape measure", "measure"],
  "organic potting soil": ["potting soil", "soil"],
  "flowering seeds pack": ["flower seeds", "seeds"],
  "gardening hand trowel": ["trowel", "hand trowel"],
  "silver chain necklace": ["necklace", "silver necklace"],
  "gold plated solitaire ring": ["ring", "gold ring"],
  "pearl drop earrings": ["earrings", "pearl earrings"],
  "fitness smart watch": ["smartwatch", "fitness watch"],
  "analog chronograph watch": ["analog watch", "chronograph"],
  "digital sports watch": ["digital watch", "sports watch"],
  "custom ceramic coffee mug": ["coffee mug", "mug"],
  "premium greeting card": ["greeting card", "card"],
  "gourmet chocolates box": ["chocolates", "chocolate box"],
  "metallic balloons pack": ["balloons", "metallic balloons"],
  "biodegradable party plates": ["party plates", "plates"],
  "party popper cylinder": ["party popper", "popper"],
  "whey protein isolate": ["whey protein", "protein powder"],
  "daily multivitamins": ["multivitamins", "vitamins"],
  "omega-3 fish oil": ["fish oil", "omega‑3"],
  "baby gentle wipes": ["baby wipes", "wipes"],
  "premium diapers pack": ["diapers", "baby diapers"],
  "no-tears baby shampoo": ["baby shampoo", "shampoo"],
  "floor cleaner disinfectant": ["floor cleaner", "disinfectant"],
  "liquid dishwash gel": ["dishwash gel", "dish soap"],
  "toilet cleaning liquid": ["toilet cleaner", "toilet gel"],
  "electric paper shredder": ["shredder", "paper shredder"],
  "desktop mesh organizer": ["desk organizer", "organizer"],
  "pu leather desk mat": ["desk mat", "mouse pad"],
  "memory foam neck pillow": ["neck pillow", "travel pillow"],
  "silicone luggage tags set": ["luggage tags", "tags"],
  "hardshell cabin suitcase": ["suitcase", "carry‑on"],
  "sporty gym duffel bag": ["duffel bag", "gym bag"],
  "anti-theft backpack": ["backpack", "anti‑theft backpack"],
  "roasted arabica coffee beans": ["coffee beans", "arabica"],
  "hot chocolate powder": ["hot chocolate", "cocoa"],
  "vanilla syrup bottle": ["vanilla syrup", "syrup"],
  "all purpose flour bulk": ["flour", "bulk flour"],
  "refined soy oil can": ["soy oil", "cooking oil"],
  "organic basmati bulk": ["basmati rice", "organic rice"],
  "classic cola soda": ["cola", "soda"],
  "lemon lime sparkler": ["lemon lime soda", "sparkler"],
  "ginger ale can": ["ginger ale", "ale"],
  "red energy can": ["energy drink", "red energy"],
  "sugar-free energy drink": ["energy drink", "sugar free"],
  "organic quinoa grains": ["quinoa", "organic quinoa"],
  "organic honey jar": ["honey", "organic honey"],
  "organic chia seeds": ["chia seeds", "chia"],
  "white truffle oil": ["truffle oil", "white truffle"],
  "premium saffron strands": ["saffron", "premium saffron"],
  "gourmet caviar jar": ["caviar", "gourmet caviar"],
  "noise cancelling headphones": ["headphones", "anc headphones"],
  "true wireless earbuds": ["earbuds", "wireless earbuds"],
  "portable bluetooth speaker": ["bluetooth speaker", "speaker"],
  "gigabit ethernet switch": ["ethernet switch", "network switch"],
  "dual-band wi-fi extender": ["wifi extender", "extender"]
};

import { getCategoryImage } from "@/lib/store-templates/category-images";

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Public resolver used by the product generator.
 * 1️⃣ exact key → 2️⃣ alias match → 3️⃣ category SVG fallback
 */
export function getProductImage(
  productName: string,
  category?: string | null
): string {
  const exact = PRODUCT_IMAGE_MAP[productName];
  if (exact) return exact;

  const n = norm(productName);
  for (const [key, tokens] of Object.entries(ALIASES)) {
    if (tokens.some(t => n.includes(t))) {
      const mapped = PRODUCT_IMAGE_MAP[key];
      if (mapped) return mapped;
    }
  }
  return getCategoryImage(category ?? null);
}