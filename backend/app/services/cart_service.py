import uuid
from decimal import Decimal
from typing import Any
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.cart import Cart
from app.models.cart_item import CartItem
from app.models.product import Product
from app.schemas.cart import CartItemCreate, CartItemUpdate, CartOut, CartItemOut, CheckoutRequest, CheckoutResponse
from app.schemas.sales_order import SalesOrderCreate, SalesOrderItemCreate
from app.services.sales_order_service import create_sales_order, complete_sales_order
from app.models.sales_order import SalesOrder
from app.models.enums import SalesOrderStatus


async def _get_or_create_cart(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID) -> Cart:
    result = await db.execute(
        select(Cart)
        .where(Cart.tenant_id == tenant_id, Cart.user_id == user_id)
        .options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    cart = result.scalar_one_or_none()
    if not cart:
        cart = Cart(tenant_id=tenant_id, user_id=user_id)
        db.add(cart)
        await db.commit()
        result = await db.execute(
            select(Cart)
            .where(Cart.id == cart.id)
            .options(selectinload(Cart.items).selectinload(CartItem.product))
        )
        cart = result.scalar_one()
    return cart


def _build_cart_out(cart: Cart, tax_amount: Decimal = Decimal("0.00"), discount_amount: Decimal = Decimal("0.00")) -> CartOut:
    items_out = []
    subtotal = Decimal("0.00")
    total_items = 0

    for item in cart.items:
        unit_price = Decimal(str(item.product.price)) if item.product.price else Decimal("0.00")
        line_total = Decimal(str(item.quantity)) * unit_price
        
        items_out.append(CartItemOut(
            id=item.id,
            product_id=item.product_id,
            product_name=item.product.name,
            quantity=item.quantity,
            unit_price=unit_price,
            line_total=line_total
        ))
        subtotal += line_total
        total_items += item.quantity

    grand_total = subtotal + tax_amount - discount_amount
    if grand_total < Decimal("0.00"):
        grand_total = Decimal("0.00")

    return CartOut(
        id=cart.id,
        items=items_out,
        subtotal=subtotal,
        tax_amount=tax_amount,
        discount_amount=discount_amount,
        grand_total=grand_total,
        total_items=total_items
    )


async def get_cart(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID) -> CartOut:
    cart = await _get_or_create_cart(db, tenant_id, user_id)
    return _build_cart_out(cart)


async def add_to_cart(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID, data: CartItemCreate) -> CartOut:
    cart = await _get_or_create_cart(db, tenant_id, user_id)

    # Validate product exists and belongs to tenant
    prod_result = await db.execute(
        select(Product).where(Product.id == data.product_id, Product.tenant_id == tenant_id)
    )
    product = prod_result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    # Check stock
    existing_item = next((i for i in cart.items if i.product_id == data.product_id), None)
    new_qty = (existing_item.quantity if existing_item else 0) + data.quantity
    
    if product.stock_quantity < new_qty:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Insufficient stock. Available: {product.stock_quantity}"
        )

    if existing_item:
        existing_item.quantity = new_qty
    else:
        new_item = CartItem(cart_id=cart.id, product_id=data.product_id, quantity=data.quantity)
        db.add(new_item)
        cart.items.append(new_item)

    await db.commit()
    
    # Reload cart with product relationships
    result = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    cart = result.scalar_one()
    return _build_cart_out(cart)


async def update_cart_item(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID, item_id: uuid.UUID, data: CartItemUpdate) -> CartOut:
    cart = await _get_or_create_cart(db, tenant_id, user_id)
    
    existing_item = next((i for i in cart.items if i.id == item_id), None)
    if not existing_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")

    if existing_item.product.stock_quantity < data.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Insufficient stock. Available: {existing_item.product.stock_quantity}"
        )

    existing_item.quantity = data.quantity
    await db.commit()
    
    result = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    cart = result.scalar_one()
    return _build_cart_out(cart)


async def remove_cart_item(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID, item_id: uuid.UUID) -> CartOut:
    cart = await _get_or_create_cart(db, tenant_id, user_id)
    
    existing_item = next((i for i in cart.items if i.id == item_id), None)
    if not existing_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")

    cart.items.remove(existing_item)
    await db.delete(existing_item)
    await db.commit()
    
    result = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    cart = result.scalar_one()
    return _build_cart_out(cart)


async def clear_cart(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID) -> CartOut:
    cart = await _get_or_create_cart(db, tenant_id, user_id)
    for item in list(cart.items):
        await db.delete(item)
    cart.items.clear()
    
    await db.commit()
    result = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    cart = result.scalar_one()
    return _build_cart_out(cart)


async def checkout(db: AsyncSession, tenant_id: uuid.UUID, user_id: uuid.UUID, checkout_data: CheckoutRequest) -> CheckoutResponse:
    cart = await _get_or_create_cart(db, tenant_id, user_id)
    
    if not cart.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    if not checkout_data.customer_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Customer ID is required for checkout")

    # Set cart customer id
    cart.customer_id = checkout_data.customer_id

    # Double-check inventory for all items before initiating SalesOrder
    for item in cart.items:
        if item.product.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail=f"Insufficient stock for {item.product.name}. Available: {item.product.stock_quantity}"
            )

    # Build SalesOrderCreate payload
    so_items = []
    for item in cart.items:
        so_items.append(SalesOrderItemCreate(
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=Decimal(str(item.product.price)) if item.product.price else Decimal("0.00")
        ))
        
    so_create = SalesOrderCreate(
        customer_id=checkout_data.customer_id,
        tax_amount=checkout_data.tax_amount,
        discount_amount=checkout_data.discount_amount,
        items=so_items
    )

    from app.models.payment import Payment
    from app.models.enums import PaymentStatus, PaymentProvider
    from app.services.payment_provider import get_payment_provider
    from app.core.config import settings

    try:
        # We process this inside a savepoint so that if it fails, we can rollback 
        # specifically the checkout attempt without blowing up the whole session state 
        # arbitrarily. Fastapi implicitly commits at the end of request but we want 
        # to ensure atomic behavior.
        async with db.begin_nested():
            # 1. Create SO (pass commit=False)
            created_so = await create_sales_order(db, tenant_id, so_create, user_id, commit=False)
            
            # 2. Deduct inventory (pass commit=False, keep status PENDING_PAYMENT)
            completed_so = await complete_sales_order(db, tenant_id, created_so.id, user_id, commit=False, set_status=SalesOrderStatus.PENDING_PAYMENT)
            
            # 3. Create Payment record and order on provider
            provider_type = checkout_data.payment_provider
            provider_service = get_payment_provider(provider_type)
            provider_res = await provider_service.create_order(tenant_id, completed_so.total_amount)
            
            metadata: dict[str, Any] = {
                "order_create_response": provider_res.get("raw_response"),
                "verification_response": None,
                "refund_response": None,
                "webhook_events": []
            }
            payment = Payment(
                tenant_id=tenant_id,
                sales_order_id=completed_so.id,
                provider=provider_type,
                provider_order_id=provider_res.get("provider_order_id"),
                amount=completed_so.total_amount,
                currency="INR",
                status=PaymentStatus.PENDING,
                metadata_json=metadata,
            )
            db.add(payment)
            
            # 4. Clear cart items
            for item in cart.items:
                await db.delete(item)
            cart.items.clear()
            
            # Flush changes within the nested transaction
            await db.flush()
            
        # If we reach here, the nested transaction was successful
        await db.commit()
        
        # Load relationships
        # Eager load payment and customer
        result = await db.execute(
            select(SalesOrder)
            .where(SalesOrder.id == completed_so.id)
            .options(
                selectinload(SalesOrder.items),
                selectinload(SalesOrder.payment),
                selectinload(SalesOrder.customer)
            )
        )
        final_so = result.scalar_one()

        from app.services.notification_service import NotificationService
        from app.models.enums import NotificationType
        await NotificationService.trigger_order_notification(db, tenant_id, final_so, NotificationType.ORDER_CREATED)
        await NotificationService.trigger_order_notification(db, tenant_id, final_so, NotificationType.PAYMENT_INITIATED)
        await db.commit()

        from app.schemas.cart import CheckoutResponse
        from app.schemas.sales_order import SalesOrderOut
        from app.schemas.payment import PaymentOut

        payment_out = PaymentOut.model_validate(final_so.payment) if final_so.payment else None
        
        return CheckoutResponse(
            sales_order=SalesOrderOut.model_validate(final_so),
            payment=payment_out,
            razorpay_order_id=payment.provider_order_id if provider_type == PaymentProvider.RAZORPAY else None,
            razorpay_key=settings.RAZORPAY_KEY_ID if provider_type == PaymentProvider.RAZORPAY else None,
        )

    except Exception as e:
        # The async with db.begin_nested() context manager automatically rolls back on exception
        # Let's ensure the cart remains unmodified in DB
        await db.rollback()
        raise e
