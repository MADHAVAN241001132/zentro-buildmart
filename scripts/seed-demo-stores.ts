import { randomBytes, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const IMG_BASE = `${SUPABASE_URL}/storage/v1/object/public/catalogue-images/c36aed15-7b50-446b-abcf-7641b662b91f`;

const CAT_IMGS = {
  floor: `${IMG_BASE}/categories/7696cebf-0fdc-4996-8a1f-46958fcf5a9b.png`,
  wall: `${IMG_BASE}/categories/2b656ce5-5eaf-4a4b-9c3a-2db16bf2d1dd.png`,
  ceramic: `${IMG_BASE}/categories/0719c4df-dbcd-43f6-9d87-53a8844697e0.png`,
  doors: `${IMG_BASE}/categories/f43bfde9-0341-4747-8385-e07b74bfc7ad.png`,
  taps: `${IMG_BASE}/categories/23bc4b07-cec6-4661-84bb-195fafcb1559.png`,
  basins: `${IMG_BASE}/categories/de7e29b5-6add-4c81-9493-092f96e90524.png`,
  sanitary: `${IMG_BASE}/categories/a362896a-2a60-4993-847e-987c4e533f14.png`,
  bathAcc: `${IMG_BASE}/categories/9372bdff-4cf2-4ec7-9c3b-e892b4691458.png`,
  kitchen: `${IMG_BASE}/categories/dd1af152-87f4-435a-ae3e-a8a2067e0c1f.png`,
  tools: `${IMG_BASE}/categories/ac206686-3c2c-4af7-b3a0-f0b490904cd2.png`,
};

const PROD_IMGS = {
  marbleFloor: `${IMG_BASE}/products/90b22d11-cc68-40d6-b350-5475a4003f44.webp`,
  calacattaFloor: `${IMG_BASE}/products/2255599d-327a-4064-8a4c-8a08098053fc.webp`,
  terrazzo: `${IMG_BASE}/products/9f472ae5-8e43-46e5-ac2e-f4786965b873.webp`,
  blackMarble: `${IMG_BASE}/products/5cc7dfc3-ef3d-4e73-93b0-437982e1627e.webp`,
  travertine: `${IMG_BASE}/products/3f0ebcec-7e24-4689-ab8d-db9ab4bc9158.webp`,
  amberOnyx: `${IMG_BASE}/products/4ae66d38-8dac-4048-8fce-ba8d3fc4062d.webp`,
  oakWood: `${IMG_BASE}/products/22310c8c-a6ef-4f05-9d9e-4274f0570630.webp`,
  concreteGrey: `${IMG_BASE}/products/ac70c26e-5b06-444d-b46b-9710d1861d07.webp`,
  pearlWall: `${IMG_BASE}/products/010084d2-a09f-4ea7-adb7-697a4bec55af.webp`,
  sageWall: `${IMG_BASE}/products/d08703c8-202f-4c06-99f4-76129e68f94f.webp`,
  blushWall: `${IMG_BASE}/products/84a0e498-bc87-4859-bd29-d759de3e69fc.webp`,
  marbleWall: `${IMG_BASE}/products/2ea76de9-bdc6-4c8a-9d91-267cc17dc8cb.webp`,
  ivoryWall: `${IMG_BASE}/products/55b7a799-5846-41e0-89ff-a0ba21bc1a0e.webp`,
  charcoalWall: `${IMG_BASE}/products/639c4a2b-046e-4c5f-8513-9fbe0fa47956.webp`,
  aquaWall: `${IMG_BASE}/products/742cdb20-eed5-40a9-b8a6-e8330317f085.webp`,
  sandWall: `${IMG_BASE}/products/df68f647-67af-46ae-93f9-bdab3183f766.webp`,
  terracottaFloor: `${IMG_BASE}/products/429a9655-c6fe-4ba8-bf7c-bed8717022fb.webp`,
  ivoryCeramic: `${IMG_BASE}/products/b597f505-2c68-4aa7-9207-1308e86627d4.webp`,
  slateCeramic: `${IMG_BASE}/products/f7e58891-dcf6-4e07-ab99-dc649eebbcbd.webp`,
  walnutCeramic: `${IMG_BASE}/products/e31716d5-8547-42ea-91df-86d31d59efbd.webp`,
  teakDoor: `${IMG_BASE}/products/7bbbb31d-a7f1-4acc-be9f-6ad23b6db8a5.webp`,
  walnutDoor: `${IMG_BASE}/products/ed9f4ca3-31f8-423a-a14d-bf4ada78bca8.webp`,
  burgundyDoor: `${IMG_BASE}/products/0f3504ff-12a1-4fb8-b5fd-bd91a632fe66.webp`,
  fireDoor: `${IMG_BASE}/products/5b2c81af-4fa7-4576-bca5-db0ffc2cdce1.webp`,
  greyDoor: `${IMG_BASE}/products/32eb00ee-ce81-4cc0-aedd-882fe8d558ef.webp`,
  woodDoor: `${IMG_BASE}/products/89499085-6fa4-49a4-9cd3-f049fab3ac13.webp`,
  goldMixer: `${IMG_BASE}/products/561a68c9-a28c-4f59-9e1a-3edf62540617.webp`,
  blackTap: `${IMG_BASE}/products/698f283c-550f-4b2a-ace9-bbe01fd6e8d6.webp`,
  chromeTap: `${IMG_BASE}/products/1f700879-c6e6-41db-af96-bb12547f35e1.webp`,
  brassMixer: `${IMG_BASE}/products/233164f1-5459-4979-a69e-bbe78435e698.webp`,
  rainShower: `${IMG_BASE}/products/7e054a66-93ac-4835-82d6-0c6cf42d04e4.webp`,
  thermoShower: `${IMG_BASE}/products/72597e0f-4ebb-415e-bf34-0aa5d0795846.webp`,
  kitchenFaucet: `${IMG_BASE}/products/c2ffdff7-6ec7-4b2a-b010-a69e599c2851.webp`,
  wallBasin: `${IMG_BASE}/products/c7235a85-8c4f-4645-b488-19139af79f1f.webp`,
  roundBasin: `${IMG_BASE}/products/ef253bf2-765c-4c1e-9125-101bc8ee9d29.webp`,
  pedestalBasin: `${IMG_BASE}/products/107dfab5-7e25-4281-b98e-2663da86dbb0.webp`,
  vesselBasin: `${IMG_BASE}/products/4a47ecb2-951e-4f62-9849-443e03fb5e16.webp`,
  rectBasin: `${IMG_BASE}/products/935486af-f386-4462-be25-494c0167152a.webp`,
  marbleBasin: `${IMG_BASE}/products/edd66cba-bc04-410b-a08f-349b1b40666a.webp`,
  ewcFloor: `${IMG_BASE}/products/27c105d5-0433-4621-9fb0-0b5cd4424aa9.webp`,
  mirrorCabinet: `${IMG_BASE}/products/c0b90412-34dd-4bc3-8719-b5f38f8f4c6b.webp`,
  caddy: `${IMG_BASE}/products/69795f82-edcd-44a2-9970-a148281acf04.webp`,
  steelSink: `${IMG_BASE}/products/c9a5039f-afde-4a97-8105-6063d848c655.webp`,
  graniteSink: `${IMG_BASE}/products/041c873d-98f0-4af1-916e-2922a583216c.webp`,
  tileCutter: `${IMG_BASE}/products/38c48366-0df2-48cf-bb89-16fb45727cf5.webp`,
  adhesive: `${IMG_BASE}/products/6a676012-d5fe-4fba-96c8-2f1b5210a395.webp`,
};

interface DemoProductSpec {
  name: string;
  catIndex: number;
  priceRs: number;
  unit: string;
  size: string;
  img: string;
  stock: number;
  reorder: number;
}

interface DemoStoreSpec {
  name: string;
  slug: string;
  templateId: string;
  paletteId: string;
  primaryHex: string;
  accentHex: string;
  bgHex: string;
  initials: string;
  tagline: string;
  description: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  ownerEmail: string;
  ownerName: string;
  categories: { name: string; img: string }[];
  products: DemoProductSpec[];
}

const DEMO_STORES: DemoStoreSpec[] = [
  {
    name: 'Royal Heritage Showroom',
    slug: 'royal-heritage-showroom',
    templateId: 'royal_heritage',
    paletteId: 'royal_heritage',
    primaryHex: '#6A0D2A',
    accentHex: '#C9A45C',
    bgHex: '#FFF4E6',
    initials: 'RH',
    tagline: 'Timeless Marble, Sanitaryware & Heritage Doors (Demo)',
    description: 'Demonstration showroom showcasing the Royal Heritage Burgundy, Cream & Champagne Gold template.',
    city: 'Chennai',
    state: 'Tamil Nadu',
    phone: '+91 98401 11001',
    email: 'demo.royal@zentrobuildmart.local',
    ownerEmail: 'owner.royal@zentrobuildmart.local',
    ownerName: 'Vikramaditya Rao (Demo Owner)',
    categories: [
      { name: 'Premium Floor Tiles', img: CAT_IMGS.floor },
      { name: 'Wall Tiles', img: CAT_IMGS.wall },
      { name: 'Sanitaryware', img: CAT_IMGS.sanitary },
      { name: 'Bathroom Fittings', img: CAT_IMGS.taps },
      { name: 'Designer Doors', img: CAT_IMGS.doors },
    ],
    products: [
      { name: 'Italian Marble Finish Floor Tile', catIndex: 0, priceRs: 1450, unit: 'box', size: '600 x 600 mm', img: PROD_IMGS.marbleFloor, stock: 85, reorder: 20 },
      { name: 'Royal Ivory Vitrified Tile', catIndex: 0, priceRs: 1290, unit: 'box', size: '800 x 800 mm', img: PROD_IMGS.calacattaFloor, stock: 60, reorder: 15 },
      { name: 'Burgundy Accent Wall Tile', catIndex: 1, priceRs: 980, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.blushWall, stock: 42, reorder: 10 },
      { name: 'Cream Ceramic Wall Tile', catIndex: 1, priceRs: 860, unit: 'box', size: '300 x 450 mm', img: PROD_IMGS.ivoryWall, stock: 12, reorder: 15 },
      { name: 'Wall Hung Ceramic Basin', catIndex: 2, priceRs: 4250, unit: 'piece', size: '520 x 410 mm', img: PROD_IMGS.wallBasin, stock: 28, reorder: 8 },
      { name: 'Countertop Oval Basin', catIndex: 2, priceRs: 5490, unit: 'piece', size: '560 x 390 mm', img: PROD_IMGS.roundBasin, stock: 19, reorder: 6 },
      { name: 'Wall Hung Rimless EWC', catIndex: 2, priceRs: 12990, unit: 'piece', size: 'Concealed Tank', img: PROD_IMGS.ewcFloor, stock: 14, reorder: 5 },
      { name: 'Chrome Basin Mixer', catIndex: 3, priceRs: 2499, unit: 'piece', size: 'Single Lever', img: PROD_IMGS.chromeTap, stock: 50, reorder: 12 },
      { name: 'Gold Finish Shower Mixer', catIndex: 3, priceRs: 6850, unit: 'piece', size: 'Florentine Gold', img: PROD_IMGS.goldMixer, stock: 4, reorder: 8 },
      { name: 'Premium Rain Shower', catIndex: 3, priceRs: 7999, unit: 'set', size: '10-inch Overhead', img: PROD_IMGS.rainShower, stock: 22, reorder: 6 },
      { name: 'Designer Steel Entrance Door', catIndex: 4, priceRs: 18500, unit: 'piece', size: '7 x 3 ft', img: PROD_IMGS.burgundyDoor, stock: 11, reorder: 4 },
      { name: 'Wooden Finish Interior Door', catIndex: 4, priceRs: 14200, unit: 'piece', size: '7 x 3 ft', img: PROD_IMGS.teakDoor, stock: 16, reorder: 5 },
    ],
  },
  {
    name: 'Arctic Living',
    slug: 'arctic-living',
    templateId: 'arctic_luxe',
    paletteId: 'arctic_luxe',
    primaryHex: '#0B2343',
    accentHex: '#5B9BD5',
    bgHex: '#E6F4FF',
    initials: 'AL',
    tagline: 'Clean Architectural Surfaces & Smart Bathware (Demo)',
    description: 'Demonstration showroom showcasing the Arctic Luxe Navy & Ice Blue template.',
    city: 'Bengaluru',
    state: 'Karnataka',
    phone: '+91 98401 11002',
    email: 'demo.arctic@zentrobuildmart.local',
    ownerEmail: 'owner.arctic@zentrobuildmart.local',
    ownerName: 'Ananya Menon (Demo Owner)',
    categories: [
      { name: 'Modern Floor Tiles', img: CAT_IMGS.floor },
      { name: 'Bathroom Essentials', img: CAT_IMGS.basins },
      { name: 'Kitchen Fixtures', img: CAT_IMGS.kitchen },
      { name: 'Glass and Accessories', img: CAT_IMGS.bathAcc },
      { name: 'Smart Home Fittings', img: CAT_IMGS.taps },
    ],
    products: [
      { name: 'Arctic White Porcelain Tile', catIndex: 0, priceRs: 1520, unit: 'box', size: '600 x 1200 mm', img: PROD_IMGS.marbleFloor, stock: 74, reorder: 20 },
      { name: 'Ice Grey Vitrified Tile', catIndex: 0, priceRs: 1340, unit: 'box', size: '600 x 600 mm', img: PROD_IMGS.concreteGrey, stock: 62, reorder: 15 },
      { name: 'Matte White Countertop Basin', catIndex: 1, priceRs: 4890, unit: 'piece', size: '480 x 380 mm', img: PROD_IMGS.roundBasin, stock: 25, reorder: 8 },
      { name: 'Modern Wall Hung Basin', catIndex: 1, priceRs: 3950, unit: 'piece', size: '500 x 400 mm', img: PROD_IMGS.wallBasin, stock: 6, reorder: 10 },
      { name: 'Chrome Single Lever Mixer', catIndex: 4, priceRs: 2790, unit: 'piece', size: 'High Flow', img: PROD_IMGS.chromeTap, stock: 45, reorder: 12 },
      { name: 'Stainless Steel Kitchen Sink', catIndex: 2, priceRs: 8950, unit: 'piece', size: 'Double Bowl 304', img: PROD_IMGS.steelSink, stock: 18, reorder: 5 },
      { name: 'Pull-Out Kitchen Faucet', catIndex: 2, priceRs: 5400, unit: 'piece', size: 'Swivel Spout', img: PROD_IMGS.kitchenFaucet, stock: 29, reorder: 8 },
      { name: 'Frameless Bathroom Mirror', catIndex: 3, priceRs: 3600, unit: 'piece', size: '600 x 900 mm', img: PROD_IMGS.mirrorCabinet, stock: 31, reorder: 8 },
      { name: 'Glass Shower Partition', catIndex: 3, priceRs: 16500, unit: 'set', size: '10mm Toughened', img: PROD_IMGS.aquaWall, stock: 0, reorder: 4 },
      { name: 'Digital Door Lock', catIndex: 4, priceRs: 14900, unit: 'piece', size: 'Biometric + PIN', img: PROD_IMGS.greyDoor, stock: 14, reorder: 4 },
      { name: 'Sensor Basin Tap', catIndex: 4, priceRs: 6990, unit: 'piece', size: 'Touchless AC/DC', img: PROD_IMGS.thermoShower, stock: 21, reorder: 6 },
      { name: 'LED Bathroom Mirror', catIndex: 3, priceRs: 6200, unit: 'piece', size: 'Touch Dimmer', img: PROD_IMGS.mirrorCabinet, stock: 17, reorder: 5 },
    ],
  },
  {
    name: 'Amethyst Interiors',
    slug: 'amethyst-interiors',
    templateId: 'amethyst_royale',
    paletteId: 'amethyst_royale',
    primaryHex: '#6A0DAD',
    accentHex: '#D4AF37',
    bgHex: '#F8F2FF',
    initials: 'AI',
    tagline: 'Boutique Designer Tiles, Basins & Luxury Accents (Demo)',
    description: 'Demonstration showroom showcasing the Amethyst Royale Purple & Lavender boutique template.',
    city: 'Hyderabad',
    state: 'Telangana',
    phone: '+91 98401 11003',
    email: 'demo.amethyst@zentrobuildmart.local',
    ownerEmail: 'owner.amethyst@zentrobuildmart.local',
    ownerName: 'Meera Deshmukh (Demo Owner)',
    categories: [
      { name: 'Designer Wall Tiles', img: CAT_IMGS.wall },
      { name: 'Luxury Basins', img: CAT_IMGS.basins },
      { name: 'Premium Bathroom Fittings', img: CAT_IMGS.taps },
      { name: 'Decorative Mirrors', img: CAT_IMGS.bathAcc },
      { name: 'Interior Accessories', img: CAT_IMGS.sanitary },
    ],
    products: [
      { name: 'Lavender Decorative Wall Tile', catIndex: 0, priceRs: 1180, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.pearlWall, stock: 55, reorder: 15 },
      { name: 'Pearl Gloss Ceramic Tile', catIndex: 0, priceRs: 1090, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.ivoryWall, stock: 64, reorder: 15 },
      { name: 'Marble Pattern Feature Tile', catIndex: 0, priceRs: 1590, unit: 'box', size: '600 x 1200 mm', img: PROD_IMGS.marbleWall, stock: 38, reorder: 10 },
      { name: 'Designer Round Vessel Basin', catIndex: 1, priceRs: 6450, unit: 'piece', size: '420 mm Dia', img: PROD_IMGS.vesselBasin, stock: 22, reorder: 6 },
      { name: 'Sculpted Ceramic Basin', catIndex: 1, priceRs: 7200, unit: 'piece', size: '540 x 400 mm', img: PROD_IMGS.marbleBasin, stock: 5, reorder: 8 },
      { name: 'Matte Black Basin Mixer', catIndex: 2, priceRs: 4290, unit: 'piece', size: 'Tall Body', img: PROD_IMGS.blackTap, stock: 33, reorder: 10 },
      { name: 'Rose Gold Basin Mixer', catIndex: 2, priceRs: 5190, unit: 'piece', size: 'PVD Finish', img: PROD_IMGS.goldMixer, stock: 27, reorder: 8 },
      { name: 'Gold Finish Hand Shower', catIndex: 2, priceRs: 2990, unit: 'piece', size: '3-Mode Spray', img: PROD_IMGS.brassMixer, stock: 40, reorder: 10 },
      { name: 'Luxury Rain Shower', catIndex: 2, priceRs: 9490, unit: 'set', size: '12-inch Slim', img: PROD_IMGS.rainShower, stock: 15, reorder: 5 },
      { name: 'Oval Decorative Mirror', catIndex: 3, priceRs: 5800, unit: 'piece', size: '500 x 800 mm', img: PROD_IMGS.mirrorCabinet, stock: 19, reorder: 6 },
      { name: 'Backlit Vanity Mirror', catIndex: 3, priceRs: 7400, unit: 'piece', size: 'Warm LED', img: PROD_IMGS.mirrorCabinet, stock: 0, reorder: 5 },
      { name: 'Premium Bathroom Accessory Set', catIndex: 4, priceRs: 3850, unit: 'set', size: '6-Piece Brass', img: PROD_IMGS.caddy, stock: 34, reorder: 10 },
    ],
  },
  {
    name: 'Coastal Home Studio',
    slug: 'coastal-home-studio',
    templateId: 'coastal_atelier',
    paletteId: 'coastal_atelier',
    primaryHex: '#0F4C5C',
    accentHex: '#B87333',
    bgHex: '#FFF8F0',
    initials: 'CH',
    tagline: 'Contemporary Architectural Tiles & Warm Interiors (Demo)',
    description: 'Demonstration showroom showcasing the Coastal Atelier Teal & Peach Beige template.',
    city: 'Kochi',
    state: 'Kerala',
    phone: '+91 98401 11004',
    email: 'demo.coastal@zentrobuildmart.local',
    ownerEmail: 'owner.coastal@zentrobuildmart.local',
    ownerName: 'Rohan Nair (Demo Owner)',
    categories: [
      { name: 'Architectural Tiles', img: CAT_IMGS.floor },
      { name: 'Natural Finish Tiles', img: CAT_IMGS.wall },
      { name: 'Designer Sanitaryware', img: CAT_IMGS.sanitary },
      { name: 'Kitchen and Bath Fittings', img: CAT_IMGS.taps },
      { name: 'Home Accessories', img: CAT_IMGS.bathAcc },
    ],
    products: [
      { name: 'Coastal Sand Porcelain Tile', catIndex: 0, priceRs: 1390, unit: 'box', size: '600 x 600 mm', img: PROD_IMGS.travertine, stock: 70, reorder: 18 },
      { name: 'Teal Pattern Wall Tile', catIndex: 1, priceRs: 1240, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.aquaWall, stock: 48, reorder: 12 },
      { name: 'Natural Stone Finish Tile', catIndex: 1, priceRs: 1480, unit: 'box', size: '600 x 1200 mm', img: PROD_IMGS.sandWall, stock: 52, reorder: 15 },
      { name: 'Peach Beige Ceramic Tile', catIndex: 0, priceRs: 960, unit: 'box', size: '300 x 450 mm', img: PROD_IMGS.blushWall, stock: 8, reorder: 12 },
      { name: 'Stone Finish Countertop Basin', catIndex: 2, priceRs: 5950, unit: 'piece', size: '500 x 380 mm', img: PROD_IMGS.marbleBasin, stock: 21, reorder: 6 },
      { name: 'Rectangular Ceramic Basin', catIndex: 2, priceRs: 4650, unit: 'piece', size: '550 x 410 mm', img: PROD_IMGS.rectBasin, stock: 26, reorder: 8 },
      { name: 'Brushed Copper Basin Mixer', catIndex: 3, priceRs: 4890, unit: 'piece', size: 'Copper PVD', img: PROD_IMGS.brassMixer, stock: 30, reorder: 8 },
      { name: 'Modern Kitchen Mixer', catIndex: 3, priceRs: 4250, unit: 'piece', size: 'Pull-Down', img: PROD_IMGS.kitchenFaucet, stock: 24, reorder: 8 },
      { name: 'Stainless Steel Sink', catIndex: 3, priceRs: 7600, unit: 'piece', size: 'Single Bowl', img: PROD_IMGS.graniteSink, stock: 16, reorder: 5 },
      { name: 'Decorative Wall Mirror', catIndex: 4, priceRs: 4400, unit: 'piece', size: '600 x 600 mm', img: PROD_IMGS.mirrorCabinet, stock: 23, reorder: 6 },
      { name: 'Designer Towel Rack', catIndex: 4, priceRs: 1950, unit: 'piece', size: '24-inch Steel', img: PROD_IMGS.caddy, stock: 45, reorder: 10 },
      { name: 'Premium Shower Set', catIndex: 3, priceRs: 8250, unit: 'set', size: 'Thermostatic', img: PROD_IMGS.thermoShower, stock: 0, reorder: 5 },
    ],
  },
  {
    name: 'Urban Build Depot',
    slug: 'urban-build-depot',
    templateId: 'urban_edge',
    paletteId: 'urban_edge',
    primaryHex: '#0D2746',
    accentHex: '#F2B705',
    bgHex: '#F9F6EF',
    initials: 'UB',
    tagline: 'Commercial Hardware, Steel Doors & Project Supply (Demo)',
    description: 'Demonstration showroom showcasing the Urban Edge Navy & Mustard commercial marketplace template.',
    city: 'Pune',
    state: 'Maharashtra',
    phone: '+91 98401 11005',
    email: 'demo.urban@zentrobuildmart.local',
    ownerEmail: 'owner.urban@zentrobuildmart.local',
    ownerName: 'Siddharth Kulkarni (Demo Owner)',
    categories: [
      { name: 'Steel Doors', img: CAT_IMGS.doors },
      { name: 'Hardware and Tools', img: CAT_IMGS.tools },
      { name: 'Plumbing Materials', img: CAT_IMGS.taps },
      { name: 'Construction Tiles', img: CAT_IMGS.ceramic },
      { name: 'Bathroom Fixtures', img: CAT_IMGS.sanitary },
    ],
    products: [
      { name: 'Heavy Duty Steel Entrance Door', catIndex: 0, priceRs: 19500, unit: 'piece', size: '7 x 3.5 ft', img: PROD_IMGS.fireDoor, stock: 15, reorder: 5 },
      { name: 'Security Steel Door', catIndex: 0, priceRs: 22400, unit: 'piece', size: 'Multi-Lock', img: PROD_IMGS.greyDoor, stock: 12, reorder: 4 },
      { name: 'Stainless Steel Door Handle', catIndex: 1, priceRs: 1450, unit: 'set', size: 'SS 304 Heavy', img: PROD_IMGS.caddy, stock: 60, reorder: 15 },
      { name: 'Heavy Duty Door Lock', catIndex: 1, priceRs: 2890, unit: 'piece', size: 'Mortise 60mm', img: PROD_IMGS.woodDoor, stock: 38, reorder: 10 },
      { name: 'Adjustable Wrench', catIndex: 1, priceRs: 680, unit: 'piece', size: '12-inch CrV', img: PROD_IMGS.tileCutter, stock: 95, reorder: 20 },
      { name: 'Plumbing Tool Kit', catIndex: 1, priceRs: 3450, unit: 'set', size: '18-Piece Case', img: PROD_IMGS.adhesive, stock: 7, reorder: 10 },
      { name: 'PVC Pipe Connector Set', catIndex: 2, priceRs: 890, unit: 'set', size: '1-inch Pack', img: PROD_IMGS.chromeTap, stock: 110, reorder: 25 },
      { name: 'Brass Ball Valve', catIndex: 2, priceRs: 740, unit: 'piece', size: '3/4-inch Heavy', img: PROD_IMGS.brassMixer, stock: 80, reorder: 20 },
      { name: 'Anti-Skid Floor Tile', catIndex: 3, priceRs: 1120, unit: 'box', size: '300 x 300 mm', img: PROD_IMGS.ivoryCeramic, stock: 120, reorder: 30 },
      { name: 'Industrial Grade Vitrified Tile', catIndex: 3, priceRs: 1650, unit: 'box', size: '600 x 600 mm', img: PROD_IMGS.slateCeramic, stock: 90, reorder: 20 },
      { name: 'Chrome Wall Mixer', catIndex: 4, priceRs: 3290, unit: 'piece', size: 'With Telephonic', img: PROD_IMGS.chromeTap, stock: 26, reorder: 8 },
      { name: 'Stainless Steel Kitchen Sink', catIndex: 4, priceRs: 6900, unit: 'piece', size: '24 x 18 inch', img: PROD_IMGS.steelSink, stock: 0, reorder: 6 },
    ],
  },
  {
    name: 'Forest Living Studio',
    slug: 'forest-living-studio',
    templateId: 'forest_signature',
    paletteId: 'forest_signature',
    primaryHex: '#0D3B2E',
    accentHex: '#A58A5C',
    bgHex: '#F8EBD6',
    initials: 'FL',
    tagline: 'Organic Wood Textures, Natural Stone & Bronze Bathware (Demo)',
    description: 'Demonstration showroom showcasing the Forest Signature Green, Cream & Bronze template.',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    phone: '+91 98401 11006',
    email: 'demo.forest@zentrobuildmart.local',
    ownerEmail: 'owner.forest@zentrobuildmart.local',
    ownerName: 'Karthik Subramanian (Demo Owner)',
    categories: [
      { name: 'Wooden Finish Tiles', img: CAT_IMGS.floor },
      { name: 'Natural Stone Tiles', img: CAT_IMGS.wall },
      { name: 'Organic Style Sanitaryware', img: CAT_IMGS.basins },
      { name: 'Bronze Bathroom Fittings', img: CAT_IMGS.taps },
      { name: 'Home Interior Accessories', img: CAT_IMGS.doors },
    ],
    products: [
      { name: 'Oak Wood Finish Floor Tile', catIndex: 0, priceRs: 1380, unit: 'box', size: '200 x 1200 mm', img: PROD_IMGS.oakWood, stock: 68, reorder: 15 },
      { name: 'Walnut Wood Finish Tile', catIndex: 0, priceRs: 1420, unit: 'box', size: '200 x 1200 mm', img: PROD_IMGS.walnutCeramic, stock: 54, reorder: 15 },
      { name: 'Natural Slate Wall Tile', catIndex: 1, priceRs: 1260, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.sageWall, stock: 49, reorder: 12 },
      { name: 'Sandstone Finish Tile', catIndex: 1, priceRs: 1190, unit: 'box', size: '600 x 600 mm', img: PROD_IMGS.travertine, stock: 61, reorder: 15 },
      { name: 'Organic Shape Ceramic Basin', catIndex: 2, priceRs: 5650, unit: 'piece', size: '490 x 380 mm', img: PROD_IMGS.roundBasin, stock: 22, reorder: 6 },
      { name: 'Stone Finish Vessel Basin', catIndex: 2, priceRs: 6800, unit: 'piece', size: '440 mm Dia', img: PROD_IMGS.marbleBasin, stock: 14, reorder: 5 },
      { name: 'Ivory Wall Hung Basin', catIndex: 2, priceRs: 3890, unit: 'piece', size: '500 x 390 mm', img: PROD_IMGS.wallBasin, stock: 4, reorder: 8 },
      { name: 'Brushed Bronze Basin Mixer', catIndex: 3, priceRs: 5100, unit: 'piece', size: 'Antique Bronze', img: PROD_IMGS.brassMixer, stock: 27, reorder: 8 },
      { name: 'Antique Bronze Shower Mixer', catIndex: 3, priceRs: 7450, unit: 'set', size: 'Concealed Diverter', img: PROD_IMGS.goldMixer, stock: 19, reorder: 6 },
      { name: 'Wooden Frame Bathroom Mirror', catIndex: 4, priceRs: 4900, unit: 'piece', size: '600 x 800 mm', img: PROD_IMGS.mirrorCabinet, stock: 24, reorder: 6 },
      { name: 'Natural Finish Interior Door', catIndex: 4, priceRs: 15800, unit: 'piece', size: '7 x 3 ft', img: PROD_IMGS.walnutDoor, stock: 13, reorder: 4 },
      { name: 'Premium Bathroom Accessory Set', catIndex: 4, priceRs: 3490, unit: 'set', size: '5-Piece Bronze', img: PROD_IMGS.caddy, stock: 0, reorder: 6 },
    ],
  },
  {
    name: 'Obsidian Luxury Gallery',
    slug: 'obsidian-luxury-gallery',
    templateId: 'obsidian_prestige',
    paletteId: 'obsidian_prestige',
    primaryHex: '#D4AF37',
    accentHex: '#D4AF37',
    bgHex: '#141414',
    initials: 'OL',
    tagline: 'Dark Luxury Marble, Gold Fittings & Bespoke Doors (Demo)',
    description: 'Demonstration showroom showcasing the Obsidian Prestige Dark Luxury Black & Gold template.',
    city: 'Mumbai',
    state: 'Maharashtra',
    phone: '+91 98401 11007',
    email: 'demo.obsidian@zentrobuildmart.local',
    ownerEmail: 'owner.obsidian@zentrobuildmart.local',
    ownerName: 'Aarav Singhania (Demo Owner)',
    categories: [
      { name: 'Luxury Marble Tiles', img: CAT_IMGS.floor },
      { name: 'Designer Sanitaryware', img: CAT_IMGS.sanitary },
      { name: 'Gold Finish Fittings', img: CAT_IMGS.taps },
      { name: 'Premium Doors', img: CAT_IMGS.doors },
      { name: 'Luxury Bathroom Accessories', img: CAT_IMGS.bathAcc },
    ],
    products: [
      { name: 'Black Marquina Marble Finish Tile', catIndex: 0, priceRs: 2450, unit: 'box', size: '800 x 1600 mm', img: PROD_IMGS.blackMarble, stock: 45, reorder: 12 },
      { name: 'Gold Vein Porcelain Tile', catIndex: 0, priceRs: 2290, unit: 'box', size: '600 x 1200 mm', img: PROD_IMGS.calacattaFloor, stock: 38, reorder: 10 },
      { name: 'Premium Charcoal Wall Tile', catIndex: 0, priceRs: 1680, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.charcoalWall, stock: 52, reorder: 15 },
      { name: 'Matte Black Countertop Basin', catIndex: 1, priceRs: 7850, unit: 'piece', size: '520 x 380 mm', img: PROD_IMGS.vesselBasin, stock: 16, reorder: 5 },
      { name: 'Gold Rim Designer Basin', catIndex: 1, priceRs: 9400, unit: 'piece', size: '450 mm Dia', img: PROD_IMGS.marbleBasin, stock: 11, reorder: 4 },
      { name: 'Black Wall Hung EWC', catIndex: 1, priceRs: 18900, unit: 'piece', size: 'Rimless Matte', img: PROD_IMGS.ewcFloor, stock: 9, reorder: 4 },
      { name: 'Brushed Gold Basin Mixer', catIndex: 2, priceRs: 6450, unit: 'piece', size: '24K PVD Look', img: PROD_IMGS.goldMixer, stock: 24, reorder: 8 },
      { name: 'Matte Black Rain Shower', catIndex: 2, priceRs: 11200, unit: 'set', size: '12-inch Recessed', img: PROD_IMGS.blackTap, stock: 3, reorder: 6 },
      { name: 'Gold Finish Shower System', catIndex: 2, priceRs: 14500, unit: 'set', size: 'Thermostatic', img: PROD_IMGS.rainShower, stock: 14, reorder: 4 },
      { name: 'Luxury Black Steel Door', catIndex: 3, priceRs: 26500, unit: 'piece', size: '8 x 3.5 ft', img: PROD_IMGS.fireDoor, stock: 8, reorder: 3 },
      { name: 'Gold Finish Door Handle', catIndex: 3, priceRs: 3200, unit: 'set', size: 'Solid Brass', img: PROD_IMGS.caddy, stock: 32, reorder: 10 },
      { name: 'Premium Black and Gold Accessory Set', catIndex: 4, priceRs: 5900, unit: 'set', size: '6-Piece Luxury', img: PROD_IMGS.mirrorCabinet, stock: 0, reorder: 5 },
    ],
  },
  {
    name: 'Terracotta Home Studio',
    slug: 'terracotta-home-studio',
    templateId: 'terracotta_studio',
    paletteId: 'terracotta_studio',
    primaryHex: '#A65338',
    accentHex: '#D6B49A',
    bgHex: '#F4E5D5',
    initials: 'TH',
    tagline: 'Earthy Clay Surfaces, Minimalist Basins & Warm Brass (Demo)',
    description: 'Demonstration showroom showcasing the Terracotta Studio Earthy & Minimalist template.',
    city: 'Jaipur',
    state: 'Rajasthan',
    phone: '+91 98401 11008',
    email: 'demo.terracotta@zentrobuildmart.local',
    ownerEmail: 'owner.terracotta@zentrobuildmart.local',
    ownerName: 'Diya Rathore (Demo Owner)',
    categories: [
      { name: 'Earthy Floor Tiles', img: CAT_IMGS.ceramic },
      { name: 'Textured Wall Tiles', img: CAT_IMGS.wall },
      { name: 'Minimalist Basins', img: CAT_IMGS.basins },
      { name: 'Modern Bathroom Fittings', img: CAT_IMGS.taps },
      { name: 'Architectural Accessories', img: CAT_IMGS.bathAcc },
    ],
    products: [
      { name: 'Terracotta Finish Floor Tile', catIndex: 0, priceRs: 1150, unit: 'box', size: '400 x 400 mm', img: PROD_IMGS.terracottaFloor, stock: 82, reorder: 20 },
      { name: 'Sand Beige Porcelain Tile', catIndex: 0, priceRs: 1320, unit: 'box', size: '600 x 600 mm', img: PROD_IMGS.travertine, stock: 64, reorder: 15 },
      { name: 'Clay Pattern Ceramic Tile', catIndex: 1, priceRs: 990, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.sandWall, stock: 51, reorder: 12 },
      { name: 'Textured Stone Wall Tile', catIndex: 1, priceRs: 1280, unit: 'box', size: '300 x 600 mm', img: PROD_IMGS.amberOnyx, stock: 44, reorder: 12 },
      { name: 'Minimalist Round Ceramic Basin', catIndex: 2, priceRs: 4950, unit: 'piece', size: '410 mm Dia', img: PROD_IMGS.roundBasin, stock: 26, reorder: 8 },
      { name: 'Sand Finish Countertop Basin', catIndex: 2, priceRs: 5600, unit: 'piece', size: '500 x 380 mm', img: PROD_IMGS.pedestalBasin, stock: 5, reorder: 8 },
      { name: 'Matte White Wall Hung Basin', catIndex: 2, priceRs: 3900, unit: 'piece', size: '480 x 380 mm', img: PROD_IMGS.wallBasin, stock: 31, reorder: 8 },
      { name: 'Brushed Copper Basin Mixer', catIndex: 3, priceRs: 4750, unit: 'piece', size: 'Warm Copper', img: PROD_IMGS.brassMixer, stock: 28, reorder: 8 },
      { name: 'Minimal Chrome Mixer', catIndex: 3, priceRs: 2650, unit: 'piece', size: 'Single Lever', img: PROD_IMGS.chromeTap, stock: 47, reorder: 12 },
      { name: 'Natural Wooden Finish Door', catIndex: 4, priceRs: 14900, unit: 'piece', size: '7 x 3 ft', img: PROD_IMGS.teakDoor, stock: 12, reorder: 4 },
      { name: 'Minimalist Bathroom Mirror', catIndex: 4, priceRs: 4100, unit: 'piece', size: '550 x 750 mm', img: PROD_IMGS.mirrorCabinet, stock: 22, reorder: 6 },
      { name: 'Modern Bathroom Accessory Set', catIndex: 4, priceRs: 3250, unit: 'set', size: '5-Piece Minimal', img: PROD_IMGS.caddy, stock: 0, reorder: 6 },
    ],
  },
];

async function generateAndUploadBranding(store: DemoStoreSpec): Promise<{ logoUrl: string; bannerUrl: string }> {
  const logoSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <rect width="256" height="256" rx="48" fill="${store.primaryHex === '#D4AF37' ? '#141414' : store.primaryHex}"/>
      <rect x="14" y="14" width="228" height="228" rx="38" fill="none" stroke="${store.accentHex}" stroke-width="6"/>
      <text x="128" y="148" text-anchor="middle" font-family="Georgia, serif" font-size="92" font-weight="bold" fill="${store.accentHex}">${store.initials}</text>
      <text x="128" y="204" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" letter-spacing="4" fill="${store.bgHex}">SHOWROOM</text>
    </svg>`;

  const bannerSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1600" height="500" viewBox="0 0 1600 500">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${store.primaryHex === '#D4AF37' ? '#141414' : store.primaryHex}"/>
          <stop offset="100%" stop-color="#111827"/>
        </linearGradient>
      </defs>
      <rect width="1600" height="500" fill="url(#g)"/>
      <circle cx="1350" cy="250" r="340" fill="${store.accentHex}" fill-opacity="0.16"/>
      <circle cx="1450" cy="120" r="180" fill="${store.bgHex}" fill-opacity="0.10"/>
      <rect x="80" y="90" width="10" height="320" rx="5" fill="${store.accentHex}"/>
      <text x="120" y="175" font-family="Arial, sans-serif" font-size="22" font-weight="bold" letter-spacing="5" fill="${store.accentHex}">ZENTRO BUILDMART DEMONSTRATION SHOWROOM</text>
      <text x="120" y="265" font-family="Georgia, serif" font-size="68" font-weight="bold" fill="#FFFFFF">${store.name.replace(/&/g, '&amp;')}</text>
      <text x="120" y="330" font-family="Arial, sans-serif" font-size="28" fill="#E5E7EB">${store.tagline.replace(/&/g, '&amp;')}</text>
      <text x="120" y="390" font-family="Arial, sans-serif" font-size="20" fill="${store.accentHex}">${store.city}, ${store.state} · Powered by ZENTRO Networks</text>
    </svg>`;

  const logoPng = await sharp(Buffer.from(logoSvg)).png().toBuffer();
  const bannerPng = await sharp(Buffer.from(bannerSvg)).png().toBuffer();

  const logoPath = `demo-stores/${store.slug}/logo.png`;
  const bannerPath = `demo-stores/${store.slug}/banner.png`;

  await sb.storage.from('store-branding').upload(logoPath, logoPng, { contentType: 'image/png', upsert: true });
  await sb.storage.from('store-branding').upload(bannerPath, bannerPng, { contentType: 'image/png', upsert: true });

  const logoUrl = `${SUPABASE_URL}/storage/v1/object/public/store-branding/${logoPath}`;
  const bannerUrl = `${SUPABASE_URL}/storage/v1/object/public/store-branding/${bannerPath}`;
  return { logoUrl, bannerUrl };
}

async function ensureOwnerUser(store: DemoStoreSpec): Promise<{ userId: string; password: string | null }> {
  const { data: listData } = await sb.auth.admin.listUsers({ perPage: 200 });
  const existing = listData?.users?.find((u) => u.email?.toLowerCase() === store.ownerEmail.toLowerCase());
  if (existing) {
    return { userId: existing.id, password: null };
  }
  const tempPassword = `Znt!${randomBytes(6).toString('base64url')}9A`;
  const { data: created, error } = await sb.auth.admin.createUser({
    email: store.ownerEmail,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { full_name: store.ownerName, demo_account: true },
  });
  if (error || !created.user) {
    throw new Error(`Failed creating owner user ${store.ownerEmail}: ${error?.message}`);
  }
  return { userId: created.user.id, password: tempPassword };
}

async function main() {
  const { data: enterprisePlan } = await sb
    .from('subscription_plans')
    .select('id, code')
    .eq('code', 'ENTERPRISE')
    .maybeSingle();

  if (!enterprisePlan) {
    throw new Error('ENTERPRISE subscription plan not found');
  }

  const handover: Array<{
    storeName: string;
    slug: string;
    templateId: string;
    guestUrl: string;
    ownerLoginUrl: string;
    ownerEmail: string;
    temporaryPassword: string;
    dashboardTheme: string;
    qrUrl: string;
    categoriesCount: number;
    productsCount: number;
  }> = [];

  for (const spec of DEMO_STORES) {
    console.log(`Seeding ${spec.name} (${spec.slug})...`);
    const { logoUrl, bannerUrl } = await generateAndUploadBranding(spec);

    const { data: existingStore } = await sb.from('stores').select('id').eq('slug', spec.slug).maybeSingle();
    let storeId: string;

    if (existingStore) {
      storeId = existingStore.id;
      await sb
        .from('stores')
        .update({
          name: spec.name,
          status: 'active',
          brand_colour: spec.primaryHex,
          logo_url: logoUrl,
          banner_url: bannerUrl,
          business_description: spec.description,
          city: spec.city,
          state: spec.state,
          phone: spec.phone,
          email: spec.email,
        })
        .eq('id', storeId);
    } else {
      const { data: inserted, error: storeErr } = await sb
        .from('stores')
        .insert({
          slug: spec.slug,
          name: spec.name,
          legal_name: `${spec.name} (Demonstration Store)`,
          business_category: 'Tiles, Sanitaryware & Building Materials',
          business_description: spec.description,
          status: 'active',
          brand_colour: spec.primaryHex,
          logo_url: logoUrl,
          banner_url: bannerUrl,
          address_line: 'Demonstration Showroom Complex, Main Road',
          city: spec.city,
          state: spec.state,
          pincode: '600001',
          phone: spec.phone,
          email: spec.email,
          prices_include_gst: true,
        })
        .select('id')
        .single();
      if (storeErr || !inserted) throw new Error(`Store insert failed for ${spec.slug}: ${storeErr?.message}`);
      storeId = inserted.id;
    }

    // Store settings
    await sb.from('store_settings').upsert(
      {
        store_id: storeId,
        opening_hours: { tagline: spec.tagline, demo: true },
        catalogue_visible: true,
        online_payment_enabled: true,
        cash_payment_enabled: true,
        order_prefix: spec.initials,
        invoice_prefix: `INV-${spec.initials}`,
      },
      { onConflict: 'store_id' },
    );

    // Subscription (ENTERPRISE for full demo feature access)
    const { data: existingSub } = await sb.from('subscriptions').select('id').eq('store_id', storeId).maybeSingle();
    if (!existingSub) {
      const today = new Date();
      const nextYear = new Date(today);
      nextYear.setFullYear(today.getFullYear() + 1);
      await sb.from('subscriptions').insert({
        store_id: storeId,
        plan_id: enterprisePlan.id,
        status: 'active',
        period_start: today.toISOString().slice(0, 10),
        period_end: nextYear.toISOString().slice(0, 10),
      });
    }

    // Store appearance (Published, Guest + Owner & Staff Dashboards)
    await sb.from('store_appearance').upsert(
      {
        store_id: storeId,
        template_id: spec.templateId,
        palette_id: spec.paletteId,
        scope: 'guest_and_dashboards',
        owner_customization_allowed: true,
        status: 'published',
        published_at: new Date().toISOString(),
        version: 1,
      },
      { onConflict: 'store_id' },
    );

    // Showroom QR code
    const guestUrl = `http://localhost:3000/store/${spec.slug}`;
    const { data: existingQr } = await sb
      .from('qr_codes')
      .select('id, public_url')
      .eq('store_id', storeId)
      .eq('target_type', 'showroom')
      .maybeSingle();

    if (!existingQr) {
      await sb.from('qr_codes').insert({
        store_id: storeId,
        target_type: 'showroom',
        public_url: guestUrl,
        is_active: true,
        entry_token: randomUUID().replace(/-/g, ''),
      });
    }

    // Owner user + profile + membership
    const { userId, password } = await ensureOwnerUser(spec);
    await sb.from('profiles').upsert(
      {
        id: userId,
        full_name: spec.ownerName,
        phone: spec.phone,
      },
      { onConflict: 'id' },
    );
    await sb.from('store_owners').upsert(
      {
        store_id: storeId,
        profile_id: userId,
        role: 'owner',
        is_active: true,
      },
      { onConflict: 'store_id,profile_id' },
    );

    // Categories (5 per store)
    const categoryIds: string[] = [];
    for (let i = 0; i < spec.categories.length; i++) {
      const cat = spec.categories[i]!;
      const catSlug = cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const { data: existingCat } = await sb
        .from('categories')
        .select('id')
        .eq('store_id', storeId)
        .eq('slug', catSlug)
        .maybeSingle();

      if (existingCat) {
        categoryIds.push(existingCat.id);
      } else {
        const { data: insCat, error: catErr } = await sb
          .from('categories')
          .insert({
            store_id: storeId,
            name: cat.name,
            slug: catSlug,
            image_url: cat.img,
            sort_order: i + 1,
            is_active: true,
          })
          .select('id')
          .single();
        if (catErr || !insCat) throw new Error(`Category insert failed: ${catErr?.message}`);
        categoryIds.push(insCat.id);
      }
    }

    // Products (12 per store) + Variants + Images + Inventory
    for (let i = 0; i < spec.products.length; i++) {
      const p = spec.products[i]!;
      const prodSlug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const sku = `${spec.initials}-${String(i + 1).padStart(3, '0')}`;
      const { data: existingProd } = await sb
        .from('products')
        .select('id')
        .eq('store_id', storeId)
        .eq('slug', prodSlug)
        .maybeSingle();

      let productId: string;
      if (existingProd) {
        productId = existingProd.id;
      } else {
        const { data: insProd, error: prodErr } = await sb
          .from('products')
          .insert({
            store_id: storeId,
            category_id: categoryIds[p.catIndex]!,
            name: p.name,
            slug: prodSlug,
            sku,
            description: `${p.name} — Demonstration catalogue item for ${spec.name}. Size/Spec: ${p.size}.`,
            unit_of_sale: p.unit,
            size_label: p.size,
            gst_rate_bps: 1800,
            status: 'active',
            visibility: 'public',
            is_featured: i < 8,
            is_best_seller: i % 4 === 0,
            is_new_arrival: i % 4 === 1,
            is_special_offer: i % 5 === 2,
          })
          .select('id')
          .single();
        if (prodErr || !insProd) throw new Error(`Product insert failed for ${p.name}: ${prodErr?.message}`);
        productId = insProd.id;

        // Primary product image
        await sb.from('product_images').insert({
          store_id: storeId,
          product_id: productId,
          storage_bucket: 'catalogue-images',
          public_url: p.img,
          storage_path: p.img.split('/catalogue-images/')[1] ?? p.img,
          is_primary: true,
          sort_order: 1,
        });

        // Default variant
        const { data: insVar, error: varErr } = await sb
          .from('product_variants')
          .insert({
            store_id: storeId,
            product_id: productId,
            sku: `${sku}-STD`,
            label: p.size,
            size_label: p.size,
            sale_price_paise: p.priceRs * 100,
            mrp_paise: Math.round(p.priceRs * 1.15) * 100,
            price_unit: p.unit,
            is_default: true,
            is_active: true,
          })
          .select('id')
          .single();
        if (varErr || !insVar) throw new Error(`Variant insert failed: ${varErr?.message}`);

        // Inventory
        await sb.from('inventory').insert({
          store_id: storeId,
          variant_id: insVar.id,
          on_hand: p.stock,
          reserved: 0,
          reorder_level: p.reorder,
        });
      }
    }

    handover.push({
      storeName: spec.name,
      slug: spec.slug,
      templateId: spec.templateId,
      guestUrl,
      ownerLoginUrl: 'http://localhost:3000/owner/login',
      ownerEmail: spec.ownerEmail,
      temporaryPassword: password ?? '(Already existed — unchanged)',
      dashboardTheme: spec.templateId,
      qrUrl: guestUrl,
      categoriesCount: categoryIds.length,
      productsCount: spec.products.length,
    });
  }

  const outPath = join(process.cwd(), '.demo-stores-handover.local.json');
  writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), stores: handover }, null, 2));
  console.log(`\nDone! Handover written to ${outPath}`);
  console.table(handover.map((h) => ({ Store: h.storeName, Slug: h.slug, Template: h.templateId, Owner: h.ownerEmail, Cats: h.categoriesCount, Prods: h.productsCount })));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
