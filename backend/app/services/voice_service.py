import re
import uuid
from typing import Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.product import Product
from app.models.sales_order import SalesOrder
from app.models.enums import ShipmentStatus
from app.services.product_service import update_product
from app.services.sales_order_service import complete_sales_order

# Intent regex patterns for English and Hindi
UPDATE_STOCK_EN = re.compile(
    r"(?:update|set|change)\s+(?:stock|quantity)\s+(?:of|for)?\s*(.+?)\s+(?:to|is)\s+(\d+)",
    re.IGNORECASE
)
UPDATE_STOCK_EN_ALT = re.compile(
    r"(?:set|update)\s+(.+?)\s+(?:stock|quantity)?\s*(?:to|is)\s+(\d+)",
    re.IGNORECASE
)
UPDATE_STOCK_HI = re.compile(
    r"(.+?)\s+(?:ka|ki)?\s*(?:stock|quantity|matra)?\s*(\d+)\s*(?:kar do|karo|badha do)",
    re.IGNORECASE
)

CONFIRM_ORDER_EN = re.compile(
    r"(?:confirm|approve|complete)\s+(?:order)?\s*([a-f0-9\-]{8,36}|SO-\d+)",
    re.IGNORECASE
)
CONFIRM_ORDER_HI = re.compile(
    r"(?:order)?\s*([a-f0-9\-]{8,36}|SO-\d+)\s*(?:ko)?\s*(?:confirm|approve|complete|karo|kar do)",
    re.IGNORECASE
)

async def parse_and_execute_voice_command(
    db: AsyncSession, tenant_id: uuid.UUID, text: str, user_id: uuid.UUID
) -> Dict[str, Any]:
    text_clean = text.strip()
    
    # 1. Check for UPDATE_STOCK intent (English/Hindi)
    match_stock = UPDATE_STOCK_EN.match(text_clean) or UPDATE_STOCK_EN_ALT.match(text_clean)
    is_hindi = False
    
    if not match_stock:
        match_stock = UPDATE_STOCK_HI.match(text_clean)
        if match_stock:
            is_hindi = True
            
    if match_stock:
        product_query = match_stock.group(1).strip()
        quantity_str = match_stock.group(2).strip()
        quantity = int(quantity_str)
        
        # Look up product by name (fuzzy match)
        stmt = select(Product).where(
            Product.tenant_id == tenant_id,
            Product.name.ilike(f"%{product_query}%")
        )
        res = await db.execute(stmt)
        product = res.scalars().first()
        
        if not product:
            msg = (
                f"उत्पाद '{product_query}' नहीं मिला।"
                if is_hindi
                else f"Product '{product_query}' not found."
            )
            return {
                "intent": "update_stock",
                "success": False,
                "message": msg,
                "entities": {"product_query": product_query, "quantity": quantity}
            }
            
        # Execute stock update
        product.stock_quantity = quantity
        db.add(product)
        await db.commit()
        
        msg = (
            f"उत्पाद '{product.name}' का स्टॉक {quantity} कर दिया गया है।"
            if is_hindi
            else f"Updated stock of '{product.name}' to {quantity} units."
        )
        return {
            "intent": "update_stock",
            "success": True,
            "message": msg,
            "entities": {
                "product_id": str(product.id),
                "product_name": product.name,
                "quantity": quantity
            }
        }
        
    # 2. Check for CONFIRM_ORDER intent (English/Hindi)
    match_order = CONFIRM_ORDER_EN.match(text_clean)
    if not match_order:
        match_order = CONFIRM_ORDER_HI.match(text_clean)
        if match_order:
            is_hindi = True
            
    if match_order:
        order_query = match_order.group(1).strip().upper()
        
        # Look up sales order
        stmt = select(SalesOrder).where(
            SalesOrder.tenant_id == tenant_id,
            (SalesOrder.order_number == order_query) | (SalesOrder.id == order_query if len(order_query) > 10 else False)
        )
        res = await db.execute(stmt)
        order = res.scalars().first()
        
        if not order:
            msg = (
                f"ऑर्डर '{order_query}' नहीं मिला।"
                if is_hindi
                else f"Order '{order_query}' not found."
            )
            return {
                "intent": "confirm_order",
                "success": False,
                "message": msg,
                "entities": {"order_query": order_query}
            }
            
        # Execute order completion
        try:
            await complete_sales_order(db, tenant_id, order.id, user_id)
            msg = (
                f"ऑर्डर '{order.order_number}' को सफलतापूर्वक कन्फर्म कर दिया गया है।"
                if is_hindi
                else f"Order '{order.order_number}' confirmed and completed successfully."
            )
            return {
                "intent": "confirm_order",
                "success": True,
                "message": msg,
                "entities": {"order_id": str(order.id), "order_number": order.order_number}
            }
        except Exception as e:
            msg = (
                f"ऑर्डर कन्फर्म करने में त्रुटि: {str(e)}"
                if is_hindi
                else f"Failed to confirm order: {str(e)}"
            )
            return {
                "intent": "confirm_order",
                "success": False,
                "message": msg,
                "entities": {"order_id": str(order.id)}
            }
            
    # 3. Unknown intent
    msg = (
        "आदेश समझ नहीं आया। कृपया 'update stock of [product] to [number]' या 'confirm order [number]' बोलें।"
        if "क" in text or "स" in text or "ा" in text
        else "Command not recognized. Try saying 'update stock of [product] to [number]' or 'confirm order [number]'."
    )
    return {
        "intent": "unknown",
        "success": False,
        "message": msg,
        "entities": {}
    }
