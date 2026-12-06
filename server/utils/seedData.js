import bcrypt from 'bcryptjs';
import {
  Address,
  Cart,
  Category,
  Order,
  Product,
  Review,
  User,
  Wishlist,
} from '../models/index.js';

export async function seedDatabase({ forceReset = false } = {}) {
  if (!forceReset) {
    const [userCount, categoryCount, productCount] = await Promise.all([
      User.countDocuments(),
      Category.countDocuments(),
      Product.countDocuments(),
    ]);
    if (userCount > 0 || categoryCount > 0 || productCount > 0) {
      return false;
    }
  } else {
    console.log('Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Address.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({}),
      Order.deleteMany({}),
      Review.deleteMany({}),
    ]);
  }

  console.log('Creating demo users...');
  const [customerHash, adminHash] = await Promise.all([
    bcrypt.hash('CoffeeDemo123!', 10),
    bcrypt.hash('RoasterAdmin123!', 10),
  ]);

  const [customer, secondCustomer] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'customer@tastingbar.coffee',
      passwordHash: customerHash,
      role: 'customer',
    },
    {
      name: 'Maya Lin',
      email: 'maya@tastingbar.coffee',
      passwordHash: customerHash,
      role: 'customer',
    },
    {
      name: 'Elena Vance',
      email: 'admin@tastingbar.coffee',
      passwordHash: adminHash,
      role: 'admin',
    },
  ]);

  console.log('Creating customer addresses...');
  const addresses = await Address.create([
    {
      userId: customer._id,
      fullName: 'Aarav Mehta',
      phone: '+91 98201 44120',
      street: '14B Indiranagar 12th Main, Roastery Lane',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
      isDefault: true,
    },
    {
      userId: customer._id,
      fullName: 'Aarav Mehta (Studio)',
      phone: '+91 98201 44120',
      street: '402 Kala Ghoda Art Precinct',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      country: 'India',
      isDefault: false,
    },
  ]);

  console.log('Creating categories...');
  const categoryDocs = await Category.create([
    {
      name: 'Single Origin Beans',
      slug: 'single-origin-beans',
      description:
        'Traceable micro-lots roasted to preserve bright florals, terroir clarity, and seasonal aromatics.',
    },
    {
      name: 'Espresso Blends',
      slug: 'espresso-blends',
      description:
        'Structured blends calibrated for high-pressure extraction, tiger-striped crema, and milk harmony.',
    },
    {
      name: 'Pour-Over Gear',
      slug: 'pour-over-gear',
      description:
        'Kiln-thrown ceramics, borosilicate brewers, and hammered copper vessels built for daily ritual.',
    },
    {
      name: 'Cold Brew Concentrates',
      slug: 'cold-brew-concentrates',
      description:
        'Slow-steeped nocturnal concentrates and coarse-ground roasts designed for crystal ice service.',
    },
  ]);

  const catBySlug = Object.fromEntries(categoryDocs.map((c) => [c.slug, c._id]));

  console.log('Creating specialty coffee products & gear...');
  const products = await Product.create([
    {
      name: 'Bar Nine Velvet Espresso Blend',
      slug: 'bar-nine-velvet-espresso-blend',
      description:
        'Calibrated specifically for nine-bar extraction: syrupy body, dense hazelnut crema, and lingering dark cacao sweetness. Balanced across Brazil natural and washed Colombian lots.',
      origin: 'Brazil Cerrado & Washed Colombia',
      brewStyle: 'espresso',
      price: 22.0,
      images: ['/images/products/espresso-blend.jpg', '/images/products/single-origin-roast.jpg'],
      categoryId: catBySlug['espresso-blends'],
      roastLevel: 'Dark',
      tastingNotes: ['Dark Cacao', 'Toasted Hazelnut', 'Caramelized Fig'],
      variants: {
        grindTypes: ['Whole Bean', 'Espresso', 'Moka Pot'],
        bagSizes: ['250g', '500g', '1kg'],
      },
      stock: 28,
      status: 'active',
      averageRating: 4.8,
      reviewCount: 2,
    },
    {
      name: 'Ethiopia Yirgacheffe Washed Lot 04',
      slug: 'ethiopia-yirgacheffe-washed-lot-04',
      description:
        'Grown at 2,100 meters in Gedeb and washed in mountain spring water. Yields crisp tea-like clarity through a conical dripper with perfumed jasmine and ripe stone fruit.',
      origin: 'Gedeb, Yirgacheffe, Ethiopia',
      brewStyle: 'pour-over',
      price: 24.5,
      images: [
        '/images/products/pour-over-single-origin.jpg',
        '/images/products/single-origin-roast.jpg',
      ],
      categoryId: catBySlug['single-origin-beans'],
      roastLevel: 'Light',
      tastingNotes: ['Bergamot', 'White Peach', 'Jasmine Blossom'],
      variants: {
        grindTypes: ['Whole Bean', 'Pour-Over', 'Aeropress'],
        bagSizes: ['250g', '500g', '1kg'],
      },
      stock: 19,
      status: 'active',
      averageRating: 5.0,
      reviewCount: 1,
    },
    {
      name: 'Sumatra Mandheling Estate Reserve',
      slug: 'sumatra-mandheling-estate-reserve',
      description:
        'Wet-hulled highland beans crafted for full-immersion French Press steeping. Retains rich botanical oils, velvety suspension, and warm cedar-spice complexity.',
      origin: 'Aceh Highlands, Sumatra',
      brewStyle: 'french-press',
      price: 21.0,
      images: ['/images/products/single-origin-roast.jpg', '/images/products/french-press-gear.jpg'],
      categoryId: catBySlug['single-origin-beans'],
      roastLevel: 'Dark',
      tastingNotes: ['Cedar Spice', 'Dark Molasses', 'Roasted Walnut'],
      variants: {
        grindTypes: ['Whole Bean', 'French Press', 'Cold Brew'],
        bagSizes: ['250g', '500g', '1kg'],
      },
      stock: 16,
      status: 'active',
      averageRating: 4.5,
      reviewCount: 1,
    },
    {
      name: 'Guatemala Antigua Nocturne Cold Brew',
      slug: 'guatemala-antigua-nocturne-cold-brew',
      description:
        'Steeped for sixteen quiet hours in filtered cold water using volcanic Antigua lots. Zero harsh bitterness, high natural sweetness, bottled ready to pour over hand-cut ice.',
      origin: 'Antigua Valley, Guatemala',
      brewStyle: 'cold-brew',
      price: 19.5,
      images: ['/images/products/cold-brew-concentrate.jpg', '/images/products/single-origin-roast.jpg'],
      categoryId: catBySlug['cold-brew-concentrates'],
      roastLevel: 'Medium',
      tastingNotes: ['Bittersweet Cocoa', 'Black Cherry', 'Vanilla Bean'],
      variants: {
        grindTypes: ['Concentrate (1:8 Base)', 'Extra Coarse Beans'],
        bagSizes: ['500ml', '1L'],
      },
      stock: 22,
      status: 'active',
      averageRating: 4.9,
      reviewCount: 1,
    },
    {
      name: 'Northern Italian Cremona Blend',
      slug: 'northern-italian-cremona-blend',
      description:
        'Designed to cut cleanly through textured microfoam in classic 1:1:1 cappuccinos. Sweet brioche body with creamy milk chocolate richness.',
      origin: 'Northern Italian Heritage Blend',
      brewStyle: 'cappuccino',
      price: 20.5,
      images: ['/images/products/cappuccino-bowl.jpg', '/images/products/espresso-blend.jpg'],
      categoryId: catBySlug['espresso-blends'],
      roastLevel: 'Medium',
      tastingNotes: ['Sweet Cream', 'Milk Chocolate', 'Toasted Brioche'],
      variants: {
        grindTypes: ['Whole Bean', 'Espresso', 'Pour-Over'],
        bagSizes: ['250g', '500g', '1kg'],
      },
      stock: 30,
      status: 'active',
      averageRating: 4.7,
      reviewCount: 1,
    },
    {
      name: 'Anatolian Cardamom Ibrik Roast',
      slug: 'anatolian-cardamom-ibrik-roast',
      description:
        'Medium-roast Arabica stone-milled to a 75-micron powder with freshly crushed green cardamom pods for traditional copper cezve brewing and lush kaimaki foam.',
      origin: 'Yemen & Brazilian Arabica Reserve',
      brewStyle: 'turkish-coffee',
      price: 23.0,
      images: ['/images/products/turkish-cezve.jpg', '/images/products/single-origin-roast.jpg'],
      categoryId: catBySlug['single-origin-beans'],
      roastLevel: 'Medium',
      tastingNotes: ['Green Cardamom', 'Dark Plum', 'Velvet Spice'],
      variants: {
        grindTypes: ['Powder-Fine (Ibrik)', 'Whole Bean'],
        bagSizes: ['250g', '500g'],
      },
      stock: 6,
      status: 'active',
      averageRating: 4.9,
      reviewCount: 1,
    },
    {
      name: 'Antipodean Ristretto Silk Blend',
      slug: 'antipodean-ristretto-silk-blend',
      description:
        'Bright Kenyan acidity meets caramelized Brazilian sweetness for seamless integration into wet-paint microfoam flat whites.',
      origin: 'Washed Kenya & Pulped Natural Brazil',
      brewStyle: 'flat-white',
      price: 21.5,
      images: ['/images/products/espresso-blend.jpg', '/images/products/cappuccino-bowl.jpg'],
      categoryId: catBySlug['espresso-blends'],
      roastLevel: 'Medium',
      tastingNotes: ['Salted Caramel', 'Roasted Almond', 'Sweet Berry'],
      variants: {
        grindTypes: ['Whole Bean', 'Espresso', 'Pour-Over'],
        bagSizes: ['250g', '500g', '1kg'],
      },
      stock: 24,
      status: 'active',
      averageRating: 4.8,
      reviewCount: 1,
    },
    {
      name: 'Kiln-Terracotta Fluted V60 Dripper Set',
      slug: 'kiln-terracotta-fluted-dripper-set',
      description:
        'Hand-thrown stoneware 60-degree spiral cone paired with a thermal carafe. High clay thermal mass keeps slurry temperature steady throughout drawdown.',
      origin: 'Studio Ceramicist Workshop',
      brewStyle: 'pour-over',
      price: 48.0,
      images: ['/images/products/pour-over-single-origin.jpg', '/images/products/french-press-gear.jpg'],
      categoryId: catBySlug['pour-over-gear'],
      roastLevel: 'Equipment',
      tastingNotes: ['60° Spiral Ribs', '450ml Carafe', 'Kiln Terracotta'],
      variants: {
        grindTypes: ['Size 02 (1–4 Cups)'],
        bagSizes: ['Standard'],
      },
      stock: 12,
      status: 'active',
      averageRating: 4.9,
      reviewCount: 1,
    },
    {
      name: 'Borosilicate Brass-Framed French Press',
      slug: 'borosilicate-brass-framed-french-press',
      description:
        'Double-wall laboratory borosilicate glass framed in brushed harvest brass with a dual-stage stainless mesh plunger for clean, oil-rich immersion.',
      origin: 'Tasting Bar Atelier Gear',
      brewStyle: 'french-press',
      price: 64.0,
      images: ['/images/products/french-press-gear.jpg', '/images/products/pour-over-single-origin.jpg'],
      categoryId: catBySlug['pour-over-gear'],
      roastLevel: 'Equipment',
      tastingNotes: ['Double-Wall Glass', 'Brushed Brass', 'Dual-Mesh Plunger'],
      variants: {
        grindTypes: ['600ml Carafe', '900ml Carafe'],
        bagSizes: ['Standard'],
      },
      stock: 5,
      status: 'active',
      averageRating: 5.0,
      reviewCount: 1,
    },
    {
      name: 'Hammered Rose-Copper Cezve (Ibrik)',
      slug: 'hammered-rose-copper-cezve',
      description:
        'Artisan-forged heavy-gauge copper ibrik lined in pure food-safe tin with a turned walnut handle for controlled simmer extraction.',
      origin: 'Gaziantep Copper Guild',
      brewStyle: 'turkish-coffee',
      price: 58.0,
      images: ['/images/products/turkish-cezve.jpg', '/images/products/espresso-blend.jpg'],
      categoryId: catBySlug['pour-over-gear'],
      roastLevel: 'Equipment',
      tastingNotes: ['Pure Hammered Copper', 'Tin-Lined Interior', 'Turned Walnut Handle'],
      variants: {
        grindTypes: ['240ml (2–3 Cups)'],
        bagSizes: ['Standard'],
      },
      stock: 14,
      status: 'active',
      averageRating: 4.7,
      reviewCount: 0,
    },
    {
      name: 'Kyoto Slow-Drip Reserve Concentrate',
      slug: 'kyoto-slow-drip-concentrate',
      description:
        'Ice-water tower extracted drop-by-drop over 14 hours using dark Sumatran and washed Colombian lots. Syrupy liquor flavor ideal for tonic or oat milk pours.',
      origin: 'Cold Extraction Cellar',
      brewStyle: 'cold-brew',
      price: 26.0,
      images: ['/images/products/cold-brew-concentrate.jpg', '/images/products/espresso-blend.jpg'],
      categoryId: catBySlug['cold-brew-concentrates'],
      roastLevel: 'Dark',
      tastingNotes: ['Cacao Nib', 'Molasses', 'Smoked Vanilla'],
      variants: {
        grindTypes: ['Concentrate (1:4 Dilute)'],
        bagSizes: ['250ml', '500ml', '1L'],
      },
      stock: 15,
      status: 'active',
      averageRating: 4.6,
      reviewCount: 0,
    },
    {
      name: 'Kenya AA Kirinyaga Peaberry (Micro-Lot)',
      slug: 'kenya-aa-kirinyaga-peaberry',
      description:
        'Rare single-harvest peaberry micro-lot from Mount Kenya slopes. Bursting with blackcurrant cordial, ruby grapefruit, and sparkling cane sugar finish.',
      origin: 'Kirinyaga County, Kenya',
      brewStyle: 'pour-over',
      price: 29.0,
      images: ['/images/products/single-origin-roast.jpg', '/images/products/pour-over-single-origin.jpg'],
      categoryId: catBySlug['single-origin-beans'],
      roastLevel: 'Light',
      tastingNotes: ['Blackcurrant', 'Blood Orange', 'Cane Sugar'],
      variants: {
        grindTypes: ['Whole Bean', 'Pour-Over'],
        bagSizes: ['250g', '500g'],
      },
      stock: 0,
      status: 'active',
      averageRating: 4.9,
      reviewCount: 1,
    },
  ]);

  const prodBySlug = Object.fromEntries(products.map((p) => [p.slug, p]));

  console.log('Creating product reviews...');
  await Review.create([
    {
      userId: customer._id,
      productId: prodBySlug['bar-nine-velvet-espresso-blend']._id,
      rating: 5,
      comment:
        'Dialed at 18.5g in / 37g out in 28 seconds — thick tiger-striped crema and zero bitterness.',
    },
    {
      userId: secondCustomer._id,
      productId: prodBySlug['bar-nine-velvet-espresso-blend']._id,
      rating: 5,
      comment: 'Incredible toasted hazelnut sweetness, especially with steamed oat milk.',
    },
    {
      userId: customer._id,
      productId: prodBySlug['ethiopia-yirgacheffe-washed-lot-04']._id,
      rating: 5,
      comment: 'Floral jasmine aroma fills the room during bloom. Pure white peach finish.',
    },
    {
      userId: secondCustomer._id,
      productId: prodBySlug['sumatra-mandheling-estate-reserve']._id,
      rating: 5,
      comment: 'Unmatched French press body with rich dark molasses depth.',
    },
    {
      userId: customer._id,
      productId: prodBySlug['guatemala-antigua-nocturne-cold-brew']._id,
      rating: 5,
      comment: 'Velvety over a single large cube—like liquid dark chocolate cherry.',
    },
    {
      userId: secondCustomer._id,
      productId: prodBySlug['borosilicate-brass-framed-french-press']._id,
      rating: 5,
      comment: 'The brass frame and double glass keep the steep at 95°C from start to pour.',
    },
  ]);

  for (const product of products) {
    const revs = await Review.find({ productId: product._id }).lean();
    if (revs.length > 0) {
      const avg =
        Math.round((revs.reduce((s, r) => s + r.rating, 0) / revs.length) * 10) / 10;
      await Product.findByIdAndUpdate(product._id, {
        averageRating: avg,
        reviewCount: revs.length,
      });
    } else {
      await Product.findByIdAndUpdate(product._id, {
        averageRating: 0,
        reviewCount: 0,
      });
    }
  }

  console.log('Creating sample orders...');
  const addr = addresses[0];
  await Order.create([
    {
      userId: customer._id,
      orderNumber: 'TB-2026-104821',
      addressSnapshot: {
        fullName: addr.fullName,
        phone: addr.phone,
        street: addr.street,
        city: addr.city,
        state: addr.state,
        postalCode: addr.postalCode,
        country: addr.country,
      },
      itemsSnapshot: [
        {
          productId: prodBySlug['bar-nine-velvet-espresso-blend']._id,
          name: prodBySlug['bar-nine-velvet-espresso-blend'].name,
          slug: prodBySlug['bar-nine-velvet-espresso-blend'].slug,
          image: prodBySlug['bar-nine-velvet-espresso-blend'].images[0],
          variant: { grindType: 'Whole Bean', bagSize: '500g' },
          quantity: 1,
          unitPrice: 40.7,
          lineTotal: 40.7,
        },
        {
          productId: prodBySlug['ethiopia-yirgacheffe-washed-lot-04']._id,
          name: prodBySlug['ethiopia-yirgacheffe-washed-lot-04'].name,
          slug: prodBySlug['ethiopia-yirgacheffe-washed-lot-04'].slug,
          image: prodBySlug['ethiopia-yirgacheffe-washed-lot-04'].images[0],
          variant: { grindType: 'Pour-Over', bagSize: '250g' },
          quantity: 1,
          unitPrice: 24.5,
          lineTotal: 24.5,
        },
      ],
      subtotal: 65.2,
      tax: 5.22,
      shippingFee: 0,
      totalAmount: 70.42,
      paymentMethod: 'Simulated Card',
      paymentStatus: 'Paid',
      orderStatus: 'Delivered',
      statusHistory: [
        {
          status: 'Placed',
          note: 'Order placed via Simulated Card.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 96),
        },
        {
          status: 'Confirmed',
          note: 'Freshly roasted and packed at Tasting Bar Roastery.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72),
        },
        {
          status: 'Shipped',
          note: 'Dispatched via priority courier.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48),
        },
        {
          status: 'Delivered',
          note: 'Delivered to Indiranagar address.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12),
        },
      ],
    },
    {
      userId: secondCustomer._id,
      orderNumber: 'TB-2026-104905',
      addressSnapshot: {
        fullName: 'Maya Lin',
        phone: '+91 99104 33812',
        street: '28 Hauz Khas Village',
        city: 'New Delhi',
        state: 'Delhi',
        postalCode: '110016',
        country: 'India',
      },
      itemsSnapshot: [
        {
          productId: prodBySlug['borosilicate-brass-framed-french-press']._id,
          name: prodBySlug['borosilicate-brass-framed-french-press'].name,
          slug: prodBySlug['borosilicate-brass-framed-french-press'].slug,
          image: prodBySlug['borosilicate-brass-framed-french-press'].images[0],
          variant: { grindType: '600ml Carafe', bagSize: 'Standard' },
          quantity: 1,
          unitPrice: 64.0,
          lineTotal: 64.0,
        },
      ],
      subtotal: 64.0,
      tax: 5.12,
      shippingFee: 0,
      totalAmount: 69.12,
      paymentMethod: 'Simulated UPI',
      paymentStatus: 'Paid',
      orderStatus: 'Shipped',
      statusHistory: [
        {
          status: 'Placed',
          note: 'Order placed via Simulated UPI.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 36),
        },
        {
          status: 'Confirmed',
          note: 'Inspected and packed for shipment.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
        },
        {
          status: 'Shipped',
          note: 'In transit to New Delhi hub.',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
        },
      ],
    },
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo Customer -> customer@tastingbar.coffee / CoffeeDemo123!');
  console.log('Demo Admin    -> admin@tastingbar.coffee / RoasterAdmin123!');
  return true;
}

export async function ensureSeeded() {
  const seeded = await seedDatabase({ forceReset: false });
  if (seeded) {
    console.log('Database was empty — initial Tasting Bar catalog & demo accounts seeded automatically.');
  }
}
