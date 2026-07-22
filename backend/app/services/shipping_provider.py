from abc import ABC, abstractmethod
import uuid
import random
import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, Optional
from app.models.enums import CourierProvider, ShipmentStatus
from app.core.config import settings

logger = logging.getLogger("shipping_provider")


class ShippingProvider(ABC):
    @abstractmethod
    async def create_shipment(
        self, tenant_id: uuid.UUID, recipient_name: str, shipping_address: str, order_number: str,
        recipient_phone: Optional[str] = None, recipient_email: Optional[str] = None,
        items: Optional[list] = None, weight: float = 0.5, dimensions: Optional[dict] = None
    ) -> Dict[str, Any]:
        """
        Request a new shipment registration from the carrier.
        Returns a dict containing:
        - tracking_number
        - tracking_url
        - carrier_service
        - estimated_delivery_at
        """
        pass

    @abstractmethod
    async def get_tracking_status(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        """
        Fetch latest shipment status and checkpoints.
        """
        pass

    @abstractmethod
    async def cancel_shipment(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        """
        Cancel a shipment.
        """
        pass


class MockShippingProvider(ShippingProvider):
    async def create_shipment(
        self, tenant_id: uuid.UUID, recipient_name: str, shipping_address: str, order_number: str,
        recipient_phone: Optional[str] = None, recipient_email: Optional[str] = None,
        items: Optional[list] = None, weight: float = 0.5, dimensions: Optional[dict] = None
    ) -> Dict[str, Any]:
        rand_suffix = "".join(random.choices("0123456789", k=10))
        tracking_number = f"MOCKTRK{rand_suffix}"
        tracking_url = f"https://track.storeready-shipping.com/{tracking_number}"
        
        estimated_delivery_at = datetime.now(timezone.utc) + timedelta(days=3)
        
        return {
            "tracking_number": tracking_number,
            "tracking_url": tracking_url,
            "carrier_service": "Standard Express",
            "estimated_delivery_at": estimated_delivery_at,
        }

    async def get_tracking_status(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        return {
            "tracking_number": tracking_number,
            "status": ShipmentStatus.IN_TRANSIT,
            "location": "Local Dispatch Center",
            "description": "Shipment is in transit to the destination facility",
            "timestamp": datetime.now(timezone.utc),
        }

    async def cancel_shipment(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        return {
            "success": True,
            "tracking_number": tracking_number,
            "status": "cancelled",
            "message": "Mock shipment cancelled"
        }


class ShiprocketProvider(ShippingProvider):
    def __init__(self):
        self.email = getattr(settings, "SHIPROCKET_EMAIL", None)
        self.password = getattr(settings, "SHIPROCKET_PASSWORD", None)
        self._token: Optional[str] = None
        self._token_expiry: Optional[datetime] = None

    async def _get_token(self) -> str:
        if not self.email or not self.password:
            raise ValueError("Shiprocket credentials not configured. Set SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in environment.")
        
        # Check if token is still valid
        if self._token and self._token_expiry and datetime.now(timezone.utc) < self._token_expiry:
            return self._token
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                "https://apiv2.shiprocket.in/v1/external/auth/login",
                json={"email": self.email, "password": self.password}
            )
            if res.status_code == 200:
                data = res.json()
                self._token = data.get("token", "")
                # Token typically valid for 24 hours
                self._token_expiry = datetime.now(timezone.utc) + timedelta(hours=23)
                logger.info("Shiprocket token refreshed successfully")
                return self._token
            else:
                error_msg = f"Shiprocket auth failed: {res.status_code} - {res.text}"
                logger.error(error_msg)
                raise Exception(error_msg)

    def _parse_address(self, address: str) -> dict:
        """Parse address string into components."""
        parts = [p.strip() for p in address.split(",")]
        return {
            "address": parts[0] if len(parts) > 0 else address,
            "city": parts[1] if len(parts) > 1 else "Mumbai",
            "state": parts[2] if len(parts) > 2 else "Maharashtra",
            "pincode": parts[3] if len(parts) > 3 else "400001",
            "country": "India"
        }

    async def create_shipment(
        self, tenant_id: uuid.UUID, recipient_name: str, shipping_address: str, order_number: str,
        recipient_phone: Optional[str] = None, recipient_email: Optional[str] = None,
        items: Optional[list] = None, weight: float = 0.5, dimensions: Optional[dict] = None
    ) -> Dict[str, Any]:
        token = await self._get_token()
        
        addr = self._parse_address(shipping_address)
        
        # Build order items from provided items or default
        order_items = []
        if items:
            for item in items:
                order_items.append({
                    "name": item.get("name", "Product"),
                    "sku": item.get("sku", "SKU-001"),
                    "units": item.get("quantity", 1),
                    "selling_price": str(item.get("price", 100))
                })
        else:
            order_items.append({
                "name": "StoreReady Package Item",
                "sku": "SR-PKG-1",
                "units": 1,
                "selling_price": "100"
            })

        payload = {
            "order_id": order_number,
            "order_date": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "pickup_location": "Primary Warehouse",
            "billing_customer_name": recipient_name,
            "billing_last_name": "",
            "billing_address": addr["address"],
            "billing_city": addr["city"],
            "billing_pincode": addr["pincode"],
            "billing_state": addr["state"],
            "billing_country": addr["country"],
            "billing_email": recipient_email or "customer@example.com",
            "billing_phone": recipient_phone or "9999999999",
            "shipping_is_billing": True,
            "order_items": order_items,
            "payment_method": "Prepaid",
            "sub_total": sum(float(item["selling_price"]) * item["units"] for item in order_items),
            "length": dimensions.get("length", 10) if dimensions else 10,
            "breadth": dimensions.get("breadth", 10) if dimensions else 10,
            "height": dimensions.get("height", 10) if dimensions else 10,
            "weight": weight
        }
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
            res = await client.post(
                "https://apiv2.shiprocket.in/v1/external/orders/create/adhoc",
                json=payload,
                headers=headers
            )
            
            if res.status_code == 200:
                data = res.json()
                awb_code = data.get("awb_code")
                if not awb_code:
                    raise Exception(f"Shiprocket order created but no AWB code returned: {data}")
                
                logger.info(f"Shiprocket shipment created: {awb_code} for order {order_number}")
                return {
                    "tracking_number": awb_code,
                    "tracking_url": f"https://track.shiprocket.in/tracking/{awb_code}",
                    "carrier_service": data.get("courier_name", "Shiprocket Service"),
                    "estimated_delivery_at": datetime.now(timezone.utc) + timedelta(days=3),
                    "raw_response": data
                }
            else:
                error_data = res.json() if res.content else {"message": "Unknown error"}
                error_msg = f"Shiprocket create shipment failed: {res.status_code} - {error_data}"
                logger.error(error_msg)
                raise Exception(error_msg)

    async def get_tracking_status(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        token = await self._get_token()
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {"Authorization": f"Bearer {token}"}
            res = await client.get(
                f"https://apiv2.shiprocket.in/v1/external/courier/track/awb/{tracking_number}",
                headers=headers
            )
            
            if res.status_code == 200:
                data = res.json()
                tracking_data = data.get("tracking_data", {})
                shipment_status = tracking_data.get("shipment_status", "in_transit").lower()
                status_map = {
                    "delivered": ShipmentStatus.DELIVERED,
                    "in transit": ShipmentStatus.IN_TRANSIT,
                    "out for delivery": ShipmentStatus.OUT_FOR_DELIVERY,
                    "cancelled": ShipmentStatus.RETURNED,
                    "rto": ShipmentStatus.RETURNED,
                    "pickup_scheduled": ShipmentStatus.LABEL_CREATED,
                    "pickup_done": ShipmentStatus.PICKED_UP,
                }
                
                # Get checkpoints
                checkpoints = []
                for track in tracking_data.get("track_data", []):
                    checkpoints.append({
                        "status": track.get("status", ""),
                        "location": track.get("location", ""),
                        "description": track.get("status_description", ""),
                        "timestamp": track.get("status_date", "")
                    })
                
                return {
                    "tracking_number": tracking_number,
                    "status": status_map.get(shipment_status, ShipmentStatus.IN_TRANSIT),
                    "location": tracking_data.get("pick_up_location", "Transit Facility"),
                    "description": tracking_data.get("status_code", "Shipment is on its way"),
                    "timestamp": datetime.now(timezone.utc),
                    "checkpoints": checkpoints,
                    "raw_response": data
                }
            else:
                error_data = res.json() if res.content else {"message": "Unknown error"}
                logger.warning(f"Shiprocket tracking failed: {res.status_code} - {error_data}")
                raise Exception(f"Tracking failed: {res.status_code}")

    async def cancel_shipment(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        token = await self._get_token()
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
            res = await client.post(
                f"https://apiv2.shiprocket.in/v1/external/orders/cancel",
                json={"awb_code": tracking_number},
                headers=headers
            )
            
            if res.status_code == 200:
                data = res.json()
                logger.info(f"Shiprocket shipment cancelled: {tracking_number}")
                return {
                    "success": True,
                    "tracking_number": tracking_number,
                    "status": "cancelled",
                    "raw_response": data
                }
            else:
                error_data = res.json() if res.content else {"message": "Unknown error"}
                logger.error(f"Shiprocket cancel failed: {res.status_code} - {error_data}")
                raise Exception(f"Cancel failed: {res.status_code} - {error_data}")


class DelhiveryProvider(ShippingProvider):
    def __init__(self):
        self.token = getattr(settings, "DELHIVERY_TOKEN", None)
        self.is_staging = not self.token or "staging" in (self.token or "")
        self.base_url = "https://staging-express.delhivery.com" if self.is_staging else "https://track.delhivery.com"

    def _parse_address(self, address: str) -> dict:
        """Parse address string into components."""
        parts = [p.strip() for p in address.split(",")]
        return {
            "address": parts[0] if len(parts) > 0 else address,
            "city": parts[1] if len(parts) > 1 else "Mumbai",
            "state": parts[2] if len(parts) > 2 else "Maharashtra",
            "pincode": parts[3] if len(parts) > 3 else "400001",
        }

    async def create_shipment(
        self, tenant_id: uuid.UUID, recipient_name: str, shipping_address: str, order_number: str,
        recipient_phone: Optional[str] = None, recipient_email: Optional[str] = None,
        items: Optional[list] = None, weight: float = 0.5, dimensions: Optional[dict] = None
    ) -> Dict[str, Any]:
        if not self.token:
            raise ValueError("Delhivery token not configured. Set DELHIVERY_TOKEN in environment.")
        
        addr = self._parse_address(shipping_address)
        
        # Build shipments from provided items or default
        shipments = []
        if items:
            for item in items:
                shipments.append({
                    "name": recipient_name,
                    "add": addr["address"],
                    "pin": addr["pincode"],
                    "city": addr["city"],
                    "state": addr["state"],
                    "country": "India",
                    "phone": recipient_phone or "9999999999",
                    "email": recipient_email or "",
                    "payment_mode": "Prepaid",
                    "order": order_number,
                    "cod_amount": "0",
                    "products_desc": item.get("name", "Product"),
                    "hsn_code": "",
                    "weight": str(int(weight * 1000)),  # grams
                    "quantity": str(item.get("quantity", 1)),
                    "length": str(dimensions.get("length", 10)) if dimensions else "10",
                    "breadth": str(dimensions.get("breadth", 10)) if dimensions else "10",
                    "height": str(dimensions.get("height", 10)) if dimensions else "10"
                })
        else:
            shipments.append({
                "name": recipient_name,
                "add": addr["address"],
                "pin": addr["pincode"],
                "city": addr["city"],
                "state": addr["state"],
                "country": "India",
                "phone": recipient_phone or "9999999999",
                "email": recipient_email or "",
                "payment_mode": "Prepaid",
                "order": order_number,
                "cod_amount": "0",
                "products_desc": "StoreReady Package Item",
                "hsn_code": "",
                "weight": str(int(weight * 1000)),
                "quantity": "1",
                "length": "10",
                "breadth": "10",
                "height": "10"
            })

        payload = {
            "format": "json",
            "data": {
                "shipments": shipments,
                "pickup_location": {
                    "name": "Primary Warehouse"
                }
            }
        }
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {
                "Authorization": f"Token {self.token}",
                "Content-Type": "application/json"
            }
            res = await client.post(
                f"{self.base_url}/api/cns/create.json",
                json=payload,
                headers=headers
            )
            
            if res.status_code == 200:
                data = res.json()
                packages = data.get("packages", [])
                if not packages:
                    raise Exception(f"Delhivery order created but no packages returned: {data}")
                
                waybill = packages[0].get("waybill")
                if not waybill:
                    raise Exception(f"Delhivery package missing waybill: {packages[0]}")
                
                logger.info(f"Delhivery shipment created: {waybill} for order {order_number}")
                return {
                    "tracking_number": waybill,
                    "tracking_url": f"https://www.delhivery.com/track/package/{waybill}",
                    "carrier_service": "Delhivery Service",
                    "estimated_delivery_at": datetime.now(timezone.utc) + timedelta(days=3),
                    "raw_response": data
                }
            else:
                error_data = res.json() if res.content else {"message": "Unknown error"}
                error_msg = f"Delhivery create shipment failed: {res.status_code} - {error_data}"
                logger.error(error_msg)
                raise Exception(error_msg)

    async def get_tracking_status(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        if not self.token:
            raise ValueError("Delhivery token not configured.")
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {"Authorization": f"Token {self.token}"}
            res = await client.get(
                f"{self.base_url}/api/v1/packages/json/?waybill={tracking_number}",
                headers=headers
            )
            
            if res.status_code == 200:
                data = res.json()
                packages = data.get("packages", [])
                if not packages:
                    raise Exception(f"No package found for waybill: {tracking_number}")
                
                pkg = packages[0]
                scans = pkg.get("ScanHistory", [])
                status = ShipmentStatus.IN_TRANSIT
                location = "Transit Hub"
                description = "In Transit"
                checkpoints = []
                
                for scan in scans:
                    checkpoint = {
                        "status": scan.get("Status", ""),
                        "location": scan.get("ScannedLocation", ""),
                        "description": scan.get("Instructions", ""),
                        "timestamp": scan.get("ScanDateTime", "")
                    }
                    checkpoints.append(checkpoint)
                
                if scans:
                    latest_scan = scans[0]
                    location = latest_scan.get("ScannedLocation", location)
                    description = latest_scan.get("Instructions", description)
                    status_str = latest_scan.get("Status", "").lower()
                    
                    if "delivered" in status_str:
                        status = ShipmentStatus.DELIVERED
                    elif "out for delivery" in status_str:
                        status = ShipmentStatus.OUT_FOR_DELIVERY
                    elif "returned" in status_str or "rto" in status_str:
                        status = ShipmentStatus.RETURNED
                    elif "pickup" in status_str:
                        status = ShipmentStatus.PICKED_UP
                    elif "dispatched" in status_str or "departed" in status_str:
                        status = ShipmentStatus.IN_TRANSIT
                
                return {
                    "tracking_number": tracking_number,
                    "status": status,
                    "location": location,
                    "description": description,
                    "timestamp": datetime.now(timezone.utc),
                    "checkpoints": checkpoints,
                    "raw_response": data
                }
            else:
                error_data = res.json() if res.content else {"message": "Unknown error"}
                logger.warning(f"Delhivery tracking failed: {res.status_code} - {error_data}")
                raise Exception(f"Tracking failed: {res.status_code}")

    async def cancel_shipment(
        self, tenant_id: uuid.UUID, tracking_number: str
    ) -> Dict[str, Any]:
        if not self.token:
            raise ValueError("Delhivery token not configured.")
        
        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {
                "Authorization": f"Token {self.token}",
                "Content-Type": "application/json"
            }
            res = await client.post(
                f"{self.base_url}/api/cns/cancel.json",
                json={"waybill": tracking_number},
                headers=headers
            )
            
            if res.status_code == 200:
                data = res.json()
                logger.info(f"Delhivery shipment cancelled: {tracking_number}")
                return {
                    "success": True,
                    "tracking_number": tracking_number,
                    "status": "cancelled",
                    "raw_response": data
                }
            else:
                error_data = res.json() if res.content else {"message": "Unknown error"}
                logger.error(f"Delhivery cancel failed: {res.status_code} - {error_data}")
                raise Exception(f"Cancel failed: {res.status_code} - {error_data}")


def get_shipping_provider(provider: CourierProvider) -> ShippingProvider:
    if provider == CourierProvider.SHIPROCKET:
        return ShiprocketProvider()
    elif provider == CourierProvider.DELHIVERY:
        return DelhiveryProvider()
    return MockShippingProvider()
