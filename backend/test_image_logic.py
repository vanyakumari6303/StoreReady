import asyncio
import re

KEYWORD_IMAGE_MAP = {
    "power bank": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "powerbank": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "charger": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "phone": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80",
    "laptop": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80",
    "watch": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
}

DEFAULT = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80"

async def search_product_image(name, category=None, description=None):
    clean_name = re.sub(r"\s*-\s*(regular|twin pack|value pack|bulk|pack of \d+)\b", "", name, flags=re.IGNORECASE).strip()

    # 1. Match product name only
    name_text = f"{clean_name} {name}".lower()
    for keyword, img_url in KEYWORD_IMAGE_MAP.items():
        pattern = r"\b" + re.escape(keyword) + r"\b"
        if re.search(pattern, name_text, flags=re.IGNORECASE):
            print(f"  [Name match] '{keyword}' => {img_url}")
            return img_url

    # 2. Category
    cat_lower = (category or "").lower()
    for keyword, img_url in KEYWORD_IMAGE_MAP.items():
        pattern = r"\b" + re.escape(keyword) + r"\b"
        if re.search(pattern, cat_lower, flags=re.IGNORECASE):
            print(f"  [Cat match] '{keyword}' => {img_url}")
            return img_url

    # 3. Combined
    combined_text = f"{clean_name} {name} {category or ''} {description or ''}".lower()
    for keyword, img_url in KEYWORD_IMAGE_MAP.items():
        pattern = r"\b" + re.escape(keyword) + r"\b"
        if re.search(pattern, combined_text, flags=re.IGNORECASE):
            print(f"  [Combined match] '{keyword}' => {img_url}")
            return img_url

    return DEFAULT

async def main():
    tests = [
        ("Power Bank 20000mAh - Twin Pack", "Power Banks", "Charges phones, tablets, and laptops"),
        ("Power Bank 10000mAh - Regular", "Power Banks", "Portable charger for everyday use"),
        ("Wireless Mouse - Twin Pack", "Laptop Accessories", "Works with any laptop"),
        ("Laptop Sleeve - Twin Pack", "Laptop Accessories", "Protective case for your laptop"),
    ]
    for name, cat, desc in tests:
        print(f"\nProduct: {name}")
        result = await search_product_image(name, cat, desc)
        print(f"  => {result}")

asyncio.run(main())
