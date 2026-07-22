import asyncio
import traceback

async def test_cart():
    from app.database.session import engine
    from app.models.tenant import Tenant
    from app.models.user import User
    from app.models.cart import Cart
    from app.models.cart_item import CartItem
    from sqlalchemy import select
    from sqlalchemy.ext.asyncio import AsyncSession
    from sqlalchemy.orm import selectinload
    import uuid

    TENANT_ID = uuid.UUID('8303a754-6e17-4bc7-b0f8-261ee7d25dd5')
    CUSTOMER_ID = uuid.UUID('8a205d04-c6d1-4a11-a89f-d5afecbd460b')

    async with AsyncSession(engine) as db:
        try:
            print("Testing cart creation...")
            res = await db.execute(
                select(Cart)
                .where(Cart.tenant_id == TENANT_ID, Cart.customer_id == CUSTOMER_ID)
                .options(selectinload(Cart.items).selectinload(CartItem.product))
            )
            cart = res.scalar_one_or_none()
            if not cart:
                print("No cart found, creating...")
                cart = Cart(tenant_id=TENANT_ID, customer_id=CUSTOMER_ID)
                db.add(cart)
                await db.commit()
                print(f"Cart created: {cart.id}")
            else:
                print(f"Cart found: {cart.id}, items: {len(cart.items)}")
        except Exception as e:
            traceback.print_exc()
            await db.rollback()

asyncio.run(test_cart())
