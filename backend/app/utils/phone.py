import re

def normalize_phone(phone: str, default_country_code: str = "+91") -> str:
    """
    Normalizes input phone number to E.164 format.
    Accepts: '9876543210', '09876543210', '+919876543210', '987-654-3210'
    Returns: '+919876543210'
    Raises ValueError for invalid formats.
    """
    if not phone or not isinstance(phone, str):
        raise ValueError("Phone number must be a non-empty string.")

    # Remove all spaces, dashes, parentheses
    cleaned = re.sub(r"[\s\-\(\)]", "", phone.strip())

    if not cleaned:
        raise ValueError("Invalid phone number format.")

    # Check if starts with +
    if cleaned.startswith("+"):
        digits = cleaned[1:]
        if not digits.isdigit() or len(digits) < 7 or len(digits) > 15:
            raise ValueError(f"Invalid international phone number: {phone}")
        return cleaned

    # Check if starts with 0 (e.g. 09876543210 -> strip leading 0)
    if cleaned.startswith("0"):
        cleaned = cleaned[1:]

    # Check digit string
    if not cleaned.isdigit():
        raise ValueError(f"Phone number contains non-numeric characters: {phone}")

    # For 10-digit national numbers, prepend default country code
    if len(cleaned) == 10:
        return f"{default_country_code}{cleaned}"

    # If 11-12 digits without '+', check if it already starts with country code like '919876543210'
    if len(cleaned) == 12 and cleaned.startswith("91"):
        return f"+{cleaned}"

    raise ValueError(f"Invalid phone number length or format: {phone}")
