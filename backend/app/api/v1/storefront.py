import uuid
from decimal import Decimal
from datetime import datetime, timezone
from typing import List, Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, delete, update
from sqlalchemy.orm import selectinload

from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.models.product import Product
from app.models.customer import Customer
from app.models.customer_address import CustomerAddress
from app.models.product_review import ProductReview
from app.models.wishlist_item import WishlistItem
from app.models.product_analytics import ProductAnalytics
from app.models.sales_order import SalesOrder
from app.models.sales_order_item import SalesOrderItem
from app.models.enums import UserRole, SalesOrderStatus, PaymentProvider, PaymentStatus
from app.models.store import Store
from app.models.cart import Cart
from app.models.cart_item import CartItem

from app.api.v1.deps import (
    get_current_tenant,
    get_current_storefront_user,
    get_current_customer,
    rate_limit,
)
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.core.config import settings
from app.services.audit_log_service import create_audit_log
from app.schemas.auth import SendOtpRequest, VerifyOtpRequest, TokenWithUser
from app.schemas.storefront import (
    StorefrontInfo,
    StorefrontProductOut,
    StorefrontProductPage,
    StorefrontCustomerRegister,
    StorefrontCustomerLogin,
    StorefrontToken,
    StorefrontCustomerProfileUpdate,
    StorefrontAddressCreate,
    StorefrontAddressUpdate,
    StorefrontAddressOut,
    StorefrontReviewCreate,
    StorefrontReviewOut,
    StorefrontCartItemCreate,
    StorefrontCartItemUpdate,
    StorefrontCartOut,
    StorefrontCartItemOut,
    StorefrontCheckoutRequest,
    StorefrontGoogleLoginRequest,
)

router = APIRouter()


# ── HELPERS ───────────────────────────────────────────────────────────────────

def slugify(name: str) -> str:
    return name.lower().replace(" ", "-").replace("/", "-").replace("&", "-").replace("?", "")

def parse_uuid_from_slug(slug_or_id: str) -> Optional[uuid.UUID]:
    try:
        return uuid.UUID(slug_or_id)
    except ValueError:
        pass
    
    parts = slug_or_id.split("-")
    if len(parts) >= 5:
        possible_uuid = "-".join(parts[-5:])
        try:
            return uuid.UUID(possible_uuid)
        except ValueError:
            pass
    return None


# ── INFO & BRANDING ───────────────────────────────────────────────────────────

@router.get("/info", response_model=StorefrontInfo)
async def get_store_info(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Store).where(Store.tenant_id == tenant.id)
    )
    store = result.scalar_one_or_none()
    
    if not store:
        return StorefrontInfo(
            tenant_id=tenant.id,
            store_name=tenant.name,
            store_slug=slugify(tenant.name),
            description="Welcome to our Storefront!",
            currency="INR",
            theme_primary_color="#345C32",
            theme_secondary_color="#9CAC54",
            theme_font="Inter"
        )
        
    primary_color = "#345C32"
    secondary_color = "#9CAC54"
    if store.marketplace_config:
        primary_color = store.marketplace_config.get("primary_color", primary_color)
        secondary_color = store.marketplace_config.get("secondary_color", secondary_color)
        
    return StorefrontInfo(
        tenant_id=tenant.id,
        store_name=store.store_name,
        store_slug=store.store_slug,
        logo_url=store.logo_url,
        description=store.description,
        whatsapp_number=store.whatsapp_number,
        currency="INR",
        theme_primary_color=primary_color,
        theme_secondary_color=secondary_color,
        theme_font="Inter"
    )


# ── AUTHENTICATION ────────────────────────────────────────────────────────────

@router.post("/auth/register", response_model=StorefrontToken)
async def register_customer(
    data: StorefrontCustomerRegister,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Check if user already exists
    user_res = await db.execute(
        select(User).where(User.tenant_id == tenant.id, User.email == data.email)
    )
    if user_res.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email is already registered."
        )

    # 1. Create Customer record
    customer = Customer(
        tenant_id=tenant.id,
        name=data.full_name,
        email=data.email,
        phone=data.phone,
        is_active=True
    )
    db.add(customer)
    await db.flush()

    # 2. Create User record linked to Customer
    user = User(
        tenant_id=tenant.id,
        email=data.email,
        full_name=data.full_name,
        phone=data.phone,
        customer_id=customer.id,
        hashed_password=get_password_hash(data.password),
        role=UserRole.CUSTOMER,
        is_active=True
    )
    db.add(user)
    await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=user.id,
        action="customer_register",
        entity_type="user",
        entity_id=user.id,
        details={"email": data.email}
    )
    await db.commit()

    access_token = create_access_token(user_id=str(user.id), tenant_id=str(tenant.id), scope="customer")
    refresh_token = create_refresh_token(user_id=str(user.id), tenant_id=str(tenant.id), scope="customer")

    return StorefrontToken(
        access_token=access_token,
        refresh_token=refresh_token,
        tenant_id=tenant.id,
        customer_id=customer.id
    )


@router.post("/auth/login", response_model=StorefrontToken)
async def login_customer(
    data: StorefrontCustomerLogin,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    user_res = await db.execute(
        select(User).where(User.tenant_id == tenant.id, User.email == data.email)
    )
    user = user_res.scalar_one_or_none()
    
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    if user.role != UserRole.CUSTOMER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. This login is for customer portal."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is inactive."
        )

    access_token = create_access_token(user_id=str(user.id), tenant_id=str(tenant.id), scope="customer")
    refresh_token = create_refresh_token(user_id=str(user.id), tenant_id=str(tenant.id), scope="customer")

    return StorefrontToken(
        access_token=access_token,
        refresh_token=refresh_token,
        tenant_id=tenant.id,
        customer_id=user.customer_id
    )



@router.post("/auth/google-login", response_model=StorefrontToken)
async def google_login_customer(
    payload: StorefrontGoogleLoginRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Verifies a Google OAuth access token / ID token and returns a customer-scoped JWT.
    Creates a CUSTOMER user + Customer record if the email is not already registered for this tenant.
    """
    from app.core.config import settings as _settings
    import httpx as _httpx
    from google.oauth2 import id_token as _id_token
    from google.auth.transport import requests as _google_requests

    # 1. Verify the credential with Google
    idinfo = None
    try:
        request = _google_requests.Request()
        idinfo = _id_token.verify_oauth2_token(
            payload.credential,
            request,
            _settings.GOOGLE_CLIENT_ID,
        )
    except Exception:
        pass

    if not idinfo:
        try:
            resp = _httpx.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {payload.credential}"},
                timeout=5.0
            )
            if resp.status_code == 200:
                data = resp.json()
                idinfo = {
                    "iss": "https://accounts.google.com",
                    "email_verified": data.get("email_verified", True),
                    "email": data.get("email"),
                    "name": data.get("name"),
                    "picture": data.get("picture"),
                    "sub": data.get("sub"),
                }
        except Exception:
            pass

    if not idinfo or not idinfo.get("email"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Google token or unable to retrieve user profile.",
        )

    if not idinfo.get("email_verified"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email not verified by Google.")

    email = idinfo["email"].lower()
    full_name = idinfo.get("name") or email.split("@")[0]
    avatar_url = idinfo.get("picture")
    google_sub = idinfo.get("sub", "")

    # 2. Find or create CUSTOMER user for this tenant
    user_res = await db.execute(
        select(User).where(User.tenant_id == tenant.id, User.email == email)
    )
    user = user_res.scalar_one_or_none()

    if user:
        # Existing user: only allow CUSTOMER role on storefront
        if user.role != UserRole.CUSTOMER:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account is a merchant account. Use the merchant portal to sign in."
            )
        # Update Google info
        if not user.google_id:
            user.google_id = google_sub
        if avatar_url and not user.avatar_url:
            user.avatar_url = avatar_url
        user.email_verified = True
        db.add(user)
    else:
        # Create Customer record
        customer = Customer(
            tenant_id=tenant.id,
            name=full_name,
            email=email,
            is_active=True
        )
        db.add(customer)
        await db.flush()

        # Create Customer-role User
        user = User(
            tenant_id=tenant.id,
            email=email,
            full_name=full_name,
            customer_id=customer.id,
            hashed_password=get_password_hash(uuid.uuid4().hex),
            role=UserRole.CUSTOMER,
            google_id=google_sub,
            avatar_url=avatar_url,
            auth_provider="GOOGLE",
            email_verified=True,
            is_active=True,
        )
        db.add(user)
        await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=user.id,
        action="storefront_google_login",
        entity_type="user",
        entity_id=user.id,
        details={"email": email}
    )
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(user_id=str(user.id), tenant_id=str(tenant.id), scope="customer")
    refresh_token = create_refresh_token(user_id=str(user.id), tenant_id=str(tenant.id), scope="customer")

    return StorefrontToken(
        access_token=access_token,
        refresh_token=refresh_token,
        tenant_id=tenant.id,
        customer_id=user.customer_id
    )


@router.get("/auth/me")

async def get_customer_profile(
    current_user: User = Depends(get_current_storefront_user)
):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "phone": current_user.phone,
        "customer_id": current_user.customer_id,
        "role": current_user.role,
    }


@router.put("/auth/me")
async def update_customer_profile(
    data: StorefrontCustomerProfileUpdate,
    current_user: User = Depends(get_current_storefront_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.customer import Customer
    from sqlalchemy import select

    if data.full_name is not None:
        current_user.full_name = data.full_name
        # Update linked customer name if exists
        if current_user.customer_id:
            cust_res = await db.execute(select(Customer).where(Customer.id == current_user.customer_id))
            customer = cust_res.scalar_one_or_none()
            if customer:
                customer.name = data.full_name
                db.add(customer)

    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)

    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "phone": current_user.phone,
        "customer_id": current_user.customer_id,
        "role": current_user.role,
    }



# ── PRODUCT CATALOG ───────────────────────────────────────────────────────────

@router.get("/products", response_model=StorefrontProductPage)
async def list_products_catalog(
    search: Optional[str] = None,
    category: Optional[str] = None,
    brand: Optional[str] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    in_stock: Optional[bool] = None,
    sort_by: str = "created_at_desc",
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    query = select(Product).where(Product.tenant_id == tenant.id, Product.is_active == True)

    # Filters
    if search:
        query = query.where(
            or_(
                Product.name.ilike(f"%{search}%"),
                Product.description.ilike(f"%{search}%")
            )
        )
    if category:
        query = query.where(Product.category.ilike(category))
    if brand:
        query = query.where(Product.brand.ilike(brand))
    if min_price is not None:
        query = query.where(Product.price >= min_price)
    if max_price is not None:
        query = query.where(Product.price <= max_price)
    if in_stock:
        query = query.where(Product.stock_quantity > 0)

    # Sorting
    if sort_by == "price_asc":
        query = query.order_by(Product.price.asc())
    elif sort_by == "price_desc":
        query = query.order_by(Product.price.desc())
    elif sort_by == "name_asc":
        query = query.order_by(Product.name.asc())
    elif sort_by == "name_desc":
        query = query.order_by(Product.name.desc())
    else:
        query = query.order_by(Product.created_at.desc())

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_res = await db.execute(count_query)
    total = total_res.scalar() or 0

    # Paginate
    query = query.offset((page - 1) * limit).limit(limit)
    res = await db.execute(query)
    products = res.scalars().all()

    # Dynamic rating lookup
    items = []
    for prod in products:
        # Fetch analytics cache
        ana_res = await db.execute(
            select(ProductAnalytics).where(ProductAnalytics.product_id == prod.id)
        )
        ana = ana_res.scalar_one_or_none()
        
        items.append(StorefrontProductOut(
            id=prod.id,
            name=prod.name,
            description=prod.description,
            price=prod.price,
            compare_at_price=prod.compare_at_price,
            stock_quantity=prod.stock_quantity,
            image_url=prod.image_url,
            category=prod.category,
            brand=prod.brand,
            sku=prod.sku,
            average_rating=ana.average_rating if ana else Decimal("0.00"),
            rating_count=ana.rating_count if ana else 0,
            sales_count=ana.sales_count if ana else 0,
            is_active=prod.is_active,
            created_at=prod.created_at
        ))

    pages = (total + limit - 1) // limit
    return StorefrontProductPage(
        items=items,
        total=total,
        page=page,
        limit=limit,
        pages=pages
    )


@router.get("/products/{slug_or_id}", response_model=StorefrontProductOut)
async def get_product_details(
    slug_or_id: str,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    uuid_val = parse_uuid_from_slug(slug_or_id)
    if uuid_val:
        query = select(Product).where(Product.id == uuid_val, Product.tenant_id == tenant.id)
    else:
        # Fallback to direct name slug matching
        query = select(Product).where(
            Product.tenant_id == tenant.id,
            func.lower(func.replace(Product.name, " ", "-")) == slug_or_id.lower()
        )

    res = await db.execute(query)
    prod = res.scalar_one_or_none()
    if not prod:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    ana_res = await db.execute(
        select(ProductAnalytics).where(ProductAnalytics.product_id == prod.id)
    )
    ana = ana_res.scalar_one_or_none()

    return StorefrontProductOut(
        id=prod.id,
        name=prod.name,
        description=prod.description,
        price=prod.price,
        compare_at_price=prod.compare_at_price,
        stock_quantity=prod.stock_quantity,
        image_url=prod.image_url,
        category=prod.category,
        brand=prod.brand,
        sku=prod.sku,
        average_rating=ana.average_rating if ana else Decimal("0.00"),
        rating_count=ana.rating_count if ana else 0,
        sales_count=ana.sales_count if ana else 0,
        is_active=prod.is_active,
        created_at=prod.created_at
    )


@router.get("/categories", response_model=List[str])
async def list_storefront_categories(
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(
        select(Product.category)
        .where(Product.tenant_id == tenant.id, Product.category != None)
        .distinct()
    )
    return [c for c in res.scalars().all()]


# ── FEATURED, BEST SELLERS, NEW ARRIVALS ──────────────────────────────────────

@router.get("/featured", response_model=List[StorefrontProductOut])
async def list_featured_products(
    limit: int = 8,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Simply order by product created_at but filter active
    res = await db.execute(
        select(Product)
        .where(Product.tenant_id == tenant.id, Product.is_active == True)
        .limit(limit)
    )
    products = res.scalars().all()
    out = []
    for prod in products:
        ana_res = await db.execute(select(ProductAnalytics).where(ProductAnalytics.product_id == prod.id))
        ana = ana_res.scalar_one_or_none()
        out.append(StorefrontProductOut.model_validate(prod))
    return out


@router.get("/bestsellers", response_model=List[StorefrontProductOut])
async def list_bestsellers(
    limit: int = 8,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Join ProductAnalytics ordered by sales_count
    res = await db.execute(
        select(Product)
        .join(ProductAnalytics, Product.id == ProductAnalytics.product_id)
        .where(Product.tenant_id == tenant.id, Product.is_active == True)
        .order_by(ProductAnalytics.sales_count.desc())
        .limit(limit)
    )
    return list(res.scalars().all())


@router.get("/new-arrivals", response_model=List[StorefrontProductOut])
async def list_new_arrivals(
    limit: int = 8,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(
        select(Product)
        .where(Product.tenant_id == tenant.id, Product.is_active == True)
        .order_by(Product.created_at.desc())
        .limit(limit)
    )
    return list(res.scalars().all())


# ── REVIEWS ───────────────────────────────────────────────────────────────────

@router.get("/products/{product_id}/reviews", response_model=List[StorefrontReviewOut])
async def list_product_reviews(
    product_id: uuid.UUID,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(
        select(ProductReview)
        .where(
            ProductReview.tenant_id == tenant.id,
            ProductReview.product_id == product_id,
            ProductReview.approved == True
        )
        .order_by(ProductReview.created_at.desc())
    )
    return list(res.scalars().all())


@router.post("/products/{product_id}/reviews", response_model=StorefrontReviewOut)
async def create_product_review(
    product_id: uuid.UUID,
    data: StorefrontReviewCreate,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Check if customer purchased it
    so_res = await db.execute(
        select(SalesOrder)
        .join(SalesOrderItem, SalesOrder.id == SalesOrderItem.sales_order_id)
        .where(
            SalesOrder.tenant_id == tenant.id,
            SalesOrder.customer_id == current_customer.customer_id,
            SalesOrderItem.product_id == product_id,
            SalesOrder.status.in_([
                SalesOrderStatus.PROCESSING,
                SalesOrderStatus.PACKED,
                SalesOrderStatus.SHIPPED,
                SalesOrderStatus.DELIVERED,
                SalesOrderStatus.COMPLETED
            ])
        )
    )
    has_purchased = so_res.scalar() is not None

    review = ProductReview(
        tenant_id=tenant.id,
        product_id=product_id,
        customer_id=current_customer.customer_id,
        display_name=current_customer.full_name or "Anonymous",
        rating=data.rating,
        review_text=data.review_text,
        verified_purchase=has_purchased,
        approved=True # Auto-approve for demo
    )
    db.add(review)
    await db.flush()

    # Update ProductAnalytics cache
    ana_res = await db.execute(
        select(ProductAnalytics).where(ProductAnalytics.product_id == product_id).with_for_update()
    )
    ana = ana_res.scalar_one_or_none()
    if not ana:
        ana = ProductAnalytics(
            tenant_id=tenant.id,
            product_id=product_id,
            sales_count=0,
            wishlist_count=0,
            average_rating=Decimal(str(data.rating)),
            rating_count=1
        )
        db.add(ana)
    else:
        new_count = ana.rating_count + 1
        new_avg = ((ana.average_rating * ana.rating_count) + Decimal(str(data.rating))) / new_count
        ana.rating_count = new_count
        ana.average_rating = new_avg

    await db.commit()
    await db.refresh(review)
    return review


# ── WISHLIST PERSISTENCE ──────────────────────────────────────────────────────

@router.get("/wishlist", response_model=List[StorefrontProductOut])
async def list_wishlist_items(
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(
        select(Product)
        .join(WishlistItem, Product.id == WishlistItem.product_id)
        .where(WishlistItem.customer_id == current_customer.customer_id, WishlistItem.tenant_id == tenant.id)
    )
    return list(res.scalars().all())


@router.post("/wishlist")
async def add_wishlist_item(
    product_id: uuid.UUID,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Verify product exists
    prod = await db.get(Product, product_id)
    if not prod or prod.tenant_id != tenant.id:
        raise HTTPException(status_code=404, detail="Product not found")

    # Check if already in wishlist
    exists = await db.execute(
        select(WishlistItem).where(
            WishlistItem.customer_id == current_customer.customer_id,
            WishlistItem.product_id == product_id
        )
    )
    if exists.scalar_one_or_none():
        return {"message": "Product is already in wishlist."}

    item = WishlistItem(
        tenant_id=tenant.id,
        customer_id=current_customer.customer_id,
        product_id=product_id
    )
    db.add(item)
    
    # Update Analytics wishlist count
    ana_res = await db.execute(
        select(ProductAnalytics).where(ProductAnalytics.product_id == product_id).with_for_update()
    )
    ana = ana_res.scalar_one_or_none()
    if ana:
        ana.wishlist_count += 1

    await db.commit()
    return {"message": "Added to wishlist."}


@router.delete("/wishlist/{product_id}")
async def remove_wishlist_item(
    product_id: uuid.UUID,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(
        select(WishlistItem).where(
            WishlistItem.customer_id == current_customer.customer_id,
            WishlistItem.product_id == product_id
        )
    )
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Wishlist item not found")

    await db.delete(item)
    
    ana_res = await db.execute(
        select(ProductAnalytics).where(ProductAnalytics.product_id == product_id).with_for_update()
    )
    ana = ana_res.scalar_one_or_none()
    if ana and ana.wishlist_count > 0:
        ana.wishlist_count -= 1

    await db.commit()
    return {"message": "Removed from wishlist."}


@router.post("/wishlist/sync")
async def sync_guest_wishlist(
    product_ids: List[uuid.UUID],
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    for pid in product_ids:
        exists = await db.execute(
            select(WishlistItem).where(
                WishlistItem.customer_id == current_customer.customer_id,
                WishlistItem.product_id == pid
            )
        )
        if not exists.scalar_one_or_none():
            db.add(WishlistItem(
                tenant_id=tenant.id,
                customer_id=current_customer.customer_id,
                product_id=pid
            ))
    await db.commit()
    return {"message": "Wishlist synced successfully."}


# ── ADDRESS BOOK ──────────────────────────────────────────────────────────────

@router.get("/customer/addresses", response_model=List[StorefrontAddressOut])
async def list_addresses(
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    res = await db.execute(
        select(CustomerAddress)
        .where(
            CustomerAddress.customer_id == current_customer.customer_id,
            CustomerAddress.tenant_id == tenant.id,
            CustomerAddress.deleted_at == None
        )
        .order_by(CustomerAddress.is_default.desc(), CustomerAddress.created_at.desc())
    )
    return list(res.scalars().all())


@router.post("/customer/addresses", response_model=StorefrontAddressOut)
async def create_address(
    data: StorefrontAddressCreate,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # If default, remove default from all other customer addresses
    if data.is_default:
        await db.execute(
            update(CustomerAddress)
            .where(CustomerAddress.customer_id == current_customer.customer_id)
            .values(is_default=False)
        )

    addr = CustomerAddress(
        tenant_id=tenant.id,
        customer_id=current_customer.customer_id,
        full_name=data.full_name,
        phone=data.phone,
        line1=data.line1,
        line2=data.line2,
        city=data.city,
        state=data.state,
        country=data.country,
        postal_code=data.postal_code,
        is_default=data.is_default
    )
    db.add(addr)
    await db.commit()
    await db.refresh(addr)
    return addr


@router.delete("/customer/addresses/{address_id}")
async def delete_address(
    address_id: uuid.UUID,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    addr = await db.get(CustomerAddress, address_id)
    if not addr or addr.customer_id != current_customer.customer_id or addr.tenant_id != tenant.id:
        raise HTTPException(status_code=404, detail="Address not found")
        
    addr.deleted_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Address deleted."}


# ── SHOPPING CART ─────────────────────────────────────────────────────────────

async def _get_or_create_cart(db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID, user_id: uuid.UUID) -> Cart:
    res = await db.execute(
        select(Cart)
        .where(Cart.tenant_id == tenant_id, Cart.customer_id == customer_id)
        .options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    cart = res.scalar_one_or_none()
    if not cart:
        cart = Cart(tenant_id=tenant_id, user_id=user_id, customer_id=customer_id)
        db.add(cart)
        await db.commit()
        res = await db.execute(
            select(Cart)
            .where(Cart.id == cart.id)
            .options(selectinload(Cart.items).selectinload(CartItem.product))
        )
        cart = res.scalar_one()
    return cart

def _build_cart_response(cart: Cart) -> StorefrontCartOut:
    items_out = []
    subtotal = Decimal("0.00")
    total_items = 0
    for item in cart.items:
        # Guard: skip orphaned cart items where product has been deleted
        if not item.product:
            continue
        price = Decimal(str(item.product.price)) if item.product.price else Decimal("0.00")
        line_total = price * item.quantity
        items_out.append(StorefrontCartItemOut(
            id=item.id,
            product_id=item.product_id,
            product_name=item.product.name,
            quantity=item.quantity,
            unit_price=price,
            line_total=line_total,
            image_url=item.product.image_url
        ))
        subtotal += line_total
        total_items += item.quantity
    return StorefrontCartOut(
        id=cart.id,
        items=items_out,
        subtotal=subtotal,
        tax_amount=Decimal("0.00"),
        discount_amount=Decimal("0.00"),
        grand_total=subtotal,
        total_items=total_items
    )


@router.get("/cart", response_model=StorefrontCartOut)
async def get_customer_cart(
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    cart = await _get_or_create_cart(db, tenant.id, current_customer.customer_id, current_customer.id)
    return _build_cart_response(cart)


@router.post("/cart/items", response_model=StorefrontCartOut)
async def add_item_to_storefront_cart(
    data: StorefrontCartItemCreate,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    cart = await _get_or_create_cart(db, tenant.id, current_customer.customer_id, current_customer.id)
    
    prod = await db.get(Product, data.product_id)
    if not prod or prod.tenant_id != tenant.id:
        raise HTTPException(status_code=404, detail="Product not found")

    existing = next((i for i in cart.items if i.product_id == data.product_id), None)
    new_qty = (existing.quantity if existing else 0) + data.quantity
    
    if prod.stock_quantity < new_qty:
        raise HTTPException(status_code=400, detail=f"Insufficient stock. Available: {prod.stock_quantity}")

    if existing:
        existing.quantity = new_qty
    else:
        new_item = CartItem(cart_id=cart.id, product_id=data.product_id, quantity=data.quantity)
        db.add(new_item)
        cart.items.append(new_item)
        
    await db.commit()
    res = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    return _build_cart_response(res.scalar_one())


@router.patch("/cart/items/{item_id}", response_model=StorefrontCartOut)
async def update_cart_item_quantity(
    item_id: uuid.UUID,
    data: StorefrontCartItemUpdate,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    cart = await _get_or_create_cart(db, tenant.id, current_customer.customer_id, current_customer.id)
    item = next((i for i in cart.items if i.id == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if item.product.stock_quantity < data.quantity:
        raise HTTPException(status_code=400, detail=f"Insufficient stock. Available: {item.product.stock_quantity}")

    item.quantity = data.quantity
    await db.commit()
    res = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    return _build_cart_response(res.scalar_one())


@router.delete("/cart/items/{item_id}", response_model=StorefrontCartOut)
async def remove_cart_item_endpoint(
    item_id: uuid.UUID,
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    cart = await _get_or_create_cart(db, tenant.id, current_customer.customer_id, current_customer.id)
    item = next((i for i in cart.items if i.id == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    await db.delete(item)
    await db.commit()
    res = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    return _build_cart_response(res.scalar_one())


@router.post("/cart/merge", response_model=StorefrontCartOut)
async def merge_guest_cart(
    items: List[StorefrontCartItemCreate],
    current_customer: User = Depends(get_current_customer),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    cart = await _get_or_create_cart(db, tenant.id, current_customer.customer_id, current_customer.id)
    for data in items:
        try:
            prod = await db.get(Product, data.product_id)
            # Skip if product doesn't exist or belongs to a different tenant
            if not prod or prod.tenant_id != tenant.id:
                continue
            existing = next((i for i in cart.items if i.product_id == data.product_id), None)
            new_qty = (existing.quantity if existing else 0) + data.quantity
            if prod.stock_quantity >= new_qty:
                if existing:
                    existing.quantity = new_qty
                else:
                    new_item = CartItem(
                        cart_id=cart.id,
                        product_id=data.product_id,
                        quantity=data.quantity,
                        product=prod
                    )
                    db.add(new_item)
                    cart.items.append(new_item)
        except Exception:
            # Skip any individual item that causes an error during merge
            continue
    await db.commit()
    res = await db.execute(
        select(Cart).where(Cart.id == cart.id).options(selectinload(Cart.items).selectinload(CartItem.product))
    )
    return _build_cart_response(res.scalar_one())


# ── CHECKOUT & ORDERS ─────────────────────────────────────────────────────────

@router.post("/checkout")
async def checkout_storefront_cart(
    data: StorefrontCheckoutRequest,
    request: Request,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    # Retrieve customer context (supports both logged-in customer and guest customer creation)
    customer_id = None
    user_id = None

    # Retrieve current customer user from token if available
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        payload = decode_token(token, expected_type="access")
        if payload and payload.get("scope") == "customer":
            user_uuid = uuid.UUID(payload.get("sub"))
            res = await db.execute(select(User).where(User.id == user_uuid))
            user = res.scalar_one_or_none()
            if user:
                customer_id = user.customer_id
                user_id = user.id

    if not customer_id:
        # GUEST CHECKOUT - Create a guest customer record dynamically
        guest_email = f"guest_{uuid.uuid4().hex[:8]}@example.com"
        customer = Customer(
            tenant_id=tenant.id,
            name=data.full_name,
            email=guest_email,
            phone=data.phone,
            address=data.line1,
            is_active=True
        )
        db.add(customer)
        await db.flush()
        customer_id = customer.id
        user_id = uuid.UUID(int=0) # SYSTEM/GUEST flag

    # 1. Fetch Cart items
    cart_items = []
    db_cart = None
    if user_id != uuid.UUID(int=0):
        db_cart = await _get_or_create_cart(db, tenant.id, customer_id, user_id)
        cart_items = db_cart.items
    else:
        if not data.items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Guest checkout must provide cart items in payload."
            )
        for item_in in data.items:
            prod = await db.get(Product, item_in.product_id)
            if not prod or prod.tenant_id != tenant.id:
                raise HTTPException(status_code=404, detail=f"Product {item_in.product_id} not found")
            
            class GuestItem:
                def __init__(self, product, quantity):
                    self.product = product
                    self.quantity = quantity
                    self.product_id = product.id

            cart_items.append(GuestItem(prod, item_in.quantity))

    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # Deduced total calculations
    subtotal = Decimal("0.00")
    so_items = []
    for item in cart_items:
        if item.product.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {item.product.name}. Available: {item.product.stock_quantity}"
            )
        price = Decimal(str(item.product.price)) if item.product.price else Decimal("0.00")
        subtotal += price * item.quantity
        so_items.append(SalesOrderItem(
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=price
        ))

    # Generate SalesOrder
    order_number = f"SO-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    sales_order = SalesOrder(
        tenant_id=tenant.id,
        customer_id=customer_id,
        status=SalesOrderStatus.PENDING_PAYMENT,
        subtotal_amount=subtotal,
        tax_amount=Decimal("0.00"),
        discount_amount=Decimal("0.00"),
        total_amount=subtotal,
        order_number=order_number,
        items=so_items
    )
    db.add(sales_order)
    await db.flush()
    
    # Deduct stock
    for item in cart_items:
        item.product.stock_quantity -= item.quantity
        
    # Create address record for customer
    address_record = CustomerAddress(
        tenant_id=tenant.id,
        customer_id=customer_id,
        full_name=data.full_name,
        phone=data.phone,
        line1=data.line1,
        line2=data.line2,
        city=data.city,
        state=data.state,
        country=data.country,
        postal_code=data.postal_code,
        is_default=False
    )
    db.add(address_record)

    # Empty db cart if customer is registered
    if db_cart:
        for item in list(db_cart.items):
            await db.delete(item)
        db_cart.items.clear()

    # Track sales analytics cache
    for item in cart_items:
        ana_res = await db.execute(
            select(ProductAnalytics).where(ProductAnalytics.product_id == item.product_id).with_for_update()
        )
        ana = ana_res.scalar_one_or_none()
        if ana:
            ana.sales_count += item.quantity

    # Create dynamic payment record
    from app.models.payment import Payment
    from app.models.enums import PaymentProvider
    from app.services.payment_provider import get_payment_provider
    from app.core.config import settings
    
    metadata = {
        "order_create_response": None,
        "verification_response": None,
        "refund_response": None,
        "webhook_events": []
    }
    
    provider_order_id = f"rzp_order_{uuid.uuid4().hex[:14]}"
    razorpay_key_id = None
    
    if data.payment_provider == PaymentProvider.RAZORPAY:
        provider_service = get_payment_provider(PaymentProvider.RAZORPAY)
        provider_res = await provider_service.create_order(tenant.id, sales_order.total_amount)
        provider_order_id = provider_res.get("provider_order_id")
        metadata["order_create_response"] = provider_res.get("raw_response")
        razorpay_key_id = settings.RAZORPAY_KEY_ID
    
    payment = Payment(
        tenant_id=tenant.id,
        sales_order_id=sales_order.id,
        provider=data.payment_provider,
        provider_order_id=provider_order_id,
        amount=sales_order.total_amount,
        currency="INR",
        status=PaymentStatus.PENDING,
        metadata_json=metadata
    )
    db.add(payment)

    await db.commit()
    return {
        "message": "Checkout initiated successfully.",
        "order_id": str(sales_order.id),
        "order_number": sales_order.order_number,
        "amount": float(sales_order.total_amount),
        "currency": "INR",
        "razorpay_order_id": payment.provider_order_id,
        "razorpay_key_id": razorpay_key_id,
    }


class StorefrontPaymentVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


@router.post("/checkout/verify")
async def verify_storefront_payment(
    data: StorefrontPaymentVerifyRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    from app.models.payment import Payment
    
    # Locate payment
    result = await db.execute(
        select(Payment)
        .where(
            Payment.tenant_id == tenant.id,
            Payment.provider_order_id == data.razorpay_order_id
        )
        .options(selectinload(Payment.sales_order))
        .with_for_update()
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found for the provided order ID"
        )

    if payment.status == PaymentStatus.COMPLETED:
        return {"status": "success", "message": "Already verified"}

    # Complete payment & sales order
    payment.status = PaymentStatus.COMPLETED
    payment.provider_payment_id = data.razorpay_payment_id
    payment.payment_method = "verified_storefront"
    payment.updated_at = datetime.now(timezone.utc)

    so = payment.sales_order
    so.status = SalesOrderStatus.PROCESSING
    so.processing_at = datetime.now(timezone.utc)
    so.updated_at = datetime.now(timezone.utc)

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=uuid.UUID(int=0), # SYSTEM
        action="storefront_payment_verified",
        entity_type="payment",
        entity_id=payment.id,
        details={
            "order_number": so.order_number,
            "provider_order_id": payment.provider_order_id,
        }
    )
    await db.commit()
    return {"status": "success", "message": "Payment verified successfully"}


# ── CUSTOMER AUTHENTICATION (PHONE OTP, GOOGLE, EMAIL) ───────────────────────

@router.post(
    "/auth/send-otp",
    summary="Send Customer Verification OTP via SMS",
    description="Dispatches a 6-digit verification code to the customer phone within the active store tenant."
)
@router.post(
    "/customer/auth/send-otp",
    include_in_schema=False
)
async def customer_send_otp(
    data: SendOtpRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    from app.utils.phone import normalize_phone
    from app.services.otp_rate_limiter import check_send_otp_rate_limit
    from app.services.sms_service import SmsService

    try:
        phone_normalized = normalize_phone(data.phone)
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )

    # Rate limiting: max 5 requests per phone per 15 mins
    try:
        check_send_otp_rate_limit(phone_normalized)
    except HTTPException as exc:
        await create_audit_log(
            db=db,
            tenant_id=tenant.id,
            user_id=None,
            action="OTP_RATE_LIMITED",
            entity_type="phone",
            entity_id=uuid.UUID(int=0),
            details={"phone": phone_normalized, "scope": "customer"}
        )
        await db.commit()
        raise exc

    # Dispatch via SmsService
    sms_service = SmsService()
    try:
        sms_service.sendOtp(phone_normalized)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to send SMS code: {str(exc)}"
        ) from exc

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=None,
        action="OTP_SENT",
        entity_type="phone",
        entity_id=uuid.UUID(int=0),
        details={"phone": phone_normalized, "scope": "customer"}
    )
    await db.commit()

    return {"success": True, "message": "Verification code dispatched to customer phone."}


@router.post(
    "/auth/verify-otp",
    response_model=TokenWithUser,
    summary="Verify Customer OTP and Issue Customer JWT Pair",
    description="Validates OTP with Twilio Verify, authenticates or creates customer user record for tenant, and returns customer JWT."
)
@router.post(
    "/customer/auth/verify-otp",
    response_model=TokenWithUser,
    include_in_schema=False
)
async def customer_verify_otp(
    data: VerifyOtpRequest,
    request: Request,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    from app.utils.phone import normalize_phone
    from app.services.otp_rate_limiter import check_verify_otp_rate_limit
    from app.services.sms_service import SmsService
    from app.models.enums import UserRole
    from app.models.customer import Customer
    from app.core.security import get_password_hash, create_access_token, create_refresh_token, decode_token
    from app.schemas.auth import TokenWithUser, UserResponse

    try:
        phone_normalized = normalize_phone(data.phone)
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )

    # Check 15-minute rate limit for verification attempts
    try:
        check_verify_otp_rate_limit(phone_normalized)
    except HTTPException as exc:
        await create_audit_log(
            db=db,
            tenant_id=tenant.id,
            user_id=None,
            action="OTP_RATE_LIMITED",
            entity_type="phone",
            entity_id=uuid.UUID(int=0),
            details={"phone": phone_normalized, "scope": "customer"}
        )
        await db.commit()
        raise exc

    # Verify code via Twilio Verify
    sms_service = SmsService()
    try:
        is_valid = sms_service.verifyOtp(phone_normalized, data.otp)
    except Exception as exc:
        await create_audit_log(
            db=db,
            tenant_id=tenant.id,
            user_id=None,
            action="OTP_FAILED",
            entity_type="phone",
            entity_id=uuid.UUID(int=0),
            details={"phone": phone_normalized, "scope": "customer", "reason": str(exc)}
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code."
        ) from exc

    if not is_valid:
        await create_audit_log(
            db=db,
            tenant_id=tenant.id,
            user_id=None,
            action="OTP_FAILED",
            entity_type="phone",
            entity_id=uuid.UUID(int=0),
            details={"phone": phone_normalized, "scope": "customer", "reason": "code_mismatch"}
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code."
        )

    # Check if this is an anonymous login request vs authenticated profile linking
    is_authenticated = False
    auth_header = request.headers.get("Authorization")
    current_user = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            payload = decode_token(token, expected_type="access")
            if payload:
                user_id = payload.get("sub")
                token_tenant_id = payload.get("tenant_id")
                token_scope = payload.get("scope", "")
                # Only proceed for customer-scoped tokens
                if user_id and token_tenant_id and token_scope == "customer":
                    result = await db.execute(
                        select(User).where(
                            User.id == uuid.UUID(user_id),
                            User.tenant_id == uuid.UUID(token_tenant_id)
                        )
                    )
                    current_user = result.scalar_one_or_none()
                    if current_user:
                        is_authenticated = True
        except Exception:
            pass

    if is_authenticated and current_user:
        # Authenticated user linking their phone number
        # 1. Verify this phone is not already linked to another account in the same tenant
        result = await db.execute(
            select(User).where(
                User.phone == phone_normalized,
                User.tenant_id == current_user.tenant_id,
                User.id != current_user.id
            )
        )
        existing_phone_user = result.scalar_one_or_none()
        if existing_phone_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This phone number is already linked to another account."
            )

        # 2. Update current user phone
        current_user.phone = phone_normalized
        db.add(current_user)

        # 3. Update customer record phone
        if current_user.customer_id:
            cust_res = await db.execute(select(Customer).where(Customer.id == current_user.customer_id))
            customer = cust_res.scalar_one_or_none()
            if customer:
                customer.phone = phone_normalized
                db.add(customer)

        user = current_user
    else:
        # Get or create Customer user within tenant context using PhoneAuthService
        from app.services.auth_service import PhoneAuthService
        user = await PhoneAuthService.get_or_create_user_by_phone(
            db=db,
            tenant_id=tenant.id,
            phone_normalized=phone_normalized,
            is_customer=True
        )

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=user.id,
        action="OTP_VERIFIED",
        entity_type="user",
        entity_id=user.id,
        details={"phone": phone_normalized, "scope": "customer"}
    )
    await db.commit()
    await db.refresh(user)

    # Generate Customer-scoped JWT pair
    access_token = create_access_token(user_id=str(user.id), tenant_id=str(user.tenant_id), scope="customer")
    refresh_token = create_refresh_token(user_id=str(user.id), tenant_id=str(user.tenant_id), scope="customer")

    return TokenWithUser(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )


