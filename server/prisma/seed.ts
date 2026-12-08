import { PrismaClient, RoleName, ProductBadge, DiscountType, OrderStatus, PaymentStatus, PaymentProvider, PaymentAttemptStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const COLOR_HEX: Record<string, string> = {
  Black: '#141412',
  Silver: '#C4C7CC',
  Gold: '#C9A96E',
  Camel: '#C19A6B',
  Navy: '#1B2845',
  Cognac: '#8B4513',
  Tan: '#C69C6D',
  'Navy/Gold': '#24355A',
  Burgundy: '#6B1D2C',
  Sage: '#7A8C78',
  Sand: '#D8C7AE',
  Olive: '#556142',
  White: '#F4F2EC',
  'Forest Green': '#1E3F2B',
  Ecru: '#ECE4D4',
  Charcoal: '#363636',
  Rust: '#8E412E',
  'White/Black': '#E8E6E1',
  'All Black': '#111111',
  'Neon Yellow': '#D8E344',
  Standard: '#C9A96E'
};

const CATEGORIES = [
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Swiss horology, hand-rolled silk accents, and full-grain small leather goods.',
    imageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=85',
    displayOrder: 1
  },
  {
    name: 'Apparel',
    slug: 'apparel',
    description: 'Architectural cashmere outerwear, Italian linen tailoring, and extra-fine merino knitwear.',
    imageUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
    displayOrder: 2
  },
  {
    name: 'Fragrance',
    slug: 'fragrance',
    description: 'Small-batch haute parfumerie distilled from rare woods, vetiver, and Iranian saffron.',
    imageUrl: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85',
    displayOrder: 3
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    description: 'Goodyear-welted calfskin dress shoes and carbon-plated luxury athletic silhouettes.',
    imageUrl: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=85',
    displayOrder: 4
  },
  {
    name: 'Wellness',
    slug: 'wellness',
    description: 'Botanical skincare serums and hand-poured essential oil home rituals.',
    imageUrl: 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=900&q=85',
    displayOrder: 5
  }
];

interface SeedProduct {
  name: string;
  slug: string;
  brand: string;
  skuPrefix: string;
  categorySlug: string;
  price: number;
  compareAtPrice?: number;
  badge?: ProductBadge;
  isFeatured: boolean;
  isTrending: boolean;
  shortDescription: string;
  description: string;
  images: { url: string; altText: string }[];
  sizes: string[];
  colors: string[];
  stockPerVariant: number;
}

const PRODUCTS: SeedProduct[] = [
  {
    name: 'Midnight Chronograph',
    slug: 'midnight-chronograph',
    brand: 'AUREL',
    skuPrefix: 'AUR-MCH',
    categorySlug: 'accessories',
    price: 549,
    compareAtPrice: 699,
    badge: ProductBadge.SALE,
    isFeatured: true,
    isTrending: true,
    shortDescription: 'Swiss-movement chronograph with sapphire crystal and hand-stitched leather strap.',
    description:
      'Swiss-movement timepiece with anti-reflective domed sapphire crystal glass, brushed champagne bezel, and full-grain genuine alligator-embossed leather strap. Water resistant to 50m with 5-year atelier warranty.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=85',
        altText: 'Midnight Chronograph front studio angle'
      },
      {
        url: 'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=85',
        altText: 'Midnight Chronograph dial close-up'
      }
    ],
    sizes: ['38mm', '40mm', '42mm'],
    colors: ['Black', 'Silver', 'Gold'],
    stockPerVariant: 12
  },
  {
    name: 'Cashmere Overcoat',
    slug: 'cashmere-overcoat',
    brand: 'MAISON',
    skuPrefix: 'MAI-CSH',
    categorySlug: 'apparel',
    price: 899,
    badge: ProductBadge.NEW,
    isFeatured: true,
    isTrending: true,
    shortDescription: 'Pure Mongolian cashmere blend overcoat with tailored structured shoulders.',
    description:
      'Pure cashmere blend overcoat tailored with structured shoulders, peak lapels, horn buttons, and full Bemberg cupro lining. Finished by hand in our atelier. Dry clean only.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
        altText: 'Cashmere Overcoat editorial view'
      },
      {
        url: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=900&q=85',
        altText: 'Cashmere Overcoat fabric detail'
      }
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Camel', 'Black', 'Navy'],
    stockPerVariant: 8
  },
  {
    name: 'Vetiver Noir Eau de Parfum',
    slug: 'vetiver-noir-eau-de-parfum',
    brand: 'BOISÉ',
    skuPrefix: 'BOI-VTN',
    categorySlug: 'fragrance',
    price: 285,
    isFeatured: true,
    isTrending: true,
    shortDescription: 'Deep woody haute parfumerie with bergamot, smoky Haitian vetiver, and amber.',
    description:
      'A deep woody fragrance composed with cold-pressed Calabrian bergamot top notes, a smoky heart of Haitian vetiver and aged patchouli, resting on warm ambergris and cedarwood.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85',
        altText: 'Vetiver Noir Eau de Parfum bottle'
      },
      {
        url: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85',
        altText: 'Vetiver Noir studio composition'
      }
    ],
    sizes: ['50ml', '100ml'],
    colors: ['Standard'],
    stockPerVariant: 18
  },
  {
    name: 'Oxford Derby Shoes',
    slug: 'oxford-derby-shoes',
    brand: 'BROGUES CO.',
    skuPrefix: 'BRG-OXD',
    categorySlug: 'footwear',
    price: 445,
    compareAtPrice: 580,
    badge: ProductBadge.SALE,
    isFeatured: true,
    isTrending: false,
    shortDescription: 'Handcrafted Goodyear-welted derby shoes in full-grain French calfskin.',
    description:
      'Handcrafted Goodyear-welted derby shoes cut from full-grain French box calfskin leather. Built on an anatomical last with oak-bark tanned leather outsole and discreet rubber heel insert.',
    images: [
      {
        url: '/images/oxford-derby.jpg',
        altText: 'Oxford Derby Shoes studio profile'
      },
      {
        url: 'https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=900&q=85',
        altText: 'Oxford Derby Shoes craftsmanship detail'
      }
    ],
    sizes: ['7', '8', '9', '10', '11'],
    colors: ['Cognac', 'Black', 'Tan'],
    stockPerVariant: 6
  },
  {
    name: 'Silk Pocket Square Set',
    slug: 'silk-pocket-square-set',
    brand: 'AUREL',
    skuPrefix: 'AUR-SPQ',
    categorySlug: 'accessories',
    price: 89,
    badge: ProductBadge.NEW,
    isFeatured: false,
    isTrending: false,
    shortDescription: 'Trio of hand-rolled 100% Como mulberry silk pocket squares.',
    description:
      'Set of 3 hand-rolled pocket squares woven from 18-momme Como mulberry silk in complementary architectural tones. Presented in a debossed linen keepsake box.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85',
        altText: 'Silk Pocket Square Set folded'
      },
      {
        url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=85',
        altText: 'Silk Pocket Square styled in lapel'
      }
    ],
    sizes: ['One Size'],
    colors: ['Navy/Gold', 'Burgundy', 'Sage'],
    stockPerVariant: 20
  },
  {
    name: 'Linen Blazer',
    slug: 'linen-blazer',
    brand: 'MAISON',
    skuPrefix: 'MAI-LNB',
    categorySlug: 'apparel',
    price: 395,
    isFeatured: false,
    isTrending: true,
    shortDescription: 'Unlined Belgian linen blazer in a relaxed Mediterranean drape.',
    description:
      'Unlined single-breasted blazer tailored from breathable Belgian flax linen in a contemporary relaxed cut. Features patch pockets, mother-of-pearl buttons, and natural horn cuffs.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=85',
        altText: 'Linen Blazer tailored view'
      },
      {
        url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=85',
        altText: 'Linen Blazer styling detail'
      }
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Sand', 'Navy', 'Olive'],
    stockPerVariant: 9
  },
  {
    name: 'Rose Absolute Candle',
    slug: 'rose-absolute-candle',
    brand: 'ATELIER',
    skuPrefix: 'ATL-RAC',
    categorySlug: 'wellness',
    price: 78,
    badge: ProductBadge.NEW,
    isFeatured: true,
    isTrending: true,
    shortDescription: '100-hour hand-poured botanical wax candle with Grasse rose absolute & sandalwood.',
    description:
      'Hand-poured botanical soy and beeswax blend offering a clean 100-hour burn. Infused with pure Grasse rose absolute, Mysore sandalwood, and subtle smoked cedar in a reusable stoneware vessel.',
    images: [
      {
        url: '/images/rose-candle.jpg',
        altText: 'Rose Absolute Candle studio shot'
      },
      {
        url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=85',
        altText: 'Rose Absolute Candle stoneware detail'
      }
    ],
    sizes: ['220g', '450g'],
    colors: ['Black', 'White'],
    stockPerVariant: 24
  },
  {
    name: 'Leather Card Holder',
    slug: 'leather-card-holder',
    brand: 'BROGUES CO.',
    skuPrefix: 'BRG-LCH',
    categorySlug: 'accessories',
    price: 95,
    compareAtPrice: 140,
    badge: ProductBadge.SALE,
    isFeatured: false,
    isTrending: false,
    shortDescription: 'Slim vegetable-tanned full-grain card holder with 6 slots and center bill pocket.',
    description:
      'Slim architectural card holder crafted from Italian vegetable-tanned full-grain calfskin. Features 6 hand-creased card slots, waxed linen saddle stitching, and a central folded-note pocket that develops a rich patina.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=85',
        altText: 'Leather Card Holder front view'
      },
      {
        url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',
        altText: 'Leather craft texture close-up'
      }
    ],
    sizes: ['One Size'],
    colors: ['Black', 'Cognac', 'Forest Green'],
    stockPerVariant: 16
  },
  {
    name: 'Merino Roll-neck',
    slug: 'merino-roll-neck',
    brand: 'MAISON',
    skuPrefix: 'MAI-MRN',
    categorySlug: 'apparel',
    price: 225,
    isFeatured: false,
    isTrending: false,
    shortDescription: 'Extra-fine 19.5-micron Australian merino wool roll-neck in a sculpted fit.',
    description:
      'Knitted from extra-fine 19.5-micron Australian merino wool in a fine 12-gauge jersey stitch. Naturally temperature-regulating, breathable, and engineered for effortless layering under tailored outerwear.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85',
        altText: 'Merino Roll-neck editorial view'
      },
      {
        url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=85',
        altText: 'Merino wool knit detail'
      }
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Ecru', 'Charcoal', 'Rust'],
    stockPerVariant: 11
  },
  {
    name: 'Oud & Saffron Extrait',
    slug: 'oud-and-saffron',
    brand: 'BOISÉ',
    skuPrefix: 'BOI-ODS',
    categorySlug: 'fragrance',
    price: 390,
    badge: ProductBadge.LIMITED,
    isFeatured: true,
    isTrending: true,
    shortDescription: 'Opulent extrait de parfum uniting aged Cambodian oud with Khorasan saffron.',
    description:
      'An opulent 30% extrait de parfum uniting rare resinous oud wood with hand-harvested Khorasan saffron, dark rose Damascena, and smoked labdanum. Extraordinarily tenacious and unmistakable.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=85',
        altText: 'Oud & Saffron Extrait glass flacon'
      },
      {
        url: 'https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=900&q=85',
        altText: 'Oud & Saffron warm light angle'
      }
    ],
    sizes: ['30ml', '50ml'],
    colors: ['Standard'],
    stockPerVariant: 4
  },
  {
    name: 'Apex Carbon Runner',
    slug: 'running-sneakers',
    brand: 'APEX',
    skuPrefix: 'APX-CRB',
    categorySlug: 'footwear',
    price: 180,
    compareAtPrice: 220,
    badge: ProductBadge.SALE,
    isFeatured: false,
    isTrending: true,
    shortDescription: 'Performance luxury sneaker with full-length carbon plate and engineered knit upper.',
    description:
      'Engineered performance sneaker pairing a full-length carbon fiber propulsion plate with supercritical nitrogen-infused foam midsole and featherweight monofilament breathable knit upper.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',
        altText: 'Apex Carbon Runner side profile'
      },
      {
        url: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=900&q=85',
        altText: 'Apex Carbon Runner sole geometry'
      }
    ],
    sizes: ['7', '8', '9', '10', '11'],
    colors: ['White/Black', 'All Black'],
    stockPerVariant: 14
  },
  {
    name: 'Bioactive Facial Serum',
    slug: 'facial-serum',
    brand: 'ATELIER',
    skuPrefix: 'ATL-BFS',
    categorySlug: 'wellness',
    price: 145,
    isFeatured: false,
    isTrending: false,
    shortDescription: 'Clinical 15% stabilized Vitamin C + 5% Niacinamide brightening elixir.',
    description:
      'Dermatologist-formulated bioactive Vitamin C, 5% Niacinamide, and ferulic acid concentrate housed in UV-protective amber glass. Restores radiance and evens skin tone within 4 weeks.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=85',
        altText: 'Bioactive Facial Serum dropper bottle'
      },
      {
        url: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=900&q=85',
        altText: 'Bioactive Facial Serum botanical ritual'
      }
    ],
    sizes: ['30ml', '50ml'],
    colors: ['Standard'],
    stockPerVariant: 3
  }
];

async function main() {
  console.log('[SEED] Starting LUXE Store PostgreSQL seed...');

  console.log('[SEED] 1/4 Upserting roles, users, and addresses...');
  // 1. Roles
  const [customerRole, adminRole, staffRole] = await Promise.all([
    prisma.role.upsert({
      where: { name: RoleName.CUSTOMER },
      update: {},
      create: { name: RoleName.CUSTOMER, description: 'Standard LUXE Store customer' }
    }),
    prisma.role.upsert({
      where: { name: RoleName.ADMIN },
      update: {},
      create: { name: RoleName.ADMIN, description: 'Full platform administrator' }
    }),
    prisma.role.upsert({
      where: { name: RoleName.STAFF },
      update: {},
      create: { name: RoleName.STAFF, description: 'Catalog and fulfillment staff' }
    })
  ]);
  void staffRole;

  // 2. Demo Admin & Customer Users (parallel bcrypt + parallel upsert)
  const [adminPasswordHash, customerPasswordHash] = await Promise.all([
    bcrypt.hash('Admin@Luxe2026!', 12),
    bcrypt.hash('Luxe@2026!', 12)
  ]);

  const [adminUser, customerUser, secondCustomer] = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@luxestore.com' },
      update: {},
      create: {
        email: 'admin@luxestore.com',
        passwordHash: adminPasswordHash,
        firstName: 'Sabeeh',
        lastName: 'Ahsan',
        phone: '+91 98100 00001',
        roleId: adminRole.id
      }
    }),
    prisma.user.upsert({
      where: { email: 'arjun@luxestore.com' },
      update: {},
      create: {
        email: 'arjun@luxestore.com',
        passwordHash: customerPasswordHash,
        firstName: 'Arjun',
        lastName: 'Mehta',
        phone: '+91 98200 11223',
        roleId: customerRole.id
      }
    }),
    prisma.user.upsert({
      where: { email: 'ananya@luxestore.com' },
      update: {},
      create: {
        email: 'ananya@luxestore.com',
        passwordHash: customerPasswordHash,
        firstName: 'Ananya',
        lastName: 'Kapoor',
        phone: '+91 98200 44556',
        roleId: customerRole.id
      }
    })
  ]);

  // 3. Addresses for demo customer
  const existingAddresses = await prisma.address.count({ where: { userId: customerUser.id } });
  if (existingAddresses === 0) {
    await prisma.address.createMany({
      data: [
        {
          userId: customerUser.id,
          label: 'Residence',
          fullName: 'Arjun Mehta',
          phone: '+91 98200 11223',
          line1: '14B Altamount Road, Cumballa Hill',
          line2: 'Near Imperial Residency',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400026',
          country: 'India',
          isDefault: true
        },
        {
          userId: customerUser.id,
          label: 'Atelier Office',
          fullName: 'Arjun Mehta',
          phone: '+91 98200 11223',
          line1: 'One BKC, Tower C, Floor 9',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400051',
          country: 'India',
          isDefault: false
        }
      ]
    });
  }

  console.log('[SEED] 2/4 Upserting categories...');
  // 4. Categories (parallel)
  const categoryRecords = await Promise.all(
    CATEGORIES.map((cat) =>
      prisma.category.upsert({
        where: { slug: cat.slug },
        update: {
          name: cat.name,
          description: cat.description,
          imageUrl: cat.imageUrl,
          displayOrder: cat.displayOrder
        },
        create: cat
      })
    )
  );
  const categoryMap = new Map<string, string>(categoryRecords.map((c) => [c.slug, c.id]));

  console.log('[SEED] 3/4 Upserting 12 products, variants, and inventory (batched)...');
  // 5. Products, Images, Variants & Inventory (batched to avoid remote RTT latency)
  const productRecords = await Promise.all(
    PRODUCTS.map((item) => {
      const categoryId = categoryMap.get(item.categorySlug)!;
      return prisma.product.upsert({
        where: { slug: item.slug },
        update: {
          name: item.name,
          brand: item.brand,
          shortDescription: item.shortDescription,
          description: item.description,
          price: item.price,
          compareAtPrice: item.compareAtPrice ?? null,
          badge: item.badge ?? null,
          isFeatured: item.isFeatured,
          isTrending: item.isTrending,
          categoryId
        },
        create: {
          name: item.name,
          slug: item.slug,
          brand: item.brand,
          skuPrefix: item.skuPrefix,
          shortDescription: item.shortDescription,
          description: item.description,
          price: item.price,
          compareAtPrice: item.compareAtPrice ?? null,
          badge: item.badge ?? null,
          isFeatured: item.isFeatured,
          isTrending: item.isTrending,
          categoryId
        }
      });
    })
  );

  const productBySlug = new Map(productRecords.map((p) => [p.slug, p]));

  // Batch insert images for products that have none yet
  const existingImages = await prisma.productImage.findMany({ select: { productId: true }, distinct: ['productId'] });
  const productsWithImages = new Set(existingImages.map((i) => i.productId));
  const imagesToCreate = PRODUCTS.flatMap((item) => {
    const product = productBySlug.get(item.slug)!;
    if (productsWithImages.has(product.id)) return [];
    return item.images.map((img, idx) => ({
      productId: product.id,
      url: img.url,
      altText: img.altText,
      sortOrder: idx,
      isPrimary: idx === 0
    }));
  });
  if (imagesToCreate.length > 0) {
    await prisma.productImage.createMany({ data: imagesToCreate });
  }

  // Batch insert all variants in 1 query
  const variantsToCreate = PRODUCTS.flatMap((item) => {
    const product = productBySlug.get(item.slug)!;
    return item.sizes.flatMap((size) =>
      item.colors.map((color) => {
        const cleanSize = size.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const cleanColor = color.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
        return {
          productId: product.id,
          sku: `${item.skuPrefix}-${cleanSize}-${cleanColor}`,
          size,
          color,
          colorHex: COLOR_HEX[color] ?? '#C9A96E'
        };
      })
    );
  });
  await prisma.productVariant.createMany({ data: variantsToCreate, skipDuplicates: true });

  // Fetch all variants and batch insert missing inventory rows in 1 query
  const allVariants = await prisma.productVariant.findMany({
    orderBy: { createdAt: 'asc' }
  });
  const stockByProductId = new Map(
    PRODUCTS.map((item) => [productBySlug.get(item.slug)!.id, item.stockPerVariant])
  );
  await prisma.inventory.createMany({
    data: allVariants.map((v) => ({
      variantId: v.id,
      quantity: stockByProductId.get(v.productId) ?? 10,
      reserved: 0,
      lowStockThreshold: 5
    })),
    skipDuplicates: true
  });

  const seededProducts = PRODUCTS.map((item) => {
    const product = productBySlug.get(item.slug)!;
    const firstVar = allVariants.find((v) => v.productId === product.id)!;
    return {
      id: product.id,
      slug: product.slug,
      firstVariantId: firstVar.id,
      price: item.price,
      name: item.name,
      brand: item.brand,
      imageUrl: item.images[0].url,
      sku: firstVar.sku,
      size: firstVar.size,
      color: firstVar.color
    };
  });

  console.log('[SEED] 4/4 Upserting coupons, reviews, and sample orders...');

  // 6. Coupons
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  await Promise.all([
    prisma.coupon.upsert({
      where: { code: 'LUXE10' },
      update: {},
      create: {
        code: 'LUXE10',
        description: '10% privilege savings on orders ₹300+',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 10,
        minOrderAmount: 300,
        maxDiscountAmount: 250,
        usageLimit: 500,
        expiresAt: nextYear,
        isActive: true
      }
    }),
    prisma.coupon.upsert({
      where: { code: 'WELCOME150' },
      update: {},
      create: {
        code: 'WELCOME150',
        description: 'Flat ₹150 welcome privilege on orders ₹500+',
        discountType: DiscountType.FIXED,
        discountValue: 150,
        minOrderAmount: 500,
        usageLimit: 1000,
        expiresAt: nextYear,
        isActive: true
      }
    }),
    prisma.coupon.upsert({
      where: { code: 'ATELIER20' },
      update: {},
      create: {
        code: 'ATELIER20',
        description: '20% private salon discount on orders ₹1000+',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 20,
        minOrderAmount: 1000,
        maxDiscountAmount: 500,
        usageLimit: 100,
        expiresAt: nextYear,
        isActive: true
      }
    })
  ]);

  // 7. Authentic Reviews & Recomputed Ratings
  const sampleReviews = [
    {
      slug: 'midnight-chronograph',
      userId: customerUser.id,
      rating: 5,
      title: 'Refined weight and crystal clarity',
      comment: 'The champagne bezel catches evening light subtly without feeling ostentatious. Leather strap softened within two wears.',
      isVerifiedPurchase: true
    },
    {
      slug: 'midnight-chronograph',
      userId: secondCustomer.id,
      rating: 5,
      title: 'Timeless gift presentation',
      comment: 'Arrived in a matte obsidian presentation box with serial certificate. Exceeded expectations.',
      isVerifiedPurchase: true
    },
    {
      slug: 'cashmere-overcoat',
      userId: customerUser.id,
      rating: 5,
      title: 'Impeccable drape and warmth',
      comment: 'Tailoring across the shoulders is sharp yet effortless over knitwear. Truly heirloom quality cashmere.',
      isVerifiedPurchase: true
    },
    {
      slug: 'vetiver-noir-eau-de-parfum',
      userId: secondCustomer.id,
      rating: 5,
      title: 'Signature evening scent',
      comment: 'Opens brisk and citrusy before settling into a dry, smoky vetiver that lasts 10+ hours.',
      isVerifiedPurchase: true
    },
    {
      slug: 'oxford-derby-shoes',
      userId: customerUser.id,
      rating: 4,
      title: 'Substantial Goodyear-welted build',
      comment: 'Rich cognac calfskin with clean stitching. Recommend half a day to break in the oak leather sole.',
      isVerifiedPurchase: true
    },
    {
      slug: 'oud-and-saffron',
      userId: secondCustomer.id,
      rating: 5,
      title: 'Unforgettable extrait longevity',
      comment: 'Two sprays fill the evening air with warm saffron and smooth oud without sharp synthetic edges.',
      isVerifiedPurchase: true
    },
    {
      slug: 'rose-absolute-candle',
      userId: customerUser.id,
      rating: 5,
      title: 'Fills the living room effortlessly',
      comment: 'Natural rose and warm sandalwood with zero soot. The matte stoneware vessel looks sculptural on our console.',
      isVerifiedPurchase: true
    }
  ];

  await prisma.review.createMany({
    data: sampleReviews.flatMap((rev) => {
      const prod = seededProducts.find((p) => p.slug === rev.slug);
      if (!prod) return [];
      return [
        {
          productId: prod.id,
          userId: rev.userId,
          rating: rev.rating,
          title: rev.title,
          comment: rev.comment,
          isVerifiedPurchase: rev.isVerifiedPurchase,
          isApproved: true
        }
      ];
    }),
    skipDuplicates: true
  });

  // Sync product ratingAvg & reviewCount in parallel
  const reviewAggs = await prisma.review.groupBy({
    by: ['productId'],
    where: { isApproved: true },
    _avg: { rating: true },
    _count: { id: true }
  });
  const aggByProduct = new Map(reviewAggs.map((a) => [a.productId, a]));

  await Promise.all(
    seededProducts.map((prod) => {
      const agg = aggByProduct.get(prod.id);
      return prisma.product.update({
        where: { id: prod.id },
        data: {
          ratingAvg: agg?._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 4.7,
          reviewCount: agg?._count.id ?? 0
        }
      });
    })
  );

  // 8. Seed historical orders for genuine analytics in Admin Dashboard & Order History
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && seededProducts.length >= 6) {
    const now = Date.now();
    const dayMs = 86_400_000;
    const historicalSpecs = [
      {
        orderNumber: 'LX-2026-1001',
        userId: customerUser.id,
        status: OrderStatus.DELIVERED,
        paymentStatus: PaymentStatus.PAID,
        daysAgo: 18,
        items: [seededProducts[0], seededProducts[6]]
      },
      {
        orderNumber: 'LX-2026-1002',
        userId: secondCustomer.id,
        status: OrderStatus.DELIVERED,
        paymentStatus: PaymentStatus.PAID,
        daysAgo: 12,
        items: [seededProducts[1]]
      },
      {
        orderNumber: 'LX-2026-1003',
        userId: customerUser.id,
        status: OrderStatus.SHIPPED,
        paymentStatus: PaymentStatus.PAID,
        daysAgo: 5,
        items: [seededProducts[2], seededProducts[3]]
      },
      {
        orderNumber: 'LX-2026-1004',
        userId: secondCustomer.id,
        status: OrderStatus.PROCESSING,
        paymentStatus: PaymentStatus.PAID,
        daysAgo: 2,
        items: [seededProducts[9], seededProducts[11]]
      }
    ];

    await Promise.all(
      historicalSpecs.map((spec) => {
        const subtotal = spec.items.reduce((sum, p) => sum + p.price, 0);
        const shippingAmount = subtotal >= 500 ? 0 : 99;
        const taxAmount = Number((subtotal * 0.18).toFixed(2));
        const totalAmount = Number((subtotal + shippingAmount + taxAmount).toFixed(2));
        const createdAt = new Date(now - spec.daysAgo * dayMs);

        return prisma.order.create({
          data: {
            orderNumber: spec.orderNumber,
            userId: spec.userId,
            status: spec.status,
            paymentStatus: spec.paymentStatus,
            subtotal,
            discountAmount: 0,
            taxAmount,
            shippingAmount,
            totalAmount,
            trackingNumber:
              spec.status === OrderStatus.SHIPPED || spec.status === OrderStatus.DELIVERED
                ? `BLUEDART-${spec.orderNumber}`
                : null,
            shippingAddress: {
              fullName: spec.userId === customerUser.id ? 'Arjun Mehta' : 'Ananya Kapoor',
              phone: '+91 98200 11223',
              line1: '14B Altamount Road, Cumballa Hill',
              city: 'Mumbai',
              state: 'Maharashtra',
              postalCode: '400026',
              country: 'India'
            },
            createdAt,
            items: {
              create: spec.items.map((p) => ({
                productId: p.id,
                variantId: p.firstVariantId,
                productName: p.name,
                brand: p.brand,
                sku: p.sku,
                size: p.size,
                color: p.color,
                imageUrl: p.imageUrl,
                unitPrice: p.price,
                quantity: 1,
                lineTotal: p.price
              }))
            },
            payments: {
              create: {
                provider: PaymentProvider.RAZORPAY,
                providerOrderId: `order_${spec.orderNumber.replace(/-/g, '')}`,
                providerPaymentId: `pay_${spec.orderNumber.replace(/-/g, '')}`,
                amount: totalAmount,
                currency: 'INR',
                status: PaymentAttemptStatus.CAPTURED
              }
            }
          }
        });
      })
    );
  }

  console.log(`[SEED] Complete! Admin: ${adminUser.email} | Customer: ${customerUser.email} | Products: ${seededProducts.length}`);
}

main()
  .catch((e) => {
    console.error('[SEED] Failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
