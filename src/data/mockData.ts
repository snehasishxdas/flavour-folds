/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MenuItem, Coupon, Driver } from "../types";

export const MOCK_MENU: MenuItem[] = [
  // Signature Burgers
  {
    id: "burger-01",
    name: "Folded Truffle Cheeseburger",
    description: "Grilled double Wagyu beef patties, melted Swiss gruyère, umami truffle aioli, layered in our warm signature toasted potato bun.",
    category: "Signature Burgers",
    price: 15.5,
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400",
    rating: 4.9,
    tags: ["Best Seller", "Indulgent"],
    customizations: {
      sizes: [
        { name: "Single Patty", price: 0 },
        { name: "Double Patty (Standard)", price: 3.5 },
        { name: "Triple Patty (Ultimate)", price: 6.0 }
      ],
      extras: [
        { name: "Smoked Applewood Bacon", price: 1.5 },
        { name: "Extra Truffle Sauce", price: 0.75 },
        { name: "Sautéed Wild Mushrooms", price: 1.25 }
      ]
    },
    nutrition: {
      calories: 780,
      protein: "45g",
      fat: "42g",
      carbs: "38g"
    }
  },
  {
    id: "burger-02",
    name: "Classic Smashed Cheeseburger",
    description: "Crispy-edged beef smashed patty, double American cheddar, raw sweet onion, dill pickle chips, Flavour signature fold sauce.",
    category: "Signature Burgers",
    price: 11.5,
    image: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=400",
    rating: 4.7,
    tags: ["Classic"],
    customizations: {
      sizes: [
        { name: "Single Patty", price: 0 },
        { name: "Double Smashed Patty", price: 2.0 }
      ],
      extras: [
        { name: "Fried Egg", price: 1.0 },
        { name: "Pickly Jalapeños", price: 0.5 }
      ]
    },
    nutrition: {
      calories: 620,
      protein: "35g",
      fat: "33g",
      carbs: "34g"
    }
  },

  // Gourmet Pizzas
  {
    id: "pizza-01",
    name: "Tuscan Spicy Honey Pepperoni",
    description: "Cold-fermented sourdough pizza crust topped with crushed San Marzano tomato base, fresh fior di latte, spicy artisanal salami, finished with hot chili-infused honey infusion.",
    category: "Gourmet Pizzas",
    price: 18.0,
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400",
    rating: 4.8,
    tags: ["Spicy", "Chef's Choice"],
    customizations: {
      sizes: [
        { name: "Personal 10\"", price: 0 },
        { name: "Shareable 14\"", price: 5.5 }
      ],
      extras: [
        { name: "Fresh Creamy Burrata", price: 4.0 },
        { name: "Caramelized Red Onion", price: 1.0 },
        { name: "Garlic Butter Dipping Sauce", price: 0.5 }
      ]
    },
    nutrition: {
      calories: 1140,
      protein: "52g",
      fat: "41g",
      carbs: "135g"
    }
  },
  {
    id: "pizza-02",
    name: "Smoky Truffle Mushroom & Fig",
    description: "Garlic oil, rich mozzarella, sautéed forest mushrooms, sweet dried figs, fresh wild arugula, topped with light white truffle zest drizzle.",
    category: "Gourmet Pizzas",
    price: 17.5,
    image: "https://images.unsplash.com/photo-1573821663912-569905455b1c?auto=format&fit=crop&q=80&w=400",
    rating: 4.6,
    tags: ["Vegetarian"],
    customizations: {
      sizes: [
        { name: "Personal 10\"", price: 0 },
        { name: "Shareable 14\"", price: 5.5 }
      ],
      extras: [
        { name: "Extra Truffle Drizzle", price: 1.5 },
        { name: "Artisanal Goat Cheese", price: 2.0 }
      ]
    },
    nutrition: {
      calories: 980,
      protein: "36g",
      fat: "30g",
      carbs: "128g"
    }
  },

  // Healthy Bowls
  {
    id: "bowl-01",
    name: "Superfood Avocado Salmon Bowl",
    description: "Seared pan-roasted Norwegian salmon served on fluffy organic quinoa, hass avocado, sweet edamame, shredded heirloom carrots, pickled cucumbers, drizzled with golden custom ginger-sesame splash.",
    category: "Healthy Bowls",
    price: 16.5,
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400",
    rating: 4.9,
    tags: ["High Protein", "Gluten-Free", "Low Carb"],
    customizations: {
      sizes: [
        { name: "Standard Bistro Bowl", price: 0 },
        { name: "Athlete Size (+30% Salmon & Quinoa)", price: 4.0 }
      ],
      extras: [
        { name: "Extra Avocado Scoop", price: 1.5 },
        { name: "Organic Hard-Boiled Egg", price: 1.0 },
        { name: "Spicy Sriracha Drizzle", price: 0.5 }
      ]
    },
    nutrition: {
      calories: 590,
      protein: "38g",
      fat: "24g",
      carbs: "45g"
    }
  },
  {
    id: "bowl-02",
    name: "Garden Nourish & Sweet Potato Bowl",
    description: "Seasoned maple roasted sweet potatoes, organic baby baby kale, warm chickpeas, crisp cucumbers, pickled red cabbage, rich homemade garlic tahini spread.",
    category: "Healthy Bowls",
    price: 13.0,
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=400",
    rating: 4.5,
    tags: ["Vegan", "Clean Food"],
    customizations: {
      sizes: [
        { name: "Standard Bistro Bowl", price: 0 },
        { name: "Athlete Size", price: 3.0 }
      ],
      extras: [
        { name: "Crumbled Feta Cheese", price: 1.0 },
        { name: "Pan-Fried Organic Tofu Blocks", price: 2.0 }
      ]
    },
    nutrition: {
      calories: 420,
      protein: "14g",
      fat: "16g",
      carbs: "58g"
    }
  },

  // Family Meals
  {
    id: "family-01",
    name: "Weekend Family Feast (3-4 Pax)",
    description: "Ultimate household comfort: 2 Signature Smashed Cheeseburgers, 1 Large Tuscan Spicy Honey Pepperoni Pizza, 2 Portions of Golden Herb Fries, and 1 Large Salad bowl.",
    category: "Family Meals",
    price: 49.0,
    image: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&q=80&w=400",
    rating: 4.9,
    tags: ["Premium Bundle", "Popular"],
    customizations: {
      sizes: [
        { name: "Standard Feast (3-4 Pax)", price: 0 },
        { name: "Mega Feast (5-6 Pax - Add 1 More Burger & Pizza)", price: 18.5 }
      ],
      extras: [
        { name: "Upgrade Fries to Sweet Potato Fries", price: 2.0 },
        { name: "Add 1.5L Beverage Bottle", price: 2.5 }
      ]
    },
    nutrition: {
      calories: 2850,
      protein: "115g",
      fat: "105g",
      carbs: "340g"
    }
  },

  // Kids Menu
  {
    id: "kids-01",
    name: "Junior Crispy Chicken Strips & Mash",
    description: "Four hand-battered golden crisp chicken strip buttons, served with cloud-fluffy potato mash, crunchy carrot spears, and sweet organic apple sauce dip.",
    category: "Kids Menu",
    price: 8.5,
    image: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&q=80&w=400",
    rating: 4.8,
    tags: ["Kid Friendly", "No Spices"],
    nutrition: {
      calories: 390,
      protein: "22g",
      fat: "14g",
      carbs: "38g"
    }
  },

  // Desserts
  {
    id: "dessert-01",
    name: "Warm Chocolate Volcano Lava Cake",
    description: "Decadent dark Belgian chocolate cake filled with a gooey liquid core, served hot with fresh raspberries and powdered dusting.",
    category: "Desserts",
    price: 7.5,
    image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&q=80&w=400",
    rating: 4.9,
    tags: ["Sweet", "Hot Choice"],
    nutrition: {
      calories: 450,
      protein: "6g",
      fat: "22g",
      carbs: "52g"
    }
  }
];

export const MOCK_COUPONS: Coupon[] = [
  {
    code: "WELCOMEFOLD",
    discountType: "FIXED",
    value: 10,
    minOrder: 15,
    description: "$10 off your very first delivery over $15"
  },
  {
    code: "FOLD20",
    discountType: "PERCENT",
    value: 20,
    minOrder: 30,
    description: "20% off entire order for premium family bundles"
  },
  {
    code: "FREEDELIVERY",
    discountType: "FIXED",
    value: 5,
    minOrder: 20,
    description: "Free instant shipping. Reclaims up to $5 delivery fee"
  }
];

export const MOCK_DRIVERS: Driver[] = [
  {
    id: "driver-01",
    name: "Alex Patel",
    phone: "555-0192",
    status: "ONLINE",
    wallet: 150.0,
    earnings: 45.5,
    rating: 4.9,
    coords: { lat: 34.053, lng: -118.245 }
  },
  {
    id: "driver-02",
    name: "Sarah Jenkins",
    phone: "555-0243",
    status: "ONLINE",
    wallet: 210.0,
    earnings: 72.0,
    rating: 4.8,
    coords: { lat: 34.050, lng: -118.242 }
  },
  {
    id: "driver-03",
    name: "Michael Chang",
    phone: "555-0311",
    status: "DELIVERING",
    wallet: 85.5,
    earnings: 24.0,
    rating: 4.7,
    coords: { lat: 34.054, lng: -118.240 }
  }
];

export const MAP_CENTER = { lat: 34.0522, lng: -118.2437 }; // City Center (Los Angeles coordinates representation)
export const RESTAURANT_COORDS = { lat: 34.0515, lng: -118.2442 }; // Middle square
export const CUSTOMER_DEFAULT_COORDS = { lat: 34.0551, lng: -118.2415 }; // Just a few blocks away
