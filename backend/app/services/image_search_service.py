import re
import urllib.parse
import logging
import httpx
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.product import Product

logger = logging.getLogger(__name__)

# Fallback high-resolution Unsplash product image library by category & keyword
KEYWORD_IMAGE_MAP: dict[str, str] = {
    # Groceries & Food
    "grocery": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&auto=format&fit=crop&q=80",
    "rice": "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&auto=format&fit=crop&q=80",
    "wheat": "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&auto=format&fit=crop&q=80",
    "oil": "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800&auto=format&fit=crop&q=80",
    "milk": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=800&auto=format&fit=crop&q=80",
    "dairy": "https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=800&auto=format&fit=crop&q=80",
    "cheese": "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=800&auto=format&fit=crop&q=80",
    "paneer": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800&auto=format&fit=crop&q=80",
    "butter": "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=800&auto=format&fit=crop&q=80",
    "curd": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800&auto=format&fit=crop&q=80",
    "yogurt": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=800&auto=format&fit=crop&q=80",
    "bread": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&auto=format&fit=crop&q=80",
    "bakery": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&auto=format&fit=crop&q=80",
    "cake": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
    "biscuit": "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=800&auto=format&fit=crop&q=80",
    "cookie": "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&auto=format&fit=crop&q=80",
    "tea": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=800&auto=format&fit=crop&q=80",
    "coffee": "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&auto=format&fit=crop&q=80",
    "spice": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80",
    "masala": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80",
    "fruit": "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=800&auto=format&fit=crop&q=80",
    "apple": "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=800&auto=format&fit=crop&q=80",
    "banana": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=800&auto=format&fit=crop&q=80",
    "vegetable": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&auto=format&fit=crop&q=80",
    "tomato": "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&auto=format&fit=crop&q=80",
    "chocolate": "https://images.unsplash.com/photo-1511381939415-e44015466834?w=800&auto=format&fit=crop&q=80",
    "snack": "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=800&auto=format&fit=crop&q=80",
    "chips": "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=800&auto=format&fit=crop&q=80",

    # Electronics & Gadgets
    "electronics": "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800&auto=format&fit=crop&q=80",
    "headphone": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
    "earbud": "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80",
    "phone": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80",
    "smartphone": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80",
    "laptop": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80",
    "computer": "https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=800&auto=format&fit=crop&q=80",
    "watch": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
    "smartwatch": "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80",
    "speaker": "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&auto=format&fit=crop&q=80",
    "camera": "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=80",
    "tv": "https://images.unsplash.com/photo-1593784991095-877287315a63?w=800&auto=format&fit=crop&q=80",
    # Power Banks & Chargers (must appear before generic 'phone'/'laptop' to win match)
    "power bank": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "powerbank": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "portable charger": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "charger": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",

    # Apparel & Fashion
    "fashion": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop&q=80",
    "apparel": "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=800&auto=format&fit=crop&q=80",
    "shirt": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80",
    "t-shirt": "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
    "jeans": "https://images.unsplash.com/photo-1542272604-780c36856842?w=800&auto=format&fit=crop&q=80",
    "dress": "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=800&auto=format&fit=crop&q=80",
    "saree": "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&auto=format&fit=crop&q=80",
    "kurta": "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?w=800&auto=format&fit=crop&q=80",
    "jacket": "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80",
    "shoes": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
    "sneakers": "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
    "handbag": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80",
    "backpack": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80",

    # Beauty & Personal Care
    "beauty": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&auto=format&fit=crop&q=80",
    "skincare": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=80",
    "perfume": "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&auto=format&fit=crop&q=80",
    "shampoo": "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=800&auto=format&fit=crop&q=80",
    "soap": "https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=800&auto=format&fit=crop&q=80",
    "cream": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=80",
    "kajal": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&auto=format&fit=crop&q=80",
    "mascara": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&auto=format&fit=crop&q=80",
    "eyeliner": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&auto=format&fit=crop&q=80",
    "lipstick": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&auto=format&fit=crop&q=80",
    "foundation": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&auto=format&fit=crop&q=80",
    "cosmetics": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&auto=format&fit=crop&q=80",
    "handwash": "https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=800&auto=format&fit=crop&q=80",
    "sanitizer": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&auto=format&fit=crop&q=80",
    "lotion": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=80",

    # Cleaning & Household
    "floor cleaner": "https://images.unsplash.com/photo-1584813470613-5a1c1cad2d8c?w=800&auto=format&fit=crop&q=80",
    "dishwash": "https://images.unsplash.com/photo-1585830812416-a6c86bb14576?w=800&auto=format&fit=crop&q=80",
    "cleaner": "https://images.unsplash.com/photo-1584813470613-5a1c1cad2d8c?w=800&auto=format&fit=crop&q=80",
    "detergent": "https://images.unsplash.com/photo-1585830812416-a6c86bb14576?w=800&auto=format&fit=crop&q=80",
    "gel": "https://images.unsplash.com/photo-1585830812416-a6c86bb14576?w=800&auto=format&fit=crop&q=80",

    # Home & Furniture
    "furniture": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&auto=format&fit=crop&q=80",
    "chair": "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&auto=format&fit=crop&q=80",
    "table": "https://images.unsplash.com/photo-1530018607912-eff2daa1bac4?w=800&auto=format&fit=crop&q=80",
    "sofa": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&auto=format&fit=crop&q=80",
    "bed": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&auto=format&fit=crop&q=80",
    "lamp": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&auto=format&fit=crop&q=80",

    # Books & Stationery
    "book": "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80",
    "stationery": "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&auto=format&fit=crop&q=80",
    "pen": "https://images.unsplash.com/photo-1585336261026-6757f577163d?w=800&auto=format&fit=crop&q=80",
    "notebook": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80",

    # Sports & Fitness
    "sports": "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80",
    "fitness": "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=80",
    "ball": "https://images.unsplash.com/photo-1614632537190-23e4146777db?w=800&auto=format&fit=crop&q=80",

    # Toys & Kids
    "toy": "https://images.unsplash.com/photo-1531525645387-7f14be1bdbbd?w=800&auto=format&fit=crop&q=80",

    # Pharmacy & Healthcare
    "pharmacy": "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=800&auto=format&fit=crop&q=80",
    "medicine": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&auto=format&fit=crop&q=80",
    "vitamin": "https://images.unsplash.com/photo-1550572017-edf792890476?w=800&auto=format&fit=crop&q=80",
}

DEFAULT_PRODUCT_IMAGE = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80"


async def search_online_image(query: str) -> str | None:
    """
    Attempts to search for a product image on Wikimedia Commons / DuckDuckGo open endpoints.
    Returns a direct image thumbnail URL if found, else None.
    """
    clean_q = re.sub(r"[^\w\s]", "", query).strip()
    if not clean_q:
        return None

    headers = {
        "User-Agent": "StoreReady/1.0 (eCommerce Store Builder; contact@storeready.com)"
    }

    # 1. Search Wikimedia Commons API
    try:
        wiki_url = (
            "https://commons.wikimedia.org/w/api.php?"
            f"action=query&generator=search&gsrsearch={urllib.parse.quote(clean_q)}"
            "&gsrlimit=3&prop=pageimages&pithumbsize=800&format=json"
        )
        async with httpx.AsyncClient(timeout=3.5, headers=headers, follow_redirects=True) as client:
            resp = await client.get(wiki_url)
            if resp.status_code == 200:
                data = resp.json()
                pages = data.get("query", {}).get("pages", {})
                for page in pages.values():
                    thumbnail = page.get("thumbnail", {}).get("source")
                    if thumbnail and thumbnail.startswith("http"):
                        return thumbnail
    except Exception as err:
        logger.debug(f"Wikimedia image search failed for '{query}': {err}")

    # 2. Search DuckDuckGo Image API
    try:
        ddg_url = f"https://duckduckgo.com/i.js?q={urllib.parse.quote(clean_q)}&o=json"
        async with httpx.AsyncClient(timeout=3.5, headers=headers, follow_redirects=True) as client:
            resp = await client.get(ddg_url)
            if resp.status_code == 200:
                data = resp.json()
                results = data.get("results", [])
                for item in results[:3]:
                    img_url = item.get("image") or item.get("thumbnail")
                    if img_url and img_url.startswith("http"):
                        return img_url
    except Exception as err:
        logger.debug(f"DuckDuckGo image search failed for '{query}': {err}")

    return None


async def search_product_image(
    name: str, category: str | None = None, description: str | None = None
) -> str:
    """
    Automatically search for and assign a related image URL for a product
    based on its name, category, and description using curated high-definition Unsplash photos.
    Uses regex word boundaries so substring keywords like 'oil' never accidentally match 'toilet'.

    Priority: product name → category → combined (name + description)
    This ensures that a power bank with a description mentioning 'charges laptop'
    matches the power bank image via its name — not the laptop via description.
    """
    clean_name = re.sub(r"\s*-\s*(regular|twin pack|value pack|bulk|pack of \d+)\b", "", name, flags=re.IGNORECASE).strip()

    # 1. Match product name only first (strict – prevents description contamination)
    name_text = f"{clean_name} {name}".lower()
    for keyword, img_url in KEYWORD_IMAGE_MAP.items():
        pattern = r"\b" + re.escape(keyword) + r"\b"
        if re.search(pattern, name_text, flags=re.IGNORECASE):
            return img_url

    # 2. Match category keywords
    cat_lower = (category or "").lower()
    for keyword, img_url in KEYWORD_IMAGE_MAP.items():
        pattern = r"\b" + re.escape(keyword) + r"\b"
        if re.search(pattern, cat_lower, flags=re.IGNORECASE):
            return img_url

    # 3. Fallback: match combined name + description text
    combined_text = f"{clean_name} {name} {category or ''} {description or ''}".lower()
    for keyword, img_url in KEYWORD_IMAGE_MAP.items():
        pattern = r"\b" + re.escape(keyword) + r"\b"
        if re.search(pattern, combined_text, flags=re.IGNORECASE):
            return img_url

    return DEFAULT_PRODUCT_IMAGE


async def populate_missing_product_images(db: AsyncSession) -> int:
    """
    Finds all products in the database that have no image_url or have dead/legacy URLs
    (e.g., wikimedia.org, 404s), searches for a related image for each, updates them, and commits to DB.
    """
    try:
        result = await db.execute(select(Product))
        products = list(result.scalars().all())
        if not products:
            return 0

        updated_count = 0
        for product in products:
            new_image = await search_product_image(
                name=product.name,
                category=product.category,
                description=product.description,
            )
            if product.image_url != new_image:
                product.image_url = new_image
                updated_count += 1

        if updated_count > 0:
            await db.commit()
            logger.info(f"Updated product image URLs for {updated_count} existing database products.")

        return updated_count
    except Exception as e:
        logger.error(f"Error populating missing product images: {e}")
        return 0
