const PRODUCT_IMAGE_MAP = {
  "Power Bank 10000mAh": "https://upload.wikimedia.org/wikipedia/commons/6/6a/Powerbank_10000mAh.jpg",
  "Power Bank 20000mAh": "https://upload.wikimedia.org/wikipedia/commons/5/5b/Powerbank_20000mAh.jpg"
};

const ALIASES = {
  "power bank 10000mah": ["power bank", "10000mah"],
  "power bank 20000mah": ["power bank", "20000mah"]
};

const KEYWORD_PHOTOS = {
  "green tea": "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=800&auto=format&fit=crop&q=80",
  phone: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80",
  laptop: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80",
  watch: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80"
};

function norm(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function cleanVariantSuffix(s) {
  return s.replace(/\s*-\s*(regular|twin pack|value pack|bulk|pack of \d+)\b/gi, "").trim();
}

function matchesWord(text, kw) {
  const safeKw = kw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
  const regex = new RegExp(`\\b${safeKw}\\b`, "i");
  return regex.test(text);
}

function isReliableUrl(url) {
  if (!url) return false;
  if (url.includes("wikimedia.org") || url.includes("loremflickr.com")) return false;
  return true;
}

function getProductImage(productName, category) {
  console.log(`\nResolving image for: "${productName}"`);
  if (!productName) return "FALLBACK";

  const n = norm(productName);
  const cleanN = norm(cleanVariantSuffix(productName));
  console.log(`  n: "${n}", cleanN: "${cleanN}"`);

  // 1. Exact match
  for (const [key, url] of Object.entries(PRODUCT_IMAGE_MAP)) {
    const normKey = norm(key);
    if ((normKey === n || normKey === cleanN) && isReliableUrl(url)) {
      console.log(`  Matched Step 1: ${key}`);
      return url;
    }
  }

  // 2. Alias match
  for (const [key, tokens] of Object.entries(ALIASES)) {
    if (tokens.some(t => matchesWord(n, t) || matchesWord(cleanN, t))) {
      const mapped = PRODUCT_IMAGE_MAP[key];
      if (isReliableUrl(mapped)) {
        console.log(`  Matched Step 2: ${key}`);
        return mapped;
      }
    }
  }

  // 3. Keyword photo
  for (const [kw, photoUrl] of Object.entries(KEYWORD_PHOTOS)) {
    if ((matchesWord(n, kw) || matchesWord(cleanN, kw)) && isReliableUrl(photoUrl)) {
      console.log(`  Matched Step 3: ${kw}`);
      return photoUrl;
    }
  }

  // 4. Partial key word overlap
  for (const [key, url] of Object.entries(PRODUCT_IMAGE_MAP)) {
    const normKey = norm(key);
    if (normKey.length > 3 && matchesWord(n, normKey) && isReliableUrl(url)) {
      console.log(`  Matched Step 4: ${key}`);
      return url;
    }
  }

  console.log("  No matches, falling back to Category Image");
  return "CATEGORY_FALLBACK";
}

getProductImage("Power Bank 20000mAh - Twin Pack", "Power Banks");
getProductImage("Power Bank 10000mAh - Twin Pack", "Power Banks");
getProductImage("Power Bank 20000mAh - Regular", "Power Banks");
getProductImage("Power Bank 10000mAh - Regular", "Power Banks");
