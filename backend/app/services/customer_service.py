import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.customer import Customer
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.services.audit_log_service import create_audit_log


async def create_customer(
    db: AsyncSession, tenant_id: uuid.UUID, data: CustomerCreate, user_id: uuid.UUID
) -> Customer:
    # Enforce tenant-scoped email uniqueness
    if data.email:
        result = await db.execute(
            select(Customer).where(
                Customer.tenant_id == tenant_id,
                Customer.email == data.email,
            )
        )
        existing = result.scalar_one_or_none()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Customer with this email already exists for this tenant.",
            )

    customer = Customer(
        tenant_id=tenant_id,
        name=data.name,
        email=data.email,
        phone=data.phone,
        address=data.address,
        is_active=True,
    )
    db.add(customer)
    await db.flush()

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="create",
        entity_type="customer",
        entity_id=customer.id,
        details={
            "name": customer.name,
            "email": customer.email,
        },
    )

    await db.commit()
    await db.refresh(customer)
    return customer


async def get_customer(
    db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID
) -> Customer:
    result = await db.execute(
        select(Customer).where(
            Customer.id == customer_id,
            Customer.tenant_id == tenant_id,
            Customer.is_active == True,
        )
    )
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found",
        )
    return customer


async def list_customers(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[Customer]:
    result = await db.execute(
        select(Customer)
        .where(Customer.tenant_id == tenant_id, Customer.is_active == True)
        .order_by(Customer.created_at.desc())
    )
    return list(result.scalars().all())


async def update_customer(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    customer_id: uuid.UUID,
    data: CustomerUpdate,
    user_id: uuid.UUID,
) -> Customer:
    customer = await get_customer(db, tenant_id, customer_id)
    
    before_data = {
        "name": customer.name,
        "email": customer.email,
        "phone": customer.phone,
        "address": customer.address,
    }

    update_data = data.model_dump(exclude_unset=True)

    # If updating email, check uniqueness
    if "email" in update_data and update_data["email"] != customer.email and update_data["email"] is not None:
        result = await db.execute(
            select(Customer).where(
                Customer.tenant_id == tenant_id,
                Customer.email == update_data["email"],
            )
        )
        existing = result.scalar_one_or_none()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Customer with this email already exists for this tenant.",
            )

    for field, value in update_data.items():
        setattr(customer, field, value)

    await db.flush()

    after_data = {
        "name": customer.name,
        "email": customer.email,
        "phone": customer.phone,
        "address": customer.address,
    }

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="update",
        entity_type="customer",
        entity_id=customer.id,
        details={
            "before": before_data,
            "after": after_data,
        },
    )

    await db.commit()
    await db.refresh(customer)
    return customer


async def delete_customer(
    db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID, user_id: uuid.UUID
) -> None:
    # Soft delete by setting is_active to False
    customer = await get_customer(db, tenant_id, customer_id)

    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=user_id,
        action="delete",
        entity_type="customer",
        entity_id=customer.id,
        details={
            "name": customer.name,
            "email": customer.email,
        },
    )

    customer.is_active = False
    await db.commit()

async def grant_portal_access(
    db: AsyncSession, tenant_id: uuid.UUID, customer_id: uuid.UUID, email: str, password: str, admin_id: uuid.UUID
) -> dict:
    from app.models.user import User
    from app.models.enums import UserRole
    from app.core.security import get_password_hash

    customer = await get_customer(db, tenant_id, customer_id)

    # Check if a user already exists for this email and tenant
    result = await db.execute(
        select(User).where(User.tenant_id == tenant_id, User.email == email)
    )
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists for this tenant."
        )

    # Check if this customer already has an associated user
    result = await db.execute(
        select(User).where(User.tenant_id == tenant_id, User.customer_id == customer_id)
    )
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This customer already has portal access."
        )

    user = User(
        tenant_id=tenant_id,
        customer_id=customer.id,
        email=email,
        full_name=customer.name,
        hashed_password=get_password_hash(password),
        role=UserRole.CUSTOMER,
        is_active=True
    )
    db.add(user)
    
    await create_audit_log(
        db=db,
        tenant_id=tenant_id,
        user_id=admin_id,
        action="customer_portal_access_granted",
        entity_type="customer",
        entity_id=customer.id,
        details={
            "customer_email": email,
            "user_id": str(user.id)
        },
    )

    from app.services.notification_service import NotificationService
    await NotificationService.trigger_portal_access_notification(
        db=db,
        tenant_id=tenant_id,
        customer=customer,
        email=email,
        password=password
    )

    await db.commit()
    return {"message": "Portal access granted successfully"}
