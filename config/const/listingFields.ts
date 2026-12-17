/*
 * Per-category "advanced options" for the ad-posting flow.
 *
 * Each category maps to a small set of structured fields, rendered by
 * components/post-ad/fields/DynamicField.tsx. The goal is a short, guided
 * set of choices (segmented buttons, chips, steppers) rather than a wall
 * of dropdowns.
 */

export type ListingFieldType =
  | "segmented" // 2-5 mutually exclusive options, shown as a button row
  | "chips" // single-select pills, good for 5-12 options
  | "multichips" // multi-select pills
  | "stepper" // integer +/- control
  | "number" // free numeric entry with a unit suffix
  | "text" // short free text
  | "toggle"; // boolean switch with a hint

export type ListingField = {
  key: string;
  label: string;
  type: ListingFieldType;
  options?: string[];
  unit?: string;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  min?: number;
  max?: number;
  /** Only show this field when another field has one of these values. */
  showWhen?: { key: string; equals: string[] };
};

export type FieldGroup = {
  title: string;
  fields: ListingField[];
};

const CONDITION: ListingField = {
  key: "condition",
  label: "Condition",
  type: "segmented",
  options: ["Brand new", "Used", "Refurbished"],
  required: true,
};

export const LISTING_FIELDS: Record<string, FieldGroup[]> = {
  vehicles: [
    {
      title: "The essentials",
      fields: [
        {
          key: "condition",
          label: "Condition",
          type: "segmented",
          options: ["Brand new", "Used", "Reconditioned"],
          required: true,
        },
        {
          key: "brand",
          label: "Make",
          type: "text",
          placeholder: "Toyota, Honda, Bajaj…",
          required: true,
        },
        {
          key: "model",
          label: "Model",
          type: "text",
          placeholder: "Aqua, Vezel, CT100…",
          required: true,
        },
        {
          key: "year",
          label: "Year of manufacture",
          type: "number",
          unit: "",
          placeholder: "2018",
          required: true,
          min: 1950,
          max: 2026,
        },
      ],
    },
    {
      title: "Specs",
      fields: [
        {
          key: "mileage",
          label: "Mileage",
          type: "number",
          unit: "km",
          placeholder: "45000",
        },
        {
          key: "fuelType",
          label: "Fuel",
          type: "segmented",
          options: ["Petrol", "Diesel", "Hybrid", "Electric"],
        },
        {
          key: "transmission",
          label: "Transmission",
          type: "segmented",
          options: ["Automatic", "Manual"],
        },
        {
          key: "engineCapacity",
          label: "Engine capacity",
          type: "number",
          unit: "cc",
          placeholder: "1500",
        },
        {
          key: "bodyType",
          label: "Body type",
          type: "chips",
          options: [
            "Sedan",
            "Hatchback",
            "SUV",
            "Van",
            "Cab",
            "Wagon",
            "Coupe",
            "Pickup",
            "Bus",
            "Lorry",
          ],
        },
      ],
    },
  ],

  property: [
    {
      title: "What's on offer",
      fields: [
        {
          key: "listingType",
          label: "I want to",
          type: "segmented",
          options: ["Sell", "Rent out"],
          required: true,
        },
        {
          key: "propertyType",
          label: "Property type",
          type: "chips",
          options: [
            "House",
            "Apartment",
            "Land",
            "Commercial",
            "Room",
            "Annex",
            "Villa",
            "Warehouse",
          ],
          required: true,
        },
      ],
    },
    {
      title: "Size & layout",
      fields: [
        {
          key: "bedrooms",
          label: "Bedrooms",
          type: "stepper",
          min: 0,
          max: 12,
          showWhen: {
            key: "propertyType",
            equals: ["House", "Apartment", "Villa", "Annex", "Room"],
          },
        },
        {
          key: "bathrooms",
          label: "Bathrooms",
          type: "stepper",
          min: 0,
          max: 12,
          showWhen: {
            key: "propertyType",
            equals: [
              "House",
              "Apartment",
              "Villa",
              "Annex",
              "Room",
              "Commercial",
            ],
          },
        },
        {
          key: "floorArea",
          label: "Floor area",
          type: "number",
          unit: "sqft",
          placeholder: "1800",
        },
        {
          key: "landSize",
          label: "Land size",
          type: "number",
          unit: "perches",
          placeholder: "10",
        },
        {
          key: "parking",
          label: "Parking spaces",
          type: "stepper",
          min: 0,
          max: 10,
        },
        {
          key: "furnishing",
          label: "Furnishing",
          type: "segmented",
          options: ["Unfurnished", "Semi-furnished", "Furnished"],
          showWhen: {
            key: "propertyType",
            equals: [
              "House",
              "Apartment",
              "Villa",
              "Annex",
              "Room",
              "Commercial",
            ],
          },
        },
      ],
    },
  ],

  electronics: [
    {
      title: "The essentials",
      fields: [
        CONDITION,
        {
          key: "deviceType",
          label: "Type of device",
          type: "chips",
          options: [
            "Phone",
            "Laptop",
            "Tablet",
            "TV",
            "Camera",
            "Audio",
            "Console",
            "Wearable",
            "Accessory",
            "Home appliance",
          ],
          required: true,
        },
        {
          key: "brand",
          label: "Brand",
          type: "text",
          placeholder: "Apple, Samsung, Dell…",
        },
        {
          key: "model",
          label: "Model",
          type: "text",
          placeholder: "iPhone 13, Galaxy S23…",
        },
      ],
    },
    {
      title: "Specs",
      fields: [
        {
          key: "processor",
          label: "Processor",
          type: "text",
          placeholder: "Intel Core i7, Apple M1…",
          showWhen: { key: "deviceType", equals: ["Laptop"] },
        },
        {
          key: "ram",
          label: "RAM",
          type: "text",
          placeholder: "8GB, 16GB…",
          showWhen: {
            key: "deviceType",
            equals: ["Laptop", "Phone", "Tablet"],
          },
        },
        {
          key: "storage",
          label: "Storage",
          type: "text",
          placeholder: "128GB, 512GB SSD…",
          showWhen: {
            key: "deviceType",
            equals: ["Laptop", "Phone", "Tablet"],
          },
        },
        {
          key: "screenSize",
          label: "Screen size",
          type: "number",
          unit: "in",
          placeholder: "13.3",
          showWhen: {
            key: "deviceType",
            equals: ["Laptop", "Phone", "Tablet", "TV"],
          },
        },
      ],
    },
    {
      title: "Good to know",
      fields: [
        {
          key: "warranty",
          label: "Warranty",
          type: "segmented",
          options: ["No warranty", "Under warranty", "Seller warranty"],
        },
        {
          key: "warrantyMonths",
          label: "Warranty left",
          type: "number",
          unit: "months",
          placeholder: "6",
          showWhen: {
            key: "warranty",
            equals: ["Under warranty", "Seller warranty"],
          },
        },
        {
          key: "availability",
          label: "Availability",
          type: "segmented",
          options: ["In stock", "Few left", "Pre-order"],
        },
        {
          key: "accessories",
          label: "Included accessories",
          type: "text",
          placeholder: "Box, charger, case…",
        },
      ],
    },
  ],

  "home-garden": [
    {
      title: "The essentials",
      fields: [
        CONDITION,
        {
          key: "itemType",
          label: "Category",
          type: "chips",
          options: [
            "Furniture",
            "Home decor",
            "Kitchen & dining",
            "Bedding & bath",
            "Garden & outdoor",
            "Tools & DIY",
            "Lighting",
            "Appliance",
          ],
          required: true,
        },
        {
          key: "material",
          label: "Main material",
          type: "text",
          placeholder: "Teak, steel, glass…",
        },
      ],
    },
    {
      title: "Details",
      fields: [
        {
          key: "dimensions",
          label: "Dimensions",
          type: "text",
          placeholder: "L x W x H",
        },
        {
          key: "assemblyRequired",
          label: "Assembly required",
          type: "toggle",
          hint: "Buyer needs to assemble this",
        },
        { key: "delivery", label: "Delivery available", type: "toggle" },
      ],
    },
  ],

  fashion: [
    {
      title: "The essentials",
      fields: [
        CONDITION,
        {
          key: "itemType",
          label: "Item type",
          type: "chips",
          options: [
            "Clothing",
            "Shoes",
            "Bag",
            "Watch",
            "Jewellery",
            "Accessory",
            "Sunglasses",
          ],
          required: true,
        },
        {
          key: "gender",
          label: "For",
          type: "segmented",
          options: ["Women", "Men", "Kids", "Unisex"],
        },
      ],
    },
    {
      title: "Details",
      fields: [
        { key: "brand", label: "Brand", type: "text", placeholder: "Optional" },
        {
          key: "size",
          label: "Size",
          type: "text",
          placeholder: "M, UK 8, 32…",
        },
        {
          key: "color",
          label: "Colour",
          type: "text",
          placeholder: "Optional",
        },
      ],
    },
  ],

  food: [
    {
      title: "The essentials",
      fields: [
        {
          key: "foodType",
          label: "Category",
          type: "chips",
          options: [
            "Fresh produce",
            "Rice & grains",
            "Spices & condiments",
            "Bakery & sweets",
            "Beverages",
            "Homemade meals",
            "Catering",
          ],
          required: true,
        },
        {
          key: "pricedBy",
          label: "Priced by",
          type: "segmented",
          options: ["Per kg", "Per item", "Per pack", "Bulk order"],
        },
      ],
    },
    {
      title: "Good to know",
      fields: [
        { key: "homemade", label: "Homemade / small batch", type: "toggle" },
        { key: "delivery", label: "Delivery available", type: "toggle" },
        {
          key: "minOrder",
          label: "Minimum order",
          type: "text",
          placeholder: "e.g. 5 kg, 10 boxes",
        },
      ],
    },
  ],

  agriculture: [
    {
      title: "The essentials",
      fields: [
        {
          key: "itemType",
          label: "Category",
          type: "chips",
          options: [
            "Machinery",
            "Seeds & plants",
            "Fertilizer & chemicals",
            "Tools & equipment",
            "Irrigation",
            "Harvest & crops",
            "Animal feed",
          ],
          required: true,
        },
        {
          key: "condition",
          label: "Condition",
          type: "segmented",
          options: ["Brand new", "Used", "Reconditioned"],
          showWhen: {
            key: "itemType",
            equals: ["Machinery", "Tools & equipment", "Irrigation"],
          },
        },
        { key: "brand", label: "Brand", type: "text", placeholder: "Optional" },
      ],
    },
    {
      title: "Quantity",
      fields: [
        {
          key: "quantity",
          label: "Quantity available",
          type: "text",
          placeholder: "e.g. 500 kg, 20 units",
        },
        {
          key: "delivery",
          label: "Delivery / transport available",
          type: "toggle",
        },
      ],
    },
  ],

  "animals-pets": [
    {
      title: "The essentials",
      fields: [
        {
          key: "listingType",
          label: "This listing is",
          type: "segmented",
          options: ["For sale", "For adoption", "For stud", "Lost & found"],
          required: true,
        },
        {
          key: "animalType",
          label: "Animal",
          type: "chips",
          options: [
            "Dog",
            "Cat",
            "Bird",
            "Fish",
            "Rabbit",
            "Farm animal",
            "Poultry",
            "Other",
          ],
          required: true,
        },
        { key: "breed", label: "Breed", type: "text", placeholder: "Optional" },
      ],
    },
    {
      title: "Health & background",
      fields: [
        {
          key: "age",
          label: "Age",
          type: "text",
          placeholder: "e.g. 3 months, 2 years",
        },
        { key: "vaccinated", label: "Vaccinated", type: "toggle" },
        {
          key: "pedigree",
          label: "Pedigree / papers available",
          type: "toggle",
        },
      ],
    },
  ],

  services: [
    {
      title: "The essentials",
      fields: [
        {
          key: "serviceCategory",
          label: "Service type",
          type: "chips",
          options: [
            "Home repairs",
            "Cleaning",
            "Tuition & classes",
            "Events",
            "Transport & movers",
            "Beauty & wellness",
            "Business services",
            "Tech repair",
          ],
          required: true,
        },
        {
          key: "serviceMode",
          label: "Where you work",
          type: "segmented",
          options: ["At your place", "At my place", "Online", "Island-wide"],
          required: true,
        },
      ],
    },
    {
      title: "About you",
      fields: [
        {
          key: "experience",
          label: "Years of experience",
          type: "number",
          unit: "yrs",
          placeholder: "5",
        },
        {
          key: "availability",
          label: "Availability",
          type: "text",
          placeholder: "e.g. Weekdays, evenings, 24/7",
        },
        {
          key: "teamSize",
          label: "Team size",
          type: "stepper",
          min: 1,
          max: 50,
        },
      ],
    },
  ],

  jobs: [
    {
      title: "The role",
      fields: [
        {
          key: "employmentType",
          label: "Employment type",
          type: "segmented",
          options: ["Full-time", "Part-time", "Contract", "Internship"],
          required: true,
        },
        {
          key: "workMode",
          label: "Work mode",
          type: "segmented",
          options: ["On-site", "Hybrid", "Remote"],
          required: true,
        },
        {
          key: "industry",
          label: "Industry",
          type: "text",
          placeholder: "IT, hospitality, retail…",
        },
        {
          key: "positions",
          label: "Open positions",
          type: "stepper",
          min: 1,
          max: 100,
        },
      ],
    },
    {
      title: "Candidate",
      fields: [
        {
          key: "experienceLevel",
          label: "Experience level",
          type: "chips",
          options: [
            "Entry level",
            "Junior",
            "Mid level",
            "Senior",
            "Lead / Manager",
          ],
        },
        {
          key: "salaryPeriod",
          label: "Salary shown is",
          type: "segmented",
          options: ["Per month", "Per day", "Per hour", "Per project"],
        },
      ],
    },
  ],

  "health-beauty": [
    {
      title: "The essentials",
      fields: [
        CONDITION,
        {
          key: "itemType",
          label: "Category",
          type: "chips",
          options: [
            "Skincare",
            "Haircare",
            "Makeup",
            "Fragrance",
            "Supplements",
            "Medical equipment",
            "Fitness",
          ],
          required: true,
        },
        { key: "brand", label: "Brand", type: "text", placeholder: "Optional" },
      ],
    },
    {
      title: "Good to know",
      fields: [
        { key: "sealed", label: "Sealed / unopened", type: "toggle" },
        {
          key: "expiry",
          label: "Expiry / best before",
          type: "text",
          placeholder: "Optional",
        },
      ],
    },
  ],

  hobbies: [
    {
      title: "The essentials",
      fields: [
        CONDITION,
        {
          key: "itemType",
          label: "Category",
          type: "chips",
          options: [
            "Handmade craft",
            "Art",
            "Collectible",
            "Musical instrument",
            "Books",
            "Sports equipment",
            "Antique",
            "Toys & games",
          ],
          required: true,
        },
        { key: "handmade", label: "Handmade by me", type: "toggle" },
      ],
    },
  ],
};

/*
 * Per-subcategory fields for the open categories (vehicles, property).
 * Each subcategory asks only what fits it: no fuel or vehicle type for auto
 * parts, no bedrooms for land. Keys match the category-wide fields above
 * (brand, model, year, mileage, fuelType, propertyType, bedrooms, ...) so
 * filters, cards and older ads keep working. "<category>/<subcategory>".
 */

const YEAR_MAX = new Date().getFullYear() + 1;

const VEHICLE_CONDITION: ListingField = {
  key: "condition",
  label: "Condition",
  type: "segmented",
  options: ["Brand new", "Used", "Reconditioned"],
  required: true,
};
const make = (placeholder: string): ListingField => ({
  key: "brand",
  label: "Make",
  type: "text",
  placeholder,
  required: true,
});
const model = (placeholder: string, required = true): ListingField => ({
  key: "model",
  label: "Model",
  type: "text",
  placeholder,
  required,
});
const year = (required = true): ListingField => ({
  key: "year",
  label: "Year of manufacture",
  type: "number",
  unit: "",
  placeholder: "2018",
  required,
  min: 1950,
  max: YEAR_MAX,
});
const MILEAGE: ListingField = {
  key: "mileage",
  label: "Mileage",
  type: "number",
  unit: "km",
  placeholder: "45000",
  required: true,
  min: 0,
  max: 2000000,
};
const fuel = (options: string[], required = true): ListingField => ({
  key: "fuelType",
  label: "Fuel",
  type: "segmented",
  options,
  required,
});
const TRANSMISSION: ListingField = {
  key: "transmission",
  label: "Transmission",
  type: "segmented",
  options: ["Automatic", "Manual", "Tiptronic"],
  required: true,
};
const engine = (placeholder: string, required = false): ListingField => ({
  key: "engineCapacity",
  label: "Engine capacity",
  type: "number",
  unit: "cc",
  placeholder,
  required,
  min: 0,
  max: 20000,
});
const REGISTRATION: ListingField = {
  key: "registration",
  label: "Registration",
  type: "segmented",
  options: ["Registered", "Unregistered"],
};

const BEDROOMS: ListingField = {
  key: "bedrooms",
  label: "Bedrooms",
  type: "stepper",
  min: 0,
  max: 20,
  required: true,
};
const BATHROOMS: ListingField = {
  key: "bathrooms",
  label: "Bathrooms",
  type: "stepper",
  min: 0,
  max: 20,
  required: true,
};
const floorArea = (required = false): ListingField => ({
  key: "floorArea",
  label: "Floor area",
  type: "number",
  unit: "sqft",
  placeholder: "1800",
  required,
  min: 0,
  max: 1000000,
});
const landSize = (required = false): ListingField => ({
  key: "landSize",
  label: "Land size",
  type: "number",
  unit: "perches",
  placeholder: "10",
  hint: "1 acre = 160 perches",
  required,
  min: 0,
  max: 100000,
});
const PARKING: ListingField = {
  key: "parking",
  label: "Parking spaces",
  type: "stepper",
  min: 0,
  max: 20,
};
const furnishing = (required = false): ListingField => ({
  key: "furnishing",
  label: "Furnishing",
  type: "segmented",
  options: ["Unfurnished", "Semi-furnished", "Furnished"],
  required,
});
const SELL_OR_RENT: ListingField = {
  key: "listingType",
  label: "I want to",
  type: "segmented",
  options: ["Sell", "Rent out"],
  required: true,
};

export const SUBCATEGORY_FIELDS: Record<string, FieldGroup[]> = {
  "vehicles/cars": [
    {
      title: "The car",
      fields: [
        VEHICLE_CONDITION,
        make("Toyota, Honda, Suzuki…"),
        model("Aqua, Vezel, Wagon R…"),
        year(),
        {
          key: "bodyType",
          label: "Body type",
          type: "chips",
          options: [
            "Sedan",
            "Hatchback",
            "SUV",
            "Station wagon",
            "Coupe",
            "Convertible",
            "Crew cab",
            "Other",
          ],
        },
      ],
    },
    {
      title: "Specs",
      fields: [
        MILEAGE,
        fuel(["Petrol", "Diesel", "Hybrid", "Electric"]),
        TRANSMISSION,
        engine("1500"),
        REGISTRATION,
      ],
    },
  ],
  "vehicles/motorbikes": [
    {
      title: "The bike",
      fields: [
        VEHICLE_CONDITION,
        make("Honda, Bajaj, Yamaha, TVS…"),
        model("Dio, Pulsar 150, FZ…"),
        year(),
        {
          key: "bikeType",
          label: "Bike type",
          type: "chips",
          options: ["Scooter", "Commuter", "Sports", "Off-road", "Cruiser"],
        },
      ],
    },
    {
      title: "Specs",
      fields: [
        MILEAGE,
        engine("125", true),
        fuel(["Petrol", "Electric"], false),
        REGISTRATION,
      ],
    },
  ],
  "vehicles/three-wheelers": [
    {
      title: "The three wheeler",
      fields: [
        VEHICLE_CONDITION,
        make("Bajaj, TVS, Piaggio…"),
        model("RE 4 stroke, King…"),
        year(),
      ],
    },
    {
      title: "Specs",
      fields: [
        MILEAGE,
        fuel(["Petrol", "Diesel", "Electric"]),
        {
          key: "engineStroke",
          label: "Engine",
          type: "segmented",
          options: ["4 stroke", "2 stroke"],
        },
        REGISTRATION,
      ],
    },
  ],
  "vehicles/vans-lorries": [
    {
      title: "The vehicle",
      fields: [
        {
          key: "vehicleType",
          label: "Vehicle type",
          type: "chips",
          options: ["Van", "Lorry", "Bus", "Tipper", "Pickup", "Other"],
          required: true,
        },
        VEHICLE_CONDITION,
        make("Toyota, Isuzu, Tata, Ashok Leyland…"),
        model("KDH, Elf, Dimo Batta…"),
        year(),
      ],
    },
    {
      title: "Specs",
      fields: [
        MILEAGE,
        fuel(["Diesel", "Petrol", "Hybrid", "Electric"]),
        { ...TRANSMISSION, options: ["Manual", "Automatic"] },
        engine("2500"),
        {
          key: "seats",
          label: "Seats",
          type: "stepper",
          min: 2,
          max: 80,
          showWhen: { key: "vehicleType", equals: ["Van", "Bus"] },
        },
        {
          key: "payload",
          label: "Load capacity",
          type: "number",
          unit: "tons",
          placeholder: "3",
          min: 0,
          max: 100,
          showWhen: {
            key: "vehicleType",
            equals: ["Lorry", "Tipper", "Pickup"],
          },
        },
        REGISTRATION,
      ],
    },
  ],
  "vehicles/auto-parts": [
    {
      title: "The part",
      fields: [
        {
          key: "partType",
          label: "Part type",
          type: "chips",
          options: [
            "Engine & parts",
            "Body parts",
            "Tyres & wheels",
            "Batteries",
            "Lights",
            "Audio & electronics",
            "Interior",
            "Accessories",
            "Tools",
            "Other",
          ],
          required: true,
        },
        {
          key: "condition",
          label: "Condition",
          type: "segmented",
          options: ["Brand new", "Used", "Reconditioned"],
          required: true,
        },
        {
          key: "brand",
          label: "Brand",
          type: "text",
          placeholder: "Bosch, Denso, Exide…",
        },
        {
          key: "fitsVehicle",
          label: "Fits",
          type: "text",
          placeholder: "Toyota Aqua 2012–2017",
          hint: "Which vehicles it fits, if it is for a particular model",
        },
        {
          key: "partNumber",
          label: "Part number",
          type: "text",
          placeholder: "Optional",
        },
      ],
    },
  ],
  "vehicles/bicycles": [
    {
      title: "The bicycle",
      fields: [
        {
          key: "bicycleType",
          label: "Bicycle type",
          type: "chips",
          options: [
            "Mountain",
            "Road",
            "Hybrid",
            "Kids",
            "BMX",
            "Electric",
            "Other",
          ],
          required: true,
        },
        {
          key: "condition",
          label: "Condition",
          type: "segmented",
          options: ["Brand new", "Used"],
          required: true,
        },
        {
          key: "brand",
          label: "Brand",
          type: "text",
          placeholder: "Giant, Trek, Lumala…",
        },
        {
          key: "wheelSize",
          label: "Wheel size",
          type: "number",
          unit: "in",
          placeholder: "26",
          min: 10,
          max: 32,
        },
      ],
    },
  ],
  "vehicles/boats": [
    {
      title: "The boat",
      fields: [
        {
          key: "boatType",
          label: "Type",
          type: "chips",
          options: [
            "Fishing boat",
            "Speed boat",
            "Canoe or kayak",
            "Outboard engine",
            "Other",
          ],
          required: true,
        },
        {
          key: "condition",
          label: "Condition",
          type: "segmented",
          options: ["Brand new", "Used"],
          required: true,
        },
        {
          key: "brand",
          label: "Make",
          type: "text",
          placeholder: "Yamaha, Suzuki…",
        },
        year(false),
        {
          key: "length",
          label: "Length",
          type: "number",
          unit: "ft",
          placeholder: "18",
          min: 0,
          max: 500,
          showWhen: {
            key: "boatType",
            equals: ["Fishing boat", "Speed boat", "Canoe or kayak", "Other"],
          },
        },
        {
          key: "enginePower",
          label: "Engine power",
          type: "number",
          unit: "hp",
          placeholder: "40",
          min: 0,
          max: 2000,
        },
      ],
    },
  ],
  "vehicles/rentals": [
    {
      title: "The rental",
      fields: [
        {
          key: "vehicleType",
          label: "Vehicle",
          type: "chips",
          options: [
            "Car",
            "Van",
            "Bus",
            "Three wheeler",
            "Motorbike",
            "Lorry",
            "Other",
          ],
          required: true,
        },
        {
          key: "driver",
          label: "Driver",
          type: "segmented",
          options: ["With driver", "Self drive", "Either"],
          required: true,
        },
        {
          key: "priceUnit",
          label: "Price is",
          type: "segmented",
          options: ["Per day", "Per week", "Per month", "Per km"],
          required: true,
        },
        model("Toyota KDH, Suzuki Wagon R…", false),
        {
          key: "seats",
          label: "Seats",
          type: "stepper",
          min: 1,
          max: 80,
        },
        {
          key: "airConditioned",
          label: "Air conditioned",
          type: "toggle",
        },
      ],
    },
  ],

  "property/houses-sale": [
    {
      title: "The house",
      fields: [
        BEDROOMS,
        BATHROOMS,
        landSize(true),
        floorArea(),
        {
          key: "floors",
          label: "Floors",
          type: "stepper",
          min: 1,
          max: 10,
        },
        PARKING,
      ],
    },
  ],
  "property/land-sale": [
    {
      title: "The land",
      fields: [
        landSize(true),
        {
          key: "landType",
          label: "Land type",
          type: "chips",
          options: [
            "Residential",
            "Commercial",
            "Agricultural",
            "Estate",
            "Beachfront",
            "Other",
          ],
        },
        {
          key: "priceUnit",
          label: "Price is",
          type: "segmented",
          options: ["Total", "Per perch", "Per acre"],
          required: true,
        },
        {
          key: "clearDeeds",
          label: "Clear deeds",
          type: "toggle",
          hint: "The title is clear and ready to transfer",
        },
      ],
    },
  ],
  "property/apartments": [
    {
      title: "The apartment",
      fields: [
        SELL_OR_RENT,
        BEDROOMS,
        BATHROOMS,
        floorArea(true),
        {
          key: "floorNumber",
          label: "Floor",
          type: "number",
          unit: "",
          placeholder: "5",
          min: 0,
          max: 120,
        },
        furnishing(),
        PARKING,
      ],
    },
  ],
  "property/houses-rent": [
    {
      title: "The house",
      fields: [BEDROOMS, BATHROOMS, furnishing(true), floorArea(), PARKING],
    },
  ],
  "property/commercial": [
    {
      title: "The property",
      fields: [
        SELL_OR_RENT,
        {
          key: "propertyType",
          label: "Property type",
          type: "chips",
          options: [
            "Shop",
            "Office",
            "Warehouse",
            "Building",
            "Hotel or guest house",
            "Other",
          ],
          required: true,
        },
        floorArea(true),
        landSize(),
        PARKING,
      ],
    },
  ],
  "property/rooms-annexes": [
    {
      title: "The place",
      fields: [
        {
          key: "propertyType",
          label: "Type",
          type: "segmented",
          options: ["Room", "Annex"],
          required: true,
        },
        {
          key: "bedrooms",
          label: "Bedrooms",
          type: "stepper",
          min: 1,
          max: 10,
          showWhen: { key: "propertyType", equals: ["Annex"] },
        },
        {
          key: "bathroom",
          label: "Bathroom",
          type: "segmented",
          options: ["Attached", "Shared"],
          required: true,
        },
        furnishing(),
        {
          key: "suitableFor",
          label: "Suitable for",
          type: "multichips",
          options: ["Students", "Working people", "Couples", "Families"],
        },
      ],
    },
  ],
  "property/holiday": [
    {
      title: "The stay",
      fields: [
        {
          key: "propertyType",
          label: "Type",
          type: "chips",
          options: [
            "Villa",
            "Bungalow",
            "Apartment",
            "Room",
            "Cabana",
            "Other",
          ],
          required: true,
        },
        BEDROOMS,
        {
          key: "guests",
          label: "Guests",
          type: "stepper",
          min: 1,
          max: 50,
          required: true,
        },
        {
          key: "priceUnit",
          label: "Price is",
          type: "segmented",
          options: ["Per night", "Per week", "Per month"],
          required: true,
        },
        {
          key: "amenities",
          label: "Amenities",
          type: "multichips",
          options: [
            "Pool",
            "Air conditioning",
            "Wi-Fi",
            "Hot water",
            "Beach access",
            "Parking",
            "Kitchen",
          ],
        },
      ],
    },
  ],
};

// The fields for an ad: its subcategory's own set when there is one, else
// the category's.
export function getFieldGroups(
  categoryId: string,
  subcategoryId?: string | null,
): FieldGroup[] {
  if (subcategoryId) {
    const own = SUBCATEGORY_FIELDS[`${categoryId}/${subcategoryId}`];
    if (own) return own;
  }
  return LISTING_FIELDS[categoryId] ?? [];
}

// Whether a field applies, given the other answers (showWhen).
export function isFieldVisible(
  field: ListingField,
  attributes: Record<string, unknown>,
): boolean {
  if (!field.showWhen) return true;
  const v = attributes[field.showWhen.key];
  return typeof v === "string" && field.showWhen.equals.includes(v);
}

const isBlank = (v: unknown) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "");

/*
 * Checks an ad's details against its fields. Returns field key -> message
 * for every required field left empty and every value outside its options
 * or range. Used by the post-ad flow and the listings API alike.
 */
export function checkAttributes(
  categoryId: string,
  subcategoryId: string,
  attributes: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const group of getFieldGroups(categoryId, subcategoryId)) {
    for (const field of group.fields) {
      if (!isFieldVisible(field, attributes)) continue;
      const v = attributes[field.key];
      if (isBlank(v)) {
        if (field.required && field.type !== "toggle")
          errors[field.key] = `Add the ${field.label.toLowerCase()}.`;
        continue;
      }
      if (field.type === "segmented" || field.type === "chips") {
        if (typeof v !== "string" || !field.options?.includes(v))
          errors[field.key] = `Choose a ${field.label.toLowerCase()}.`;
      } else if (field.type === "multichips") {
        const picked = typeof v === "string" ? v.split("|") : [];
        if (!picked.every((p) => field.options?.includes(p)))
          errors[field.key] =
            `Choose from the ${field.label.toLowerCase()} options.`;
      } else if (field.type === "number" || field.type === "stepper") {
        const n = Number(v);
        if (
          !Number.isFinite(n) ||
          (field.min !== undefined && n < field.min) ||
          (field.max !== undefined && n > field.max)
        )
          errors[field.key] =
            field.min !== undefined && field.max !== undefined
              ? `Enter a ${field.label.toLowerCase()} from ${field.min} to ${field.max}.`
              : `Enter a valid ${field.label.toLowerCase()}.`;
      } else if (field.type === "text") {
        if (typeof v !== "string" || v.length > 120)
          errors[field.key] =
            `Keep the ${field.label.toLowerCase()} under 120 characters.`;
      }
    }
  }
  return errors;
}
